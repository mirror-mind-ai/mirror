// CR233 — the narrowed handle a turn's writes go through.
//
// A logged prompt, a logged reply, and the doorman's delivery used to open the
// database behind a copy of the whole of it. They now open a handle that can
// form a turn's statements and no other, so there is nothing a copy would undo.
// These tests pin both lists. The accepted one was recorded from the turn
// commands' own suites (CR233's Evidence), and the statements are matched
// whole: nothing rides behind an accepted beginning.

import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";

import { bootstrapDatabase } from "#db/bootstrap.ts";
import {
  narrowToTurnWrites,
  openDatabaseForTurnWrites,
  openDatabaseReadOnly,
  StatementRefusedError,
} from "#db/database.ts";
import { tempDir } from "#helpers/tempDir.ts";

function home(): string {
  const dbPath = join(tempDir("mirror-turn-handle-"), "memory.db");
  const db = bootstrapDatabase(dbPath);
  db.prepare(
    "INSERT INTO conversations (id, title, started_at, interface, journey) VALUES (?, ?, ?, ?, ?)",
  ).run("conv-turn-0001", "Kept", "2026-12-08T00:00:00Z", "test", "journey-one");
  db.close();
  return dbPath;
}

// As the turn's modules write them, line breaks included.
const NEW_CONVERSATION = `INSERT INTO conversations
         (id, title, started_at, ended_at, interface, persona, journey, summary, tags, metadata)
       VALUES (?, ?, ?, NULL, ?, ?, ?, NULL, NULL, NULL)`;
const NEW_MESSAGE = `INSERT INTO messages (id, conversation_id, role, content, created_at, token_count, metadata)
     VALUES (?, ?, ?, ?, ?, NULL, ?)`;
const LEDGER_ROW = `INSERT INTO llm_calls (
        id, role, model, prompt, response,
        prompt_tokens, completion_tokens, latency_ms, cost_usd,
        conversation_id, session_id, called_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
const SESSION_BOUND = `INSERT INTO runtime_sessions
         (session_id, conversation_id, interface, mirror_active, persona, journey,
          active, started_at, updated_at, closed_at, metadata)
       VALUES (?, ?, ?, 0, ?, ?, 1, ?, ?, NULL, NULL)
       ON CONFLICT(session_id) DO UPDATE SET
         conversation_id = excluded.conversation_id,
         interface = excluded.interface,
         persona = COALESCE(excluded.persona, runtime_sessions.persona),
         journey = COALESCE(excluded.journey, runtime_sessions.journey),
         active = 1,
         closed_at = NULL,
         updated_at = excluded.updated_at`;
const SESSION_ROW = `INSERT INTO runtime_sessions
       (session_id, conversation_id, interface, mirror_active, persona, journey,
        active, started_at, updated_at, closed_at, metadata)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(session_id) DO UPDATE SET
       conversation_id = excluded.conversation_id,
       interface = excluded.interface,
       mirror_active = excluded.mirror_active,
       persona = excluded.persona,
       journey = excluded.journey,
       active = excluded.active,
       updated_at = excluded.updated_at,
       closed_at = excluded.closed_at,
       metadata = excluded.metadata`;

const ACCEPTED = [
  // Any one read.
  "SELECT * FROM runtime_sessions WHERE session_id = ?",
  "  select   title, metadata\n FROM conversations WHERE id = ?  ;",
  "SELECT m.id FROM memories_fts f JOIN memories m ON m.rowid = f.rowid WHERE memories_fts MATCH ? ORDER BY bm25(memories_fts) LIMIT ?",
  // A conversation, its messages, and the ledger: rows added.
  NEW_CONVERSATION,
  NEW_MESSAGE,
  LEDGER_ROW,
  // The session's row: the two upserts, and its columns one at a time.
  SESSION_BOUND,
  SESSION_ROW,
  "UPDATE runtime_sessions SET persona = ?, updated_at = ? WHERE session_id = ?",
  "UPDATE runtime_sessions SET metadata = ?, updated_at = ? WHERE session_id = ?",
  "UPDATE runtime_sessions SET persona = ?, metadata = ?, updated_at = ? WHERE session_id = ?",
  // A conversation's provisional title, and the turn a queued prompt ran as.
  "UPDATE conversations SET title = ?, metadata = ? WHERE id = ?",
  "UPDATE messages SET metadata = ? WHERE rowid = ?",
];

const REFUSED: Record<string, string[]> = {
  "any DELETE, a session row's included": [
    "DELETE FROM runtime_sessions WHERE session_id = ?",
    "DELETE FROM conversations WHERE id = ?",
    "DELETE FROM messages",
    "DELETE FROM memories WHERE id = ?",
    "DELETE FROM llm_calls",
  ],
  "a write to what a person wrote, or to another table": [
    "INSERT INTO identity (layer, key, content) VALUES (?, ?, ?)",
    "UPDATE identity SET content = ? WHERE layer = ? AND key = ?",
    "INSERT INTO memories (id) VALUES (?)",
    "UPDATE memories SET content = ? WHERE id = ?",
    "UPDATE memories SET use_count = use_count + 1 WHERE id = ?",
    "INSERT INTO memory_access_log (memory_id, accessed_at, access_context) VALUES (?, ?, ?)",
    "INSERT INTO tasks (id) VALUES (?)",
    "INSERT INTO attachments (id) VALUES (?)",
    "UPDATE consolidations SET status = ? WHERE id = ?",
    "INSERT INTO _ext_bindings (extension_id) VALUES (?)",
  ],
  "a message's words, or its place": [
    "UPDATE messages SET content = ? WHERE rowid = ?",
    "UPDATE messages SET conversation_id = ? WHERE rowid = ?",
    "UPDATE messages SET metadata = ?, content = ? WHERE rowid = ?",
  ],
  "an upsert on anything but the session's row": [
    `${NEW_MESSAGE} ON CONFLICT(id) DO UPDATE SET content = excluded.content`,
    `${NEW_CONVERSATION} ON CONFLICT(id) DO UPDATE SET title = excluded.title`,
    `${LEDGER_ROW} ON CONFLICT(id) DO UPDATE SET prompt = excluded.prompt`,
  ],
  "an accepted statement with more text behind it": [
    "UPDATE runtime_sessions SET metadata = ?, updated_at = ? WHERE session_id = ? OR 1 = 1",
    "UPDATE conversations SET title = ?, metadata = ? WHERE id = ? OR 1 = 1",
    `${NEW_MESSAGE} RETURNING content`,
    `${SESSION_BOUND}, metadata = NULL`,
    `${SESSION_ROW}, started_at = excluded.started_at`,
  ],
  "another column, or a statement with no WHERE": [
    "UPDATE conversations SET ended_at = ? WHERE id = ?",
    "UPDATE conversations SET summary = ? WHERE id = ?",
    "UPDATE conversations SET title = ?, metadata = ?",
    "UPDATE runtime_sessions SET metadata = ?, updated_at = ?",
    "UPDATE runtime_sessions SET journey = ?, updated_at = ? WHERE session_id = ?",
    "UPDATE runtime_sessions SET updated_at = ? WHERE session_id = ?",
    "INSERT INTO conversations (id) VALUES (?)",
    "INSERT INTO messages (id, content) VALUES (?, ?)",
  ],
  "DDL, pragmas, and files": [
    "DROP TABLE conversations",
    "ALTER TABLE conversations ADD COLUMN x TEXT",
    "CREATE TABLE x (id TEXT)",
    "PRAGMA journal_mode=DELETE",
    "VACUUM",
    "ATTACH DATABASE 'other.db' AS other",
  ],
  "INSERT OR REPLACE, REPLACE, and INSERT … SELECT": [
    "INSERT OR REPLACE INTO messages (id, conversation_id, role, content, created_at, token_count, metadata) VALUES (?, ?, ?, ?, ?, NULL, ?)",
    "REPLACE INTO messages (id) VALUES (?)",
    "INSERT INTO messages (id) SELECT id FROM conversations",
  ],
  "a second statement, and a WITH": [
    "SELECT 1; DELETE FROM conversations",
    "WITH x AS (SELECT 1) DELETE FROM conversations",
    "WITH x AS (SELECT 1) SELECT * FROM x",
  ],
};

test("the handle prepares a turn's statements, each matched whole", () => {
  const db = openDatabaseForTurnWrites(home());
  try {
    for (const sql of ACCEPTED) assert.doesNotThrow(() => db.prepare(sql), sql);
  } finally {
    db.close();
  }
});

for (const [kind, statements] of Object.entries(REFUSED)) {
  test(`the handle refuses ${kind}`, () => {
    const db = openDatabaseForTurnWrites(home());
    try {
      for (const sql of statements) {
        assert.throws(() => db.prepare(sql), StatementRefusedError, sql);
      }
    } finally {
      db.close();
    }
  });
}

test("exec runs transaction control and nothing else", () => {
  const dbPath = home();
  const db = openDatabaseForTurnWrites(dbPath);
  try {
    db.exec("BEGIN IMMEDIATE");
    db.exec("ROLLBACK");
    db.exec("BEGIN IMMEDIATE");
    db.exec("COMMIT");
    for (const sql of [
      "DELETE FROM conversations",
      "DROP TABLE messages",
      "BEGIN; DELETE FROM conversations",
      "VACUUM",
      "PRAGMA foreign_keys=OFF",
    ]) {
      assert.throws(() => db.exec(sql), StatementRefusedError, sql);
    }
  } finally {
    db.close();
  }
  const reader = openDatabaseReadOnly(dbPath);
  try {
    assert.equal(reader.prepare("SELECT COUNT(*) AS n FROM conversations").get()?.n, 1);
  } finally {
    reader.close();
  }
});

test("what it accepts, it writes", () => {
  const dbPath = home();
  const db = openDatabaseForTurnWrites(dbPath);
  try {
    db.exec("BEGIN IMMEDIATE");
    db.prepare(NEW_MESSAGE).run(
      "msg-turn-0001",
      "conv-turn-0001",
      "user",
      "a prompt",
      "2026-12-08T00:00:01Z",
      null,
    );
    db.prepare("UPDATE conversations SET title = ?, metadata = ? WHERE id = ?").run(
      "Retitled",
      null,
      "conv-turn-0001",
    );
    db.exec("COMMIT");
  } finally {
    db.close();
  }
  const reader = openDatabaseReadOnly(dbPath);
  try {
    assert.deepEqual(
      reader
        .prepare(
          "SELECT c.title, m.content FROM messages m JOIN conversations c ON c.id = m.conversation_id",
        )
        .all(),
      [{ title: "Retitled", content: "a prompt" }],
    );
  } finally {
    reader.close();
  }
});

test("a refusal names the statement and nothing a person typed", () => {
  const db = openDatabaseForTurnWrites(home());
  try {
    assert.throws(
      () => db.prepare("DELETE FROM messages WHERE content = ?"),
      (error: unknown) => {
        assert.ok(error instanceof StatementRefusedError);
        assert.equal(error.name, "StatementRefusedError");
        assert.match(error.message, /refused: DELETE FROM messages WHERE content = \?$/);
        return true;
      },
    );
  } finally {
    db.close();
  }
});

test("any writable handle can be narrowed to a turn's writes, and a narrowed one is left as it is", () => {
  const dbPath = home();
  const whole = bootstrapDatabase(dbPath);
  try {
    assert.doesNotThrow(() => whole.prepare("DELETE FROM messages WHERE id = ?"));
    const turn = narrowToTurnWrites(whole);
    assert.throws(() => turn.prepare("DELETE FROM messages WHERE id = ?"), StatementRefusedError);
    assert.doesNotThrow(() => turn.prepare(NEW_MESSAGE));
    assert.equal(narrowToTurnWrites(turn), turn);
    // The handle it was made from is not changed by having a narrowed view.
    assert.doesNotThrow(() => whole.prepare("DELETE FROM messages WHERE id = ?"));
  } finally {
    whole.close();
  }
});
