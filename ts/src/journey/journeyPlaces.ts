// Where a Journey is named, and the one statement that moves each place
// (CV9.DS11.US2, CR250).
//
// `JOURNEY_INVENTORY` (`journeyInventory.ts`) lists every place a Journey's slug
// is stored, with what each operation does there. Below, each place that follows a
// rename has one registered statement, with the count that finds what it holds, and
// a test holds that the registered places are exactly the inventory's. The rename
// reads them (`journeyRename.ts`): one count serves its preview, its refusal of a
// new slug that is in use, and its check before the commit.

import { cursorSessionId } from "#builder/deliveryCursor.ts";
import { adoptionSessionId } from "#builder/methodAdoption.ts";
import type { Database, WritableDatabase } from "#db/database.ts";
import { EXPLORER_STORY_SESSION_PREFIX } from "#explorer/story.ts";
import { updateIdentityMetadata } from "#identity/identityStore.ts";
import { JourneyCallRejectedError, metadataOf } from "#journey/journeyCalls.ts";
import { extensionJourneyTables } from "#journey/journeyInventory.ts";
import { setModeJourney } from "#journey/journeyMachinery.ts";
import {
  GLOBAL_OPERATING_MODE_SESSION_ID,
  GLOBAL_STICKY_DEFAULTS_SESSION_ID,
} from "#mirror/runtimeSession.ts";
import { OPERATING_MODE_METADATA_KEY } from "#mode/operatingMode.ts";
import { encodedLike } from "#util/encodedLike.ts";

/** One place that names a Journey by its slug: what it holds, and the statement that moves it. */
export interface PlaceStatement {
  /** The id of the inventory place it serves, or `<table>.<column>` for an extension table. */
  readonly place: string;
  /** How many rows at the place name `slug`. */
  readonly count: (db: Database, slug: string) => number;
  /** Move what names `from` at the place to `to`; `now` is a moved row's own `updated_at`. */
  readonly move: (db: WritableDatabase, from: string, to: string, now: string) => void;
}

export function counted(db: Database, sql: string, ...params: string[]): number {
  const value = db.prepare(sql).get(...params)?.n;
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  throw new Error("journey place count did not return a number");
}

/** A column that holds the key, in the rows `filter` picks. */
function inColumn(place: string, table: string, column: string, filter = ""): PlaceStatement {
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
): PlaceStatement {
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

/** A Journey row's parent, as its metadata names it. */
export const PARENT_IN_METADATA =
  "CASE WHEN json_valid(metadata) THEN json_extract(metadata, '$.parent_journey') END";
const GLOBAL_MODE_JOURNEY =
  "CASE WHEN json_valid(metadata) THEN json_extract(metadata, '$.active_journey') END";
const SESSION_MODE_JOURNEY = `CASE WHEN json_valid(metadata) THEN json_extract(metadata, '$.${OPERATING_MODE_METADATA_KEY}.active_journey') END`;
const STICKY = GLOBAL_STICKY_DEFAULTS_SESSION_ID;
const MODE = GLOBAL_OPERATING_MODE_SESSION_ID;

/** The pseudo-sessions whose ids carry a Journey's slug. */
function sessionIdsOf(slug: string): string[] {
  return [
    cursorSessionId(slug),
    adoptionSessionId(slug),
    `${EXPLORER_STORY_SESSION_PREFIX}${slug}`,
  ];
}

/** Mode rows that name the Journey, rewritten by the mode's own writer, their `updated_at` left. */
function inModes(place: string, where: string, global: boolean): PlaceStatement {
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
export const PLACE_STATEMENTS: readonly PlaceStatement[] = [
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
export function extensionStatements(db: Database): PlaceStatement[] {
  return extensionJourneyTables(db).flatMap(({ table, columns }) =>
    columns.map((name): PlaceStatement => {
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
            if (isConstraintError(error))
              throw new JourneyCallRejectedError("extension_rows_refused", [table]);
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
  for (const statement of [...PLACE_STATEMENTS, ...extensionStatements(db)]) {
    counts[statement.place] = statement.count(db, slug);
  }
  return counts;
}
