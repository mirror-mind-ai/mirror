// What a journey's deletion leaves of the words it took (CR255).
//
// No row held them, and they were still there, in three places. The search index marks
// a deleted memory and keeps its words, and as the index is live content every copy of
// the database made afterwards carried them, the daily archive among them. SQLite does
// not overwrite what it frees, so the messages stayed readable in the file. And with
// another window open, a small deletion stayed in the write-ahead log, over a file that
// was as it had been.
//
// The words here are random letters, so that one found is one of the deleted ones, and
// finding none is not luck.

import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { snapshotDatabaseTo } from "#db/database.ts";
import { openLiveWriteDatabase } from "#frontDoor/liveBackup.ts";
import { storedWords } from "#helpers/searchIndex.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";
import { addJourney } from "#journey/journeyCalls.ts";
import { deleteJourneyWithRecords, previewJourneyDeletion } from "#journey/journeyDeletion.ts";

const NOW = "2026-12-30T12:00:00.000000Z";
const LETTERS = "abcdefghijklmnopqrstuvwxyz";
const word = (): string => Array.from({ length: 14 }, () => LETTERS[randomInt(26)]).join("");
const text = (): string => Array.from({ length: 8 }, word).join(" ");

interface World {
  dbPath: string;
  /** What was said and learned in the journey that goes, a text a record. */
  doomed: string[];
  /** The memories of the journey that stays. */
  kept: string[];
}

/** Two journeys, with `size` memories and messages each, written as Mirror writes them. */
function world(size: number): World {
  const homePath = join(tempDir("mirror-deletion-forgets-"), "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  const dbPath = join(homePath, "memory.db");
  const said: Record<string, string[]> = { doomed: [], keeper: [] };
  for (const journey of Object.keys(said)) {
    addJourney(dbPath, { slug: journey, name: journey, description: "A journey full of words." });
    const db = openLiveWriteDatabase(dbPath);
    db.prepare(
      "INSERT INTO conversations (id, started_at, interface, journey) VALUES (?, ?, 'test', ?)",
    ).run(`c-${journey}`, NOW, journey);
    for (let at = 0; at < size; at += 1) {
      const [message, memory] = [text(), text()];
      db.prepare(
        "INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES (?, ?, 'user', ?, ?)",
      ).run(`m-${journey}-${at}`, `c-${journey}`, message, NOW);
      db.prepare(
        "INSERT INTO memories (id, memory_type, title, content, journey, created_at) VALUES (?, 'note', 't', ?, ?, ?)",
      ).run(`e-${journey}-${at}`, memory, journey, NOW);
      said[journey]?.push(memory, message);
    }
    db.close();
  }
  return {
    dbPath,
    doomed: said.doomed ?? [],
    kept: (said.keeper ?? []).filter((_, index) => index % 2 === 0),
  };
}

function deleteDoomed(dbPath: string): void {
  const { digest } = previewJourneyDeletion(dbPath, { journeyId: "doomed" });
  deleteJourneyWithRecords(dbPath, { journeyId: "doomed", expectedDigest: digest });
}

/** How many of `texts` can be read, whole, in the bytes of the file at `path`. */
function readableIn(path: string, texts: readonly string[]): number {
  if (!existsSync(path)) return 0;
  const bytes = readFileSync(path).toString("latin1");
  return texts.filter((said) => bytes.includes(said)).length;
}

/** The words of the memories in `dbPath`, by the index's own rule for these letters. */
function wordsOfMemories(dbPath: string): Set<string> {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const rows = db.prepare("SELECT title, content, context FROM memories").all();
    return new Set(
      rows.flatMap((row) =>
        [row.title, row.content, row.context].flatMap((value) =>
          typeof value === "string" ? (value.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []) : [],
        ),
      ),
    );
  } finally {
    db.close();
  }
}

function assertForgotten({ dbPath, doomed, kept }: World): void {
  assert.deepEqual([...storedWords(dbPath)].sort(), [...wordsOfMemories(dbPath)].sort());
  assert.equal(readableIn(dbPath, doomed), 0, "nothing it took is readable in the file");
  assert.equal(readableIn(`${dbPath}-wal`, doomed), 0, "nor in its log");
  assert.ok(readableIn(dbPath, kept) > 0, "and this finds what is there");
}

test("the search index, the file and every later copy forget what a deletion takes", () => {
  const w = world(150);
  // The reader of the index is right about one it can check: it stores what the memories say.
  const before = storedWords(w.dbPath);
  assert.deepEqual([...before].sort(), [...wordsOfMemories(w.dbPath)].sort());
  assert.ok(before.size > 2000, `the index stores ${before.size} words`);

  deleteDoomed(w.dbPath);

  assertForgotten(w);
  // What the next archive is made of.
  const copy = join(tempDir("mirror-deletion-later-copy-"), "copy.db");
  snapshotDatabaseTo(w.dbPath, copy);
  assertForgotten({ ...w, dbPath: copy });
});

test("a search finds each memory that stays, and none that went", () => {
  const w = world(40);
  deleteDoomed(w.dbPath);
  const db = new DatabaseSync(w.dbPath, { readOnly: true });
  try {
    const found = (term: string) =>
      db
        .prepare(
          "SELECT m.content FROM memories_fts f JOIN memories m ON m.rowid = f.rowid WHERE memories_fts MATCH ?",
        )
        .all(term)
        .map((row) => row.content);
    for (const memory of w.kept) assert.deepEqual(found(memory.split(" ")[3] ?? ""), [memory]);
    for (const gone of w.doomed) assert.deepEqual(found(gone.split(" ")[3] ?? ""), []);
  } finally {
    db.close();
  }
});

test("a small deletion with another window open is in the file, and not only in its log", () => {
  const w = world(3);
  const window = new DatabaseSync(w.dbPath, { readOnly: true });
  try {
    window.prepare("SELECT COUNT(*) FROM memories").get();
    deleteDoomed(w.dbPath);
    assertForgotten(w);
  } finally {
    window.close();
  }
});

test("a window in the middle of a read does not hold the deletion up, and Mirror's next write clears it", () => {
  const w = world(3);
  const window = new DatabaseSync(w.dbPath, { readOnly: true });
  try {
    window.exec("BEGIN");
    window.prepare("SELECT COUNT(*) FROM memories").get();
    const started = performance.now();
    deleteDoomed(w.dbPath);
    assert.ok(performance.now() - started < 10_000, "far less than the 30 s a lock waits");
    window.exec("COMMIT");
  } finally {
    window.close();
  }
  assert.ok(readableIn(w.dbPath, w.doomed) > 0, "the file waits for the window");
  addJourney(w.dbPath, { slug: "next", name: "next", description: "The next thing written." });
  assertForgotten(w);
});
