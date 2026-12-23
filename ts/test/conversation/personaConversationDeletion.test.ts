// CR242: a host deletes a Conversation held to a persona (CR236) by naming that
// persona, behind the backup a Journey's deletion takes (CR234), in a home
// `createHome` made. A Journey's deletion answers as before.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import {
  ConversationCallRejectedError,
  deleteConversation,
  ensureConversation,
} from "#conversation/hostCalls.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";

const HOST = "mirror-desktop-ts";
const JOURNEY = "personal-growth";

function home(): string {
  const homePath = join(tempDir("mirror-persona-conversation-deletion-"), "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  return join(homePath, "memory.db");
}

function withMessage(dbPath: string, conversationId: string): string {
  const db = new DatabaseSync(dbPath);
  try {
    db.prepare(
      "INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES (?, ?, 'user', 'hi', ?)",
    ).run(`${conversationId}-m`, conversationId, "2026-12-22T10:00:00Z");
  } finally {
    db.close();
  }
  return conversationId;
}

function held(dbPath: string, persona: string, session: string): string {
  const { conversationId } = ensureConversation(dbPath, {
    sessionId: session,
    personaId: persona,
    title: "At the desk",
    interface: HOST,
  });
  return withMessage(dbPath, conversationId);
}

function journeys(dbPath: string, session: string): string {
  const { conversationId } = ensureConversation(dbPath, {
    sessionId: session,
    journeyId: JOURNEY,
    title: "In the Journey",
    interface: HOST,
  });
  return withMessage(dbPath, conversationId);
}

/** An older Conversation with no subject at all. */
function older(dbPath: string): string {
  const db = new DatabaseSync(dbPath);
  try {
    db.prepare(
      "INSERT INTO conversations (id, title, started_at, interface, journey, metadata) VALUES ('conv-older-0001', 'Old', '2026-01-01T00:00:00Z', ?, NULL, NULL)",
    ).run(HOST);
  } finally {
    db.close();
  }
  return withMessage(dbPath, "conv-older-0001");
}

function state(dbPath: string): string {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    return JSON.stringify(
      ["conversations", "messages", "runtime_sessions"].map((table) =>
        db.prepare(`SELECT * FROM ${table} ORDER BY 1`).all(),
      ),
    );
  } finally {
    db.close();
  }
}

function backups(dbPath: string): string[] {
  const dir = join(dbPath, "..", "backups");
  return existsSync(dir)
    ? readdirSync(dir).filter((name) => name.startsWith("pre-conversation-deletion-"))
    : [];
}

function session(dbPath: string, id: string): Record<string, unknown> | undefined {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const row = db.prepare("SELECT * FROM runtime_sessions WHERE session_id = ?").get(id);
    return row ? { ...row } : undefined;
  } finally {
    db.close();
  }
}

function rejection(call: () => unknown): string {
  try {
    call();
  } catch (error) {
    if (error instanceof ConversationCallRejectedError) return error.reason;
    throw error;
  }
  throw new Error("the call was not refused");
}

test("a held Conversation is deleted by its persona, behind a verified backup, its session closed", () => {
  const dbPath = home();
  const id = held(dbPath, "strategist", "s-strategist");
  const receipt = deleteConversation(dbPath, { conversationId: id, personaId: "strategist" });

  assert.deepEqual(Object.keys(receipt).sort(), ["backup", "conversationId", "personaId"]);
  assert.equal(receipt.conversationId, id);
  assert.equal(receipt.personaId, "strategist");
  assert.deepEqual(backups(dbPath), [receipt.backup.path.split("/").at(-1)]);
  assert.equal(
    createHash("sha256").update(readFileSync(receipt.backup.path)).digest("hex"),
    receipt.backup.sha256,
  );
  const after = session(dbPath, "s-strategist");
  assert.equal(after?.conversation_id, null);
  assert.equal(after?.active, 0);
  assert.ok(!state(dbPath).includes(id), "nothing of it is left");
});

test("a held Conversation is refused for another persona and for a Journey, and nothing is backed up", () => {
  const dbPath = home();
  const id = held(dbPath, "strategist", "s-strategist");
  const before = state(dbPath);
  assert.equal(
    rejection(() => deleteConversation(dbPath, { conversationId: id, personaId: "coach" })),
    "conversation_unavailable",
  );
  assert.equal(
    rejection(() => deleteConversation(dbPath, { conversationId: id, journeyId: JOURNEY })),
    "conversation_unavailable",
  );
  assert.equal(state(dbPath), before);
  assert.deepEqual(backups(dbPath), []);
});

test("a Journey's Conversation is refused for a persona, and deleted as before for its Journey", () => {
  const dbPath = home();
  const id = journeys(dbPath, "s-journey");
  const before = state(dbPath);
  assert.equal(
    rejection(() => deleteConversation(dbPath, { conversationId: id, personaId: "strategist" })),
    "conversation_unavailable",
  );
  assert.equal(state(dbPath), before);
  assert.deepEqual(backups(dbPath), []);

  const receipt = deleteConversation(dbPath, { conversationId: id, journeyId: JOURNEY });
  assert.deepEqual(Object.keys(receipt), ["conversationId", "journeyId", "backup"]);
  assert.equal(receipt.journeyId, JOURNEY);
  assert.equal(session(dbPath, "s-journey")?.active, 0);
});

test("an older Conversation with no subject, and a Journey's that names a persona, are refused for it", () => {
  const dbPath = home();
  const id = older(dbPath);
  // No host makes this: a Journey's Conversation is never held, whatever its metadata says.
  const marked = journeys(dbPath, "s-marked");
  const db = new DatabaseSync(dbPath);
  db.prepare("UPDATE conversations SET metadata = ? WHERE id = ?").run(
    '{"held_persona": "strategist"}',
    marked,
  );
  db.close();
  const before = state(dbPath);
  for (const conversationId of [id, marked]) {
    assert.equal(
      rejection(() => deleteConversation(dbPath, { conversationId, personaId: "strategist" })),
      "conversation_unavailable",
    );
  }
  assert.equal(state(dbPath), before);
});

test("both subjects, neither, an empty one and an unknown persona are refused, and nothing is backed up", () => {
  const dbPath = home();
  const id = held(dbPath, "strategist", "s-strategist");
  const before = state(dbPath);
  const call = (request: Record<string, unknown>) => () =>
    deleteConversation(dbPath, { conversationId: id, ...request } as never);
  assert.equal(rejection(call({ personaId: "strategist", journeyId: JOURNEY })), "invalid_request");
  assert.equal(rejection(call({})), "invalid_request");
  assert.equal(rejection(call({ personaId: "" })), "invalid_request");
  assert.equal(rejection(call({ personaId: 7 })), "invalid_request");
  assert.equal(rejection(call({ personaId: "nobody" })), "unknown_persona");
  assert.equal(state(dbPath), before);
  assert.deepEqual(backups(dbPath), []);
});
