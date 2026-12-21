// CR237 — a host's turn in a persona's Conversation (CV-015.DS-001, C3).
//
// The turn keeps its held persona: no routing call moves it, no Journey is
// resolved or loaded, the global sticky defaults are not written, and a
// mismatched persona is refused before anything is written. Reception still
// runs and still decides identity and shadow.

import assert from "node:assert/strict";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { ensureConversation } from "#conversation/hostCalls.ts";
import { openDatabaseReadOnly } from "#db/database.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";
import { deliverMirrorContext, MirrorContextRejectedError } from "#mirror/deliverContext.ts";
import { DELIVERED_LINE_PREFIX } from "#mirror/doorman.ts";
import type { PersonaRouter } from "#mirror/personaRouter.ts";
import type { EmbeddingProvider, EmbeddingResult } from "#providers/embedding.ts";
import type { LlmProvider, LlmRequest, LlmResponse } from "#providers/llm.ts";

const SESSION = "/sessions/desktop-persona-0001.jsonl";
const PERSONA = "estrategista";

class CountingEmbedding implements EmbeddingProvider {
  calls = 0;
  async embed(): Promise<EmbeddingResult> {
    this.calls += 1;
    const vector = Array(1536).fill(0);
    vector[3] = 1;
    return { vector, promptTokens: 5 };
  }
}

class QuietReception implements LlmProvider {
  calls: LlmRequest[] = [];
  async complete(request: LlmRequest): Promise<LlmResponse> {
    this.calls.push(request);
    return { content: '{"personas": [], "journey": null}', model: "test/reception" };
  }
}

const providers = () => ({ embedding: new CountingEmbedding(), llm: new QuietReception() });

function countingRouter(persona: string): PersonaRouter & { calls: number } {
  const router = {
    calls: 0,
    async route() {
      router.calls += 1;
      return { persona, outcome: "chosen" as const };
    },
  };
  return router;
}

function personaHome(): { dbPath: string; root: string } {
  const root = tempDir("mirror-persona-deliver-");
  const homePath = join(root, "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  const dbPath = join(homePath, "memory.db");
  const db = new DatabaseSync(dbPath);
  const present = db
    .prepare("SELECT 1 FROM identity WHERE layer = 'persona' AND key = ?")
    .get(PERSONA);
  if (!present) {
    db.prepare(
      "INSERT INTO identity (id, layer, key, content, created_at, updated_at) VALUES (?, 'persona', ?, ?, ?, ?)",
    ).run(
      "persona-estrategista",
      PERSONA,
      `# ${PERSONA}`,
      "2026-10-28T00:00:00Z",
      "2026-10-28T00:00:00Z",
    );
  }
  db.close();
  ensureConversation(dbPath, {
    sessionId: SESSION,
    personaId: PERSONA,
    title: "Talk",
    interface: "mirror-desktop-ts",
  });
  return { dbPath, root };
}

function stickyDefaults(dbPath: string): Record<string, unknown> | undefined {
  const db = openDatabaseReadOnly(dbPath);
  try {
    const row = db
      .prepare("SELECT * FROM runtime_sessions WHERE session_id = '__global_sticky_defaults__'")
      .get();
    return row ? { ...row } : undefined;
  } finally {
    db.close();
  }
}

test("a persona's first turn holds the persona, loads no Journey, and writes no sticky defaults", async () => {
  const { dbPath } = personaHome();
  const router = countingRouter("writer");
  const used = { ...providers(), personaRouter: router };
  const delivered = await deliverMirrorContext(
    dbPath,
    {
      sessionId: SESSION,
      prompt: "Como você pensa a relação entre trabalho e identidade?",
      personaId: PERSONA,
    },
    { providers: used },
  );
  assert.equal(delivered.kind, "full");
  assert.equal(delivered.persona, PERSONA);
  assert.equal(delivered.journey, null);
  assert.ok(
    delivered.block.startsWith(`${DELIVERED_LINE_PREFIX}: full`),
    delivered.block.slice(0, 120),
  );
  assert.ok(delivered.block.includes(`sign ◇ ${PERSONA}`), delivered.block.split("\n")[0]);
  assert.ok(!delivered.block.includes("=== journey/"), "no Journey layer in the context");
  assert.equal(router.calls, 0, "no routing call moved the persona");
  assert.equal(used.llm.calls.length, 1, "reception still ran");
  assert.equal(stickyDefaults(dbPath), undefined, "no global sticky defaults written");
});

test("a persona's delta turn keeps the persona and makes no routing call", async () => {
  const { dbPath } = personaHome();
  const router = countingRouter("writer");
  const used = { ...providers(), personaRouter: router };
  await deliverMirrorContext(
    dbPath,
    { sessionId: SESSION, prompt: "Primeira pergunta", personaId: PERSONA },
    { providers: used },
  );
  const delta = await deliverMirrorContext(
    dbPath,
    { sessionId: SESSION, prompt: "E a segunda?", personaId: PERSONA },
    { providers: used },
  );
  assert.equal(delta.kind, "delta");
  assert.equal(delta.persona, PERSONA);
  assert.equal(delta.journey, null);
  assert.ok(delta.block.includes("journey: none"), delta.block.split("\n")[0]);
  assert.equal(router.calls, 0, "no routing call moved the persona");
});

test("deliverMirrorContext refuses a persona that is not the Conversation's", async () => {
  const { dbPath } = personaHome();
  const db = new DatabaseSync(dbPath);
  db.prepare(
    "INSERT INTO identity (id, layer, key, content, created_at, updated_at) VALUES (?, 'persona', ?, ?, ?, ?)",
  ).run("persona-other", "other", "# Other", "2026-10-28T00:00:00Z", "2026-10-28T00:00:00Z");
  db.close();
  await assert.rejects(
    deliverMirrorContext(
      dbPath,
      { sessionId: SESSION, prompt: "x", personaId: "other" },
      { providers: providers() },
    ),
    (error: unknown) =>
      error instanceof MirrorContextRejectedError && error.reason === "persona_mismatch",
  );
});

test("deliverMirrorContext refuses a turn with both journeyId and personaId", async () => {
  const { dbPath } = personaHome();
  await assert.rejects(
    deliverMirrorContext(
      dbPath,
      { sessionId: SESSION, prompt: "x", journeyId: "work-and-craft", personaId: PERSONA },
      { providers: providers() },
    ),
    (error: unknown) =>
      error instanceof MirrorContextRejectedError && error.reason === "invalid_request",
  );
});
