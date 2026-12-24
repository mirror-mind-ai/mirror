// CR244: a host names the persona that answers one turn of a Journey's
// Conversation (CV-015.DS-007, C11), in a home `createHome` made.
//
// The named persona takes the router's place: on a delta it is the turn's
// persona with no routing call; on a full load it goes in as `persona`, which
// `resolveMirrorDefaults` already honours. The Journey stays; the persona
// briefing and the panorama stay a held turn's. A request without it is
// answered as before, the routing call included.

import assert from "node:assert/strict";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { ensureConversation } from "#conversation/hostCalls.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";
import { deliverMirrorContext, MirrorContextRejectedError } from "#mirror/deliverContext.ts";
import type { PersonaRouter } from "#mirror/personaRouter.ts";
import type { EmbeddingProvider, EmbeddingResult } from "#providers/embedding.ts";
import type { LlmProvider, LlmRequest, LlmResponse } from "#providers/llm.ts";

const SESSION = "/sessions/desktop-journey-0001.jsonl";
const JOURNEY = "personal-growth";
const NAMED = "strategist";
const ROUTED = "writer";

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

function countingRouter(): PersonaRouter & { calls: number } {
  const router = {
    calls: 0,
    async route() {
      router.calls += 1;
      return { persona: ROUTED, outcome: "chosen" as const, model: "test/router" };
    },
  };
  return router;
}

function providers() {
  return {
    embedding: new CountingEmbedding(),
    llm: new QuietReception(),
    personaRouter: countingRouter(),
  };
}

function journeyHome(): string {
  const homePath = join(tempDir("mirror-named-persona-"), "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  const dbPath = join(homePath, "memory.db");
  ensureConversation(dbPath, {
    sessionId: SESSION,
    journeyId: JOURNEY,
    title: "In the Journey",
    interface: "mirror-desktop-ts",
  });
  return dbPath;
}

function turn(
  dbPath: string,
  used: ReturnType<typeof providers>,
  extra: Record<string, unknown>,
  prompt = "Como penso o próximo passo?",
) {
  return deliverMirrorContext(
    dbPath,
    { sessionId: SESSION, prompt, journeyId: JOURNEY, ...extra } as never,
    { providers: used },
  );
}

function routingRows(dbPath: string): number {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM llm_calls WHERE role = 'persona_routing'")
      .get() as { n: number };
    return Number(row.n);
  } finally {
    db.close();
  }
}

function sessionRow(dbPath: string, id: string): Record<string, unknown> | undefined {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const row = db.prepare("SELECT * FROM runtime_sessions WHERE session_id = ?").get(id);
    return row ? { ...row } : undefined;
  } finally {
    db.close();
  }
}

/** Every table's rows, to show a refused turn wrote nothing. */
function everything(dbPath: string): string {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all()
      .map((row) => String(row.name))
      .filter((name) => !name.startsWith("sqlite_") && !name.includes("_fts"));
    return JSON.stringify(
      tables.map((table) => [table, db.prepare(`SELECT * FROM "${table}"`).all()]),
    );
  } finally {
    db.close();
  }
}

async function reason(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof MirrorContextRejectedError) return error.reason;
    throw error;
  }
  throw new Error("the turn was not refused");
}

test("an ordinary turn takes the named persona, delivers its section, routes nothing and keeps the Journey", async () => {
  const dbPath = journeyHome();
  const used = providers();
  await turn(dbPath, used, {});
  assert.equal(used.personaRouter.calls, 1, "the first turn was routed, as today");

  const delta = await turn(dbPath, used, { namedPersona: NAMED }, "E agora, o que pesa mais?");
  assert.equal(delta.kind, "delta");
  const line = delta.block.split("\n")[0] ?? "";
  assert.ok(line.includes(`persona: ${NAMED} · journey: ${JOURNEY}`), line);
  assert.ok(line.includes(`sign ◇ ${NAMED}`), line);
  assert.ok(delta.block.includes(`=== persona/${NAMED} ===`), "its section is delivered");
  assert.equal(used.personaRouter.calls, 1, "the router was not called for the named turn");
  assert.equal(delta.persona, NAMED);
  assert.equal(delta.journey, JOURNEY);
  assert.equal(sessionRow(dbPath, SESSION)?.persona, NAMED, "the session records the turn's");
  assert.ok(!delta.block.includes("=== persona_briefing/"), "no persona briefing");
  assert.ok(!delta.block.includes("=== panorama"), "no panorama");
});

test("a first turn carries the named persona and the Journey, and routes nothing", async () => {
  const dbPath = journeyHome();
  const used = providers();
  const full = await turn(dbPath, used, { namedPersona: NAMED });
  assert.equal(full.kind, "full");
  assert.ok((full.block.split("\n")[0] ?? "").includes(`sign ◇ ${NAMED}`));
  assert.ok(full.block.includes(`=== persona/${NAMED} ===`), "the folder carries the persona");
  assert.ok(full.block.includes(`=== journey/${JOURNEY} ===`), "and the Journey");
  assert.equal(used.personaRouter.calls, 0);
  assert.equal(full.persona, NAMED);
  assert.equal(full.journey, JOURNEY);
  assert.ok(!full.block.includes("=== persona_briefing/"), "no persona briefing");
  assert.ok(!full.block.includes("=== panorama"), "no panorama");
  // The sticky defaults are written as for a routed turn.
  assert.equal(sessionRow(dbPath, "__global_sticky_defaults__")?.persona, NAMED);
});

test("a section the Conversation already holds is not delivered again", async () => {
  const dbPath = journeyHome();
  const used = providers();
  await turn(dbPath, used, { namedPersona: NAMED });
  const again = await turn(dbPath, used, { namedPersona: NAMED }, "Continuando.");
  assert.equal(again.kind, "delta");
  assert.ok((again.block.split("\n")[0] ?? "").includes(`persona: ${NAMED}`));
  assert.ok(!again.block.includes(`=== persona/${NAMED}`), "not delivered twice");
  assert.equal(used.personaRouter.calls, 0);
});

test("an unknown persona is refused with unknown_persona, and nothing is written", async () => {
  const dbPath = journeyHome();
  const used = providers();
  await turn(dbPath, used, {});
  const before = everything(dbPath);
  // An ordinary turn, the explicit form and a command turn, which would deliver nothing.
  for (const prompt of ["E agora?", "/mm-mirror Então?", "/mm-journeys"]) {
    assert.equal(
      await reason(turn(dbPath, used, { namedPersona: "nobody" }, prompt)),
      "unknown_persona",
      prompt,
    );
  }
  assert.equal(everything(dbPath), before);
  assert.equal(used.personaRouter.calls, 1, "only the first turn's");
});

test("namedPersona with personaId, or not a name, is invalid_request", async () => {
  const dbPath = journeyHome();
  const used = providers();
  const before = everything(dbPath);
  const call = (extra: Record<string, unknown>) =>
    deliverMirrorContext(dbPath, { sessionId: SESSION, prompt: "x", ...extra } as never, {
      providers: used,
    });
  assert.equal(await reason(call({ namedPersona: NAMED, personaId: NAMED })), "invalid_request");
  assert.equal(await reason(call({ journeyId: JOURNEY, namedPersona: "" })), "invalid_request");
  assert.equal(await reason(call({ journeyId: JOURNEY, namedPersona: 7 })), "invalid_request");
  assert.equal(everything(dbPath), before);
});

test("without namedPersona every turn is routed and its routing call is in the ledger, as today", async () => {
  const dbPath = journeyHome();
  const used = providers();
  const full = await turn(dbPath, used, {});
  const delta = await turn(dbPath, used, { namedPersona: null }, "E agora?");
  assert.equal(full.persona, ROUTED);
  assert.equal(delta.persona, ROUTED);
  assert.equal(used.personaRouter.calls, 2);
  assert.equal(routingRows(dbPath), 2);
});

test("a named turn leaves no persona-routing row in the ledger", async () => {
  const dbPath = journeyHome();
  const used = providers();
  await turn(dbPath, used, { namedPersona: NAMED });
  await turn(dbPath, used, { namedPersona: NAMED }, "E agora?");
  assert.equal(routingRows(dbPath), 0);
  assert.equal(used.llm.calls.length, 1, "reception still ran on the full load");
});
