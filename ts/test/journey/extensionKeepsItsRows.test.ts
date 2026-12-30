// An extension that will not let its rows change, and a deletion, a rename and a
// refile that meet it (CR257).
//
// The core moves and deletes an extension's rows by one rule, a column called
// `journey_id` or `journey`, and an extension may refuse. It can say so in SQLite in
// several ways, and the deletion knew one: a foreign key. Any other ended the command
// in a stack trace, and a host met a plain Error. A trigger that rolls back ended the
// rename so too, because its error was replaced by the one of a second rollback.

import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { everyRow } from "#helpers/everyRow.ts";
import { addJourneyTo, journeyCliWorld } from "#helpers/journeyCli.ts";
import { namedIn, write } from "#helpers/journeyResidue.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";
import { addJourney, JourneyCallRejectedError } from "#journey/journeyCalls.ts";
import { deleteJourneyWithRecords, previewJourneyDeletion } from "#journey/journeyDeletion.ts";
import { previewRefile, refileRecords } from "#journey/journeyRefile.ts";
import { renameJourney } from "#journey/journeyRename.ts";

const SLUG = "zq-kept";

function home(): string {
  const homePath = join(tempDir("mirror-extension-keeps-"), "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  return join(homePath, "memory.db");
}

function add(dbPath: string, slug: string): void {
  addJourney(dbPath, { slug, name: slug, description: "A journey an extension holds on to." });
}

function remove(dbPath: string): void {
  const { digest } = previewJourneyDeletion(dbPath, { journeyId: SLUG });
  deleteJourneyWithRecords(dbPath, { journeyId: SLUG, expectedDigest: digest });
}

/** The three that touch an extension's rows, each on a home of its own. */
const OPERATIONS: readonly [string, (dbPath: string) => void, (dbPath: string) => void][] = [
  ["a deletion", (dbPath) => add(dbPath, SLUG), remove],
  [
    "a rename",
    (dbPath) => add(dbPath, SLUG),
    (dbPath) => renameJourney(dbPath, { journeyId: SLUG, newJourneyId: "zq-renamed" }),
  ],
  [
    "a refile",
    (dbPath) => add(dbPath, "zq-elsewhere"),
    (dbPath) => {
      const request = { names: [SLUG], journeyId: "zq-elsewhere" };
      refileRecords(dbPath, request, previewRefile(dbPath, request));
    },
  ],
];

/** Each way a trigger can refuse, and what the call answers. */
const REFUSALS = ["RAISE(ABORT, 'no')", "RAISE(FAIL, 'no')", "RAISE(ROLLBACK, 'no')"] as const;

for (const [operation, prepare, act] of OPERATIONS) {
  for (const refusal of REFUSALS) {
    test(`${operation}: a table that says ${refusal} is named in the refusal, and nothing changes`, () => {
      const dbPath = home();
      prepare(dbPath);
      write(dbPath, (db) => {
        db.exec("CREATE TABLE ext_probe_ledger (journey TEXT, note TEXT)");
        db.prepare("INSERT INTO ext_probe_ledger VALUES (?, 'x')").run(SLUG);
        for (const event of ["DELETE", "UPDATE"]) {
          db.exec(
            `CREATE TRIGGER keep_on_${event} BEFORE ${event} ON ext_probe_ledger BEGIN SELECT ${refusal}; END`,
          );
        }
      });
      const before = everyRow(dbPath);

      assert.throws(
        () => act(dbPath),
        (error: unknown) => {
          assert.ok(error instanceof JourneyCallRejectedError, String(error));
          assert.equal(error.reason, "extension_rows_refused");
          assert.deepEqual(error.populated, ["ext_probe_ledger"]);
          return true;
        },
      );

      assert.equal(everyRow(dbPath), before);
      const backups = join(dirname(dbPath), "backups");
      const kept = existsSync(backups) ? readdirSync(backups) : [];
      assert.deepEqual(
        kept.filter((name) => name.startsWith("pre-journey-deletion-")),
        [],
      );
    });
  }
}

test("a deletion: a table that ignores it, and says nothing, is a refusal too", () => {
  // The rename and the refile count again before they commit. The deletion did not, and
  // would have left a row that a later journey of the same name takes.
  const dbPath = home();
  add(dbPath, SLUG);
  write(dbPath, (db) => {
    db.exec("CREATE TABLE ext_probe_ledger (journey TEXT, note TEXT)");
    db.prepare("INSERT INTO ext_probe_ledger VALUES (?, 'x')").run(SLUG);
    db.exec(
      "CREATE TRIGGER keep BEFORE DELETE ON ext_probe_ledger BEGIN SELECT RAISE(IGNORE); END",
    );
  });
  const before = everyRow(dbPath);
  assert.throws(
    () => remove(dbPath),
    (error: unknown) =>
      error instanceof JourneyCallRejectedError && error.reason === "extension_rows_refused",
  );
  assert.equal(everyRow(dbPath), before);
});

for (const [parent, child] of [
  ["ext_probe_a_notes", "ext_probe_b_items"],
  ["ext_probe_b_notes", "ext_probe_a_items"],
] as const) {
  test(`two linked tables go whichever name sorts first: ${parent}, held by ${child}`, () => {
    const dbPath = home();
    add(dbPath, SLUG);
    write(dbPath, (db) => {
      db.exec(`CREATE TABLE ${parent} (id INTEGER PRIMARY KEY, journey TEXT)`);
      db.exec(
        `CREATE TABLE ${child} (id INTEGER PRIMARY KEY, journey TEXT, note_id INTEGER REFERENCES ${parent}(id))`,
      );
      // A third, held by the second: each pass frees one.
      db.exec(
        `CREATE TABLE ext_probe_0_marks (journey_id TEXT, item_id INTEGER REFERENCES ${child}(id))`,
      );
      db.prepare(`INSERT INTO ${parent} VALUES (1, ?)`).run(SLUG);
      db.prepare(`INSERT INTO ${child} VALUES (1, ?, 1)`).run(SLUG);
      db.prepare("INSERT INTO ext_probe_0_marks VALUES (?, 1)").run(SLUG);
    });

    remove(dbPath);

    assert.deepEqual(namedIn(dbPath, SLUG), []);
  });
}

test("the command says so in one line, exits 1, and names the table", () => {
  const w = journeyCliWorld("mirror-extension-keeps-cli-");
  addJourneyTo(w, SLUG);
  write(w.dbPath, (db) => {
    db.exec("CREATE TABLE ext_probe_ledger (journey TEXT)");
    db.prepare("INSERT INTO ext_probe_ledger VALUES (?)").run(SLUG);
    db.exec(
      "CREATE TRIGGER keep BEFORE DELETE ON ext_probe_ledger BEGIN SELECT RAISE(ROLLBACK, 'append-only'); END",
    );
  });
  const shown = w.run("journey", "delete", SLUG).stdout;
  const refused = w.paste(shown.match(/^ {2}(mirror journey delete .+)$/mu)?.[1] ?? "");
  assert.equal(refused.status, 1);
  assert.equal(refused.stdout, "");
  assert.equal(
    refused.stderr,
    "Error: no journey was deleted: the extension that owns 'ext_probe_ledger' refused the change. That extension has to allow it first.\n",
  );
});

// --- a foreign key, into the extension's own tables or into Mirror's ---

/** The journey with a conversation and a memory, and the extension's tables made by `ddl`. */
function pointedAt(ddl: readonly string[]): string {
  const dbPath = home();
  add(dbPath, SLUG);
  write(dbPath, (db) => {
    db.prepare(
      "INSERT INTO conversations (id, started_at, interface, journey) VALUES ('c-1', '2026-12-01', 'pi', ?)",
    ).run(SLUG);
    db.prepare(
      "INSERT INTO memories (id, memory_type, title, content, journey, created_at) VALUES ('m-1', 'note', 'x', 'x', ?, '2026-12-01')",
    ).run(SLUG);
    for (const statement of ddl) db.exec(statement);
  });
  return dbPath;
}

function refused(dbPath: string, reason: string, tables: string[]): void {
  const before = everyRow(dbPath);
  assert.throws(
    () => remove(dbPath),
    (error: unknown) => {
      assert.ok(error instanceof JourneyCallRejectedError, String(error));
      assert.equal(error.reason, reason);
      assert.deepEqual(error.populated, tables);
      return true;
    },
  );
  assert.equal(everyRow(dbPath), before);
}

test("a row that names the journey and points at its conversation goes with both", () => {
  // The natural shape of an extension's table. Mirror's rows went first, and the
  // extension's own, which was going too, held them.
  const dbPath = pointedAt([
    "CREATE TABLE ext_probe_notes (journey TEXT, conversation_id TEXT NOT NULL REFERENCES conversations(id), memory_id TEXT REFERENCES memories(id) ON DELETE RESTRICT)",
    `INSERT INTO ext_probe_notes VALUES ('${SLUG}', 'c-1', 'm-1')`,
  ]);
  remove(dbPath);
  assert.deepEqual(namedIn(dbPath, SLUG), []);
});

for (const [kind, clause] of [
  ["a foreign key", ""],
  ["one checked at the commit", "DEFERRABLE INITIALLY DEFERRED"],
  ["one that restricts", "ON DELETE RESTRICT"],
] as const) {
  test(`${kind}, from a row that stays into Mirror's, is a refusal that names its table`, () => {
    refused(
      pointedAt([
        `CREATE TABLE ext_probe_marks (memory_id TEXT REFERENCES memories(id) ${clause})`,
        "INSERT INTO ext_probe_marks VALUES ('m-1')",
      ]),
      "extension_rows_refused",
      ["ext_probe_marks"],
    );
  });

  test(`${kind}, from a row that stays into another of the extension's, names the one it holds`, () => {
    refused(
      pointedAt([
        "CREATE TABLE ext_probe_notes (id INTEGER PRIMARY KEY, journey TEXT)",
        `CREATE TABLE ext_probe_marks (note_id INTEGER REFERENCES ext_probe_notes(id) ${clause})`,
        `INSERT INTO ext_probe_notes VALUES (1, '${SLUG}')`,
        "INSERT INTO ext_probe_marks VALUES (1)",
      ]),
      "extension_rows_held",
      ["ext_probe_notes"],
    );
  });
}

for (const [operation, prepare, act] of OPERATIONS) {
  for (const [parent, child] of [
    ["ext_probe_a", "ext_probe_b"],
    ["ext_probe_b", "ext_probe_a"],
  ] as const) {
    test(`${operation}: ${child} names the journey through ${parent}, and both change together`, () => {
      const dbPath = home();
      prepare(dbPath);
      write(dbPath, (db) => {
        db.exec(`CREATE TABLE ${parent} (journey TEXT PRIMARY KEY)`);
        db.exec(
          `CREATE TABLE ${child} (journey TEXT REFERENCES ${parent}(journey) ON DELETE RESTRICT)`,
        );
        for (const table of [parent, child])
          db.prepare(`INSERT INTO ${table} VALUES (?)`).run(SLUG);
      });
      act(dbPath);
      // A rename keeps the journey's own text, and here its name is its old slug.
      assert.deepEqual(
        namedIn(dbPath, SLUG).filter((place) => place.startsWith("ext_")),
        [],
      );
    });
  }
}

test("a rename that would leave a row of the extension pointing at nothing names its table", () => {
  const dbPath = home();
  add(dbPath, SLUG);
  write(dbPath, (db) => {
    db.exec("CREATE TABLE ext_probe_settings (journey TEXT PRIMARY KEY)");
    db.exec("CREATE TABLE ext_probe_marks (owner TEXT REFERENCES ext_probe_settings(journey))");
    for (const table of ["ext_probe_settings", "ext_probe_marks"])
      db.prepare(`INSERT INTO ${table} VALUES (?)`).run(SLUG);
  });
  const before = everyRow(dbPath);
  assert.throws(
    () => renameJourney(dbPath, { journeyId: SLUG, newJourneyId: "zq-renamed" }),
    (error: unknown) => {
      assert.ok(error instanceof JourneyCallRejectedError, String(error));
      assert.equal(error.reason, "extension_rows_refused");
      assert.deepEqual(error.populated, ["ext_probe_marks"]);
      return true;
    },
  );
  assert.equal(everyRow(dbPath), before);
});

for (const [clause, left] of [
  ["CASCADE", []],
  ["SET NULL", [null]],
] as const) {
  test(`a key that says ON DELETE ${clause} lets a row of Mirror's go, by the extension's own rule`, () => {
    const dbPath = pointedAt([
      `CREATE TABLE ext_probe_marks (memory_id TEXT REFERENCES memories(id) ON DELETE ${clause})`,
      "INSERT INTO ext_probe_marks VALUES ('m-1')",
    ]);
    remove(dbPath);
    const marks = write(dbPath, (db) => db.prepare("SELECT memory_id FROM ext_probe_marks").all());
    assert.deepEqual(
      marks.map((row) => row.memory_id),
      left,
    );
  });
}

test("a row an extension had already left pointing at nothing holds nothing", () => {
  const dbPath = pointedAt([
    "CREATE TABLE ext_probe_marks (memory_id TEXT REFERENCES memories(id))",
    "PRAGMA foreign_keys = OFF",
    "INSERT INTO ext_probe_marks VALUES ('gone-long-ago')",
  ]);
  remove(dbPath);
  assert.deepEqual(namedIn(dbPath, SLUG), []);
});
