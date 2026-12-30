// Where a Journey is named, and the one statement that moves each place
// (CV9.DS11.US2, CR250).
//
// `JOURNEY_INVENTORY` (`journeyInventory.ts`) lists every place a Journey's slug
// is stored, with what each operation does there. Below, each place that follows a
// rename has one registered statement, with the count that finds what it holds, and
// a test holds that the registered places are exactly the inventory's.
//
// Two operations read them. The rename (`journeyRename.ts`) moves every place from
// a Journey's slug to its new one, and one count serves its preview, its refusal of
// a new slug that is in use, and its check before the commit. The refile
// (`journeyRefile.ts`) moves what a name no Journey has still holds to a Journey, or
// clears it, so a place also says which names it holds, what a Journey can have one
// of, and whether a row can be under none.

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
  /** Every name the place holds, with how many rows hold it: one read, however many names. */
  readonly held: (db: Database) => Map<string, number>;
  /** Move what names `from` at the place to `to`; `now` is a moved row's own `updated_at`. */
  readonly move: (db: WritableDatabase, from: string, to: string, now: string) => void;
  /** Leave what names `from` under no Journey. Absent where a row cannot be under none. */
  readonly clear?: (db: WritableDatabase, from: string) => void;
  /**
   * How many of `from`'s rows clash with one `to` has: the place's key gives a
   * Journey one of each. Absent where no key does.
   */
  readonly clash?: (db: Database, from: string, to: string) => number;
}

export function counted(db: Database, sql: string, ...params: string[]): number {
  const value = db.prepare(sql).get(...params)?.n;
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  throw new Error("journey place count did not return a number");
}

/** The names `name`, an SQL expression, holds in the rows `rows` picks, each with its rows. */
function heldIn(table: string, name: string, rows = "1"): PlaceStatement["held"] {
  return (db) =>
    new Map(
      db
        .prepare(
          `SELECT ${name} AS name, COUNT(*) AS n FROM ${table}
           WHERE ${rows} AND typeof(${name}) = 'text' GROUP BY 1`,
        )
        .all()
        .map((row) => [String(row.name), Number(row.n)]),
    );
}

interface ColumnPlace {
  /** Which of the table's rows the place covers, as SQL. Every row, when absent. */
  readonly rows?: string;
  /** A row here can be under no Journey. */
  readonly clears?: true;
  /** A Journey has one of each: the columns that tell them apart, and the rows it holds for. */
  readonly oneOf?: { readonly by: readonly string[]; readonly rows?: string };
}

/** A column that holds the key. */
function inColumn(
  place: string,
  table: string,
  column: string,
  { rows = "1", clears, oneOf }: ColumnPlace = {},
): PlaceStatement {
  const where = `"${column}" = ? AND ${rows}`;
  return {
    place,
    count: (db, slug) => counted(db, `SELECT COUNT(*) AS n FROM ${table} WHERE ${where}`, slug),
    held: heldIn(table, `"${column}"`, rows),
    move: (db, from, to) => {
      db.prepare(`UPDATE ${table} SET "${column}" = ? WHERE ${where}`).run(to, from);
    },
    ...(clears
      ? {
          clear: (db: WritableDatabase, from: string) => {
            db.prepare(`UPDATE ${table} SET "${column}" = NULL WHERE ${where}`).run(from);
          },
        }
      : {}),
    ...(oneOf ? { clash: twins(table, column, oneOf.by, oneOf.rows ?? "1") } : {}),
  };
}

/** Rows of one Journey that another has the like of: equal in `by`, among the rows `rows` picks. */
function twins(
  table: string,
  column: string,
  by: readonly string[],
  rows: string,
): NonNullable<PlaceStatement["clash"]> {
  const alike = by.map((name) => ` AND theirs."${name}" = mine."${name}"`).join("");
  return (db, from, to) =>
    counted(
      db,
      `SELECT COUNT(*) AS n FROM ${table} AS mine
       WHERE mine."${column}" = ? AND ${rows} AND EXISTS (
         SELECT 1 FROM ${table} AS theirs WHERE theirs."${column}" = ? AND ${rows}${alike})`,
      from,
      to,
    );
}

/** A key column, in the rows whose kind column says the key is a Journey's. */
function inPair(
  place: string,
  table: string,
  kindColumn: string,
  kind: string,
  keyColumn: string,
  { prefix = "", one }: { readonly prefix?: string; readonly one?: true } = {},
): PlaceStatement {
  // `prefix` comes before the slug in the key.
  const own = `${kindColumn} = '${kind}'`;
  const where = `${own} AND ${keyColumn} = ?`;
  const at = prefix.length;
  const rows = at === 0 ? own : `${own} AND substr(${keyColumn}, 1, ${at}) = '${prefix}'`;
  return {
    place,
    count: (db, slug) =>
      counted(db, `SELECT COUNT(*) AS n FROM ${table} WHERE ${where}`, `${prefix}${slug}`),
    held: heldIn(table, at === 0 ? keyColumn : `substr(${keyColumn}, ${at + 1})`, rows),
    move: (db, from, to) => {
      db.prepare(`UPDATE ${table} SET ${keyColumn} = ? WHERE ${where}`).run(
        `${prefix}${to}`,
        `${prefix}${from}`,
      );
    },
    ...(one
      ? {
          clash: (db: Database, from: string, to: string) =>
            counted(
              db,
              `SELECT COUNT(*) AS n FROM ${table} WHERE ${where}
               AND EXISTS (SELECT 1 FROM ${table} WHERE ${where})`,
              `${prefix}${from}`,
              `${prefix}${to}`,
            ),
        }
      : {}),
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

/** How many of the pseudo-sessions `ids` are there. */
function sessionsThere(db: Database, ids: readonly string[]): number {
  return counted(
    db,
    `SELECT COUNT(*) AS n FROM runtime_sessions WHERE session_id IN (${ids.map(() => "?").join(", ")})`,
    ...ids,
  );
}

/** Mode rows that name the Journey, rewritten by the mode's own writer, their `updated_at` left. */
function inModes(place: string, rows: string, name: string, global: boolean): PlaceStatement {
  const where = `${rows} AND ${name} = ?`;
  const point = (db: WritableDatabase, from: string, to: string | null): void => {
    const named = db.prepare(`SELECT session_id FROM runtime_sessions WHERE ${where}`).all(from);
    for (const row of named) setModeJourney(db, String(row.session_id), global, to, null);
  };
  return {
    place,
    count: (db, slug) =>
      counted(db, `SELECT COUNT(*) AS n FROM runtime_sessions WHERE ${where}`, slug),
    held: heldIn("runtime_sessions", name, rows),
    move: (db, from, to) => point(db, from, to),
    clear: (db, from) => point(db, from, null),
  };
}

/** Every place of the inventory that follows a rename, each with its one statement. */
export const PLACE_STATEMENTS: readonly PlaceStatement[] = [
  // The Journey's own row: its key, and its `updated_at`.
  {
    place: "journey",
    count: (db, slug) =>
      counted(db, "SELECT COUNT(*) AS n FROM identity WHERE layer = 'journey' AND key = ?", slug),
    held: heldIn("identity", "key", "layer = 'journey'"),
    move: (db, from, to, now) => {
      db.prepare(
        "UPDATE identity SET key = ?, updated_at = ? WHERE layer = 'journey' AND key = ?",
      ).run(to, now, from);
    },
  },
  inPair("journey_paths", "identity", "layer", "journey_path", "key", { one: true }),
  inPair("scene_orientations", "identity", "layer", "scene_orientation", "key", {
    prefix: "journey:",
    one: true,
  }),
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
    held: heldIn("identity", PARENT_IN_METADATA, "layer = 'journey'"),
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
  inColumn("children_column", "identity", "parent_journey", { rows: "layer = 'journey'" }),
  inPair("identity_integrations", "identity_integrations", "layer", "journey", "key"),
  inPair("descriptors", "identity_descriptors", "layer", "journey", "key"),
  inPair("bindings", "_ext_bindings", "target_kind", "journey", "target_id"),
  inColumn("conversations", "conversations", "journey", { clears: true }),
  inColumn("memories", "memories", "journey", { clears: true }),
  inColumn("tasks", "tasks", "journey", { clears: true }),
  inColumn("attachments", "attachments", "journey_id", { oneOf: { by: ["name"] } }),
  inColumn("explorer_stories", "exploratory_stories", "journey", {
    oneOf: { by: [], rows: "status = 'active'" },
  }),
  inColumn("refinement_stories", "builder_refinement_stories", "journey", {
    oneOf: { by: ["display_code"] },
  }),
  inColumn("change_requests", "builder_change_requests", "journey", {
    oneOf: { by: ["display_code"] },
  }),
  inColumn("refinement_cursors", "builder_refinement_cursors", "journey", { oneOf: { by: [] } }),
  inColumn("runtime_sessions", "runtime_sessions", "journey", {
    rows: `session_id <> '${STICKY}'`,
    clears: true,
  }),
  inColumn("default_journey", "runtime_sessions", "journey", {
    rows: `session_id = '${STICKY}'`,
    clears: true,
  }),
  {
    place: "session_ids",
    count: (db, slug) => sessionsThere(db, sessionIdsOf(slug)),
    held: (db) => {
      const held = new Map<string, number>();
      for (const prefix of sessionIdsOf("")) {
        const at = prefix.length;
        const named = heldIn(
          "runtime_sessions",
          `substr(session_id, ${at + 1})`,
          `substr(session_id, 1, ${at}) = '${prefix}'`,
        )(db);
        for (const [name, rows] of named) held.set(name, (held.get(name) ?? 0) + rows);
      }
      return held;
    },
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
    clash: (db, from, to) => {
      const theirs = sessionIdsOf(to);
      return sessionIdsOf(from).filter(
        (id, index) =>
          sessionsThere(db, [id]) > 0 && sessionsThere(db, [theirs[index] as string]) > 0,
      ).length;
    },
  },
  inModes("operating_mode", `session_id = '${MODE}'`, GLOBAL_MODE_JOURNEY, true),
  inModes(
    "open_session_modes",
    `session_id <> '${MODE}' AND active = 1`,
    SESSION_MODE_JOURNEY,
    false,
  ),
  inModes(
    "closed_session_modes",
    `session_id <> '${MODE}' AND COALESCE(active, 0) <> 1`,
    SESSION_MODE_JOURNEY,
    false,
  ),
];

/** SQLite's constraint family: a foreign key, a check, a uniqueness, or a trigger's RAISE. */
export function isConstraintError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const code = (error as { errcode?: unknown }).errcode;
  return (
    (typeof code === "number" && (code & 0xff) === 19) || /constraint failed/i.test(error.message)
  );
}

/** A row of an extension's that points at one that is not there. */
export interface BrokenLink {
  /** The table it is in. */
  readonly table: string;
  /** The table it points into: another of the extension's, or one of Mirror's. */
  readonly into: string;
}

/** Every broken link there is, by what tells its row from another. */
function brokenLinks(db: Database): Map<string, BrokenLink> {
  return new Map(
    db
      .prepare(
        `SELECT m.name AS "table", c.parent AS "into", json_array(m.name, c."rowid", c.fkid) AS id
         FROM sqlite_master AS m, pragma_foreign_key_check(m.name) AS c
         WHERE m.type = 'table' AND m.name LIKE 'ext\\_%' ESCAPE '\\' ORDER BY m.name`,
      )
      .all()
      .map((row) => [String(row.id), { table: String(row.table), into: String(row.into) }]),
  );
}

/**
 * Run `change` with the foreign keys checked once it is whole (CR257), and answer the
 * links of an extension's it broke, for the caller to refuse. Which of two linked tables
 * comes first is a matter of their names alone, and a key checked at each row refuses
 * rows that all go, or all move, together. SQLite would refuse the commit too, and say
 * only that some key failed. A link that was broken before is none of this change's.
 *
 * Runs inside the caller's transaction, whose end puts the keys back as they were.
 */
export function withKeysCheckedAtTheEnd(db: WritableDatabase, change: () => void): BrokenLink[] {
  const before = brokenLinks(db);
  db.exec("PRAGMA defer_foreign_keys=ON");
  change();
  return [...brokenLinks(db)].filter(([id]) => !before.has(id)).map(([, link]) => link);
}

/** Refuse a change with the extensions' tables whose rows it would leave pointing at nothing. */
export function refuseBroken(links: readonly BrokenLink[]): void {
  if (links.length === 0) return;
  throw new JourneyCallRejectedError("extension_rows_refused", [
    ...new Set(links.map(({ table }) => table)),
  ]);
}

/** Each `ext_*` column that names Journeys, as a place: the extension rule's places in this home. */
export function extensionStatements(db: Database): PlaceStatement[] {
  return extensionJourneyTables(db).flatMap(({ table, columns }) =>
    columns.map((name): PlaceStatement => {
      const quoted = `"${table.replaceAll('"', '""')}"`;
      const point = (d: WritableDatabase, from: string, to: string | null): void => {
        try {
          d.prepare(`UPDATE ${quoted} SET "${name}" = ? WHERE "${name}" = ?`).run(to, from);
        } catch (error) {
          // The extension's own constraint refused it; the core's statement is plain.
          if (isConstraintError(error))
            throw new JourneyCallRejectedError("extension_rows_refused", [table]);
          throw error;
        }
      };
      return {
        place: `${table}.${name}`,
        count: (d, slug) =>
          counted(d, `SELECT COUNT(*) AS n FROM ${quoted} WHERE "${name}" = ?`, slug),
        held: heldIn(quoted, `"${name}"`),
        move: (d, from, to) => point(d, from, to),
        clear: (d, from) => point(d, from, null),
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

/** The places that hold anything under `name`, with their rows. */
export function placesUnder(db: Database, name: string): Record<string, number> {
  return Object.fromEntries(Object.entries(placeCounts(db, name)).filter(([, rows]) => rows > 0));
}

/** What every place holds, by the name it is under: each place read once. */
export function placesByName(db: Database): Map<string, Record<string, number>> {
  const names = new Map<string, Record<string, number>>();
  for (const statement of [...PLACE_STATEMENTS, ...extensionStatements(db)]) {
    for (const [name, rows] of statement.held(db)) {
      names.set(name, { ...names.get(name), [statement.place]: rows });
    }
  }
  return names;
}
