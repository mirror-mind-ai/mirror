// Records filed under a name no journey has (CR250): the list of them, and filing
// them under a journey the person names, or under none. These tests hold the
// plan's rules:
//
//   - every place that follows a rename has a refile decision, and a place can be
//     left under no journey exactly where the inventory says so;
//   - a name's records go together: on a home where every writer has written for
//     one name, a refile leaves the name only where the inventory keeps it;
//   - only where a record is filed changes: every cell that differs held the name;
//   - what only a journey can have is refused under none, and where the journey
//     has its own; a binding, a descriptor and a child journey refuse the name;
//   - the list names what is filed, where its memories came from, and a title, and
//     agrees with a count made apart from it.

import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { cursorSessionId } from "#builder/deliveryCursor.ts";
import { DatabaseNotCurrentError } from "#conversation/hostCalls.ts";
import { openDatabaseReadOnly, type WritableDatabase } from "#db/database.ts";
import { assertFtsIntegrity } from "#db/ftsIntegrity.ts";
import { everyRow } from "#helpers/everyRow.ts";
import { inventoryColumns, namedIn, RESIDUE, seedResidue, write } from "#helpers/journeyResidue.ts";
import { regressTo016 } from "#helpers/legacyDb.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { upsertDescriptor } from "#identity/descriptorGenerate.ts";
import { createHome } from "#init/createHome.ts";
import {
  addJourney,
  JourneyCallRejectedError,
  type JourneyCallRejection,
} from "#journey/journeyCalls.ts";
import {
  type JourneyPlace,
  type JourneyPlaceRefile,
  journeyPlaces,
} from "#journey/journeyInventory.ts";
import { PLACE_STATEMENTS, placeCounts } from "#journey/journeyPlaces.ts";
import {
  countRecordsUnderUnknownNames,
  previewRefile,
  type RefileRequest,
  readRecordsUnderUnknownNames,
  refileRecords,
} from "#journey/journeyRefile.ts";
import { persistStickyDefaults } from "#mirror/orchestration.ts";
import { upsertRuntimeSession } from "#mirror/runtimeSession.ts";
import { activateOperatingMode } from "#mode/operatingMode.ts";

const NOW = "2026-12-28T12:00:00.000000Z";
const DESCRIPTION = "A place for the work this test needs.";
/** A journey no prose contains, to file under. */
const TARGET = "zq-target-5d2b";

function home(): string {
  const homePath = join(tempDir("mirror-journey-refile-"), "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  return join(homePath, "memory.db");
}

function add(dbPath: string, slug: string, parentId: string | null = null): void {
  addJourney(dbPath, { slug, name: slug, description: DESCRIPTION, parentId });
}

function counts(dbPath: string, name: string): Record<string, number> {
  const db = openDatabaseReadOnly(dbPath);
  try {
    return placeCounts(db, name);
  } finally {
    db.close();
  }
}

/** Preview, then file: what `--apply` does with what it was shown. */
function refile(dbPath: string, request: RefileRequest) {
  return refileRecords(dbPath, request, previewRefile(dbPath, request));
}

function backups(dbPath: string): string[] {
  const dir = join(dirname(dbPath), "backups");
  return existsSync(dir) ? readdirSync(dir).sort() : [];
}

function rejects(call: () => unknown, reason: JourneyCallRejection, populated?: string[]): void {
  assert.throws(call, (error) => {
    assert.ok(error instanceof JourneyCallRejectedError, String(error));
    assert.equal(error.reason, reason);
    if (populated) assert.deepEqual(error.populated, populated);
    return true;
  });
}

/** Every value of every row, by table, row and column: what a refile is compared over. */
function cells(dbPath: string): Map<string, unknown> {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const all = new Map<string, unknown>();
    for (const { name } of db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'memories_fts%' ORDER BY name",
      )
      .all()) {
      for (const row of db.prepare(`SELECT rowid AS "#", * FROM "${String(name)}"`).all()) {
        for (const [column, value] of Object.entries(row)) {
          if (column !== "#") all.set(`${String(name)}|${String(row["#"])}|${column}`, value);
        }
      }
    }
    return all;
  } finally {
    db.close();
  }
}

/** The cells that differ, as `table.column`, each checked to be `was` with the name replaced. */
function moved(
  before: Map<string, unknown>,
  after: Map<string, unknown>,
  replaced: (value: string) => string | null,
): string[] {
  assert.deepEqual([...after.keys()], [...before.keys()], "no row gained, lost, or reordered");
  const columns = new Set<string>();
  for (const [cell, value] of after) {
    const was = before.get(cell);
    if (was instanceof Uint8Array ? Buffer.from(was).equals(value as Uint8Array) : was === value)
      continue;
    assert.equal(value, replaced(String(was)), `${cell} changed to something else`);
    const [table, , column] = cell.split("|");
    columns.add(`${table}.${column}`);
  }
  return [...columns].sort();
}

/** What makes a name one no journey has: its journey's row, gone by hand. */
function forget(db: WritableDatabase, slug: string): void {
  db.prepare("DELETE FROM identity WHERE layer = 'journey' AND key = ?").run(slug);
}

/** What `decision` covers, by the places' ids. */
function decided(...decisions: JourneyPlaceRefile[]): string[] {
  return journeyPlaces()
    .filter((place) => decisions.includes(place.refile))
    .map((place) => place.id)
    .sort();
}

/** One row under `name` in every place a refile moves, to a journey or to none. */
function fileUnder(db: WritableDatabase, name: string, tag: string): void {
  const run = (sql: string, ...params: (string | null)[]) => db.prepare(sql).run(...params);
  run(
    "INSERT INTO conversations (id, title, started_at, interface, journey) VALUES (?, 'x', ?, 'pi', ?)",
    `c-${tag}`,
    NOW,
    name,
  );
  run(
    "INSERT INTO memories (id, memory_type, title, content, journey, conversation_id, created_at) VALUES (?, 'note', 'x', 'x', ?, ?, ?)",
    `m-${tag}`,
    name,
    `c-${tag}`,
    NOW,
  );
  run(
    "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES (?, ?, 'x', ?, ?)",
    `t-${tag}`,
    name,
    NOW,
    NOW,
  );
  upsertRuntimeSession(db, `s-${tag}`, { interface: "pi", journey: name }, NOW);
  persistStickyDefaults(db, "engineer", name, NOW);
  activateOperatingMode(db, { mode: "Builder Mode", journey: name }, NOW);
  activateOperatingMode(
    db,
    { mode: "Builder Mode", journey: name, sessionId: `s-open-${tag}`, named: true },
    NOW,
  );
  activateOperatingMode(
    db,
    { mode: "Builder Mode", journey: name, sessionId: `s-closed-${tag}` },
    NOW,
  );
  upsertRuntimeSession(db, `s-closed-${tag}`, { active: false, closedAt: NOW }, NOW);
}

/** One row under `name` in one place that a refile sends to a journey only, or refuses. */
const WRITE: Readonly<Record<string, (db: WritableDatabase, name: string, tag: string) => void>> = {
  journey_paths: (db, name, tag) =>
    void db
      .prepare(
        "INSERT INTO identity (id, layer, key, content, created_at, updated_at) VALUES (?, 'journey_path', ?, 'x', ?, ?)",
      )
      .run(`jp-${tag}`, name, NOW, NOW),
  scene_orientations: (db, name, tag) =>
    void db
      .prepare(
        "INSERT INTO identity (id, layer, key, content, created_at, updated_at) VALUES (?, 'scene_orientation', 'journey:' || ?, 'x', ?, ?)",
      )
      .run(`so-${tag}`, name, NOW, NOW),
  identity_integrations: (db, name, tag) =>
    void db
      .prepare(
        "INSERT INTO identity_integrations (id, layer, key, content, created_at) VALUES (?, 'journey', ?, 'x', ?)",
      )
      .run(`ii-${tag}`, name, NOW),
  attachments: (db, name, tag) =>
    void db
      .prepare(
        "INSERT INTO attachments (id, journey_id, name, content, created_at, updated_at) VALUES (?, ?, 'notes.md', 'x', ?, ?)",
      )
      .run(`a-${tag}`, name, NOW, NOW),
  explorer_stories: (db, name, tag) =>
    void db
      .prepare(
        "INSERT INTO exploratory_stories (id, journey, title, status, created_at, updated_at) VALUES (?, ?, 'x', 'active', ?, ?)",
      )
      .run(`e-${tag}`, name, NOW, NOW),
  refinement_stories: (db, name, tag) =>
    void db
      .prepare(
        "INSERT INTO builder_refinement_stories (id, journey, display_code, title, created_at, updated_at) VALUES (?, ?, 'RS001', 'x', ?, ?)",
      )
      .run(`rs-${tag}`, name, NOW, NOW),
  change_requests: (db, name, tag) =>
    void db
      .prepare(
        "INSERT INTO builder_change_requests (id, journey, display_code, title, body, created_at, updated_at) VALUES (?, ?, 'CR001', 'x', 'x', ?, ?)",
      )
      .run(`cr-${tag}`, name, NOW, NOW),
  refinement_cursors: (db, name) =>
    void db
      .prepare("INSERT INTO builder_refinement_cursors (journey, updated_at) VALUES (?, ?)")
      .run(name, NOW),
  session_ids: (db, name) =>
    void db
      .prepare(
        "INSERT INTO runtime_sessions (session_id, interface, active, started_at, updated_at) VALUES (?, 'builder_delivery_cursor', 0, ?, ?)",
      )
      .run(cursorSessionId(name), NOW, NOW),
  bindings: (db, name) =>
    void db
      .prepare(
        "INSERT INTO _ext_bindings (extension_id, capability_id, target_kind, target_id, created_at) VALUES ('probe', 'context', 'journey', ?, ?)",
      )
      .run(name, NOW),
  descriptors: (db, name) => upsertDescriptor(db, "journey", name, "Work of a journey gone.", NOW),
  children: (db, name) =>
    void db
      .prepare(
        "UPDATE identity SET metadata = json_set(COALESCE(metadata, '{}'), '$.parent_journey', ?), parent_journey = ? WHERE layer = 'journey' AND key = 'child'",
      )
      .run(name, name),
};

// --- The inventory and the statements ---------------------------------------

test("a place has a refile decision other than kept exactly when it follows a rename", () => {
  assert.deepEqual(
    decided("moves", "journey_only", "refused"),
    journeyPlaces()
      .filter((place) => place.rename === "follows")
      .map((place) => place.id)
      .sort(),
  );
});

test("a place can be left under no journey exactly where the inventory says it moves", () => {
  assert.deepEqual(
    PLACE_STATEMENTS.filter((statement) => statement.clear !== undefined)
      .map((statement) => statement.place)
      .sort(),
    decided("moves"),
  );
});

test("a place without a refile decision does not compile", () => {
  // @ts-expect-error -- every place carries the three decisions (CR250).
  const place: JourneyPlace = {
    id: "x",
    kind: "column",
    columns: ["journey"],
    rows: "x",
    deletion: "deleted",
    rename: "follows",
  };
  assert.equal(place.id, "x");
});

test("each place's one read of every name agrees with its count of each", () => {
  const dbPath = home();
  seedResidue(dbPath, { child: true, pendingPreauthorization: true });
  // The second takes the choices there is one of: the default journey and the operating mode.
  const other = "zq-other-8a11";
  seedResidue(dbPath, { slug: other, keeper: "keeper-2", tag: "o" });
  const db = openDatabaseReadOnly(dbPath);
  try {
    for (const statement of PLACE_STATEMENTS) {
      const held = statement.held(db);
      for (const [name, rows] of held) {
        assert.equal(rows, statement.count(db, name), `${statement.place}: ${name}`);
      }
      assert.ok(held.has(RESIDUE) || held.has(other), `${statement.place} names neither seed`);
    }
  } finally {
    db.close();
  }
});

// --- Filing a name's records ------------------------------------------------

test("a refiled name is left only where the inventory keeps it, and the journey holds what it had and what came", () => {
  const dbPath = home();
  seedResidue(dbPath, { pendingPreauthorization: true });
  add(dbPath, TARGET);
  write(dbPath, (db) => {
    forget(db, RESIDUE);
    db.prepare("DELETE FROM _ext_bindings WHERE target_id = ?").run(RESIDUE);
    db.prepare("DELETE FROM identity_descriptors WHERE key = ?").run(RESIDUE);
    db.prepare(
      "INSERT INTO memories (id, memory_type, title, content, journey, created_at) VALUES ('m-own', 'note', 'x', 'x', ?, ?)",
    ).run(TARGET, NOW);
  });
  const had = counts(dbPath, RESIDUE);
  const own = counts(dbPath, TARGET);
  // The name is under every place a refile moves: the test sees each of them move.
  assert.deepEqual(
    decided("moves", "journey_only").filter((place) => had[place] === 0),
    [],
    "places a refile moves and this home does not write",
  );
  const before = cells(dbPath);

  refile(dbPath, { names: [RESIDUE], journeyId: TARGET });

  assert.deepEqual(
    namedIn(dbPath, RESIDUE),
    inventoryColumns((place) => place.refile === "kept"),
  );
  assert.deepEqual(
    counts(dbPath, TARGET),
    Object.fromEntries(
      Object.keys(own).map((place) => [place, Number(own[place]) + Number(had[place])]),
    ),
  );
  // Only where a record is filed changed: every cell that differs is the name, replaced.
  assert.deepEqual(
    moved(before, cells(dbPath), (was) => was.replaceAll(RESIDUE, TARGET)),
    [
      ...inventoryColumns((place) => place.refile === "moves" || place.refile === "journey_only"),
      "ext_probe_notes.journey",
    ].sort(),
  );
});

test("a name's records can go under no journey, and nothing else changes", () => {
  const dbPath = home();
  add(dbPath, "keeper");
  write(dbPath, (db) => {
    fileUnder(db, RESIDUE, "r");
    db.exec("CREATE TABLE ext_probe_notes (journey TEXT, note TEXT)");
    db.prepare("INSERT INTO ext_probe_notes VALUES (?, 'x')").run(RESIDUE);
  });
  assert.deepEqual(
    decided("moves").filter((place) => counts(dbPath, RESIDUE)[place] === 0),
    [],
    "places a refile moves and this home does not write",
  );
  const before = cells(dbPath);

  refile(dbPath, { names: [RESIDUE], journeyId: null });

  assert.deepEqual(namedIn(dbPath, RESIDUE), []);
  assert.deepEqual(
    moved(before, cells(dbPath), (was) =>
      was === RESIDUE ? null : was.replaceAll(`"${RESIDUE}"`, "null"),
    ),
    [
      "conversations.journey",
      "ext_probe_notes.journey",
      "memories.journey",
      "runtime_sessions.journey",
      "runtime_sessions.metadata",
      "tasks.journey",
    ],
  );
});

test("many names go to one journey in one run, and a name given twice counts once", () => {
  const dbPath = home();
  add(dbPath, TARGET);
  write(dbPath, (db) => {
    for (const [name, tag] of [
      ["slug or null", "1"],
      ["it's", "2"],
      ["--help", "3"],
    ] as const) {
      db.prepare(
        "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES (?, ?, 'x', ?, ?)",
      ).run(`t-${tag}`, name, NOW, NOW);
    }
  });

  const filed = refile(dbPath, {
    names: ["slug or null", "it's", "--help", "it's"],
    journeyId: TARGET,
  });

  assert.deepEqual(
    filed.names.map(({ name, records }) => [name, records]),
    [
      ["slug or null", 1],
      ["it's", 1],
      ["--help", 1],
    ],
  );
  assert.equal(counts(dbPath, TARGET).tasks, 3);
  assert.deepEqual(readRecordsUnderUnknownNames(dbPath), []);
});

test("the memory search index is whole after a refile", () => {
  const dbPath = home();
  add(dbPath, TARGET);
  write(dbPath, (db) => fileUnder(db, RESIDUE, "r"));
  refile(dbPath, { names: [RESIDUE], journeyId: TARGET });
  write(dbPath, (db) => assertFtsIntegrity(db));
});

// --- What is refused ---------------------------------------------------------

/** A refusal a read can see: nothing written, and not even the front door's snapshot. */
function refusedOnARead(
  dbPath: string,
  request: RefileRequest,
  reason: JourneyCallRejection,
  populated: string[],
): void {
  const before = [everyRow(dbPath), backups(dbPath)];
  rejects(() => previewRefile(dbPath, request), reason, populated);
  rejects(
    () => refileRecords(dbPath, request, { journeyId: request.journeyId, names: [] }),
    reason,
    populated,
  );
  assert.deepEqual([everyRow(dbPath), backups(dbPath)], before);
}

test("a name that is a journey, a name nothing is under, and a journey that is not there are refused", () => {
  const dbPath = home();
  add(dbPath, "kobana");
  write(dbPath, (db) => fileUnder(db, "old-name", "r"));

  refusedOnARead(dbPath, { names: ["kobana"], journeyId: null }, "name_is_a_journey", ["kobana"]);
  refusedOnARead(dbPath, { names: ["old-name", "nobody"], journeyId: "kobana" }, "nothing_filed", [
    "nobody",
  ]);
  refusedOnARead(dbPath, { names: ["old-name"], journeyId: "gone" }, "unknown_journey", ["gone"]);
  rejects(() => previewRefile(dbPath, { names: [], journeyId: "kobana" }), "invalid_request");
});

test("what only a journey can have is refused under none, and refused where the journey has its own", () => {
  const places = decided("journey_only");
  assert.deepEqual(
    places.filter((place) => WRITE[place] === undefined),
    [],
    "places this test does not write",
  );
  for (const place of places) {
    const dbPath = home();
    add(dbPath, TARGET);
    write(dbPath, (db) => WRITE[place]?.(db, "old-name", "old"));

    refusedOnARead(dbPath, { names: ["old-name"], journeyId: null }, "needs_a_journey", [
      "old-name",
      `${place}=1`,
    ]);

    // A journey can have any number of integrations: they carry no key of their own.
    if (place === "identity_integrations") continue;
    write(dbPath, (db) => WRITE[place]?.(db, TARGET, "own"));
    refusedOnARead(dbPath, { names: ["old-name"], journeyId: TARGET }, "journey_has_its_own", [
      "old-name",
      TARGET,
      `${place}=1`,
    ]);
  }
});

test("a journey's own stand in the way only of what clashes with them", () => {
  const dbPath = home();
  add(dbPath, TARGET);
  write(dbPath, (db) => {
    WRITE.attachments?.(db, "old-name", "old");
    WRITE.explorer_stories?.(db, "old-name", "old");
    db.prepare(
      "INSERT INTO attachments (id, journey_id, name, content, created_at, updated_at) VALUES ('a-own', ?, 'other.md', 'x', ?, ?)",
    ).run(TARGET, NOW, NOW);
    db.prepare(
      "INSERT INTO exploratory_stories (id, journey, title, status, created_at, updated_at) VALUES ('e-own', ?, 'x', 'archived', ?, ?)",
    ).run(TARGET, NOW, NOW);
  });

  refile(dbPath, { names: ["old-name"], journeyId: TARGET });

  assert.equal(counts(dbPath, TARGET).attachments, 2);
  assert.equal(counts(dbPath, TARGET).explorer_stories, 2);
});

test("two names that each have what a journey has one of are refused together", () => {
  const dbPath = home();
  add(dbPath, TARGET);
  write(dbPath, (db) => {
    WRITE.journey_paths?.(db, "one", "1");
    WRITE.journey_paths?.(db, "two", "2");
  });
  refusedOnARead(dbPath, { names: ["one", "two"], journeyId: TARGET }, "journey_has_its_own", [
    "two",
    "one",
    "journey_paths=1",
  ]);
  refile(dbPath, { names: ["one"], journeyId: TARGET });
  assert.equal(counts(dbPath, TARGET).journey_paths, 1);
});

test("an extension's binding, a routing descriptor and a child journey refuse the name, wherever it would go", () => {
  // The name's own row is what makes it a journey, and the child's parent is one
  // thing in two columns.
  const places = decided("refused").filter((id) => id !== "journey" && id !== "children_column");
  assert.deepEqual(places, ["bindings", "children", "descriptors"]);
  for (const place of places) {
    const dbPath = home();
    add(dbPath, TARGET);
    add(dbPath, "child");
    write(dbPath, (db) => {
      fileUnder(db, "old-name", "old");
      WRITE[place]?.(db, "old-name", "old");
    });
    const held = place === "children" ? ["children=1", "children_column=1"] : [`${place}=1`];
    for (const journeyId of [TARGET, null]) {
      refusedOnARead(dbPath, { names: ["old-name"], journeyId }, "name_not_refiled", [
        "old-name",
        ...held,
      ]);
    }
  }
});

test("a home that changed since it was shown is refused, and nothing changes", () => {
  const dbPath = home();
  add(dbPath, TARGET);
  write(dbPath, (db) => fileUnder(db, RESIDUE, "r"));
  const request = { names: [RESIDUE], journeyId: TARGET };
  const shown = previewRefile(dbPath, request);
  write(dbPath, (db) =>
    db
      .prepare(
        "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES ('t-late', ?, 'x', ?, ?)",
      )
      .run(RESIDUE, NOW, NOW),
  );
  const before = everyRow(dbPath);
  rejects(() => refileRecords(dbPath, request, shown), "records_changed");
  assert.equal(everyRow(dbPath), before);
});

test("the check before the commit: an extension table that undoes the change refuses the refile, and nothing changes", () => {
  for (const journeyId of [TARGET, null]) {
    const dbPath = home();
    add(dbPath, TARGET);
    write(dbPath, (db) => {
      fileUnder(db, RESIDUE, "r");
      db.exec(
        "CREATE TABLE ext_probe_notes (journey TEXT, note TEXT);" +
          "CREATE TRIGGER ext_probe_back AFTER UPDATE ON ext_probe_notes WHEN NEW.journey IS NOT OLD.journey " +
          "BEGIN UPDATE ext_probe_notes SET journey = OLD.journey WHERE rowid = NEW.rowid; END;",
      );
      db.prepare("INSERT INTO ext_probe_notes VALUES (?, 'x')").run(RESIDUE);
    });
    const before = everyRow(dbPath);
    rejects(() => refile(dbPath, { names: [RESIDUE], journeyId }), "refile_incomplete", [
      "ext_probe_notes.journey",
    ]);
    assert.equal(everyRow(dbPath), before);
  }
});

test("an extension table whose own constraint refuses the change refuses the refile, naming it", () => {
  const dbPath = home();
  write(dbPath, (db) => {
    db.exec("CREATE TABLE ext_probe_notes (journey TEXT NOT NULL, note TEXT)");
    db.prepare("INSERT INTO ext_probe_notes VALUES ('old-name', 'x')").run();
  });
  const before = everyRow(dbPath);
  rejects(
    () => refile(dbPath, { names: ["old-name"], journeyId: null }),
    "extension_rows_refused",
    ["ext_probe_notes"],
  );
  assert.equal(everyRow(dbPath), before);
});

test("a database that is not current is refused by every call", () => {
  const dbPath = home();
  regressTo016(dbPath);
  const request = { names: ["x"], journeyId: null };
  for (const call of [
    () => readRecordsUnderUnknownNames(dbPath),
    () => previewRefile(dbPath, request),
    () => refileRecords(dbPath, request, { journeyId: null, names: [] }),
  ]) {
    assert.throws(call, DatabaseNotCurrentError);
  }
});

// --- The list ----------------------------------------------------------------

/** A conversation of `journey`, and `titles` of memories filed under `name` that came from it. */
function remembered(
  db: WritableDatabase,
  name: string,
  journey: string | null,
  tag: string,
  titles: readonly string[],
): void {
  db.prepare(
    "INSERT INTO conversations (id, started_at, interface, journey) VALUES (?, ?, 'pi', ?)",
  ).run(`c-${tag}`, NOW, journey);
  titles.forEach((title, index) => {
    db.prepare(
      "INSERT INTO memories (id, memory_type, title, content, journey, conversation_id, created_at) VALUES (?, 'note', ?, 'x', ?, ?, ?)",
    ).run(`m-${tag}-${index}`, title, name, `c-${tag}`, `2026-12-0${index + 1}T12:00:00.000000Z`);
  });
}

test("the list says what is filed under each name, where its memories came from, and its newest title", () => {
  const dbPath = home();
  add(dbPath, "kobana");
  add(dbPath, "mirror");
  write(dbPath, (db) => {
    remembered(db, "billing-api", "kobana", "1", ["Older", "Newer"]);
    db.prepare(
      "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES ('t-1', 'billing-api', 'Newest of all', '2026-12-09T12:00:00.000000Z', ?)",
    ).run(NOW);
    remembered(db, "old-site", "mirror", "2", ["A"]);
    remembered(db, "old-site", "kobana", "3", ["B", "C"]);
    // Its own conversation is filed under the same name, so it says nothing of where it came from.
    remembered(db, "alone", "alone", "4", ["Only here"]);
    // A record of a journey, and one under none, are where they should be.
    remembered(db, "kobana", "kobana", "5", ["Fine"]);
    db.prepare(
      "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES ('t-2', NULL, 'Free', ?, ?)",
    ).run(NOW, NOW);
  });

  assert.deepEqual(readRecordsUnderUnknownNames(dbPath), [
    {
      name: "billing-api",
      records: 3,
      places: { memories: 2, tasks: 1 },
      origins: [{ journeyId: "kobana", memories: 2 }],
      unexplained: 0,
      newestTitle: "Newest of all",
    },
    {
      name: "old-site",
      records: 3,
      places: { memories: 3 },
      origins: [
        { journeyId: "kobana", memories: 2 },
        { journeyId: "mirror", memories: 1 },
      ],
      unexplained: 0,
      newestTitle: "C",
    },
    {
      name: "alone",
      records: 2,
      places: { conversations: 1, memories: 1 },
      origins: [],
      unexplained: 1,
      newestTitle: "Only here",
    },
  ]);
});

test("the list agrees with a count made apart from it, over every place that holds a record", () => {
  const dbPath = home();
  seedResidue(dbPath, { pendingPreauthorization: true });
  write(dbPath, (db) => {
    forget(db, RESIDUE);
    forget(db, "keeper");
  });

  // The same rows, read in JavaScript: no statement of the module's is used.
  const db = new DatabaseSync(dbPath, { readOnly: true });
  const apart = new Map<string, number>();
  try {
    const journeys = new Set(
      db
        .prepare("SELECT layer, key FROM identity")
        .all()
        .filter((row) => row.layer === "journey")
        .map((row) => String(row.key)),
    );
    const note = (name: unknown) => {
      if (typeof name === "string" && !journeys.has(name))
        apart.set(name, (apart.get(name) ?? 0) + 1);
    };
    for (const [table, column] of [
      ["conversations", "journey"],
      ["memories", "journey"],
      ["tasks", "journey"],
      ["attachments", "journey_id"],
      ["exploratory_stories", "journey"],
      ["builder_refinement_stories", "journey"],
      ["builder_change_requests", "journey"],
      ["builder_refinement_cursors", "journey"],
      ["ext_probe_notes", "journey"],
    ]) {
      for (const row of db.prepare(`SELECT * FROM ${table}`).all()) note(row[String(column)]);
    }
    for (const row of db.prepare("SELECT * FROM runtime_sessions").all()) {
      if (row.session_id !== "__global_sticky_defaults__") note(row.journey);
    }
    for (const row of db.prepare("SELECT * FROM identity_integrations").all()) {
      if (row.layer === "journey") note(row.key);
    }
    for (const row of db.prepare("SELECT * FROM identity").all()) {
      if (row.layer === "journey_path") note(row.key);
      if (row.layer === "scene_orientation") note(String(row.key).slice("journey:".length));
    }
  } finally {
    db.close();
  }

  const listed = readRecordsUnderUnknownNames(dbPath);
  assert.deepEqual(
    new Map(listed.map(({ name, records }) => [name, records])),
    new Map([...apart].sort((a, b) => b[1] - a[1])),
  );
  const read = openDatabaseReadOnly(dbPath);
  try {
    assert.deepEqual(countRecordsUnderUnknownNames(read), {
      names: listed.length,
      records: listed.reduce((sum, { records }) => sum + records, 0),
    });
  } finally {
    read.close();
  }
});

test("a name only a closed session's mode holds is not listed, and can still be cleared", () => {
  const dbPath = home();
  write(dbPath, (db) => {
    activateOperatingMode(
      db,
      { mode: "Builder Mode", journey: "deleted-one", sessionId: "s-closed" },
      NOW,
    );
    upsertRuntimeSession(db, "s-closed", { active: false, closedAt: NOW }, NOW);
  });
  assert.deepEqual(readRecordsUnderUnknownNames(dbPath), []);

  const filed = refile(dbPath, { names: ["deleted-one"], journeyId: null });

  assert.deepEqual(filed.names, [
    { name: "deleted-one", records: 0, places: { closed_session_modes: 1 } },
  ]);
  assert.deepEqual(namedIn(dbPath, "deleted-one"), []);
});

test("a home whose records are all under journeys it has, or under none, lists nothing", () => {
  const dbPath = home();
  seedResidue(dbPath, { child: true });
  assert.deepEqual(readRecordsUnderUnknownNames(dbPath), []);
});
