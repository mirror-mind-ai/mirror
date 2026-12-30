// Records filed under a name no Journey has: find them, and file them where the
// person says (CR250).
//
// A record names its Journey by its slug, in a column no foreign key guards.
// Until CV9.DS11.US2 a memory or a task was filed under whatever Journey a model
// named, and a command filed under whatever slug it was given, so a long-lived
// home holds records under names no Journey has. No Journey shows them, a Journey
// created under one of the names takes them, and a rename to one is refused.
//
// What the plan decided, and what this module holds:
//
//   - A name's records go together, to one place. What stayed behind would file
//     new records under the name again: extraction files under a conversation's
//     own Journey whatever it is, a merge files its memory where its first source
//     is, and a Mirror load starts a conversation under its session's Journey.
//   - Only where a record is filed changes. Nothing is deleted or rewritten, no
//     timestamp moves, and words keep the name, as in a rename.
//   - What only a Journey can have goes to a Journey, and never to none; and not to
//     a Journey that has its own, by the key of the place (`journeyPlaces.ts`).
//   - An extension's binding, a routing descriptor and a child Journey refuse the
//     name (`journeyInventory.ts` says why).
//   - Mirror files nothing on its own judgment. The list says which Journeys'
//     conversations a name's memories came from. That is where they came from, not
//     what they are about, so nothing here acts on it.
//
// `previewRefile` reads, and answers what would be filed, or the refusal.
// `refileRecords` takes that answer back, decides again inside one immediate
// transaction, and refuses if the home is no longer what was shown. The caller
// makes the archive in between: afterwards nothing tells the records apart from the
// Journey's own, so an archive is the only way back.

import { DatabaseNotCurrentError } from "#conversation/hostCalls.ts";
import { type Database, openDatabaseReadOnly, withTransaction } from "#db/database.ts";
import { inspectMigrationState } from "#db/migrationReport.ts";
import { openLiveWriteDatabase } from "#frontDoor/liveBackup.ts";
import { journeyExists } from "#identity/identityRead.ts";
import { JourneyCallRejectedError, type JourneyCallRejection } from "#journey/journeyCalls.ts";
import type { JourneyOwnRecords } from "#journey/journeyDeletion.ts";
import { type JourneyPlaceRefile, journeyPlaces } from "#journey/journeyInventory.ts";
import {
  extensionStatements,
  PLACE_STATEMENTS,
  placeCounts,
  placesByName,
  placesUnder,
  refuseBroken,
  withKeysCheckedAtTheEnd,
} from "#journey/journeyPlaces.ts";
import { nowIso } from "#util/pyGenerators.ts";

/** Rows under a name, by place, as `placeCounts` names the places. Only places that hold any. */
export type PlacesHeld = Record<string, number>;

/** A name no Journey has, with what is filed under it. */
export interface UnknownJourneyName {
  /** The name, as the rows hold it: any text, and often a model's. */
  name: string;
  /** How many records are filed under it. */
  records: number;
  places: PlacesHeld;
  /** The Journeys whose conversations its memories came from, the one with most first. */
  origins: { journeyId: string; memories: number }[];
  /** Its memories that came from no conversation of a Journey there is. */
  unexplained: number;
  /** The title of its newest record that has one. */
  newestTitle: string | null;
}

/** Names to file, and the Journey to file them under: null for none. */
export interface RefileRequest {
  names: readonly string[];
  journeyId: string | null;
}

/** What filing them would move, by name. */
export interface RefilePreview {
  journeyId: string | null;
  names: { name: string; records: number; places: PlacesHeld }[];
}

/**
 * The kinds of record a Journey has, and whether each is something filed. The
 * descriptor is not: Mirror generates it.
 */
const FILED: Readonly<Record<keyof JourneyOwnRecords, boolean>> = {
  journey_paths: true,
  scene_orientations: true,
  identity_integrations: true,
  conversations: true,
  memories: true,
  tasks: true,
  attachments: true,
  runtime_sessions: true,
  explorer_stories: true,
  refinement_stories: true,
  change_requests: true,
  refinement_cursors: true,
  descriptors: false,
};

/**
 * How many records the places hold. The rest of what a place can hold is not a
 * record: a mode or a default that names the Journey, its machinery, and the
 * pseudo-sessions' ids, whose rows are already counted as sessions.
 */
export function recordsIn(places: PlacesHeld): number {
  return Object.entries(places)
    .filter(([place]) => place.includes(".") || FILED[place as keyof JourneyOwnRecords] === true)
    .reduce((sum, [, rows]) => sum + rows, 0);
}

function reject(reason: JourneyCallRejection, populated?: string[]): never {
  throw new JourneyCallRejectedError(reason, populated);
}

/** Open a `current` database for reading, and answer what `read` does. */
function reading<T>(dbPath: string, read: (db: Database) => T): T {
  const report = inspectMigrationState(dbPath);
  if (report.state !== "current") throw new DatabaseNotCurrentError(report);
  const db = openDatabaseReadOnly(dbPath);
  try {
    return read(db);
  } finally {
    db.close();
  }
}

function journeyKeys(db: Database): Set<string> {
  return new Set(
    db
      .prepare("SELECT key FROM identity WHERE layer = 'journey'")
      .all()
      .map((row) => String(row.key)),
  );
}

/** The names a record is filed under and no Journey has, most records first, then by name. */
function unknownNames(
  db: Database,
  journeys: ReadonlySet<string>,
): { name: string; records: number; places: PlacesHeld }[] {
  return [...placesByName(db)]
    .filter(([name]) => !journeys.has(name))
    .map(([name, places]) => ({ name, records: recordsIn(places), places }))
    .filter(({ records }) => records > 0)
    .sort((a, b) => b.records - a.records || (a.name < b.name ? -1 : 1));
}

/** How many records are filed under names no Journey has, and under how many: for a report. */
export function countRecordsUnderUnknownNames(db: Database): { names: number; records: number } {
  const names = unknownNames(db, journeyKeys(db));
  return {
    names: names.length,
    records: names.reduce((sum, { records }) => sum + records, 0),
  };
}

/** Where each name's memories came from, by the Journey of the conversation. */
function memoryOrigins(
  db: Database,
  journeys: ReadonlySet<string>,
): Map<string, Pick<UnknownJourneyName, "origins" | "unexplained">> {
  const from = new Map<string, Pick<UnknownJourneyName, "origins" | "unexplained">>();
  const rows = db
    .prepare(
      `SELECT memories.journey AS name, conversations.journey AS origin, COUNT(*) AS n
       FROM memories LEFT JOIN conversations ON conversations.id = memories.conversation_id
       WHERE memories.journey IS NOT NULL
       GROUP BY 1, 2 ORDER BY 3 DESC, 2`,
    )
    .all();
  for (const row of rows) {
    const name = String(row.name);
    const entry = from.get(name) ?? { origins: [], unexplained: 0 };
    const origin = typeof row.origin === "string" ? row.origin : null;
    if (origin !== null && journeys.has(origin)) {
      entry.origins.push({ journeyId: origin, memories: Number(row.n) });
    } else {
      entry.unexplained += Number(row.n);
    }
    from.set(name, entry);
  }
  return from;
}

/** The title of the newest record under `name` that has one. */
function newestTitle(db: Database, name: string): string | null {
  const row = db
    .prepare(
      `SELECT title FROM (
         SELECT title, created_at AS at FROM memories WHERE journey = ?1
         UNION ALL SELECT title, created_at FROM tasks WHERE journey = ?1
         UNION ALL SELECT title, started_at FROM conversations WHERE journey = ?1
         UNION ALL SELECT title, created_at FROM exploratory_stories WHERE journey = ?1
         UNION ALL SELECT name, created_at FROM attachments WHERE journey_id = ?1
       ) WHERE trim(COALESCE(title, '')) <> '' ORDER BY at DESC LIMIT 1`,
    )
    .get(name);
  return typeof row?.title === "string" ? row.title : null;
}

/** Every name a record is filed under and no Journey has, with what helps a person place it. */
export function readRecordsUnderUnknownNames(dbPath: string): UnknownJourneyName[] {
  return reading(dbPath, (db) => {
    const journeys = journeyKeys(db);
    const origins = memoryOrigins(db, journeys);
    return unknownNames(db, journeys).map((entry) => ({
      ...entry,
      ...(origins.get(entry.name) ?? { origins: [], unexplained: 0 }),
      newestTitle: newestTitle(db, entry.name),
    }));
  });
}

/** What a name holds, a Journey's or not: what a Journey created under it takes. */
export function readPlacesUnder(dbPath: string, name: string): PlacesHeld {
  return reading(dbPath, (db) => placesUnder(db, name));
}

/** The places among `held` whose decision is `decision`, as a refusal carries them. */
function heldWhere(held: PlacesHeld, decision: JourneyPlaceRefile): string[] {
  const ids = new Set(
    journeyPlaces()
      .filter((place) => place.refile === decision)
      .map((place) => place.id),
  );
  return Object.entries(held)
    .filter(([place]) => ids.has(place))
    .map(([place, rows]) => `${place}=${rows}`);
}

/** What `name` holds that clashes with what `other` has. */
function clashes(db: Database, name: string, other: string): string[] {
  return PLACE_STATEMENTS.flatMap(({ place, clash }) => {
    const rows = clash?.(db, name, other) ?? 0;
    return rows > 0 ? [`${place}=${rows}`] : [];
  });
}

/** What the request would file, or its refusal: the first thing in the way. */
function decide(db: Database, request: RefileRequest): RefilePreview {
  const { journeyId } = request;
  const names = [...new Set(request.names)];
  if (names.length === 0) reject("invalid_request");
  if (journeyId !== null && !journeyExists(db, journeyId)) reject("unknown_journey", [journeyId]);
  const filed = names.map((name) => {
    if (journeyExists(db, name)) reject("name_is_a_journey", [name]);
    const places = placesUnder(db, name);
    if (Object.keys(places).length === 0) reject("nothing_filed", [name]);
    const refused = heldWhere(places, "refused");
    if (refused.length > 0) reject("name_not_refiled", [name, ...refused]);
    if (journeyId === null) {
      const only = heldWhere(places, "journey_only");
      if (only.length > 0) reject("needs_a_journey", [name, ...only]);
    }
    return { name, records: recordsIn(places), places };
  });
  if (journeyId !== null) {
    names.forEach((name, index) => {
      // The Journey's own, and what an earlier name of the same run would have brought it.
      for (const other of [journeyId, ...names.slice(0, index)]) {
        const own = clashes(db, name, other);
        if (own.length > 0) reject("journey_has_its_own", [name, other, ...own]);
      }
    });
  }
  return { journeyId, names: filed };
}

/** What filing the names' records would move, without changing anything. */
export function previewRefile(dbPath: string, request: RefileRequest): RefilePreview {
  return reading(dbPath, (db) => decide(db, request));
}

/**
 * File the names' records as `shown` says, every place in one transaction. Refuses
 * `records_changed` when the home is no longer what was shown.
 */
export function refileRecords(
  dbPath: string,
  request: RefileRequest,
  shown: RefilePreview,
): RefilePreview {
  // Asked first on a read: a refusal it can see writes nothing, not even the snapshot.
  previewRefile(dbPath, request);
  const db = openLiveWriteDatabase(dbPath);
  try {
    return withTransaction(db, () => {
      const filed = decide(db, request);
      if (JSON.stringify(filed) !== JSON.stringify(shown)) reject("records_changed");
      const { journeyId, names } = filed;
      const own = journeyId === null ? null : placeCounts(db, journeyId);
      const now = nowIso();
      const statements = [...PLACE_STATEMENTS, ...extensionStatements(db)];
      const broken = withKeysCheckedAtTheEnd(db, () => {
        for (const { name, places } of names) {
          for (const statement of statements) {
            if (places[statement.place] === undefined) continue;
            if (journeyId === null) statement.clear?.(db, name);
            else statement.move(db, name, journeyId, now);
          }
        }
      });
      refuseBroken(broken);
      // The check before the commit: nothing left under a name, and at the Journey
      // what it had and what came.
      const off = new Set(names.flatMap(({ name }) => Object.keys(placesUnder(db, name))));
      if (journeyId !== null && own !== null) {
        const has = placeCounts(db, journeyId);
        for (const [place, rows] of Object.entries(own)) {
          const came = names.reduce((sum, { places }) => sum + (places[place] ?? 0), 0);
          if (has[place] !== rows + came) off.add(place);
        }
      }
      if (off.size > 0) reject("refile_incomplete", [...off]);
      return filed;
    });
  } finally {
    db.close();
  }
}
