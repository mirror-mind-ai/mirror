// CR238: a turn held to a persona carries the persona's briefing.
//
// On a full load `persona_briefing/<id>` follows `persona/<id>`; a delta carries
// it again only when it is new or revised since the conversation last held it,
// by fingerprint as the persona's prompt is (CR206). A Journey turn, a turn with
// no subject, and a persona the doorman routes carry no briefing.

import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { ensureConversation } from "#conversation/hostCalls.ts";
import { openDatabaseReadOnly } from "#db/database.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";
import { deliverMirrorContext, forgetMirrorContext } from "#mirror/deliverContext.ts";
import type { PersonaRouter } from "#mirror/personaRouter.ts";
import { readPersonaBriefing, writePersonaBriefing } from "#persona/personaCalls.ts";
import type { EmbeddingProvider, EmbeddingResult } from "#providers/embedding.ts";
import type { LlmProvider, LlmResponse } from "#providers/llm.ts";

const SESSION = "/sessions/desktop-persona-briefing-0001.jsonl";
const PERSONA = "coach";
const BRIEFING = "# The desk\n\nNotes go in `notes/`, one file a week.\n";

class FixedEmbedding implements EmbeddingProvider {
  async embed(): Promise<EmbeddingResult> {
    const vector = Array(1536).fill(0);
    vector[3] = 1;
    return { vector, promptTokens: 5 };
  }
}

class QuietReception implements LlmProvider {
  async complete(): Promise<LlmResponse> {
    return { content: '{"personas": [], "journey": null}', model: "test/reception" };
  }
}

const choosing = (persona: string): PersonaRouter => ({
  route: async () => ({ persona, outcome: "chosen" }),
});

const providers = () => ({
  embedding: new FixedEmbedding(),
  llm: new QuietReception(),
  personaRouter: choosing(PERSONA),
});

function freshHome(): string {
  const homePath = join(tempDir("mirror-persona-briefing-context-"), "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  return join(homePath, "memory.db");
}

function firstJourney(dbPath: string): string {
  const db = openDatabaseReadOnly(dbPath);
  try {
    return String(
      db.prepare("SELECT key FROM identity WHERE layer = 'journey' ORDER BY key").get()?.key,
    );
  } finally {
    db.close();
  }
}

function write(dbPath: string, content: string): void {
  const current = readPersonaBriefing(dbPath, { persona: PERSONA });
  writePersonaBriefing(dbPath, {
    persona: PERSONA,
    content,
    expectedUpdatedAt: current.updatedAt,
  });
}

/** A home whose coach has a briefing, with a Conversation held to the coach. */
function heldHome(): string {
  const dbPath = freshHome();
  write(dbPath, BRIEFING);
  ensureConversation(dbPath, {
    sessionId: SESSION,
    personaId: PERSONA,
    title: "Talk",
    interface: "mirror-desktop-ts",
  });
  return dbPath;
}

async function held(dbPath: string, prompt: string) {
  return deliverMirrorContext(
    dbPath,
    { sessionId: SESSION, prompt, personaId: PERSONA },
    { providers: providers() },
  );
}

const SECTION = `=== persona_briefing/${PERSONA}`;

test("a held full turn carries the persona and then its briefing", async () => {
  const dbPath = heldHome();
  const delivered = await held(dbPath, "Where do we stand this week?");
  assert.equal(delivered.kind, "full");
  const persona = delivered.block.indexOf(`=== persona/${PERSONA} ===`);
  const briefing = delivered.block.indexOf(`${SECTION} ===\n${BRIEFING}`);
  assert.ok(persona >= 0, "the persona's section");
  assert.ok(briefing > persona, "the briefing, after the persona's section");
  const between = delivered.block.slice(persona, briefing);
  assert.equal(between.match(/^=== /gmu)?.length, 1, "nothing between the two sections");
});

test("a delta carries the briefing again only after it was revised", async () => {
  const dbPath = heldHome();
  await held(dbPath, "First question");
  const quiet = await held(dbPath, "Second question");
  assert.equal(quiet.kind, "delta");
  assert.ok(!quiet.block.includes(SECTION), quiet.block);

  write(dbPath, `${BRIEFING}\nA new rule.\n`);
  const revised = await held(dbPath, "Third question");
  assert.equal(revised.kind, "delta");
  assert.ok(
    revised.block.includes(
      `${SECTION} (revised: replaces the earlier persona_briefing/${PERSONA} in this conversation) ===\n${BRIEFING}\nA new rule.\n`,
    ),
    revised.block,
  );

  const after = await held(dbPath, "Fourth question");
  assert.ok(!after.block.includes(SECTION), after.block);
});

test("a briefing written after the full load reaches the next delta as new", async () => {
  const dbPath = freshHome();
  ensureConversation(dbPath, {
    sessionId: SESSION,
    personaId: PERSONA,
    title: "Talk",
    interface: "mirror-desktop-ts",
  });
  const full = await held(dbPath, "First question");
  assert.ok(!full.block.includes(SECTION), "no briefing yet");
  write(dbPath, BRIEFING);
  const delta = await held(dbPath, "Second question");
  assert.equal(delta.kind, "delta");
  assert.ok(delta.block.includes(`${SECTION} ===\n${BRIEFING}`), delta.block);
});

test("a full load after a compaction carries the briefing again", async () => {
  const dbPath = heldHome();
  await held(dbPath, "First question");
  forgetMirrorContext(dbPath, { sessionId: SESSION });
  const again = await held(dbPath, "After the summary");
  assert.equal(again.kind, "full");
  assert.ok(again.block.includes(`${SECTION} ===\n${BRIEFING}`), again.block);
  const delta = await held(dbPath, "And then");
  assert.ok(!delta.block.includes(SECTION), delta.block);
});

test("a Journey turn whose persona the doorman routes carries no briefing, full or delta", async () => {
  const dbPath = freshHome();
  write(dbPath, BRIEFING);
  const journey = firstJourney(dbPath);
  ensureConversation(dbPath, {
    sessionId: SESSION,
    journeyId: journey,
    title: "Work",
    interface: "mirror-desktop-ts",
  });
  const used = providers();
  const full = await deliverMirrorContext(
    dbPath,
    { sessionId: SESSION, prompt: "Hold me to this week's plan.", journeyId: journey },
    { providers: used },
  );
  assert.equal(full.persona, PERSONA, "the routed persona is the coach");
  assert.ok(full.block.includes(`=== persona/${PERSONA} ===`));
  assert.ok(!full.block.includes("persona_briefing"), full.block);

  write(dbPath, `${BRIEFING}\nRevised.\n`);
  const delta = await deliverMirrorContext(
    dbPath,
    { sessionId: SESSION, prompt: "And the next step?", journeyId: journey },
    { providers: used },
  );
  assert.equal(delta.kind, "delta");
  assert.ok(!delta.block.includes("persona_briefing"), delta.block);
});

test("a turn with no subject carries no briefing, whatever persona it is routed to", async () => {
  const dbPath = freshHome();
  write(dbPath, BRIEFING);
  const used = providers();
  const full = await deliverMirrorContext(
    dbPath,
    { sessionId: SESSION, prompt: "Hold me to this week's plan." },
    { providers: used },
  );
  assert.ok(!full.block.includes("persona_briefing"), full.block);
  const delta = await deliverMirrorContext(
    dbPath,
    { sessionId: SESSION, prompt: "And the next step?" },
    { providers: used },
  );
  assert.ok(!delta.block.includes("persona_briefing"), delta.block);
});
