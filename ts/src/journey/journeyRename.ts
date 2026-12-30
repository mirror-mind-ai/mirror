// Rename a Journey: its slug changes, and every place that names it follows, in
// one transaction (CV9.DS11.US2).
//
// A slug is a natural key, copied with no foreign key into a dozen tables, into
// JSON columns, and into session ids. `JOURNEY_INVENTORY` (`journeyInventory.ts`)
// lists every place, each with the rename's decision: it follows, or it is kept
// as it was written. Each place that follows has one registered statement, with the
// count that finds what it holds (`journeyPlaces.ts`). One count serves three uses:
// the preview, the refusal of a new slug that is in use, and the check before the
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
import { DatabaseNotCurrentError } from "#conversation/hostCalls.ts";
import { readJourneyTree } from "#conversation/hostReads.ts";
import { type Database, openDatabaseReadOnly, withTransaction } from "#db/database.ts";
import { inspectMigrationState } from "#db/migrationReport.ts";
import { openLiveWriteDatabase } from "#frontDoor/liveBackup.ts";
import { journeyExists } from "#identity/identityRead.ts";
import {
  isJourneySlug,
  JourneyCallRejectedError,
  type JourneyCallResult,
} from "#journey/journeyCalls.ts";
import type {
  JourneyExtensionBinding,
  JourneyExtensionRows,
  JourneyOwnRecords,
} from "#journey/journeyDeletion.ts";
import { extensionJourneyTables } from "#journey/journeyInventory.ts";
import {
  counted,
  extensionStatements,
  PARENT_IN_METADATA,
  PLACE_STATEMENTS,
  placeCounts,
  refuseBroken,
  withKeysCheckedAtTheEnd,
} from "#journey/journeyPlaces.ts";
import { buildJourneyTree, type JourneyTreeRow } from "#journey/journeyTree.ts";
import { nowIso } from "#util/pyGenerators.ts";

function reject(
  reason: ConstructorParameters<typeof JourneyCallRejectedError>[0],
  populated?: string[],
): never {
  throw new JourneyCallRejectedError(reason, populated);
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
      const statements = [...PLACE_STATEMENTS, ...extensionStatements(db)];
      const now = nowIso();
      const broken = withKeysCheckedAtTheEnd(db, () => {
        for (const statement of statements) {
          statement.move(db, preview.journeyId, preview.newJourneyId, now);
        }
      });
      refuseBroken(broken);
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
