// Rename a Journey (CV9.DS11.US2): its slug changes, and every place that names it
// follows, in one transaction. These tests hold the story's plan and the review's
// amendments:
//
//   - every place of the inventory has a rename decision, and the rename has one
//     statement for exactly the places that follow;
//   - on a home where every writer has written for one Journey, the old slug is
//     left only where the inventory keeps it, and each place that follows holds
//     the new slug as many times as it held the old;
//   - there and back leaves every row as it was, but the Journey's and its
//     children's `updated_at`;
//   - renaming `kia` leaves `kia-backend` as it was;
//   - the preview of the rename back equals the preview before it;
//   - a new slug that any place that follows holds is refused, naming it, and a
//     word or history the inventory keeps does not hold a slug;
//   - the check before the commit refuses a rename that does not add up.

import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { getDeliveryCursor } from "#builder/deliveryCursor.ts";
import { planPreauthorizationMismatchReason } from "#builder/planPreauthorization.ts";
import { DatabaseNotCurrentError } from "#conversation/hostCalls.ts";
import { openDatabaseReadOnly } from "#db/database.ts";
import { assertFtsIntegrity } from "#db/ftsIntegrity.ts";
import { runBind } from "#extensions/bindings.ts";
import { everyRow } from "#helpers/everyRow.ts";
import {
  extensionSections,
  installProbe,
  inventoryColumns,
  namedIn,
  RESIDUE,
  residueMemory,
  seedResidue,
  write,
} from "#helpers/journeyResidue.ts";
import { regressTo016 } from "#helpers/legacyDb.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";
import {
  addJourney,
  JourneyCallRejectedError,
  type JourneyCallRejection,
} from "#journey/journeyCalls.ts";
import { type JourneyPlace, journeyPlaces } from "#journey/journeyInventory.ts";
import { PLACE_STATEMENTS, placeCounts } from "#journey/journeyPlaces.ts";
import { previewJourneyRename, renameJourney } from "#journey/journeyRename.ts";
import type { JourneyTreeNode } from "#journey/journeyTree.ts";
import { upsertRuntimeSession } from "#mirror/runtimeSession.ts";
import { activateOperatingMode } from "#mode/operatingMode.ts";

/** A slug no prose contains, for the residue to take. */
const RENAMED = "zq-renamed-9c1e";
const NOW = "2026-12-02T12:00:00.000000Z";
const DESCRIPTION = "A place for the work this test needs.";

function home(): string {
  const homePath = join(tempDir("mirror-journey-rename-"), "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  return join(homePath, "memory.db");
}

function add(dbPath: string, slug: string): void {
  addJourney(dbPath, { slug, name: slug, description: DESCRIPTION });
}

function counts(dbPath: string, slug: string): Record<string, number> {
  const db = openDatabaseReadOnly(dbPath);
  try {
    return placeCounts(db, slug);
  } finally {
    db.close();
  }
}

function zero(held: Record<string, number>): Record<string, number> {
  return Object.fromEntries(Object.keys(held).map((place) => [place, 0]));
}

function scalar(dbPath: string, sql: string, ...params: string[]): unknown {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const row = db.prepare(sql).get(...params) as Record<string, unknown> | undefined;
    return row === undefined ? undefined : Object.values(row)[0];
  } finally {
    db.close();
  }
}

function updatedAt(dbPath: string, journey: string): unknown {
  return scalar(
    dbPath,
    "SELECT updated_at FROM identity WHERE layer = 'journey' AND key = ?",
    journey,
  );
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

/** Every row of every table, as `everyRow` reads them, but the given Journeys' `updated_at`. */
function rowsBut(dbPath: string, journeys: readonly string[]): string {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'memories_fts%' ORDER BY name",
      )
      .all()
      .map((row) => String(row.name));
    return JSON.stringify(
      tables.map((table) => [
        table,
        db
          .prepare(`SELECT * FROM "${table}" ORDER BY rowid`)
          .all()
          .map((row) =>
            table === "identity" && row.layer === "journey" && journeys.includes(String(row.key))
              ? { ...row, updated_at: "*" }
              : row,
          ),
      ]),
      (_key, value) => (typeof value === "bigint" ? Number(value) : value),
    );
  } finally {
    db.close();
  }
}

/** Every row of every table that holds `slug` in a value stored as text. */
function rowsNaming(dbPath: string, slug: string): string {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'memories_fts%' ORDER BY name",
      )
      .all()
      .map((row) => String(row.name));
    return JSON.stringify(
      tables.map((table) => [
        table,
        db
          .prepare(`SELECT * FROM "${table}" ORDER BY rowid`)
          .all()
          .filter((row) =>
            Object.values(row).some((value) => typeof value === "string" && value.includes(slug)),
          ),
      ]),
      (_key, value) => (typeof value === "bigint" ? Number(value) : value),
    );
  } finally {
    db.close();
  }
}

function node(nodes: readonly JourneyTreeNode[] | undefined, id: string): JourneyTreeNode | null {
  for (const candidate of nodes ?? []) {
    if (candidate.id === id) return candidate;
    const below = node(candidate.children, id);
    if (below !== null) return below;
  }
  return null;
}

// --- The inventory and the statements ---------------------------------------

test("the rename registers one statement for each place that follows, and none for any other", () => {
  const ids = journeyPlaces().map((place) => place.id);
  assert.equal(new Set(ids).size, ids.length, "each place's id is unique");
  const registered = PLACE_STATEMENTS.map((statement) => statement.place);
  assert.equal(new Set(registered).size, registered.length, "one statement for a place");
  assert.deepEqual(
    [...registered].sort(),
    journeyPlaces()
      .filter((place) => place.rename === "follows")
      .map((place) => place.id)
      .sort(),
  );
});

test("a place without a rename decision does not compile", () => {
  // @ts-expect-error -- every place carries both decisions (CV9.DS11.US2).
  const place: JourneyPlace = {
    id: "x",
    kind: "column",
    columns: ["journey"],
    rows: "x",
    deletion: "deleted",
  };
  assert.equal(place.id, "x");
});

// --- The residue, there and back, the neighbor, the symmetry -----------------

test("a renamed Journey's old slug is left only where the inventory keeps it, and each place that follows holds the new one as often", () => {
  const dbPath = home();
  seedResidue(dbPath, { child: true, pendingPreauthorization: true });

  // The home is complete: every place the inventory lists holds the slug.
  const before = namedIn(dbPath, RESIDUE);
  assert.deepEqual(
    [...inventoryColumns(() => true), "ext_probe_notes.journey"].filter(
      (place) => !before.includes(place),
    ),
    [],
    "places the inventory lists and this home does not write",
  );
  const held = counts(dbPath, RESIDUE);
  assert.deepEqual(
    Object.entries(held).filter(([, rows]) => rows === 0),
    [],
    "every place that follows holds the slug before the rename",
  );

  renameJourney(dbPath, { journeyId: RESIDUE, newJourneyId: RENAMED });

  // Exactly what the inventory keeps: a place left behind fails, and so does a kept one that moved.
  assert.deepEqual(
    namedIn(dbPath, RESIDUE),
    inventoryColumns((place) => place.rename === "kept"),
  );
  assert.deepEqual(counts(dbPath, RESIDUE), zero(held), "no place that follows holds the old slug");
  assert.deepEqual(counts(dbPath, RENAMED), held, "each holds the new slug as often");
});

test("renaming there and back leaves every row as it was, but the Journey's and its children's updated_at", () => {
  const dbPath = home();
  const child = seedResidue(dbPath, { child: true, pendingPreauthorization: true }) as string;
  const before = rowsBut(dbPath, [RESIDUE, child]);
  const journeyAt = updatedAt(dbPath, RESIDUE);
  const childAt = updatedAt(dbPath, child);

  renameJourney(dbPath, { journeyId: RESIDUE, newJourneyId: RENAMED });
  assert.notEqual(updatedAt(dbPath, RENAMED), journeyAt, "the Journey's row moved its updated_at");
  assert.notEqual(
    updatedAt(dbPath, child),
    childAt,
    "and so did its child's, whose parent changed",
  );
  renameJourney(dbPath, { journeyId: RENAMED, newJourneyId: RESIDUE });

  assert.equal(rowsBut(dbPath, [RESIDUE, child]), before);
});

test("renaming kia leaves every row of kia-backend as it was", () => {
  const dbPath = home();
  for (const [slug, keeper, tag] of [
    ["kia", "keeper-one", "a"],
    ["kia-backend", "keeper-two", "b"],
  ] as const) {
    seedResidue(dbPath, { slug, keeper, tag, child: true, pendingPreauthorization: true });
  }
  const backend = counts(dbPath, "kia-backend");
  const backendRows = rowsNaming(dbPath, "kia-backend");
  const kia = counts(dbPath, "kia");

  renameJourney(dbPath, { journeyId: "kia", newJourneyId: "kia-renamed" });

  assert.deepEqual(counts(dbPath, "kia-backend"), backend);
  assert.equal(rowsNaming(dbPath, "kia-backend"), backendRows);
  assert.deepEqual(counts(dbPath, "kia-renamed"), kia);
  assert.deepEqual(counts(dbPath, "kia"), zero(kia));
});

test("the preview of the rename back equals the preview before it, kind by kind", () => {
  const dbPath = home();
  seedResidue(dbPath, { child: true, pendingPreauthorization: true });
  const there = previewJourneyRename(dbPath, { journeyId: RESIDUE, newJourneyId: RENAMED });
  const held = counts(dbPath, RESIDUE);

  renameJourney(dbPath, { journeyId: RESIDUE, newJourneyId: RENAMED });
  const back = previewJourneyRename(dbPath, { journeyId: RENAMED, newJourneyId: RESIDUE });

  // The one kept place that names a slug: the receipt still names the old one, so the
  // rename stops it applying, and the rename back would make it apply again.
  assert.equal(there.pending_preauthorization, true);
  assert.equal(back.pending_preauthorization, false);
  assert.deepEqual(
    { ...back, journeyId: RESIDUE, newJourneyId: RENAMED, pending_preauthorization: true },
    there,
  );
  assert.deepEqual(counts(dbPath, RENAMED), held);
});

// --- What follows, and what stays -------------------------------------------

test("what follows: the Journey's row, its child's parent, its sessions and its modes, its machinery", () => {
  const dbPath = home();
  const child = seedResidue(dbPath, { child: true, pendingPreauthorization: true }) as string;
  const receipt = renameJourney(dbPath, { journeyId: RESIDUE, newJourneyId: RENAMED });

  assert.equal(receipt.journeyId, RENAMED);
  assert.deepEqual(
    node(receipt.tree.roots, RENAMED)?.children?.map((below) => below.id),
    [child],
    "the tree shows it where it was, with its child under it",
  );
  assert.equal(node(receipt.tree.roots, RESIDUE), null);
  assert.equal(
    scalar(
      dbPath,
      "SELECT json_extract(metadata, '$.parent_journey') FROM identity WHERE layer = 'journey' AND key = ?",
      child,
    ),
    RENAMED,
  );
  assert.equal(
    scalar(
      dbPath,
      "SELECT parent_journey FROM identity WHERE layer = 'journey' AND key = ?",
      child,
    ),
    RENAMED,
  );
  for (const prefix of [
    "__builder_delivery_cursor__:",
    "__builder_method_adoption__:",
    "__explorer_story__:",
  ]) {
    assert.equal(
      scalar(
        dbPath,
        "SELECT journey FROM runtime_sessions WHERE session_id = ?",
        `${prefix}${RENAMED}`,
      ),
      RENAMED,
      prefix,
    );
  }
  assert.equal(
    scalar(
      dbPath,
      "SELECT persona FROM runtime_sessions WHERE session_id = '__global_sticky_defaults__'",
    ),
    "engineer",
    "the default persona stays",
  );
  assert.equal(
    scalar(
      dbPath,
      "SELECT json_extract(metadata, '$.operating_mode.active_journey') FROM runtime_sessions WHERE session_id = 's-closed-r'",
    ),
    RENAMED,
    "a closed session's mode follows the same Journey",
  );
  assert.deepEqual(receipt.renamed.bindings, [{ extension: "probe", capability: "context" }]);
  assert.deepEqual(receipt.renamed.children, [child]);
  assert.deepEqual(receipt.renamed.modes, {
    default_journey: true,
    operating_mode: true,
    open_sessions: 1,
    closed_sessions: 1,
  });
});

test("a pending Plan preauthorization stays as it was, and is refused afterwards as journey_changed", () => {
  const dbPath = home();
  seedResidue(dbPath, { pendingPreauthorization: true });
  renameJourney(dbPath, { journeyId: RESIDUE, newJourneyId: RENAMED });

  const db = openDatabaseReadOnly(dbPath);
  try {
    const cursor = getDeliveryCursor(db, RENAMED);
    assert.ok(cursor, "the delivery cursor followed the Journey");
    assert.equal(cursor.planPreauthorization?.journey, RESIDUE);
    assert.equal(cursor.planPreauthorization?.status, "pending");
    assert.equal(
      planPreauthorizationMismatchReason(cursor, {
        journey: RENAMED,
        method: "ariad",
        flowUnit: "story_by_story",
        childWorkItems: [],
        planContractVersion: "story-plan-v1",
      }),
      "journey_changed",
    );
  } finally {
    db.close();
  }
});

/**
 * CR202's rename half: a binding follows the Journey, and a Journey created later
 * under the old slug takes none of it. An extension's context can be a mailbox.
 */
test("CR202: a renamed Journey keeps its binding, and a Journey created under its old slug takes none", () => {
  const dbPath = home();
  installProbe(dirname(dbPath));
  add(dbPath, "bound");
  const bound = write(dbPath, (db) =>
    runBind(
      db,
      dirname(dbPath),
      "probe",
      "context",
      { kind: "journey", id: "bound" },
      {
        nowIso: () => NOW,
      },
    ),
  );
  assert.equal(bound.exitCode, 0, bound.stdout);
  assert.deepEqual(extensionSections(dbPath, "bound", "ana-souza"), ["PROBE-MARKER"]);

  renameJourney(dbPath, { journeyId: "bound", newJourneyId: "bound-renamed" });
  assert.deepEqual(extensionSections(dbPath, "bound-renamed", "ana-souza"), ["PROBE-MARKER"]);

  add(dbPath, "bound");
  assert.deepEqual(extensionSections(dbPath, "bound", "ana-souza"), []);
});

test("the memory search index is whole after a rename, and finds the renamed Journey's memory", () => {
  const dbPath = home();
  seedResidue(dbPath);
  renameJourney(dbPath, { journeyId: RESIDUE, newJourneyId: RENAMED });
  write(dbPath, (db) => assertFtsIntegrity(db));
  assert.equal(
    scalar(
      dbPath,
      "SELECT m.id FROM memories_fts JOIN memories m ON m.rowid = memories_fts.rowid WHERE memories_fts MATCH 'x' AND m.journey = ?",
      RENAMED,
    ),
    residueMemory(),
  );
});

// --- What refuses -----------------------------------------------------------

test("each refusal a read can see writes nothing, not even the front door's snapshot", () => {
  const dbPath = home();
  add(dbPath, "mover");
  add(dbPath, "taken");
  write(dbPath, (db) => {
    const run = (sql: string, ...params: string[]) => db.prepare(sql).run(...params);
    run(
      "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES ('t-o', 'orphan-tasks', 'x', ?, ?)",
      NOW,
      NOW,
    );
    run(
      "INSERT INTO _ext_bindings (extension_id, capability_id, target_kind, target_id, created_at) VALUES ('probe', 'context', 'journey', 'orphan-binding', ?)",
      NOW,
    );
    run(
      "INSERT INTO identity_descriptors (layer, key, descriptor, generated_at) VALUES ('journey', 'orphan-descriptor', 'x', ?)",
      NOW,
    );
    upsertRuntimeSession(db, "s-orphan", { interface: "pi", journey: "orphan-session" }, NOW);
    activateOperatingMode(
      db,
      { mode: "Builder Mode", journey: "orphan-history", sessionId: "s-history" },
      NOW,
    );
    upsertRuntimeSession(db, "s-history", { active: false, closedAt: NOW }, NOW);
  });
  const rows = everyRow(dbPath);
  const files = backups(dbPath);
  const rename =
    (newJourneyId: string, journeyId = "mover") =>
    () =>
      renameJourney(dbPath, { journeyId, newJourneyId });

  rejects(rename("anything", "no-such-journey"), "unknown_journey");
  rejects(rename(""), "invalid_request");
  rejects(rename("Not A Slug"), "invalid_or_duplicate_slug");
  rejects(rename("ab"), "invalid_or_duplicate_slug");
  rejects(rename("taken"), "journey_slug_in_use", ["journey=1"]);
  rejects(rename("orphan-tasks"), "journey_slug_in_use", ["tasks=1"]);
  rejects(rename("orphan-binding"), "journey_slug_in_use", ["bindings=1"]);
  rejects(rename("orphan-descriptor"), "journey_slug_in_use", ["descriptors=1"]);
  rejects(rename("orphan-session"), "journey_slug_in_use", ["runtime_sessions=1"]);
  rejects(rename("orphan-history"), "journey_slug_in_use", ["closed_session_modes=1"]);

  assert.equal(everyRow(dbPath), rows);
  assert.deepEqual(backups(dbPath), files);
});

test("a new slug that is only a word, history the inventory keeps, or a value outside its places is free", () => {
  const dbPath = home();
  add(dbPath, "mover");
  write(dbPath, (db) => {
    const run = (sql: string, ...params: string[]) => db.prepare(sql).run(...params);
    run(
      "INSERT INTO conversations (id, started_at, interface, journey) VALUES ('c-w', ?, 'test', 'mover')",
      NOW,
    );
    run(
      "INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES ('msg-w', 'c-w', 'user', 'About free-slug.', ?)",
      NOW,
    );
    run(
      "INSERT INTO journey_mutation_receipts (request_id, request_digest, source_version, result_version, operation, journey_id, created_at) VALUES ('r-w', 'x', '1', '2', 'create', 'free-slug', ?)",
      NOW,
    );
    run(
      "INSERT INTO memories (id, memory_type, title, content, journey, persona, created_at) VALUES ('m-w', 'note', 'x', 'x', 'mover', 'free-slug', ?)",
      NOW,
    );
    run(
      "INSERT INTO tasks (id, journey, title, stage, created_at, updated_at) VALUES ('t-w', 'mover', 'x', 'free-slug', ?, ?)",
      NOW,
      NOW,
    );
  });

  const receipt = renameJourney(dbPath, { journeyId: "mover", newJourneyId: "free-slug" });

  assert.equal(receipt.journeyId, "free-slug");
  assert.equal(scalar(dbPath, "SELECT journey FROM memories WHERE id = 'm-w'"), "free-slug");
});

test("a rename to the slug the Journey has changes nothing and writes nothing", () => {
  const dbPath = home();
  add(dbPath, "same-j");
  const rows = everyRow(dbPath);
  const files = backups(dbPath);

  const receipt = renameJourney(dbPath, { journeyId: "same-j", newJourneyId: "same-j" });

  assert.equal(receipt.renamed.unchanged, true);
  assert.equal(everyRow(dbPath), rows);
  assert.deepEqual(backups(dbPath), files);
});

test("the check before the commit: an extension table that undoes the change refuses the rename, and nothing changes", () => {
  const dbPath = home();
  add(dbPath, "sticky-j");
  write(dbPath, (db) => {
    db.prepare("CREATE TABLE ext_probe_sticky (journey TEXT)").run();
    db.prepare("INSERT INTO ext_probe_sticky VALUES ('sticky-j')").run();
    db.prepare(
      "CREATE TRIGGER ext_probe_sticky_undo AFTER UPDATE ON ext_probe_sticky BEGIN UPDATE ext_probe_sticky SET journey = OLD.journey WHERE rowid = NEW.rowid; END",
    ).run();
  });
  const rows = everyRow(dbPath);

  rejects(
    () => renameJourney(dbPath, { journeyId: "sticky-j", newJourneyId: "sticky-renamed" }),
    "rename_incomplete",
    ["ext_probe_sticky.journey"],
  );
  assert.equal(everyRow(dbPath), rows);
});

test("an extension table whose own constraint refuses the new slug refuses the rename, naming it", () => {
  const dbPath = home();
  add(dbPath, "strict-j");
  write(dbPath, (db) => {
    db.prepare(
      "CREATE TABLE ext_probe_strict (journey TEXT CHECK (journey <> 'strict-renamed'))",
    ).run();
    db.prepare("INSERT INTO ext_probe_strict VALUES ('strict-j')").run();
  });
  const rows = everyRow(dbPath);

  rejects(
    () => renameJourney(dbPath, { journeyId: "strict-j", newJourneyId: "strict-renamed" }),
    "extension_rows_refused",
    ["ext_probe_strict"],
  );
  assert.equal(everyRow(dbPath), rows);
});

test("a database that is not current is refused by both calls", () => {
  const dbPath = home();
  regressTo016(dbPath);
  const request = { journeyId: "personal-growth", newJourneyId: "growth" };
  assert.throws(() => previewJourneyRename(dbPath, request), DatabaseNotCurrentError);
  assert.throws(() => renameJourney(dbPath, request), DatabaseNotCurrentError);
});

/**
 * A rename changes the slug and not the bytes around it. A child's metadata
 * written by the Python core, with its separators, keeps them; found renaming a
 * copy of the development home, whose children Python wrote.
 */
test("a child's metadata is rewritten in the format it was written in", () => {
  const dbPath = home();
  add(dbPath, "parent-j");
  addJourney(dbPath, {
    slug: "child-j",
    name: "child-j",
    description: DESCRIPTION,
    parentId: "parent-j",
  });
  const python = (parent: string) =>
    `{"parent_journey": "${parent}", "project_path": "/Users/ana/Caf\u00e9"}`;
  write(dbPath, (db) =>
    db
      .prepare("UPDATE identity SET metadata = ? WHERE layer = 'journey' AND key = 'child-j'")
      .run(python("parent-j")),
  );

  renameJourney(dbPath, { journeyId: "parent-j", newJourneyId: "parent-renamed" });

  assert.equal(
    scalar(dbPath, "SELECT metadata FROM identity WHERE layer = 'journey' AND key = 'child-j'"),
    python("parent-renamed"),
  );
});
