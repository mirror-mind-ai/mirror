// Conversations as calls — CV24.DS2.
//
// A host that embeds this core (Mirror Desktop 0.3) records Conversations
// through four calls instead of the CLI and Python's `MemoryClient`, and
// deletes one through a fifth:
//
//   - `ensureConversation`: the Conversation bound to a runtime session,
//     created and bound when none is live. A port of Mirror Desktop's
//     `provision_mirror_conversation.py`, step for step:
//     `get_or_create_conversation`, `upsert_runtime_session`, then
//     `update_conversation(title, journey, interface)`.
//   - `appendConversationMessages`: the `conversations append` contract, the
//     same request and the same receipts, byte for byte.
//   - `renameConversation`: a manual title, locked against the close tail.
//   - `rebindConversationJourney`: move a Conversation to another Journey.
//   - `deleteConversation` (CR234): delete one, behind a named backup.
//
// Every call:
//
//   - takes an explicit database path and never reads the environment;
//   - asks the migration report first (CV24.DS1), and refuses a database that
//     is not `current` without opening it for writing, so it never migrates.
//
// The four that record write through `openDatabaseForConversationWrites`, the
// narrowed handle, instead of the CLI's per-write snapshot (see the decision
// "A host's Conversation writes are narrowed, not snapshotted"). That handle
// cannot delete, by design, so the deletion opens as the persona and Journey
// deletions do: through the sanctioned live writer, behind the pre-write
// snapshot, and with a backup of its own whose name is never reused
// (`backups/pre-conversation-deletion-<id>-<UTC stamp>-<random>.db`, 0600),
// checked to read as the Conversation about to go. The core never deletes it.
//
// The caller names the `interface`; this module does not know which host it
// serves.

import { createHash, randomBytes } from "node:crypto";
import { chmodSync, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  type AppendReceipt,
  AppendRejectedError,
  appendConversationMessages as appendBatch,
  parseAppendRequest,
} from "#conversation/append.ts";
import { metadataDict } from "#conversation/closeTail.ts";
import {
  CONVERSATION_REFERENCES,
  deleteConversation as deleteConversationRecords,
} from "#conversation/conversationDeletion.ts";
import { cleanTitle, updateConversation, writeTitle } from "#conversation/lifecycleWrites.ts";
import { getOrCreateSessionConversation } from "#conversation/logger.ts";
import {
  type Database,
  openDatabaseForConversationWrites,
  openDatabaseReadOnly,
  prepareArchiveSnapshot,
  snapshotDatabaseTo,
  type WritableDatabase,
  withTransaction,
} from "#db/database.ts";
import {
  inspectMigrationState,
  type MigrationReport,
  type MigrationState,
} from "#db/migrationReport.ts";
import { openLiveWriteDatabase } from "#frontDoor/liveBackup.ts";
import { journeyExists } from "#identity/identityRead.ts";
import {
  GLOBAL_OPERATING_MODE_SESSION_ID,
  GLOBAL_STICKY_DEFAULTS_SESSION_ID,
  HOST_JOURNEY_AUTHORITY,
  upsertRuntimeSession,
} from "#mirror/runtimeSession.ts";
import { newId, nowIso, pythonJsonDumps } from "#util/pyGenerators.ts";

/** The database is not one these calls may write: anything but `current`. */
export class DatabaseNotCurrentError extends Error {
  readonly state: MigrationState;
  readonly report: MigrationReport;

  constructor(report: MigrationReport) {
    super(`database is ${report.state}, not current; no Conversation was written`);
    this.state = report.state;
    this.report = report;
  }
}

export type ConversationCallRejection =
  | "invalid_request"
  | "conversation_unavailable"
  | "invalid_title"
  // CV9.DS11.US2: the journey the call names does not exist.
  | "unknown_journey"
  // CR234: the deletion's backup could not be written or did not verify.
  | "backup_failed";

/** A call's own refusal, named as Mirror Desktop's catalog script named it. */
export class ConversationCallRejectedError extends Error {
  readonly reason: ConversationCallRejection;

  constructor(reason: ConversationCallRejection) {
    super(reason);
    this.reason = reason;
  }
}

function withConversationWrites<T>(dbPath: string, write: (db: WritableDatabase) => T): T {
  const report = inspectMigrationState(dbPath);
  if (report.state !== "current") throw new DatabaseNotCurrentError(report);
  const db = openDatabaseForConversationWrites(dbPath);
  try {
    return write(db);
  } finally {
    db.close();
  }
}

function text(value: unknown): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new ConversationCallRejectedError("invalid_request");
  }
  return value;
}

/**
 * A host files a conversation under a journey only when the journey exists
 * (CV9.DS11.US2). A window that still shows a renamed journey's old slug would
 * otherwise move the conversation off the renamed journey.
 */
function requireJourney(db: Database, journeyId: string): void {
  if (!journeyExists(db, journeyId)) throw new ConversationCallRejectedError("unknown_journey");
}

/** The Conversation row by EXACT id: a host names one, never a prefix. */
function exactConversation(
  db: Database,
  conversationId: unknown,
): { id: string; journey: unknown } {
  const id = text(conversationId);
  const found = db.prepare("SELECT id, journey FROM conversations WHERE id = ?").get(id);
  if (!found) throw new ConversationCallRejectedError("conversation_unavailable");
  return { id: String(found.id), journey: found.journey };
}

export interface EnsureConversationRequest {
  sessionId: string;
  journeyId: string;
  title: string;
  interface: string;
}

/** The live Conversation bound to `sessionId`, created and bound if there is none. */
export function ensureConversation(
  dbPath: string,
  request: EnsureConversationRequest,
): { conversationId: string; journeyId: string } {
  const sessionId = text(request?.sessionId);
  const journeyId = text(request?.journeyId);
  const title = text(request?.title);
  const surface = text(request?.interface);
  return withConversationWrites(dbPath, (db) => {
    requireJourney(db, journeyId);
    const conversationId = getOrCreateSessionConversation(
      db,
      sessionId,
      { interface: surface, journey: journeyId, title },
      { newId, nowIso },
    );
    upsertRuntimeSession(
      db,
      sessionId,
      { conversationId, interface: surface, journey: journeyId, active: true, closedAt: null },
      nowIso(),
    );
    updateConversation(db, conversationId, { title, journey: journeyId, interface: surface });
    markJourneyAsTheHosts(db, conversationId);
    return { conversationId, journeyId };
  });
}

/**
 * CR216: the host owns this Conversation's journey, so a Mirror load leaves it
 * alone and a guessed session never lands on it. Merged into the metadata read
 * inside the write, so the close tail's and learning's keys survive.
 */
function markJourneyAsTheHosts(db: WritableDatabase, conversationId: string): void {
  const row = db.prepare("SELECT metadata FROM conversations WHERE id = ?").get(conversationId);
  const metadata = metadataDict(typeof row?.metadata === "string" ? row.metadata : null);
  if (metadata.journey_authority === HOST_JOURNEY_AUTHORITY) return;
  metadata.journey_authority = HOST_JOURNEY_AUTHORITY;
  db.prepare("UPDATE conversations SET metadata = ? WHERE id = ?").run(
    pythonJsonDumps(metadata),
    conversationId,
  );
}

/** What `conversations append` would print as its rejection. */
type AppendRejectionReceipt = ReturnType<AppendRejectedError["receipt"]>;

/**
 * Append one batch under the `conversations append` contract. Returns the
 * receipt the CLI would print, accepted or rejected; a database that is not
 * `current` throws `DatabaseNotCurrentError` instead, because the CLI would
 * have migrated it and these calls never do.
 */
export function appendConversationMessages(
  dbPath: string,
  payload: unknown,
): AppendReceipt | AppendRejectionReceipt {
  let request: ReturnType<typeof parseAppendRequest>;
  try {
    request = parseAppendRequest(payload);
  } catch (error) {
    if (error instanceof AppendRejectedError) return error.receipt();
    return new AppendRejectedError("malformed_request").receipt();
  }
  try {
    return withConversationWrites(dbPath, (db) => appendBatch(db, request));
  } catch (error) {
    if (error instanceof DatabaseNotCurrentError) throw error;
    if (error instanceof AppendRejectedError) return error.receipt();
    return new AppendRejectedError("persistence_failure").receipt();
  }
}

/** Give a Conversation of `journeyId` a manual title, which the close tail will not replace. */
export function renameConversation(
  dbPath: string,
  request: { conversationId: string; journeyId: string; title: string },
): { conversationId: string; journeyId: string; title: string } {
  const journeyId = text(request?.journeyId);
  let title: string;
  try {
    title = cleanTitle(typeof request?.title === "string" ? request.title : "");
  } catch {
    throw new ConversationCallRejectedError("invalid_title");
  }
  return withConversationWrites(dbPath, (db) => {
    requireJourney(db, journeyId);
    const conversation = exactConversation(db, request?.conversationId);
    if (conversation.journey !== journeyId)
      throw new ConversationCallRejectedError("conversation_unavailable");
    writeTitle(db, conversation.id, title, "manual");
    return { conversationId: conversation.id, journeyId, title };
  });
}

/** Move a Conversation to `journeyId`; a no-op when it is already there. */
export function rebindConversationJourney(
  dbPath: string,
  request: { conversationId: string; journeyId: string },
): {
  conversationId: string;
  journeyId: string;
  rebound: boolean;
  previousJourneyId: string | null;
} {
  const journeyId = text(request?.journeyId);
  return withConversationWrites(dbPath, (db) => {
    requireJourney(db, journeyId);
    const conversation = exactConversation(db, request?.conversationId);
    const previousJourneyId =
      typeof conversation.journey === "string" ? conversation.journey : null;
    const rebound = previousJourneyId !== journeyId;
    if (rebound) updateConversation(db, conversation.id, { journey: journeyId });
    return { conversationId: conversation.id, journeyId, rebound, previousJourneyId };
  });
}

// --- delete (CR234) ---

export interface ConversationDeletionBackup {
  path: string;
  sha256: string;
  sizeBytes: number;
}

/** The Conversation as the deletion found it, and the backup that holds it. */
export interface ConversationDeletionReceipt {
  conversationId: string;
  journeyId: string;
  backup: ConversationDeletionBackup;
}

/**
 * Everything the deletion would change for `conversationId`: its row, and how
 * many rows of each referencing table name it. Read live, and read again in the
 * backup, which must answer the same.
 */
function deletionFingerprint(db: Database, conversationId: string): string {
  const row = db.prepare("SELECT * FROM conversations WHERE id = ?").get(conversationId);
  const references = [...CONVERSATION_REFERENCES.deleted, ...CONVERSATION_REFERENCES.unlinked].map(
    (table) => [
      table,
      Number(
        db
          .prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE conversation_id = ?`)
          .get(conversationId)?.n,
      ),
    ],
  );
  return createHash("sha256")
    .update(JSON.stringify([row ? { ...row } : null, references]))
    .digest("hex");
}

function stamp(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function removeBackup(path: string): void {
  for (const file of [path, `${path}-wal`, `${path}-shm`]) rmSync(file, { force: true });
}

/**
 * Take the named backup and check that it reads as the Conversation about to
 * go, as the persona deletion's does. Exported so the check has a test.
 */
export function verifiedConversationDeletionBackup(
  dbPath: string,
  conversationId: string,
  expected: string,
): ConversationDeletionBackup {
  // A host names the id, and an imported Conversation's may hold anything: the
  // file name keeps only what is safe in one, and the random part keeps it unique.
  const safeId = conversationId.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 64);
  const dir = join(dirname(dbPath), "backups");
  const path = join(
    dir,
    `pre-conversation-deletion-${safeId}-${stamp(new Date())}-${randomBytes(6).toString("hex")}.db`,
  );
  const fail = (): never => {
    removeBackup(path);
    throw new ConversationCallRejectedError("backup_failed");
  };
  try {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    snapshotDatabaseTo(dbPath, path);
    chmodSync(path, 0o600);
  } catch {
    return fail();
  }
  if (!prepareArchiveSnapshot(path).ok) return fail();
  let image: string | undefined;
  const db = openDatabaseReadOnly(path);
  try {
    image = deletionFingerprint(db, conversationId);
  } catch {
    image = undefined;
  } finally {
    db.close();
  }
  rmSync(`${path}-wal`, { force: true });
  rmSync(`${path}-shm`, { force: true });
  if (image !== expected) return fail();
  return {
    path,
    sha256: createHash("sha256").update(readFileSync(path)).digest("hex"),
    sizeBytes: statSync(path).size,
  };
}

/**
 * Delete a Conversation of `journeyId`, permanently, behind a named backup.
 *
 * The deletion is `conversationDeletion.ts`'s, unchanged: its messages and
 * summary embedding go, and its memories, provider calls, session rows and
 * identity integrations stay with the link cleared. A session bound to it is
 * closed in the same transaction, as `discard-current` closes its own: with the
 * Conversation gone, nothing marks the session as the host's (CR216), and a
 * guess that names no session must not land on it. The host's next
 * `ensureConversation` for that session starts a new Conversation and reopens it.
 */
export function deleteConversation(
  dbPath: string,
  request: { conversationId: string; journeyId: string },
): ConversationDeletionReceipt {
  const conversationId = text(request?.conversationId);
  const journeyId = text(request?.journeyId);
  const report = inspectMigrationState(dbPath);
  if (report.state !== "current") throw new DatabaseNotCurrentError(report);
  const db = openLiveWriteDatabase(dbPath);
  let backup: ConversationDeletionBackup | undefined;
  let committed = false;
  try {
    withTransaction(db, () => {
      requireJourney(db, journeyId);
      const conversation = exactConversation(db, conversationId);
      if (conversation.journey !== journeyId)
        throw new ConversationCallRejectedError("conversation_unavailable");
      const sessions = db
        .prepare(
          "SELECT session_id FROM runtime_sessions WHERE conversation_id = ? AND session_id NOT IN (?, ?) ORDER BY session_id",
        )
        .all(conversation.id, GLOBAL_OPERATING_MODE_SESSION_ID, GLOBAL_STICKY_DEFAULTS_SESSION_ID)
        .map((row) => String(row.session_id));
      backup = verifiedConversationDeletionBackup(
        dbPath,
        conversation.id,
        deletionFingerprint(db, conversation.id),
      );
      deleteConversationRecords(db, conversation.id);
      const now = nowIso();
      for (const sessionId of sessions)
        upsertRuntimeSession(db, sessionId, { active: false, closedAt: now }, now);
      return null;
    });
    committed = true;
    if (!backup) throw new Error("conversation deletion committed without a backup");
    return { conversationId, journeyId, backup };
  } catch (error) {
    // Nothing was deleted: a backup of an unchanged home is only a large file. Once the
    // deletion has committed, the backup is the only way back, whatever fails after it.
    if (backup && !committed) removeBackup(backup.path);
    throw error;
  } finally {
    db.close();
  }
}
