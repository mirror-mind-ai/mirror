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
    "Error: no journey was deleted: the extension that owns 'ext_probe_ledger' refused the change to its rows. That extension has to allow it first.\n",
  );
});
