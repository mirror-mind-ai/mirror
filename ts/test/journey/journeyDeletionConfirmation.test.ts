// What the confirmation of a journey's deletion covers, and what may go on without
// breaking it (CR253).
//
// The digest was made of counts. A turn adds messages to its conversation, so from a
// session filed under the journey the confirmation never held: the skill ends the
// turn at the preview, and the end of the turn changed the count. And one task put in
// the place of another changed no count, so the old confirmation took a task nobody
// had seen.
//
// It covers the records now: which ones go, and what is in them. Both sides are held
// here as closed lists. A column of a record breaks the confirmation when it changes,
// unless it is in `GOES_ON` with its reason, so a column added to the schema is
// covered from the start. And each statement a turn may form, from the turn writer's
// own set, is run between the two runs: one added there fails here until it is run too.

import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { test } from "node:test";
import { turnWriterStatements } from "#db/database.ts";
import { RESIDUE, seedResidue } from "#helpers/journeyResidue.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";
import { JourneyCallRejectedError } from "#journey/journeyCalls.ts";
import {
  deleteJourneyWithRecords,
  previewJourneyDeletion,
  verifiedJourneyDeletionBackup,
} from "#journey/journeyDeletion.ts";
import { JOURNEY_INVENTORY } from "#journey/journeyInventory.ts";

const LATER = "2026-12-30T12:00:00.000000Z";

/** A home where the journey has a record of every kind, and a conversation that is open. */
function home(): string {
  const homePath = join(tempDir("mirror-deletion-confirmation-"), "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  const dbPath = join(homePath, "memory.db");
  seedResidue(dbPath);
  change(dbPath, (db) => {
    db.prepare(
      "UPDATE runtime_sessions SET conversation_id = 'c-r' WHERE session_id = 's-own-r'",
    ).run();
  });
  return dbPath;
}

/** Write past every rule: no foreign keys, no check of a value, no front door. */
function change<T>(dbPath: string, act: (db: DatabaseSync) => T): T {
  const db = new DatabaseSync(dbPath);
  try {
    db.exec("PRAGMA foreign_keys = OFF; PRAGMA ignore_check_constraints = ON");
    return act(db);
  } finally {
    db.close();
  }
}

/** The preview's digest, or the reason there is no preview any more. */
function digest(dbPath: string): string {
  try {
    return previewJourneyDeletion(dbPath, { journeyId: RESIDUE }).digest;
  } catch (error) {
    if (error instanceof JourneyCallRejectedError) return error.reason;
    throw error;
  }
}

const OWN = `= '${RESIDUE}'`;

/** The rows a deletion takes, by table: the ones the confirmation is about. */
const GOING: Readonly<Record<string, string>> = {
  _ext_bindings: `target_kind = 'journey' AND target_id ${OWN}`,
  attachments: `journey_id ${OWN}`,
  builder_change_requests: `journey ${OWN}`,
  builder_refinement_cursors: `journey ${OWN}`,
  builder_refinement_stories: `journey ${OWN}`,
  consolidations: "id = 'co-k-r'",
  conversations: `journey ${OWN}`,
  exploratory_stories: `journey ${OWN}`,
  ext_probe_notes: `journey ${OWN}`,
  identity: `(layer IN ('journey', 'journey_path') AND key ${OWN}) OR key = 'journey:${RESIDUE}'`,
  identity_descriptors: `layer = 'journey' AND key ${OWN}`,
  identity_integrations: `layer = 'journey' AND key ${OWN}`,
  memories: `journey ${OWN}`,
  runtime_sessions: `journey ${OWN} AND session_id <> '__global_sticky_defaults__'`,
  tasks: `journey ${OWN}`,
};

/** What of those rows may change while a person decides, each with its reason. */
const GOES_ON: Readonly<Record<string, readonly string[] | ((column: string) => boolean)>> = {
  // A turn writes both, so what they hold goes on. Which ones they are does not.
  conversations: (column) => !["id", "journey"].includes(column),
  runtime_sessions: (column) => !["session_id", "journey"].includes(column),
  // What reading a memory leaves on it, and what is computed from its text.
  memories: ["last_accessed_at", "use_count", "embedding"],
  attachments: ["embedding"],
  // A binding is confirmed by what the preview says of it: the extension and the capability.
  _ext_bindings: ["created_at"],
};

function goesOn(table: string, column: string): boolean {
  const rule = GOES_ON[table];
  if (rule === undefined) return false;
  return typeof rule === "function" ? rule(column) : rule.includes(column);
}

/** A value that is not the one there. */
function another(value: SQLInputValue | undefined): SQLInputValue {
  if (typeof value === "number") return value + 1;
  if (typeof value === "string") return `${value}x`;
  return "x";
}

test("every table whose rows a deletion takes is held here", () => {
  const deleted = Object.entries(JOURNEY_INVENTORY.tables)
    .filter(
      ([, places]) => typeof places !== "string" && places.some((p) => p.deletion === "deleted"),
    )
    .map(([table]) => table);
  // Beside the inventory: the consolidations drawn from its memories, and an extension's table.
  assert.deepEqual(Object.keys(GOING), [...deleted, "consolidations", "ext_probe_notes"].sort());
});

for (const [table, where] of Object.entries(GOING)) {
  test(`${table}: a change to what goes breaks the confirmation, and what goes on does not`, () => {
    const dbPath = home();
    const shown = digest(dbPath);
    const rows = change(dbPath, (db) =>
      db.prepare(`SELECT rowid AS at, * FROM "${table}" WHERE ${where}`).all(),
    );
    assert.ok(rows.length > 0, `the home has a row in ${table}`);
    for (const { at, ...row } of rows as Record<string, SQLInputValue>[]) {
      for (const [column, value] of Object.entries(row)) {
        const put = (next: SQLInputValue) =>
          change(dbPath, (db) =>
            db
              .prepare(`UPDATE "${table}" SET "${column}" = ? WHERE rowid = ?`)
              .run(next, at as number),
          );
        put(another(value));
        const held = digest(dbPath) === shown;
        assert.equal(held, goesOn(table, column), `${table}.${column}`);
        put(value ?? null);
        assert.equal(digest(dbPath), shown, `${table}.${column} was put back`);
      }
    }
  });

  test(`${table}: one record in the place of another is refused, and nothing is deleted`, () => {
    // The count is what it was. Until CR253 the old confirmation took the new record.
    const dbPath = home();
    const shown = digest(dbPath);
    change(dbPath, (db) => {
      const row = db.prepare(`SELECT * FROM "${table}" WHERE ${where} LIMIT 1`).get() as Record<
        string,
        SQLInputValue
      >;
      // Its key, or for a table with none, what it says.
      const column =
        { ext_probe_notes: "note", _ext_bindings: "capability_id" }[table] ?? Object.keys(row)[0];
      const next = { ...row, [column as string]: another(row[column as string]) };
      const where1 = `rowid = (SELECT rowid FROM "${table}" WHERE ${where} LIMIT 1)`;
      db.prepare(`DELETE FROM "${table}" WHERE ${where1}`).run();
      const columns = Object.keys(next);
      db.prepare(
        `INSERT INTO "${table}" (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`,
      ).run(...Object.values(next));
    });
    assert.throws(
      () => deleteJourneyWithRecords(dbPath, { journeyId: RESIDUE, expectedDigest: shown }),
      (error: unknown) =>
        error instanceof JourneyCallRejectedError &&
        ["journey_changed", "unknown_journey"].includes(error.reason),
    );
    const kept = readdirSync(join(dirname(dbPath), "backups"));
    assert.deepEqual(
      kept.filter((name) => name.startsWith("pre-journey-deletion-")),
      [],
      "no snapshot is kept",
    );
  });
}

// --- What a turn writes -------------------------------------------------------

/**
 * Each statement a turn may form, run on the conversation and the session the journey
 * has. Keyed by how the statement begins, as the turn writer matches it.
 */
const TURN: readonly [begins: string, parameters: readonly SQLInputValue[]][] = [
  ["insert into conversations", ["c-new", null, LATER, "pi", null, null]],
  ["insert into messages", ["msg-new", "c-r", "user", "Yes, delete it.", LATER, null]],
  [
    "insert into llm_calls",
    ["l-new", "persona_routing", "m", "", "", 1, 1, 1, 0.1, "c-r", "s-own-r", LATER],
  ],
  ["update conversations set title", ["A title", "{}", "c-r"]],
  ["update messages set metadata", ['{"turn_id": "t-2"}', 1]],
  ["update runtime_sessions set persona = ?, updated_at", ["coach", LATER, "s-own-r"]],
  ["update runtime_sessions set metadata = ?, updated_at", ["{}", LATER, "s-own-r"]],
  ["update runtime_sessions set persona = ?, metadata", ["coach", "{}", LATER, "s-own-r"]],
  // The two upserts of a session's row, the journey it is filed under given again.
  [
    "insert into runtime_sessions (session_id, conversation_id, interface, mirror_active, persona, journey, active, started_at, updated_at, closed_at, metadata) values (?, ?, ?, 0,",
    ["s-own-r", "c-r", "pi", "coach", RESIDUE, LATER, LATER],
  ],
  [
    "insert into runtime_sessions (session_id, conversation_id, interface, mirror_active, persona, journey, active, started_at, updated_at, closed_at, metadata) values (?, ?, ?, ?,",
    ["s-own-r", "c-r", "pi", 1, "coach", RESIDUE, 1, LATER, LATER, null, "{}"],
  ],
];

test("no statement a turn may form breaks the confirmation", () => {
  const dbPath = home();
  const shown = previewJourneyDeletion(dbPath, { journeyId: RESIDUE });
  const statements = turnWriterStatements();
  for (const statement of statements) {
    const runs = TURN.filter(([begins]) => statement.startsWith(begins));
    assert.equal(runs.length, 1, `this test says how to run: ${statement}`);
    change(dbPath, (db) => db.prepare(statement).run(...(runs[0]?.[1] ?? [])));
    assert.equal(digest(dbPath), shown.digest, statement);
  }
  assert.equal(TURN.length, statements.length, "and runs none that a turn may not form");

  // The conversation went on, the preview counts it so, and the confirmation still holds.
  const after = previewJourneyDeletion(dbPath, { journeyId: RESIDUE });
  assert.equal(after.contents.messages, shown.contents.messages + 1);
  assert.equal(after.contents.llm_calls, shown.contents.llm_calls + 1);
  const receipt = deleteJourneyWithRecords(dbPath, {
    journeyId: RESIDUE,
    expectedDigest: shown.digest,
  });
  assert.deepEqual(receipt.deleted.contents, after.contents, "the receipt counts what went");
});

test("a conversation or a session that joins the journey breaks it", () => {
  for (const [label, statement] of [
    [
      "a conversation",
      `INSERT INTO conversations (id, started_at, interface, journey) VALUES ('c-2', '${LATER}', 'pi', '${RESIDUE}')`,
    ],
    [
      "a session",
      `INSERT INTO runtime_sessions (session_id, journey, started_at, updated_at) VALUES ('s-2', '${RESIDUE}', '${LATER}', '${LATER}')`,
    ],
  ] as const) {
    const dbPath = home();
    const shown = digest(dbPath);
    change(dbPath, (db) => db.exec(statement));
    assert.notEqual(digest(dbPath), shown, label);
  }
});

test("a snapshot that holds less than the home is refused, though the records are the same", () => {
  // Inside the transaction nothing goes on, so there the counts must be equal too.
  const dbPath = home();
  const shown = previewJourneyDeletion(dbPath, { journeyId: RESIDUE });
  const contents = { ...shown.contents, messages: shown.contents.messages + 1 };
  assert.throws(
    () => verifiedJourneyDeletionBackup(dbPath, { ...shown, contents }),
    (error: unknown) =>
      error instanceof JourneyCallRejectedError && error.reason === "backup_failed",
  );
});
