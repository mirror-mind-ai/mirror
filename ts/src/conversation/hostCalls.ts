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
import { HELD_PERSONA_METADATA_KEY, heldPersona } from "#conversation/personaSubject.ts";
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
import { identityRowExists, journeyExists } from "#identity/identityRead.ts";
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
  // CR236: the persona the call names does not exist, or a subject mismatch.
  | "unknown_persona"
  | "persona_mismatch"
  | "subject_mismatch"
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

/** A host files a Conversation under a persona only when the persona exists (CR236). */
function requirePersona(db: Database, personaId: string): void {
  if (!identityRowExists(db, "persona", personaId)) {
    throw new ConversationCallRejectedError("unknown_persona");
  }
}

/** The Conversation row by EXACT id: a host names one, never a prefix. */
function exactConversation(
  db: Database,
  conversationId: unknown,
): { id: string; journey: unknown; metadata: unknown } {
  const id = text(conversationId);
  const found = db.prepare("SELECT id, journey, metadata FROM conversations WHERE id = ?").get(id);
  if (!found) throw new ConversationCallRejectedError("conversation_unavailable");
  return { id: String(found.id), journey: found.journey, metadata: found.metadata };
}

export interface EnsureConversationRequest {
  sessionId: string;
  /** Exactly one of `journeyId` and `personaId` (CR236). */
  journeyId?: string | null;
  personaId?: string | null;
  title: string;
  interface: string;
}

/** The subject a host names: a Journey, or (CR236) a persona. Exactly one. */
export type EnsureConversationSubject =
  | { kind: "journey"; journeyId: string }
  | { kind: "persona"; personaId: string };

/** The one subject a request names (CR236; CR242 for a deletion), else `invalid_request`. */
function ensureSubject(request: {
  journeyId?: unknown;
  personaId?: unknown;
}): EnsureConversationSubject {
  const journeyId = request?.journeyId;
  const personaId = request?.personaId;
  const hasJourney = typeof journeyId === "string" && journeyId.length > 0;
  const hasPersona = typeof personaId === "string" && personaId.length > 0;
  if (hasJourney === hasPersona) {
    throw new ConversationCallRejectedError("invalid_request");
  }
  return hasJourney
    ? { kind: "journey", journeyId: journeyId as string }
    : { kind: "persona", personaId: personaId as string };
}

/** The Conversation `ensureConversation` made: `journeyId` or `personaId`, exactly one. */
export interface EnsureConversationReceipt {
  conversationId: string;
  journeyId?: string;
  personaId?: string;
}

/**
 * The live Conversation bound to `sessionId`, created and bound if there is
 * none. With a `personaId` (CR236) the Conversation has no Journey, the held
 * persona lives in its metadata, and the session is marked so a Mirror load
 * never moves it and a guessed session never lands on it.
 */
export function ensureConversation(
  dbPath: string,
  request: EnsureConversationRequest,
): EnsureConversationReceipt {
  const sessionId = text(request?.sessionId);
  const title = text(request?.title);
  const surface = text(request?.interface);
  const subject = ensureSubject(request);
  return withConversationWrites(dbPath, (db) => {
    if (subject.kind === "journey") requireJourney(db, subject.journeyId);
    else requirePersona(db, subject.personaId);
    assertLiveSubjectCompatible(db, sessionId, subject);
    if (subject.kind === "journey") {
      const journeyId = subject.journeyId;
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
    }
    const personaId = subject.personaId;
    const conversationId = getOrCreateSessionConversation(
      db,
      sessionId,
      { interface: surface, persona: personaId, journey: null, title },
      { newId, nowIso },
    );
    upsertRuntimeSession(
      db,
      sessionId,
      {
        conversationId,
        interface: surface,
        persona: personaId,
        journey: null,
        active: true,
        closedAt: null,
      },
      nowIso(),
    );
    updateConversation(db, conversationId, { title, interface: surface });
    markPersonaAsTheHosts(db, conversationId, personaId);
    return { conversationId, personaId };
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

/**
 * CR236: mark a persona's Conversation as the host's and record the persona it
 * is held to, so a Mirror load leaves it alone and an append can check the
 * subject. Merged into the metadata read inside the write, like the Journey mark.
 */
function markPersonaAsTheHosts(
  db: WritableDatabase,
  conversationId: string,
  personaId: string,
): void {
  const row = db.prepare("SELECT metadata FROM conversations WHERE id = ?").get(conversationId);
  const metadata = metadataDict(typeof row?.metadata === "string" ? row.metadata : null);
  if (
    metadata.journey_authority === HOST_JOURNEY_AUTHORITY &&
    metadata[HELD_PERSONA_METADATA_KEY] === personaId
  ) {
    return;
  }
  metadata.journey_authority = HOST_JOURNEY_AUTHORITY;
  metadata[HELD_PERSONA_METADATA_KEY] = personaId;
  db.prepare("UPDATE conversations SET metadata = ? WHERE id = ?").run(
    pythonJsonDumps(metadata),
    conversationId,
  );
}

type HeldSubject = { kind: "journey" } | { kind: "persona"; personaId: string } | { kind: "none" };

function heldSubjectOf(row: { journey?: unknown; metadata?: unknown }): HeldSubject {
  if (typeof row.journey === "string" && row.journey.length > 0) return { kind: "journey" };
  const held = heldPersona(typeof row.metadata === "string" ? row.metadata : null);
  return held !== null ? { kind: "persona", personaId: held } : { kind: "none" };
}

/**
 * The session's live Conversation must not already hold the other subject
 * (CR236): a Journey's Conversation is not silently made a persona's, and a
 * persona's is not silently made a Journey's. A Journey session may still be
 * moved to another Journey, as before.
 */
function assertLiveSubjectCompatible(
  db: Database,
  sessionId: string,
  subject: EnsureConversationSubject,
): void {
  const bound = db
    .prepare("SELECT conversation_id FROM runtime_sessions WHERE session_id = ?")
    .get(sessionId);
  const boundId = bound && typeof bound.conversation_id === "string" ? bound.conversation_id : null;
  if (!boundId) return;
  const existing = db
    .prepare("SELECT journey, metadata FROM conversations WHERE id = ? AND ended_at IS NULL")
    .get(boundId);
  if (!existing) return;
  const held = heldSubjectOf(existing);
  if (subject.kind === "journey") {
    if (held.kind === "persona") throw new ConversationCallRejectedError("subject_mismatch");
    return;
  }
  if (
    held.kind === "journey" ||
    (held.kind === "persona" && held.personaId !== subject.personaId)
  ) {
    throw new ConversationCallRejectedError("subject_mismatch");
  }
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
    if (conversationHeldToPersona(db, conversation.id)) {
      throw new ConversationCallRejectedError("conversation_unavailable");
    }
    const previousJourneyId =
      typeof conversation.journey === "string" ? conversation.journey : null;
    const rebound = previousJourneyId !== journeyId;
    if (rebound) updateConversation(db, conversation.id, { journey: journeyId });
    return { conversationId: conversation.id, journeyId, rebound, previousJourneyId };
  });
}

/** A Conversation held to a persona (CR236), which the Journey calls refuse. */
function conversationHeldToPersona(db: Database, conversationId: string): boolean {
  const row = db.prepare("SELECT metadata FROM conversations WHERE id = ?").get(conversationId);
  return heldPersona(typeof row?.metadata === "string" ? row.metadata : null) !== null;
}

// --- delete (CR234) ---

export interface ConversationDeletionBackup {
  path: string;
  sha256: string;
  sizeBytes: number;
}

/**
 * The Conversation as the deletion found it, and the backup that holds it. It
 * names the subject the request named: `journeyId`, or (CR242) `personaId`.
 */
export interface ConversationDeletionReceipt {
  conversationId: string;
  /** Exactly one of `journeyId` and `personaId`, as `EnsureConversationReceipt`. */
  journeyId?: string;
  personaId?: string;
  backup: ConversationDeletionBackup;
}

export interface DeleteConversationRequest {
  conversationId: string;
  /** Exactly one of `journeyId` and `personaId` (CR242). */
  journeyId?: string | null;
  personaId?: string | null;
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
 * Delete a Conversation of `journeyId`, or (CR242) one held to `personaId`,
 * permanently, behind a named backup. Held means what CR236 made it: no Journey,
 * and the persona in `metadata.held_persona`. A Journey's Conversation, another
 * persona's, or one with no subject is `conversation_unavailable` for a persona.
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
  request: DeleteConversationRequest,
): ConversationDeletionReceipt {
  const conversationId = text(request?.conversationId);
  const subject = ensureSubject(request);
  const report = inspectMigrationState(dbPath);
  if (report.state !== "current") throw new DatabaseNotCurrentError(report);
  const db = openLiveWriteDatabase(dbPath);
  let backup: ConversationDeletionBackup | undefined;
  let committed = false;
  try {
    withTransaction(db, () => {
      if (subject.kind === "journey") requireJourney(db, subject.journeyId);
      else requirePersona(db, subject.personaId);
      const conversation = exactConversation(db, conversationId);
      const owned =
        subject.kind === "journey"
          ? conversation.journey === subject.journeyId
          : conversation.journey === null &&
            heldPersona(
              typeof conversation.metadata === "string" ? conversation.metadata : null,
            ) === subject.personaId;
      if (!owned) throw new ConversationCallRejectedError("conversation_unavailable");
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
    return subject.kind === "journey"
      ? { conversationId, journeyId: subject.journeyId, backup }
      : { conversationId, personaId: subject.personaId, backup };
  } catch (error) {
    // Nothing was deleted: a backup of an unchanged home is only a large file. Once the
    // deletion has committed, the backup is the only way back, whatever fails after it.
    if (backup && !committed) removeBackup(backup.path);
    throw error;
  } finally {
    db.close();
  }
}
