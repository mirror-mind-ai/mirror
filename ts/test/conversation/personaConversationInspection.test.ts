// CR243: `inspectConversation` says which persona holds a Conversation (CR236),
// in a home `createHome` made: the held persona, or null for a Conversation that
// holds none, a Journey's included. Every other field is as before.

import assert from "node:assert/strict";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { ensureConversation } from "#conversation/hostCalls.ts";
import { inspectConversation } from "#conversation/hostReads.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";

const HOST = "mirror-desktop-ts";

function home(): string {
  const homePath = join(tempDir("mirror-persona-conversation-inspection-"), "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  return join(homePath, "memory.db");
}

function sql(dbPath: string, statement: string, ...params: string[]): void {
  const db = new DatabaseSync(dbPath);
  try {
    db.prepare(statement).run(...params);
  } finally {
    db.close();
  }
}

/** What `inspectConversation` answered before CR243, read from the row. */
function today(dbPath: string, id: string) {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const row = db
      .prepare(
        "SELECT id, journey, title, started_at, ended_at, (SELECT COUNT(*) FROM messages WHERE conversation_id = c.id) AS n FROM conversations c WHERE id = ?",
      )
      .get(id) as Record<string, unknown>;
    return {
      conversationId: row.id,
      journeyId: row.journey,
      title: row.title,
      startedAt: row.started_at,
      endedAt: row.ended_at,
      messageCount: Number(row.n),
    };
  } finally {
    db.close();
  }
}

test("a held Conversation names its persona; a Journey's and an older one name none", () => {
  const dbPath = home();
  const held = ensureConversation(dbPath, {
    sessionId: "s-strategist",
    personaId: "strategist",
    title: "At the desk",
    interface: HOST,
  }).conversationId;
  const journeys = ensureConversation(dbPath, {
    sessionId: "s-journey",
    journeyId: "personal-growth",
    title: "In the Journey",
    interface: HOST,
  }).conversationId;
  sql(
    dbPath,
    "INSERT INTO conversations (id, title, started_at, interface, journey, metadata) VALUES ('conv-older-0001', NULL, '2026-01-01T00:00:00Z', ?, NULL, '{not json')",
    HOST,
  );
  sql(
    dbPath,
    "INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES ('m-1', ?, 'user', 'hi', '2026-12-22T10:00:00Z')",
    held,
  );

  for (const [id, personaId] of [
    [held, "strategist"],
    [journeys, null],
    ["conv-older-0001", null],
  ] as const) {
    assert.deepEqual(inspectConversation(dbPath, { conversationId: id }), {
      ...today(dbPath, id),
      personaId,
    });
  }
});

test("a Journey's Conversation whose metadata names a persona still names none", () => {
  const dbPath = home();
  const { conversationId } = ensureConversation(dbPath, {
    sessionId: "s-journey",
    journeyId: "personal-growth",
    title: "In the Journey",
    interface: HOST,
  });
  // No host makes this: a Journey's Conversation is never held.
  sql(
    dbPath,
    'UPDATE conversations SET metadata = \'{"held_persona": "strategist"}\' WHERE id = ?',
    conversationId,
  );
  assert.equal(inspectConversation(dbPath, { conversationId }).personaId, null);
});
