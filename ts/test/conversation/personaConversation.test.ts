// CR236 — a host holds a Conversation to a persona (CV-015.DS-001, C1 and C2).
//
// `ensureConversation` and `appendConversationMessages` take a persona subject
// beside the Journey one, and the Journey calls refuse a persona's
// Conversation. The row has no Journey, the held persona lives in its metadata
// apart from the persona that last answered, and a seam that names the other
// subject is refused, never silently moved.

import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";

import {
  appendConversationMessages,
  ConversationCallRejectedError,
  ensureConversation,
  rebindConversationJourney,
} from "#conversation/hostCalls.ts";
import { bootstrapDatabase } from "#db/bootstrap.ts";
import { openDatabaseReadOnly } from "#db/database.ts";
import { tempDir } from "#helpers/tempDir.ts";

const PERSONA = "estrategista";
const OTHER = "software-engineer";
const JOURNEY = "journey-one";

/** A fresh home with two personas and one Journey, so subjects can be named. */
function personaHome(prefix = "mirror-persona-conversation-"): string {
  const dbPath = join(tempDir(prefix), "memory.db");
  const db = bootstrapDatabase(dbPath);
  for (const [id, key] of [
    ["persona-estrategista", PERSONA],
    ["persona-software-engineer", OTHER],
  ] as const) {
    db.prepare(
      "INSERT INTO identity (id, layer, key, content, created_at, updated_at) VALUES (?, 'persona', ?, ?, ?, ?)",
    ).run(id, key, `# ${key}`, "2026-10-28T00:00:00Z", "2026-10-28T00:00:00Z");
  }
  db.prepare(
    "INSERT INTO identity (id, layer, key, content, created_at, updated_at) VALUES (?, 'journey', ?, ?, ?, ?)",
  ).run("journey-journey-one", JOURNEY, "# One", "2026-10-28T00:00:00Z", "2026-10-28T00:00:00Z");
  db.close();
  return dbPath;
}

function conversationRow(dbPath: string, id: string): Record<string, unknown> | undefined {
  const db = openDatabaseReadOnly(dbPath);
  try {
    const found = db.prepare("SELECT * FROM conversations WHERE id = ?").get(id);
    return found ? { ...found } : undefined;
  } finally {
    db.close();
  }
}

function count(dbPath: string, table: "conversations"): number {
  const db = openDatabaseReadOnly(dbPath);
  try {
    return Number(db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get()?.n);
  } finally {
    db.close();
  }
}

function rejection(fn: () => unknown): string {
  try {
    fn();
  } catch (error) {
    if (error instanceof ConversationCallRejectedError) return error.reason;
    throw error;
  }
  throw new Error("expected a rejection");
}

function personaPayload(overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: "1.1.0",
    conversationId: "conv-1",
    personaId: PERSONA,
    sourceInterface: "desktop",
    messages: [{ id: "m-1", role: "user", content: "olá", createdAt: "2026-10-28T12:00:00Z" }],
    ...overrides,
  };
}

test("ensureConversation creates a persona's Conversation with no Journey, and is idempotent", () => {
  const dbPath = personaHome();
  const first = ensureConversation(dbPath, {
    sessionId: "s-1",
    personaId: PERSONA,
    title: "Talk",
    interface: "desktop",
  });
  assert.equal(first.personaId, PERSONA);
  assert.equal(first.journeyId, undefined);

  const row = conversationRow(dbPath, first.conversationId);
  assert.equal(row?.journey, null);
  assert.equal(row?.persona, PERSONA);
  assert.deepEqual(JSON.parse(String(row?.metadata)), {
    journey_authority: "host",
    held_persona: PERSONA,
  });

  const again = ensureConversation(dbPath, {
    sessionId: "s-1",
    personaId: PERSONA,
    title: "Talk",
    interface: "desktop",
  });
  assert.equal(again.conversationId, first.conversationId);
});

test("ensureConversation refuses a persona that does not exist, and writes nothing", () => {
  const dbPath = personaHome();
  assert.equal(
    rejection(() =>
      ensureConversation(dbPath, {
        sessionId: "s-1",
        personaId: "ghost",
        title: "x",
        interface: "desktop",
      }),
    ),
    "unknown_persona",
  );
  assert.equal(count(dbPath, "conversations"), 0);
});

test("ensureConversation requires exactly one of journeyId and personaId", () => {
  const dbPath = personaHome();
  assert.equal(
    rejection(() =>
      ensureConversation(dbPath, { sessionId: "s-1", title: "x", interface: "desktop" }),
    ),
    "invalid_request",
  );
  assert.equal(
    rejection(() =>
      ensureConversation(dbPath, {
        sessionId: "s-1",
        journeyId: JOURNEY,
        personaId: PERSONA,
        title: "x",
        interface: "desktop",
      }),
    ),
    "invalid_request",
  );
});

test("ensureConversation refuses the other subject over a live Conversation, in both directions", () => {
  const dbPath = personaHome();
  const journey = ensureConversation(dbPath, {
    sessionId: "s-1",
    journeyId: JOURNEY,
    title: "x",
    interface: "desktop",
  });
  assert.equal(
    rejection(() =>
      ensureConversation(dbPath, {
        sessionId: "s-1",
        personaId: PERSONA,
        title: "x",
        interface: "desktop",
      }),
    ),
    "subject_mismatch",
  );
  assert.equal(conversationRow(dbPath, journey.conversationId)?.journey, JOURNEY);

  const persona = ensureConversation(dbPath, {
    sessionId: "s-2",
    personaId: PERSONA,
    title: "x",
    interface: "desktop",
  });
  assert.equal(
    rejection(() =>
      ensureConversation(dbPath, {
        sessionId: "s-2",
        journeyId: JOURNEY,
        title: "x",
        interface: "desktop",
      }),
    ),
    "subject_mismatch",
  );
  assert.equal(conversationRow(dbPath, persona.conversationId)?.journey, null);
});

test("appendConversationMessages accepts a persona subject in 1.1.0 and refuses a mismatch", () => {
  const dbPath = personaHome();
  const conversation = ensureConversation(dbPath, {
    sessionId: "s-1",
    personaId: PERSONA,
    title: "x",
    interface: "desktop",
  });

  const accepted = appendConversationMessages(
    dbPath,
    personaPayload({ conversationId: conversation.conversationId }),
  );
  assert.equal(accepted.status, "accepted");
  assert.equal(accepted.personaId, PERSONA);

  const wrongPersona = appendConversationMessages(
    dbPath,
    personaPayload({ conversationId: conversation.conversationId, personaId: OTHER }),
  );
  assert.equal(wrongPersona.status, "rejected");
  assert.equal((wrongPersona as { reason: string }).reason, "persona_mismatch");

  const journeyRequest = appendConversationMessages(dbPath, {
    schemaVersion: "1.0.0",
    conversationId: conversation.conversationId,
    journeyId: JOURNEY,
    sourceInterface: "desktop",
    messages: [{ id: "m-2", role: "user", content: "olá", createdAt: "2026-10-28T12:00:00Z" }],
  });
  assert.equal(journeyRequest.status, "rejected");
  assert.equal((journeyRequest as { reason: string }).reason, "journey_mismatch");
});

test("rebindConversationJourney refuses a persona's Conversation", () => {
  const dbPath = personaHome();
  const conversation = ensureConversation(dbPath, {
    sessionId: "s-1",
    personaId: PERSONA,
    title: "x",
    interface: "desktop",
  });
  assert.equal(
    rejection(() =>
      rebindConversationJourney(dbPath, {
        conversationId: conversation.conversationId,
        journeyId: JOURNEY,
      }),
    ),
    "conversation_unavailable",
  );
});
