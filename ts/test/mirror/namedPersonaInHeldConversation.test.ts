// CR247: a persona named for one turn of a persona's Conversation (CV-015, C12).
//
// The Conversation stays held to its persona; the named one answers the turn
// with no routing call, and neither the held persona's briefing nor the
// panorama rides on it. The turn after is the held persona's again, and text
// the Conversation already holds is not delivered twice.

import assert from "node:assert/strict";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { ensureConversation } from "#conversation/hostCalls.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";
import { deliverMirrorContext, MirrorContextRejectedError } from "#mirror/deliverContext.ts";
import type { PersonaRouter } from "#mirror/personaRouter.ts";
import { createPersona, readPersonaBriefing, writePersonaBriefing } from "#persona/personaCalls.ts";
import type { EmbeddingProvider, EmbeddingResult } from "#providers/embedding.ts";
import type { LlmProvider, LlmRequest, LlmResponse } from "#providers/llm.ts";

const SESSION = "/sessions/desktop-persona-named-0001.jsonl";
const HELD = "coach";
const NAMED = "strategist";
const BRIEFING = "# The desk\n\nNotes go in `notes/`, one file a week.\n";

class FixedEmbedding implements EmbeddingProvider {
  async embed(): Promise<EmbeddingResult> {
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
      return { persona: "writer", outcome: "chosen" as const, model: "test/router" };
    },
  };
  return router;
}

function providers() {
  return {
    embedding: new FixedEmbedding(),
    llm: new QuietReception(),
    personaRouter: countingRouter(),
  };
}

function personaPresent(dbPath: string, key: string): boolean {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    return (
      db.prepare("SELECT 1 FROM identity WHERE layer = 'persona' AND key = ?").get(key) != null
    );
  } finally {
    db.close();
  }
}

/** A home with a coach (with a briefing) and a strategist, and a Conversation held to the coach. */
function heldHome(): string {
  const homePath = join(tempDir("mirror-named-in-held-"), "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  const dbPath = join(homePath, "memory.db");
  for (const persona of [HELD, NAMED]) {
    if (!personaPresent(dbPath, persona)) {
      createPersona(dbPath, {
        persona,
        name: persona,
        prompt: `# ${persona}\n\nI am the ${persona}.`,
      });
    }
  }
  writeBriefing(dbPath, BRIEFING);
  ensureConversation(dbPath, {
    sessionId: SESSION,
    personaId: HELD,
    title: "Talk",
    interface: "mirror-desktop-ts",
  });
  return dbPath;
}

function writeBriefing(dbPath: string, content: string): void {
  const current = readPersonaBriefing(dbPath, { persona: HELD });
  writePersonaBriefing(dbPath, {
    persona: HELD,
    content,
    expectedUpdatedAt: current.updatedAt,
  });
}

function turn(
  dbPath: string,
  used: ReturnType<typeof providers>,
  extra: Record<string, unknown>,
  prompt = "Where do we stand this week?",
) {
  return deliverMirrorContext(
    dbPath,
    { sessionId: SESSION, prompt, personaId: HELD, ...extra } as never,
    { providers: used },
  );
}

function scalar(dbPath: string, sql: string, ...params: string[]): unknown {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const row = db.prepare(sql).get(...params) as Record<string, unknown> | undefined;
    return row === undefined ? undefined : Object.values(row)[0];
  } finally {
    db.close();
  }
}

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

const BRIEFING_HEADER = `=== persona_briefing/${HELD}`;
const PERSONA_HEADER = (id: string) => `=== persona/${id}`;

test("a delta names the persona: its section, no routing, neither the briefing nor the panorama", async () => {
  const dbPath = heldHome();
  const used = providers();
  await turn(dbPath, used, {}, "First question");
  const named = await turn(dbPath, used, { namedPersona: NAMED }, "And you, strategist?");
  assert.equal(named.kind, "delta");
  assert.equal(named.persona, NAMED);
  assert.equal(named.journey, null);
  assert.ok(named.block.split("\n")[0]?.includes(`persona: ${NAMED} · journey: none`), named.block);
  assert.ok(named.block.includes(`${PERSONA_HEADER(NAMED)} ===`), "the named section");
  assert.ok(!named.block.includes(BRIEFING_HEADER), "not the held persona's briefing");
  assert.ok(!named.block.includes("=== panorama"), "not the panorama");
  assert.equal(used.personaRouter.calls, 0);
});

test("a full load names the persona: no Journey layer, no routing, no briefing or panorama", async () => {
  const dbPath = heldHome();
  const used = providers();
  const full = await turn(dbPath, used, { namedPersona: NAMED });
  assert.equal(full.kind, "full");
  assert.equal(full.persona, NAMED);
  assert.equal(full.journey, null);
  assert.ok(full.block.includes(`${PERSONA_HEADER(NAMED)} ===`), "the named section");
  assert.ok(!full.block.includes("=== journey/"), "no Journey layer");
  assert.ok(!full.block.includes(BRIEFING_HEADER), "not the held persona's briefing");
  assert.ok(!full.block.includes("=== panorama"), "not the panorama");
  assert.equal(used.personaRouter.calls, 0);
  assert.equal(
    scalar(
      dbPath,
      "SELECT 1 FROM runtime_sessions WHERE session_id = '__global_sticky_defaults__'",
    ),
    undefined,
    "no global sticky defaults written",
  );
});

test("the turn after a named first turn is the held persona's, with its section and briefing", async () => {
  const dbPath = heldHome();
  const used = providers();
  await turn(dbPath, used, { namedPersona: NAMED });
  const next = await turn(dbPath, used, {}, "Back to you");
  assert.equal(next.kind, "delta");
  assert.equal(next.persona, HELD);
  assert.ok(
    next.block.includes(`${PERSONA_HEADER(HELD)} ===`),
    "the held section, never delivered",
  );
  assert.ok(next.block.includes(`${BRIEFING_HEADER} ===`), "the briefing, never delivered");
  assert.ok(next.block.includes("=== panorama"), "the panorama, never delivered");
});

test("the turn after a named middle turn repeats nothing the Conversation holds, and revises what changed", async () => {
  const dbPath = heldHome();
  const used = providers();
  await turn(dbPath, used, {}, "First question");
  await turn(dbPath, used, { namedPersona: NAMED }, "Strategist?");
  const back = await turn(dbPath, used, {}, "Back to you");
  assert.equal(back.persona, HELD);
  assert.ok(back.block.split("\n")[0]?.includes(`persona: ${HELD}`), back.block);
  assert.ok(!back.block.includes(PERSONA_HEADER(HELD)), "the held section is not repeated");
  assert.ok(!back.block.includes(BRIEFING_HEADER), "the briefing is not repeated");
  assert.ok(!back.block.includes("=== panorama"), "the panorama is not repeated");

  await turn(dbPath, used, { namedPersona: NAMED }, "Strategist again?");
  writeBriefing(dbPath, `${BRIEFING}\nA new rule.\n`);
  const revised = await turn(dbPath, used, {}, "And now?");
  assert.ok(revised.block.includes(`${BRIEFING_HEADER} (revised`), revised.block);
});

test("an unknown named persona is unknown_persona and nothing is written", async () => {
  const dbPath = heldHome();
  const used = providers();
  const before = everything(dbPath);
  assert.equal(await reason(turn(dbPath, used, { namedPersona: "nobody" })), "unknown_persona");
  assert.equal(everything(dbPath), before);
});

test("a named persona beside a persona the Conversation is not held to is persona_mismatch", async () => {
  const dbPath = heldHome();
  const used = providers();
  const before = everything(dbPath);
  assert.equal(
    await reason(turn(dbPath, used, { personaId: NAMED, namedPersona: HELD })),
    "persona_mismatch",
  );
  assert.equal(everything(dbPath), before);
});

test("a named persona equal to the held one is an ordinary held turn", async () => {
  const dbPath = heldHome();
  const used = providers();
  const full = await turn(dbPath, used, { namedPersona: HELD });
  assert.equal(full.persona, HELD);
  assert.ok(full.block.includes(`${BRIEFING_HEADER} ===`), "the briefing rides on a held turn");
  const delta = await turn(dbPath, used, { namedPersona: HELD }, "Next");
  assert.equal(delta.persona, HELD);
  assert.equal(used.personaRouter.calls, 0);
});

test("a named turn leaves the Conversation held and the ledger without a routing row", async () => {
  const dbPath = heldHome();
  const used = providers();
  await turn(dbPath, used, { namedPersona: NAMED });
  await turn(dbPath, used, { namedPersona: NAMED }, "Again");
  assert.equal(scalar(dbPath, "SELECT COUNT(*) FROM llm_calls WHERE role = 'persona_routing'"), 0);
  assert.equal(
    scalar(
      dbPath,
      "SELECT json_extract(metadata, '$.held_persona') FROM conversations WHERE json_extract(metadata, '$.held_persona') IS NOT NULL",
    ),
    HELD,
  );
  assert.equal(scalar(dbPath, "SELECT persona FROM conversations LIMIT 1"), HELD);
});

test("namedPersona that is not a name is still invalid_request", async () => {
  const dbPath = heldHome();
  const used = providers();
  assert.equal(await reason(turn(dbPath, used, { namedPersona: "" })), "invalid_request");
  assert.equal(await reason(turn(dbPath, used, { namedPersona: 7 })), "invalid_request");
});
