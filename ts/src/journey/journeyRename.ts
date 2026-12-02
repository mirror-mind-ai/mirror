// Rename a Journey: its slug changes, and every place that names it follows, in
// one transaction (CV9.DS11.US2).
//
// A slug is a natural key, copied with no foreign key into a dozen tables, into
// JSON columns, and into session ids. `JOURNEY_INVENTORY` (`journeyInventory.ts`)
// lists every place, each with the rename's decision: it follows, or it is kept
// as it was written. Below, each place that follows has one registered
// statement, with the count that finds what it holds, and a test holds that the
// registered places are exactly the inventory's. One count serves three uses: the
// preview, the refusal of a new slug that is in use, and the check before the
// commit.
//
// What the story's plan decided, and what this module holds:
//
//   - A rename changes the slug and nothing else: the name, the description, the
//     project folder and the place in the tree stay.
//   - It never merges. A new slug that any place that follows already holds is
//     refused, naming what holds it. History counts, a closed session's mode
//     included, because folding another Journey's history into this one could
//     not be undone. Words do not count, and nor does any value outside the
//     inventory's places.
//   - Every reference follows, and words stay: messages, titles, summaries,
//     themes, logs, and an explorer story's words keep the old slug. So does a
//     pending Plan preauthorization, whose fingerprint hashes the slug: it is
//     refused afterwards as `journey_changed`.
//   - The Journey's row and each child's row move their `updated_at`, the
//     child's because its parent changed. No other timestamp moves.
//   - Before the commit, every place is counted again. If one still holds the
//     old slug, or holds the new one a different number of times than it held
//     the old, the transaction rolls back and the rename refuses.
//
// Two calls, as the deletion has. `previewJourneyRename` reads, and answers what
// would follow, or the refusal. `renameJourney` asks the same first, so a refusal
// a read can see writes nothing at all, then renames behind the front door's
// snapshot, in one immediate transaction, and answers the tree.

import { cursorSessionId } from "#builder/deliveryCursor.ts";
import { adoptionSessionId } from "#builder/methodAdoption.ts";
import { DatabaseNotCurrentError } from "#conversation/hostCalls.ts";
import { readJourneyTree } from "#conversation/hostReads.ts";
import {
  type Database,
  openDatabaseReadOnly,
  type WritableDatabase,
  withTransaction,
} from "#db/database.ts";
import { inspectMigrationState } from "#db/migrationReport.ts";
import { EXPLORER_STORY_SESSION_PREFIX } from "#explorer/story.ts";
import { openLiveWriteDatabase } from "#frontDoor/liveBackup.ts";
import { journeyExists } from "#identity/identityRead.ts";
import { updateIdentityMetadata } from "#identity/identityStore.ts";
import {
  isJourneySlug,
  JourneyCallRejectedError,
  type JourneyCallResult,
  metadataOf,
} from "#journey/journeyCalls.ts";
import type {
  JourneyExtensionBinding,
  JourneyExtensionRows,
  JourneyOwnRecords,
} from "#journey/journeyDeletion.ts";
import { extensionJourneyTables } from "#journey/journeyInventory.ts";
import { setModeJourney } from "#journey/journeyMachinery.ts";
import { buildJourneyTree, type JourneyTreeRow } from "#journey/journeyTree.ts";
import {
  GLOBAL_OPERATING_MODE_SESSION_ID,
  GLOBAL_STICKY_DEFAULTS_SESSION_ID,
} from "#mirror/runtimeSession.ts";
import { OPERATING_MODE_METADATA_KEY } from "#mode/operatingMode.ts";
import { nowIso, pythonJsonDumps, pythonJsonDumpsEnsureAscii } from "#util/pyGenerators.ts";

/** One place that follows a rename: what it holds, and the statement that moves it. */
export interface RenameStatement {
  /** The id of the inventory place it serves, or `<table>.<column>` for an extension table. */
  readonly place: string;
  /** How many rows at the place name `slug`. */
  readonly count: (db: Database, slug: string) => number;
  /** Move what names `from` at the place to `to`; `now` is a moved row's own `updated_at`. */
  readonly move: (db: WritableDatabase, from: string, to: string, now: string) => void;
}

function reject(
  reason: ConstructorParameters<typeof JourneyCallRejectedError>[0],
  populated?: string[],
): never {
  throw new JourneyCallRejectedError(reason, populated);
}

function counted(db: Database, sql: string, ...params: string[]): number {
  const value = db.prepare(sql).get(...params)?.n;
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  throw new Error("journey rename count did not return a number");
}

/** A column that holds the key, in the rows `filter` picks. */
function inColumn(place: string, table: string, column: string, filter = ""): RenameStatement {
  const where = `"${column}" = ?${filter}`;
  return {
    place,
    count: (db, slug) => counted(db, `SELECT COUNT(*) AS n FROM ${table} WHERE ${where}`, slug),
    move: (db, from, to) => {
      db.prepare(`UPDATE ${table} SET "${column}" = ? WHERE ${where}`).run(to, from);
    },
  };
}

/** A key column, in the rows whose kind column says the key is a Journey's; `prefix` comes before the slug. */
function inPair(
  place: string,
  table: string,
  kindColumn: string,
  kind: string,
  keyColumn: string,
  prefix = "",
): RenameStatement {
  const where = `${kindColumn} = '${kind}' AND ${keyColumn} = ?`;
  return {
    place,
    count: (db, slug) =>
      counted(db, `SELECT COUNT(*) AS n FROM ${table} WHERE ${where}`, `${prefix}${slug}`),
    move: (db, from, to) => {
      db.prepare(`UPDATE ${table} SET ${keyColumn} = ? WHERE ${where}`).run(
        `${prefix}${to}`,
        `${prefix}${from}`,
      );
    },
  };
}

const PARENT_IN_METADATA =
  "CASE WHEN json_valid(metadata) THEN json_extract(metadata, '$.parent_journey') END";
const GLOBAL_MODE_JOURNEY =
  "CASE WHEN json_valid(metadata) THEN json_extract(metadata, '$.active_journey') END";
const SESSION_MODE_JOURNEY = `CASE WHEN json_valid(metadata) THEN json_extract(metadata, '$.${OPERATING_MODE_METADATA_KEY}.active_journey') END`;
const STICKY = GLOBAL_STICKY_DEFAULTS_SESSION_ID;
const MODE = GLOBAL_OPERATING_MODE_SESSION_ID;

/**
 * `value`, encoded as `raw` was: compact, as Mirror Desktop's calls write a
 * Journey's metadata, or with Python's separators, its ASCII escapes or not, as a
 * row written before them was. A rename changes the slug, not the bytes around
 * it. A format none of these reproduces is written compact.
 */
function encodedLike(raw: unknown, value: Record<string, unknown>): string {
  if (typeof raw === "string") {
    const stored = metadataOf(raw);
    const writer = [JSON.stringify, pythonJsonDumps, pythonJsonDumpsEnsureAscii].find(
      (encode) => encode(stored) === raw,
    );
    if (writer) return writer(value);
  }
  return JSON.stringify(value);
}

/** The pseudo-sessions whose ids carry a Journey's slug. */
function sessionIdsOf(slug: string): string[] {
  return [
    cursorSessionId(slug),
    adoptionSessionId(slug),
    `${EXPLORER_STORY_SESSION_PREFIX}${slug}`,
  ];
}

/** Mode rows that name the Journey, rewritten by the mode's own writer, their `updated_at` left. */
function inModes(place: string, where: string, global: boolean): RenameStatement {
  return {
    place,
    count: (db, slug) =>
      counted(db, `SELECT COUNT(*) AS n FROM runtime_sessions WHERE ${where}`, slug),
    move: (db, from, to) => {
      const rows = db.prepare(`SELECT session_id FROM runtime_sessions WHERE ${where}`).all(from);
      for (const row of rows) setModeJourney(db, String(row.session_id), global, to, null);
    },
  };
}

/** Every place of the inventory that follows a rename, each with its one statement. */
export const RENAME_STATEMENTS: readonly RenameStatement[] = [
  // The Journey's own row: its key, and its `updated_at`.
  {
    place: "journey",
    count: (db, slug) =>
      counted(db, "SELECT COUNT(*) AS n FROM identity WHERE layer = 'journey' AND key = ?", slug),
    move: (db, from, to, now) => {
      db.prepare(
        "UPDATE identity SET key = ?, updated_at = ? WHERE layer = 'journey' AND key = ?",
      ).run(to, now, from);
    },
  },
  inPair("journey_paths", "identity", "layer", "journey_path", "key"),
  inPair("scene_orientations", "identity", "layer", "scene_orientation", "key", "journey:"),
  // Each child's parent: its metadata, in the format it was written in, through the
  // writer `move` uses, which moves the child's `updated_at`; and the projection column.
  {
    place: "children",
    count: (db, slug) =>
      counted(
        db,
        `SELECT COUNT(*) AS n FROM identity WHERE layer = 'journey' AND ${PARENT_IN_METADATA} = ?`,
        slug,
      ),
    move: (db, from, to, now) => {
      const rows = db
        .prepare(
          `SELECT key, metadata FROM identity WHERE layer = 'journey' AND ${PARENT_IN_METADATA} = ?`,
        )
        .all(from);
      for (const row of rows) {
        const metadata = metadataOf(row.metadata);
        metadata.parent_journey = to;
        updateIdentityMetadata(
          db,
          "journey",
          String(row.key),
          encodedLike(row.metadata, metadata),
          now,
        );
      }
    },
  },
  inColumn("children_column", "identity", "parent_journey", " AND layer = 'journey'"),
  inPair("identity_integrations", "identity_integrations", "layer", "journey", "key"),
  inPair("descriptors", "identity_descriptors", "layer", "journey", "key"),
  inPair("bindings", "_ext_bindings", "target_kind", "journey", "target_id"),
  inColumn("conversations", "conversations", "journey"),
  inColumn("memories", "memories", "journey"),
  inColumn("tasks", "tasks", "journey"),
  inColumn("attachments", "attachments", "journey_id"),
  inColumn("explorer_stories", "exploratory_stories", "journey"),
  inColumn("refinement_stories", "builder_refinement_stories", "journey"),
  inColumn("change_requests", "builder_change_requests", "journey"),
  inColumn("refinement_cursors", "builder_refinement_cursors", "journey"),
  inColumn("runtime_sessions", "runtime_sessions", "journey", ` AND session_id <> '${STICKY}'`),
  inColumn("default_journey", "runtime_sessions", "journey", ` AND session_id = '${STICKY}'`),
  {
    place: "session_ids",
    count: (db, slug) =>
      counted(
        db,
        "SELECT COUNT(*) AS n FROM runtime_sessions WHERE session_id IN (?, ?, ?)",
        ...sessionIdsOf(slug),
      ),
    move: (db, from, to) => {
      const olds = sessionIdsOf(from);
      const news = sessionIdsOf(to);
      olds.forEach((old, index) => {
        db.prepare("UPDATE runtime_sessions SET session_id = ? WHERE session_id = ?").run(
          news[index] as string,
          old,
        );
      });
    },
  },
  inModes("operating_mode", `session_id = '${MODE}' AND ${GLOBAL_MODE_JOURNEY} = ?`, true),
  inModes(
    "open_session_modes",
    `session_id <> '${MODE}' AND active = 1 AND ${SESSION_MODE_JOURNEY} = ?`,
    false,
  ),
  inModes(
    "closed_session_modes",
    `session_id <> '${MODE}' AND COALESCE(active, 0) <> 1 AND ${SESSION_MODE_JOURNEY} = ?`,
    false,
  ),
];

/** SQLite's constraint family: a foreign key, a check, a uniqueness, or a trigger's RAISE. */
function isConstraintError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const code = (error as { errcode?: unknown }).errcode;
  return (
    (typeof code === "number" && (code & 0xff) === 19) || /constraint failed/i.test(error.message)
  );
}

/** Each `ext_*` column that names Journeys, as a place: the extension rule's places in this home. */
function extensionStatements(db: Database): RenameStatement[] {
  return extensionJourneyTables(db).flatMap(({ table, columns }) =>
    columns.map((name): RenameStatement => {
      const quoted = `"${table.replaceAll('"', '""')}"`;
      return {
        place: `${table}.${name}`,
        count: (d, slug) =>
          counted(d, `SELECT COUNT(*) AS n FROM ${quoted} WHERE "${name}" = ?`, slug),
        move: (d, from, to) => {
          try {
            d.prepare(`UPDATE ${quoted} SET "${name}" = ? WHERE "${name}" = ?`).run(to, from);
          } catch (error) {
            // The extension's own constraint refused it; the core's statement is plain.
            if (isConstraintError(error)) reject("extension_rows_refused", [table]);
            throw error;
          }
        },
      };
    }),
  );
}

/** Rows naming `slug` at every place that follows, by place: the inventory's, then the extensions'. */
export function placeCounts(db: Database, slug: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const statement of [...RENAME_STATEMENTS, ...extensionStatements(db)]) {
    counts[statement.place] = statement.count(db, slug);
  }
  return counts;
}

/** The modes that name the Journey: each follows it. */
export interface JourneyRenameModes {
  /** The default journey names it; the default persona stays. */
  default_journey: boolean;
  /** The operating mode's journey names it. */
  operating_mode: boolean;
  /** Open sessions whose own mode names it. */
  open_sessions: number;
  /** Closed sessions whose mode names it: history, which follows the same Journey. */
  closed_sessions: number;
}

/** What a rename would move, by the kinds a deletion's preview counts. */
export interface JourneyRenamePreview {
  journeyId: string;
  newJourneyId: string;
  /** The new slug is the one it has, and nothing would change. */
  unchanged: boolean;
  /** Child Journeys, by key: each one's parent follows. */
  children: string[];
  /** The Journey's own records, each following it. */
  records: JourneyOwnRecords;
  /** Rows of extension tables, in a column named journey_id or journey, by table. */
  extensions: JourneyExtensionRows[];
  /** The extension capabilities bound to it, ordered by extension, then capability. */
  bindings: JourneyExtensionBinding[];
  modes: JourneyRenameModes;
  /** A pending Plan preauthorization names the Journey and hashes it: it stops applying. */
  pending_preauthorization: boolean;
}

export interface JourneyRenameReceipt extends JourneyCallResult {
  /** What was moved, as `previewJourneyRename` showed it. */
  renamed: JourneyRenamePreview;
}

function text(value: unknown): string {
  if (typeof value !== "string" || value.length === 0) reject("invalid_request");
  return value;
}

function requireCurrent(dbPath: string): void {
  const report = inspectMigrationState(dbPath);
  if (report.state !== "current") throw new DatabaseNotCurrentError(report);
}

function childrenOf(db: Database, slug: string): string[] {
  return db
    .prepare(
      `SELECT key FROM identity WHERE layer = 'journey' AND ${PARENT_IN_METADATA} = ? ORDER BY key`,
    )
    .all(slug)
    .map((row) => String(row.key));
}

function extensionRows(db: Database, slug: string): JourneyExtensionRows[] {
  return extensionJourneyTables(db)
    .map(({ table, columns, extension }) => ({
      extension,
      table,
      rows: counted(
        db,
        `SELECT COUNT(*) AS n FROM "${table.replaceAll('"', '""')}" WHERE ${columns
          .map((name) => `"${name}" = ?`)
          .join(" OR ")}`,
        ...columns.map(() => slug),
      ),
    }))
    .filter((entry) => entry.rows > 0);
}

function bindingsOf(db: Database, slug: string): JourneyExtensionBinding[] {
  return db
    .prepare(
      `SELECT extension_id, capability_id FROM _ext_bindings
       WHERE target_kind = 'journey' AND target_id = ?
       ORDER BY extension_id, capability_id`,
    )
    .all(slug)
    .map((row) => ({ extension: String(row.extension_id), capability: String(row.capability_id) }));
}

function pendingPreauthorization(db: Database, slug: string): boolean {
  return (
    counted(
      db,
      `SELECT COUNT(*) AS n FROM runtime_sessions
       WHERE session_id = ?
         AND CASE WHEN json_valid(metadata) THEN json_extract(metadata, '$.plan_preauthorization.journey') END = ?
         AND CASE WHEN json_valid(metadata) THEN json_extract(metadata, '$.plan_preauthorization.status') END = 'pending'`,
      cursorSessionId(slug),
      slug,
    ) > 0
  );
}

/**
 * The preview, and the counts it was made from. Refuses an unknown Journey, a new
 * slug outside the grammar, and a new slug that any place that follows holds.
 */
function readRenamePreview(
  db: Database,
  journeyId: string,
  newJourneyId: string,
): { preview: JourneyRenamePreview; counts: Record<string, number> } {
  if (!journeyExists(db, journeyId)) reject("unknown_journey");
  const unchanged = newJourneyId === journeyId;
  if (!unchanged) {
    if (!isJourneySlug(newJourneyId)) reject("invalid_or_duplicate_slug");
    const held = Object.entries(placeCounts(db, newJourneyId)).filter(([, rows]) => rows > 0);
    if (held.length > 0) {
      reject(
        "journey_slug_in_use",
        held.map(([place, rows]) => `${place}=${rows}`),
      );
    }
  }
  const counts = placeCounts(db, journeyId);
  const of = (place: string) => counts[place] ?? 0;
  const preview: JourneyRenamePreview = {
    journeyId,
    newJourneyId,
    unchanged,
    children: childrenOf(db, journeyId),
    records: {
      journey_paths: of("journey_paths"),
      scene_orientations: of("scene_orientations"),
      identity_integrations: of("identity_integrations"),
      conversations: of("conversations"),
      memories: of("memories"),
      tasks: of("tasks"),
      attachments: of("attachments"),
      runtime_sessions: of("runtime_sessions"),
      explorer_stories: of("explorer_stories"),
      refinement_stories: of("refinement_stories"),
      change_requests: of("change_requests"),
      refinement_cursors: of("refinement_cursors"),
      descriptors: of("descriptors"),
    },
    extensions: extensionRows(db, journeyId),
    bindings: bindingsOf(db, journeyId),
    modes: {
      default_journey: of("default_journey") > 0,
      operating_mode: of("operating_mode") > 0,
      open_sessions: of("open_session_modes"),
      closed_sessions: of("closed_session_modes"),
    },
    pending_preauthorization: pendingPreauthorization(db, journeyId),
  };
  return { preview, counts };
}

/** What renaming `journeyId` to `newJourneyId` would move, without changing anything. */
export function previewJourneyRename(
  dbPath: string,
  request: { journeyId: string; newJourneyId: string },
): JourneyRenamePreview {
  const journeyId = text(request?.journeyId);
  const newJourneyId = text(request?.newJourneyId);
  requireCurrent(dbPath);
  const db = openDatabaseReadOnly(dbPath);
  try {
    return readRenamePreview(db, journeyId, newJourneyId).preview;
  } finally {
    db.close();
  }
}

function readTree(db: Database) {
  return buildJourneyTree(
    db
      .prepare(
        "SELECT key, content, updated_at, metadata FROM identity WHERE layer = 'journey' ORDER BY key",
      )
      .all() as unknown as JourneyTreeRow[],
  );
}

/**
 * Rename `journeyId` to `newJourneyId`, every place that follows with it, in one
 * transaction. A new slug that is the old one changes nothing and writes nothing.
 */
export function renameJourney(
  dbPath: string,
  request: { journeyId: string; newJourneyId: string },
): JourneyRenameReceipt {
  // Asked first on a read: a refusal it can see writes nothing, not even the snapshot.
  const shown = previewJourneyRename(dbPath, request);
  if (shown.unchanged) {
    return { journeyId: shown.journeyId, tree: readJourneyTree(dbPath), renamed: shown };
  }
  const db = openLiveWriteDatabase(dbPath);
  try {
    const renamed = withTransaction(db, () => {
      const { preview, counts: before } = readRenamePreview(
        db,
        shown.journeyId,
        shown.newJourneyId,
      );
      const statements = [...RENAME_STATEMENTS, ...extensionStatements(db)];
      const now = nowIso();
      for (const statement of statements) {
        statement.move(db, preview.journeyId, preview.newJourneyId, now);
      }
      // The check before the commit: nothing left behind, and nothing gained or lost.
      const left = placeCounts(db, preview.journeyId);
      const moved = placeCounts(db, preview.newJourneyId);
      const off = Object.keys(before).filter(
        (place) => left[place] !== 0 || moved[place] !== before[place],
      );
      if (off.length > 0) reject("rename_incomplete", off);
      return preview;
    });
    return { journeyId: renamed.newJourneyId, tree: readTree(db), renamed };
  } finally {
    db.close();
  }
}
