// Delete a Journey with its records — for a host that shows what will go first.
//
// `deleteJourney` (CV24.DS8) takes only an empty leaf: `removeJourney` refuses a
// Journey with any associated record, so a Journey no longer needed has to be
// emptied by hand. Mirror Desktop's RS028 asked for one act instead, and its
// Navigator decided what each record does (2026-11-05/06). Those decisions are
// the four rules below, and the principle under them is transparency rather than
// refusal: the host shows everything that will change, and the act refuses only
// what it cannot do safely.
//
//   1. A record that is the Journey's own is deleted: its row, its journey path,
//      a `journey:<id>` scene orientation, its identity integrations,
//      conversations, memories, tasks, attachments, runtime sessions, explorer
//      and refinement stories, change requests and refinement cursor.
//   2. What belongs to a deleted conversation or memory goes with it: messages,
//      summary embeddings, provider calls, memory access log entries, and
//      consolidations. Discarding ONE conversation keeps its provider calls
//      (`conversationDeletion.ts`: "a provider call still happened"); deleting a
//      Journey takes them, because their prompts are the Journey's own words and
//      the person asked for the Journey to be gone. A consolidation goes for the
//      same reason, whatever its status: it is a proposal a model wrote from the
//      memories it cites (CR226). What an accepted one already wrote is not its
//      record. It stays where it outlives the Journey, in the identity or in
//      another Journey's memories, and the preview counts those apart. A merge
//      filed under the Journey is the Journey's own memory, and rule 1 takes it.
//   3. Another Journey's record that only points at something deleted is kept,
//      its link cleared. Memories are filed under the Journey they are about, not
//      the conversation they came from: in one long-lived home, 956 memories
//      came from a conversation of a different Journey. Deleting them with the
//      conversation would delete other Journeys' history.
//   4. An extension row that names the Journey -- in a column called exactly
//      `journey_id` or `journey` of an `ext_*` table -- is deleted, and the
//      preview names the extension that owns the table. The core does not know
//      what the row means; it does not need to, because the person sees it named
//      before confirming. A table without such a column is never searched.
//
//   5. The Journey's machinery goes with it: its generated routing descriptor
//      and its extension bindings (CR202). Neither is a record of the Journey,
//      and both are read by key alone, so one left behind would route, or put
//      an extension's context into, a later Journey created under the same
//      slug. The preview lists the bindings by extension and capability.
//   6. A live choice that names the Journey is cleared, and its row kept: the
//      default journey (the default persona stays), the operating mode's
//      journey (the mode stays), and an open session's own mode. A closed
//      session's mode is history and stays as it was written.
//
//   7. What goes leaves no words behind in the database (CR255). Every connection
//      overwrites what it frees. The memories' search index is built again in the
//      same transaction: a deleted memory is only marked in it, and its words would
//      stay in the index and in every copy made afterwards. And the log is flushed
//      into the file once the deletion is committed.
//
// `JOURNEY_INVENTORY` (`journeyInventory.ts`) holds every place a Journey is
// named, each with the decision above that covers it (CV9.DS11.US1) and the
// rename's (CV9.DS11.US2). Rules 5 and 6 live in
// `journeyMachinery.ts`, because `removeJourney` applies them to an empty leaf.
//
// One friction is kept: a Journey with child Journeys is refused, naming them,
// so the act never cascades silently through the tree.
//
// Two calls. `previewJourneyDeletion` reads, and answers every count with a
// digest. `deleteJourneyWithRecords` takes that digest back and refuses with
// `journey_changed` when the home no longer matches it, so the act deletes what
// the person was shown and nothing else.
//
// The digest covers the records, not how many there are (CR253). Until then one task
// in the place of another changed no count, and the old confirmation took it. And
// from a session filed under the Journey the confirmation never held, because the end
// of the turn that showed the preview had added a message. So each record is covered
// whole, but for what a turn writes: which conversations and sessions go is covered,
// and what they hold is not. A conversation that went on is still that conversation,
// and goes with what was said in it since; the receipt counts it.
//
// Under one immediate transaction it
// re-reads the preview, takes a backup with a name never reused
// (`backups/pre-journey-deletion-<id>-<UTC stamp>-<random>.db`, 0600) and
// verifies that the backup reads as the same preview, and only then deletes.
// The front door's fixed-name pre-write snapshot is replaced by the next write
// that takes one, a session's start among them, so it cannot be the undo for a
// deletion. The core never deletes the named backup.
//
// So the Journey is still in that backup afterwards, and in the archives made
// while it lived, wherever the home's `backups/` leads (CR227).
// `readJourneyDeletionCopies` says where that is. It is a read of its own, beside
// the preview and not in it: the digest covers what the deletion changes, and
// all of the preview is under it.

import { createHash, randomBytes } from "node:crypto";
import { chmodSync, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  archivesMadeSince,
  type BackupsLocation,
  backupsLocation,
} from "#backup/backupsLocation.ts";
import { deleteConversation } from "#conversation/conversationDeletion.ts";
import { DatabaseNotCurrentError } from "#conversation/hostCalls.ts";
import {
  type Database,
  openDatabaseReadOnly,
  prepareArchiveSnapshot,
  snapshotDatabaseTo,
  type WritableDatabase,
  withTransaction,
} from "#db/database.ts";
import { inspectMigrationState } from "#db/migrationReport.ts";
import { openLiveWriteDatabase } from "#frontDoor/liveBackup.ts";
import { JourneyCallRejectedError, type JourneyCallResult } from "#journey/journeyCalls.ts";
import { type ExtensionJourneyTable, extensionJourneyTables } from "#journey/journeyInventory.ts";
import {
  clearJourneyLiveChoices,
  deleteJourneyMachinery,
  journeyModeSessions,
} from "#journey/journeyMachinery.ts";
import { isConstraintError } from "#journey/journeyPlaces.ts";
import { buildJourneyTree, type JourneyTree, type JourneyTreeRow } from "#journey/journeyTree.ts";
import {
  DISCARDED_SESSION,
  GLOBAL_STICKY_DEFAULTS_SESSION_ID,
  upsertRuntimeSession,
} from "#mirror/runtimeSession.ts";
import { nowIso, pythonJsonDumps } from "#util/pyGenerators.ts";

/** Rule 1: the Journey's own records, deleted with it. */
export interface JourneyOwnRecords {
  journey_paths: number;
  scene_orientations: number;
  identity_integrations: number;
  conversations: number;
  memories: number;
  tasks: number;
  attachments: number;
  runtime_sessions: number;
  explorer_stories: number;
  refinement_stories: number;
  change_requests: number;
  refinement_cursors: number;
  /** Rule 5: the generated routing descriptor. */
  descriptors: number;
}

/** Rule 2: what belongs to the deleted conversations and memories, deleted with them. */
export interface JourneyOwnedContents {
  messages: number;
  conversation_embeddings: number;
  llm_calls: number;
  memory_access_log: number;
  /** The consolidations that cite a deleted memory, of any status and action (CR226). */
  consolidations: number;
}

/** Rule 3: other Journeys' rows that point at a deleted row, kept with the link cleared. */
export interface JourneyDetachedRecords {
  memories: number;
  runtime_sessions: number;
  identity_integrations: number;
  change_requests: number;
  refinement_cursors: number;
}

/** Rule 4: one extension table's rows that name the Journey. */
export interface JourneyExtensionRows {
  /** The installed extension whose `ext_<id>_` prefix the table carries, or null when none does. */
  extension: string | null;
  table: string;
  rows: number;
}

/** Rule 5: an extension capability bound to the Journey, deleted with it. */
export interface JourneyExtensionBinding {
  extension: string;
  capability: string;
}

/** Rule 6: the live choices that name the Journey, cleared with their rows kept. */
export interface JourneyClearedChoices {
  /** The default journey names it. The default persona stays. */
  default_journey: boolean;
  /** The operating mode's journey names it. The mode stays. */
  operating_mode: boolean;
  /** Open sessions, not the Journey's own, whose mode names it. */
  session_modes: number;
}

/** Rule 2: what a deleted row had already changed elsewhere, which stays (CR226). */
export interface JourneyLastingChanges {
  /**
   * Of `contents.consolidations`, the accepted ones whose text outlives the
   * Journey: in an identity layer, the shadow layer, or a merged memory that is
   * not the Journey's own.
   */
  consolidation_changes: number;
}

export interface JourneyDeletionPreview {
  journeyId: string;
  /** Child Journeys, by key. Any child refuses the deletion. */
  children: string[];
  records: JourneyOwnRecords;
  contents: JourneyOwnedContents;
  detached: JourneyDetachedRecords;
  /** Only tables with at least one row naming the Journey, ordered by table. */
  extensions: JourneyExtensionRows[];
  /** Ordered by extension, then capability. */
  bindings: JourneyExtensionBinding[];
  cleared: JourneyClearedChoices;
  kept: JourneyLastingChanges;
  /**
   * SHA-256 over the records themselves, and over the rest of what is above but
   * `contents`, whose consolidations it covers. The deletion refuses any other.
   */
  digest: string;
}

export interface JourneyDeletionBackup {
  path: string;
  sha256: string;
  sizeBytes: number;
}

/** Where the copies are that hold a deleted Journey (CR227). */
export interface JourneyDeletionCopies extends BackupsLocation {
  /**
   * The dated archives in that folder made since the Journey began. They hold it
   * until they age out. An older one cannot.
   */
  archives: number;
}

export interface JourneyDeletionReceipt extends JourneyCallResult {
  /** The preview the deletion acted on: the one the person confirmed. */
  deleted: JourneyDeletionPreview;
  backup: JourneyDeletionBackup;
  /** Read once the deletion was done, so an archive its own write made is counted. */
  copies: JourneyDeletionCopies;
}

function reject(
  reason: ConstructorParameters<typeof JourneyCallRejectedError>[0],
  populated?: string[],
): never {
  throw new JourneyCallRejectedError(reason, populated);
}

function text(value: unknown): string {
  if (typeof value !== "string" || value.length === 0) reject("invalid_request");
  return value;
}

function number(db: Database, sql: string, ...params: string[]): number {
  const value = db.prepare(sql).get(...params)?.n;
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  throw new Error("journey deletion count did not return a number");
}

function ids(db: Database, sql: string, journeyId: string): string[] {
  return db
    .prepare(sql)
    .all(journeyId)
    .map((row) => String(row.id));
}

/** The keys of the rows rule 2 and rule 3 follow from, as JSON arrays for `json_each`. */
interface DeletedKeys {
  conversations: string;
  memories: string;
  stories: string;
  changeRequests: string;
}

function deletedKeys(db: Database, journeyId: string): DeletedKeys {
  return {
    conversations: JSON.stringify(
      ids(db, "SELECT id FROM conversations WHERE journey = ?", journeyId),
    ),
    memories: JSON.stringify(ids(db, "SELECT id FROM memories WHERE journey = ?", journeyId)),
    stories: JSON.stringify(
      ids(db, "SELECT id FROM builder_refinement_stories WHERE journey = ?", journeyId),
    ),
    changeRequests: JSON.stringify(
      ids(db, "SELECT id FROM builder_change_requests WHERE journey = ?", journeyId),
    ),
  };
}

const IN = (param: string) => `IN (SELECT value FROM json_each(${param}))`;

/**
 * Does a consolidation cite a deleted memory? Its sources are a JSON array of
 * memory ids, which no foreign key sees (CR226). The one parameter is the
 * deleted memories' keys. The preview and the deletion both ask it here, so what
 * is counted is what goes.
 *
 * `json_each` raises on text that is not JSON, and one such row would fail every
 * Journey's preview. So a row whose sources cannot be read cites nothing.
 */
const CITES_A_DELETED_MEMORY = `CASE WHEN json_valid(source_memory_ids) THEN EXISTS (
  SELECT 1 FROM json_each(source_memory_ids) AS source WHERE source.value ${IN("?")}
) ELSE 0 END`;

/**
 * Did an accepted consolidation leave text the deletion does not take? An
 * identity update and a shadow observation wrote into the identity. A merge
 * filed its memory where its FIRST source is (`applyMerge`), so it outlives the
 * Journey, the one parameter, only when that source is not the Journey's. A
 * shadow candidate wrote no text. Asked only of rows `CITES_A_DELETED_MEMORY`
 * picks, and guarded as it is.
 */
const LEFT_A_CHANGE = `CASE
  WHEN status <> 'accepted' OR NOT json_valid(source_memory_ids) THEN 0
  WHEN action IN ('identity_update', 'shadow_observation') THEN 1
  WHEN action = 'merge' THEN EXISTS (
    SELECT 1 FROM memories
    WHERE id = json_extract(source_memory_ids, '$[0]') AND journey IS NOT ?
  )
  ELSE 0 END`;

/** One kind of the Journey's own records: which rows it is, and what of them is confirmed. */
interface OwnKind {
  table: string;
  /** Which rows are the Journey's. The one parameter is its slug. */
  where: string;
  /** The confirmation covers these columns alone: the rest is what a turn writes. */
  only?: readonly string[];
  /** It covers every column but these: what reading leaves, and what is computed from the text. */
  but?: readonly string[];
}

/** Rules 1 and 5, by the kinds the preview counts. */
const OWN_KINDS: Readonly<Record<keyof JourneyOwnRecords, OwnKind>> = {
  journey_paths: { table: "identity", where: "layer = 'journey_path' AND key = ?" },
  scene_orientations: {
    table: "identity",
    where: "layer = 'scene_orientation' AND key = 'journey:' || ?",
  },
  identity_integrations: {
    table: "identity_integrations",
    where: "layer = 'journey' AND key = ?",
  },
  conversations: { table: "conversations", where: "journey = ?", only: ["id"] },
  memories: {
    table: "memories",
    where: "journey = ?",
    but: ["last_accessed_at", "use_count", "embedding"],
  },
  tasks: { table: "tasks", where: "journey = ?" },
  attachments: { table: "attachments", where: "journey_id = ?", but: ["embedding"] },
  // The default journey's row is cleared (rule 6), not deleted.
  runtime_sessions: {
    table: "runtime_sessions",
    where: `journey = ? AND session_id <> '${GLOBAL_STICKY_DEFAULTS_SESSION_ID}'`,
    only: ["session_id"],
  },
  explorer_stories: { table: "exploratory_stories", where: "journey = ?" },
  refinement_stories: { table: "builder_refinement_stories", where: "journey = ?" },
  change_requests: { table: "builder_change_requests", where: "journey = ?" },
  refinement_cursors: { table: "builder_refinement_cursors", where: "journey = ?" },
  descriptors: { table: "identity_descriptors", where: "layer = 'journey' AND key = ?" },
};

/**
 * The rows `where` picks, each written out by SQLite as literals, in an order of
 * their own. One read is both the count a person is shown and what the
 * confirmation covers, so the two cannot disagree. `quote` writes any value, a
 * blob or an integer JavaScript cannot hold included.
 */
function written(
  db: Database,
  { table, where, only, but = [] }: OwnKind,
  ...params: string[]
): string[] {
  const quoted = `"${table.replaceAll('"', '""')}"`;
  const columns =
    only ??
    db
      .prepare(`PRAGMA table_info(${quoted})`)
      .all()
      .map((column) => String(column.name))
      .filter((name) => !but.includes(name));
  const row = columns.map((name) => `quote("${name.replaceAll('"', '""')}")`).join(" || ',' || ");
  return db
    .prepare(`SELECT ${row} AS row FROM ${quoted} WHERE ${where} ORDER BY 1`)
    .all(...params)
    .map((found) => String(found.row));
}

function extensionWhere(columns: readonly string[]): string {
  return columns.map((column) => `"${column}" = ?`).join(" OR ");
}

function journeyRow(db: Database, journeyId: string): { createdAt: string } | undefined {
  const row = db
    .prepare("SELECT created_at FROM identity WHERE layer = 'journey' AND key = ?")
    .get(journeyId);
  return row === undefined ? undefined : { createdAt: String(row.created_at) };
}

/** Read everything the deletion would change. Shared by the preview, the act and the backup check. */
function readPreview(db: Database, journeyId: string): JourneyDeletionPreview {
  if (!journeyRow(db, journeyId)) reject("unknown_journey");
  const keys = deletedKeys(db, journeyId);
  const j = journeyId;
  const children = db
    .prepare(
      `SELECT key FROM identity
       WHERE layer = 'journey'
         AND CASE WHEN json_valid(metadata) THEN json_extract(metadata, '$.parent_journey') END = ?
       ORDER BY key`,
    )
    .all(j)
    .map((child) => String(child.key));
  const own = Object.fromEntries(
    Object.entries(OWN_KINDS).map(([kind, rows]) => [kind, written(db, rows, j)]),
  ) as Record<keyof JourneyOwnRecords, string[]>;
  const records = Object.fromEntries(
    Object.entries(own).map(([kind, rows]) => [kind, rows.length]),
  ) as unknown as JourneyOwnRecords;
  const consolidations = written(
    db,
    { table: "consolidations", where: CITES_A_DELETED_MEMORY },
    keys.memories,
  );
  const contents: JourneyOwnedContents = {
    messages: number(
      db,
      `SELECT COUNT(*) AS n FROM messages WHERE conversation_id ${IN("?")}`,
      keys.conversations,
    ),
    conversation_embeddings: number(
      db,
      `SELECT COUNT(*) AS n FROM conversation_embeddings WHERE conversation_id ${IN("?")}`,
      keys.conversations,
    ),
    llm_calls: number(
      db,
      `SELECT COUNT(*) AS n FROM llm_calls WHERE conversation_id ${IN("?")}`,
      keys.conversations,
    ),
    memory_access_log: number(
      db,
      `SELECT COUNT(*) AS n FROM memory_access_log WHERE memory_id ${IN("?")}`,
      keys.memories,
    ),
    consolidations: consolidations.length,
  };
  const kept: JourneyLastingChanges = {
    consolidation_changes: number(
      db,
      `SELECT COUNT(*) AS n FROM consolidations WHERE ${CITES_A_DELETED_MEMORY} AND ${LEFT_A_CHANGE}`,
      keys.memories,
      j,
    ),
  };
  const detached: JourneyDetachedRecords = {
    memories: number(
      db,
      `SELECT COUNT(*) AS n FROM memories WHERE conversation_id ${IN("?")} AND journey IS NOT ?`,
      keys.conversations,
      j,
    ),
    runtime_sessions: number(
      db,
      `SELECT COUNT(*) AS n FROM runtime_sessions WHERE conversation_id ${IN("?")} AND journey IS NOT ?`,
      keys.conversations,
      j,
    ),
    identity_integrations: number(
      db,
      `SELECT COUNT(*) AS n FROM identity_integrations
       WHERE (conversation_id ${IN("?")} OR journal_id ${IN("?")})
         AND NOT (layer = 'journey' AND key = ?)`,
      keys.conversations,
      keys.memories,
      j,
    ),
    change_requests: number(
      db,
      `SELECT COUNT(*) AS n FROM builder_change_requests WHERE refinement_story_id ${IN("?")} AND journey IS NOT ?`,
      keys.stories,
      j,
    ),
    refinement_cursors: number(
      db,
      `SELECT COUNT(*) AS n FROM builder_refinement_cursors
       WHERE (active_refinement_story_id ${IN("?")} OR active_change_request_id ${IN("?")})
         AND journey IS NOT ?`,
      keys.stories,
      keys.changeRequests,
      j,
    ),
  };
  // Whole rows, and not their keys: SQLite gives a new row the key of the last one
  // deleted, so a row in the place of another would read as the same.
  const extensionRows = extensionJourneyTables(db)
    .map(({ table, columns, extension }) => ({
      extension,
      table,
      rows: written(db, { table, where: extensionWhere(columns) }, ...columns.map(() => j)),
    }))
    .filter(({ rows }) => rows.length > 0);
  const extensions = extensionRows.map((entry) => ({ ...entry, rows: entry.rows.length }));
  const bindings: JourneyExtensionBinding[] = db
    .prepare(
      `SELECT extension_id, capability_id FROM _ext_bindings
       WHERE target_kind = 'journey' AND target_id = ?
       ORDER BY extension_id, capability_id`,
    )
    .all(j)
    .map((binding) => ({
      extension: String(binding.extension_id),
      capability: String(binding.capability_id),
    }));
  const modes = journeyModeSessions(db, j);
  const cleared: JourneyClearedChoices = {
    default_journey:
      number(
        db,
        "SELECT COUNT(*) AS n FROM runtime_sessions WHERE session_id = ? AND journey = ?",
        GLOBAL_STICKY_DEFAULTS_SESSION_ID,
        j,
      ) > 0,
    operating_mode: modes.some((session) => session.global),
    session_modes: modes.filter((session) => !session.global).length,
  };
  const body = {
    journeyId,
    journey: written(db, { table: "identity", where: "layer = 'journey' AND key = ?" }, j),
    children,
    own,
    consolidations,
    extensionRows,
    detached,
    bindings,
    cleared,
    kept,
  };
  const digest = createHash("sha256").update(JSON.stringify(body)).digest("hex");
  return {
    journeyId,
    children,
    records,
    contents,
    detached,
    extensions,
    bindings,
    cleared,
    kept,
    digest,
  };
}

function readTree(db: Database): JourneyTree {
  return buildJourneyTree(
    db
      .prepare(
        "SELECT key, content, updated_at, metadata FROM identity WHERE layer = 'journey' ORDER BY key",
      )
      .all() as unknown as JourneyTreeRow[],
  );
}

function requireCurrent(dbPath: string): void {
  const report = inspectMigrationState(dbPath);
  if (report.state !== "current") throw new DatabaseNotCurrentError(report);
}

/** What deleting `journeyId` would change, without changing anything. */
export function previewJourneyDeletion(
  dbPath: string,
  request: { journeyId: string },
): JourneyDeletionPreview {
  const journeyId = text(request?.journeyId);
  requireCurrent(dbPath);
  const db = openDatabaseReadOnly(dbPath);
  try {
    return readPreview(db, journeyId);
  } finally {
    db.close();
  }
}

/** The copies of a Journey that began at `createdAt`, a row's own text. Never throws. */
function copiesSince(dbPath: string, createdAt: string): JourneyDeletionCopies {
  const location = backupsLocation(dbPath);
  const began = Date.parse(createdAt);
  // A moment that cannot be read leaves no archive out.
  const since = Number.isNaN(began) ? Number.NEGATIVE_INFINITY : began;
  return { ...location, archives: archivesMadeSince(location.folder, since).length };
}

/**
 * Where a deletion of `journeyId` would leave copies that hold it: the folder its
 * backup goes to, and the archives already there. For a host to say beside the
 * preview. It is no part of what the deletion changes, so no digest covers it.
 */
export function readJourneyDeletionCopies(
  dbPath: string,
  request: { journeyId: string },
): JourneyDeletionCopies {
  const journeyId = text(request?.journeyId);
  requireCurrent(dbPath);
  const db = openDatabaseReadOnly(dbPath);
  try {
    const row = journeyRow(db, journeyId);
    if (!row) reject("unknown_journey");
    return copiesSince(dbPath, row.createdAt);
  } finally {
    db.close();
  }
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
 * Take the named backup and verify that it reads as `expected`: the home the
 * person was shown. Runs while the caller holds the write lock and has written
 * nothing, so the snapshot is the state the deletion is about to change; only a
 * defective snapshot can read differently. Exported so that check has a test.
 */
export function verifiedJourneyDeletionBackup(
  dbPath: string,
  expected: JourneyDeletionPreview,
): JourneyDeletionBackup {
  const dir = join(dirname(dbPath), "backups");
  const path = join(
    dir,
    `pre-journey-deletion-${expected.journeyId}-${stamp(new Date())}-${randomBytes(6).toString("hex")}.db`,
  );
  const fail = (): never => {
    removeBackup(path);
    return reject("backup_failed");
  };
  try {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    snapshotDatabaseTo(dbPath, path);
    chmodSync(path, 0o600);
  } catch {
    return fail();
  }
  if (!prepareArchiveSnapshot(path).ok) return fail();
  let image: JourneyDeletionPreview | undefined;
  const db = openDatabaseReadOnly(path);
  try {
    image = readPreview(db, expected.journeyId);
  } catch {
    image = undefined;
  } finally {
    db.close();
  }
  // The read-only open leaves empty sidecars beside a WAL file; this file is
  // private to this call, so they are removed to leave one file.
  rmSync(`${path}-wal`, { force: true });
  rmSync(`${path}-shm`, { force: true });
  // The whole preview, counts included, and not its digest alone: the caller holds the
  // write lock, so nothing went on, and a snapshot that holds less is defective.
  if (JSON.stringify(image) !== JSON.stringify(expected)) return fail();
  return {
    path,
    sha256: createHash("sha256").update(readFileSync(path)).digest("hex"),
    sizeBytes: statSync(path).size,
  };
}

/**
 * The Journey's open sessions with a conversation: each outlives it. A session like
 * this is often the one that asked for the deletion, and the reply that says it was
 * done is still being written.
 */
function sessionsThatGoOn(
  db: Database,
  journeyId: string,
): { sessionId: string; interface: string | null }[] {
  return db
    .prepare(
      `SELECT session_id, interface FROM runtime_sessions
       WHERE journey = ? AND active = 1 AND conversation_id IS NOT NULL ORDER BY session_id`,
    )
    .all(journeyId)
    .map((row) => ({
      sessionId: String(row.session_id),
      interface: typeof row.interface === "string" ? row.interface : null,
    }));
}

/** Rules 1 to 6, in an order every foreign key accepts. The caller holds the transaction. */
function deleteRecords(db: WritableDatabase, preview: JourneyDeletionPreview): void {
  const j = preview.journeyId;
  const keys = deletedKeys(db, j);
  const run = (sql: string, ...params: string[]) => db.prepare(sql).run(...params);

  // Rule 2 before rule 1, for what the rows to delete still hold.
  run(`DELETE FROM llm_calls WHERE conversation_id ${IN("?")}`, keys.conversations);
  run(`DELETE FROM memory_access_log WHERE memory_id ${IN("?")}`, keys.memories);
  run(`DELETE FROM consolidations WHERE ${CITES_A_DELETED_MEMORY}`, keys.memories);
  run("DELETE FROM identity_integrations WHERE layer = 'journey' AND key = ?", j);
  // Rule 3: an integration of another Journey keeps its place in the identity.
  run(
    `UPDATE identity_integrations SET journal_id = NULL WHERE journal_id ${IN("?")}`,
    keys.memories,
  );
  // Rule 6, before the Journey's sessions go: the default journey's row is one of them by its
  // `journey` column, and deleting it would take the default persona.
  clearJourneyLiveChoices(db, j);
  const goingOn = sessionsThatGoOn(db, j);
  run("DELETE FROM runtime_sessions WHERE journey = ?", j);
  // Its row is gone with what it held, and an empty one says so, as `discard-current`
  // leaves one (CR253). Without it the Stop hook would call the next reply a lost one,
  // and `runtime diagnose` would report a failing hook.
  for (const session of goingOn) {
    upsertRuntimeSession(
      db,
      session.sessionId,
      {
        interface: session.interface,
        active: false,
        metadata: pythonJsonDumps(DISCARDED_SESSION),
      },
      nowIso(),
    );
  }
  run("DELETE FROM memories WHERE journey = ?", j);
  // Messages and embeddings go; what still points at the conversation is another Journey's, unlinked.
  for (const conversationId of JSON.parse(keys.conversations) as string[]) {
    deleteConversation(db, conversationId);
  }

  run("DELETE FROM builder_refinement_cursors WHERE journey = ?", j);
  run(
    `UPDATE builder_refinement_cursors SET active_refinement_story_id = NULL WHERE active_refinement_story_id ${IN("?")}`,
    keys.stories,
  );
  run(
    `UPDATE builder_refinement_cursors SET active_change_request_id = NULL WHERE active_change_request_id ${IN("?")}`,
    keys.changeRequests,
  );
  run("DELETE FROM builder_change_requests WHERE journey = ?", j);
  run(
    `UPDATE builder_change_requests SET refinement_story_id = NULL WHERE refinement_story_id ${IN("?")}`,
    keys.stories,
  );
  run("DELETE FROM builder_refinement_stories WHERE journey = ?", j);
  run("DELETE FROM exploratory_stories WHERE journey = ?", j);
  run("DELETE FROM tasks WHERE journey = ?", j);
  run("DELETE FROM attachments WHERE journey_id = ?", j);

  run("DELETE FROM identity WHERE layer = 'journey_path' AND key = ?", j);
  run("DELETE FROM identity WHERE layer = 'scene_orientation' AND key = 'journey:' || ?", j);
  run("DELETE FROM identity WHERE layer = 'journey' AND key = ?", j);

  // Rule 5.
  deleteJourneyMachinery(db, j);

  // Rule 4. A table whose rows another's still hold waits for the next pass: both may be
  // going, and only their names decide which comes first (CR257). When a whole pass
  // frees nothing, what holds them stays, and is the extension's to release.
  let waiting = extensionJourneyTables(db);
  while (waiting.length > 0) {
    const held = waiting.filter((entry) => !deleteExtensionRows(db, entry, j));
    if (held.length === waiting.length) {
      reject(
        "extension_rows_held",
        held.map(({ table }) => table),
      );
    }
    waiting = held;
  }
}

/**
 * Delete one extension table's rows that name the Journey. False when a foreign key
 * still holds one. Any other way the extension refuses is `extension_rows_refused`, as
 * for a rename: a trigger that raises, and one that ignores the delete and says
 * nothing, whose row would wait for a later Journey of the same name.
 */
function deleteExtensionRows(
  db: WritableDatabase,
  { table, columns }: ExtensionJourneyTable,
  journeyId: string,
): boolean {
  const quoted = `"${table.replaceAll('"', '""')}"`;
  const where = extensionWhere(columns);
  const slug = columns.map(() => journeyId);
  try {
    db.prepare(`DELETE FROM ${quoted} WHERE ${where}`).run(...slug);
  } catch (error) {
    if (!isConstraintError(error)) throw error;
    if (error instanceof Error && /FOREIGN KEY constraint failed/.test(error.message)) return false;
    reject("extension_rows_refused", [table]);
  }
  const left = number(db, `SELECT COUNT(*) AS n FROM ${quoted} WHERE ${where}`, ...slug);
  if (left > 0) reject("extension_rows_refused", [table]);
  return true;
}

/** Rule 7: the search index, built again from the memories that stay. */
function forgetTheirWords(db: WritableDatabase): void {
  db.prepare("INSERT INTO memories_fts(memories_fts) VALUES('rebuild')").run();
}

/** How long the flush waits for a window that is in the middle of a read. */
const FLUSH_WAIT_MS = 500;

/**
 * Rule 7: put what was committed into the database file and empty its log. With
 * another window open SQLite would do it later, and a small deletion would stay in
 * the log until then, over a file that still holds what went. A window that is
 * reading right now keeps the log, and the next flush does this. The deletion is
 * done, so nothing here may fail it.
 */
function flushTheLog(db: WritableDatabase): void {
  try {
    db.exec(`PRAGMA busy_timeout=${FLUSH_WAIT_MS}`);
    db.prepare("PRAGMA wal_checkpoint(TRUNCATE)").get();
  } catch {}
}

/** Delete `journeyId` and its records, as `previewJourneyDeletion` showed them, behind a named backup. */
export function deleteJourneyWithRecords(
  dbPath: string,
  request: { journeyId: string; expectedDigest: string },
): JourneyDeletionReceipt {
  const journeyId = text(request?.journeyId);
  const expectedDigest = text(request?.expectedDigest);
  requireCurrent(dbPath);
  const db = openLiveWriteDatabase(dbPath);
  let backup: JourneyDeletionBackup | undefined;
  let began = "";
  let committed = false;
  try {
    const deleted = withTransaction(db, () => {
      const preview = readPreview(db, journeyId);
      began = journeyRow(db, journeyId)?.createdAt ?? "";
      if (preview.digest !== expectedDigest) reject("journey_changed");
      if (preview.children.length > 0) reject("journey_has_children", preview.children);
      backup = verifiedJourneyDeletionBackup(dbPath, preview);
      deleteRecords(db, preview);
      forgetTheirWords(db);
      return preview;
    });
    committed = true;
    if (!backup) throw new Error("journey deletion committed without a backup");
    const receipt = {
      journeyId,
      tree: readTree(db),
      deleted,
      backup,
      copies: copiesSince(dbPath, began),
    };
    flushTheLog(db);
    return receipt;
  } catch (error) {
    // Nothing was deleted: a backup of an unchanged home is only a large file. Once the
    // deletion has committed, the backup is the only way back, whatever fails after it.
    if (backup && !committed) removeBackup(backup.path);
    throw error;
  } finally {
    db.close();
  }
}
