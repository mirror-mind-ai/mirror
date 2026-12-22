// CR240: a turn held to a persona carries a panorama of the Journeys in motion.
//
// On a full load `panorama` follows `persona_briefing/<id>`, or `persona/<id>`
// when there is no briefing; a delta carries it again only when its fingerprint
// changed since the conversation last held it, headed as a revision (CR206's
// form). A Journey turn, a turn with no subject, a routed persona and a terminal
// turn carry none.

import assert from "node:assert/strict";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { ensureConversation } from "#conversation/hostCalls.ts";
import { openLiveWriteDatabase } from "#frontDoor/liveBackup.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";
import { addJourney } from "#journey/journeyCalls.ts";
import { deliverMirrorContext, forgetMirrorContext } from "#mirror/deliverContext.ts";
import { runDoorman } from "#mirror/doorman.ts";
import type { PersonaRouter } from "#mirror/personaRouter.ts";
import { readPersonaBriefing, writePersonaBriefing } from "#persona/personaCalls.ts";
import type { EmbeddingProvider, EmbeddingResult } from "#providers/embedding.ts";
import type { LlmProvider, LlmResponse } from "#providers/llm.ts";

const SESSION = "/sessions/desktop-persona-panorama-0001.jsonl";
const PERSONA = "coach";
const BRIEFING = "# The desk\n\nNotes go in `notes/`, one file a week.\n";
const LONG_STAGE = "Long stage ".repeat(20).trim();

const OPENING =
  "The Journeys the person has in motion, as a tree, each with its stage and what it is about. A Journey's id, in backticks, is how the Mirror names it.";

/** The panorama of `territory()`, in the tree's order: `addJourney` positions the seeded Journey first. */
const PANORAMA = [
  "=== panorama ===",
  OPENING,
  "",
  "- Personal Growth (`personal-growth`): A broad journey for becoming more conscious, coherent, and intentional in how life is lived. It can hold reflections, de",
  "- Studio (`studio`): Starting. Where the work is made, by hand.",
  `  - Garden (\`garden\`): ${LONG_STAGE.slice(0, 160)}. What grows slowly, season by season.`,
  "- Letters (`letters`): Starting. Old correspondence, kept and read.",
  "- Drafts (`drafts`): Gathering. Loose pages.",
  "- Bare (`bare`)",
].join("\n");

const REVISED = "=== panorama (revised: replaces the earlier panorama in this conversation) ===";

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

function rewrite(dbPath: string, key: string, change: (content: string) => string): void {
  const db = new DatabaseSync(dbPath);
  try {
    const row = db
      .prepare("SELECT content FROM identity WHERE layer = 'journey' AND key = ?")
      .get(key) as { content: string };
    db.prepare("UPDATE identity SET content = ? WHERE layer = 'journey' AND key = ?").run(
      change(row.content),
      key,
    );
  } finally {
    db.close();
  }
}

const status = (value: string) => (content: string) =>
  content.replace(/^\*\*Status:\*\*.*$/mu, `**Status:** ${value}`);

/**
 * Journeys in every state: active with a child, an active child under a paused
 * parent, a completed one, one with no Status line, one with neither Stage nor
 * Description, and the seeded `personal-growth` (no Stage, a long Description).
 */
function territory(dbPath: string): void {
  const add = (slug: string, name: string, description: string, parentId?: string) =>
    addJourney(dbPath, { slug, name, description, ...(parentId ? { parentId } : {}) });
  add("studio", "Studio", "Where the work is made, by hand.");
  add("garden", "Garden", "What grows slowly, season by season.", "studio");
  add("attic", "Attic", "Things put away for later.");
  add("letters", "Letters", "Old correspondence, kept and read.", "attic");
  add("finished", "Finished", "A thing done and put to rest.");
  add("drafts", "Drafts", "A placeholder, rewritten below.");
  add("bare", "Bare", "A placeholder, rewritten below.");
  rewrite(dbPath, "garden", (content) =>
    content.replace(/^\*\*Stage:\*\*.*$/mu, `**Stage:** ${LONG_STAGE}`),
  );
  rewrite(dbPath, "attic", status("paused"));
  rewrite(dbPath, "finished", status("completed"));
  rewrite(
    dbPath,
    "drafts",
    () => "# Drafts\n**Stage:** Gathering\n\n## Description\n\nLoose pages.\n",
  );
  rewrite(dbPath, "bare", () => "# Bare\n**Status:** active\n");
}

function freshHome(): string {
  const homePath = join(tempDir("mirror-persona-panorama-"), "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  const dbPath = join(homePath, "memory.db");
  territory(dbPath);
  return dbPath;
}

function writeBriefing(dbPath: string, content: string): void {
  const current = readPersonaBriefing(dbPath, { persona: PERSONA });
  writePersonaBriefing(dbPath, { persona: PERSONA, content, expectedUpdatedAt: current.updatedAt });
}

function holdConversation(dbPath: string): void {
  ensureConversation(dbPath, {
    sessionId: SESSION,
    personaId: PERSONA,
    title: "Talk",
    interface: "mirror-desktop-ts",
  });
}

/** A home with the territory, whose coach has a briefing and holds a Conversation. */
function heldHome(): string {
  const dbPath = freshHome();
  writeBriefing(dbPath, BRIEFING);
  holdConversation(dbPath);
  return dbPath;
}

async function held(dbPath: string, prompt: string) {
  return deliverMirrorContext(
    dbPath,
    { sessionId: SESSION, prompt, personaId: PERSONA },
    { providers: providers() },
  );
}

/** Whether `block` carries `section` whole: nothing of another line glued to its end. */
function carriesWhole(block: string, section: string): boolean {
  const at = block.indexOf(section);
  if (at < 0) return false;
  const rest = block.slice(at + section.length);
  return rest === "" || rest.startsWith("\n");
}

/** The `=== ` header right after `header`'s section, or null when it is the last. */
function sectionAfter(block: string, header: string): string | null {
  const at = block.indexOf(header);
  assert.ok(at >= 0, `${header} is in the block`);
  const next = block.slice(at + header.length).match(/^=== [^\n]*$/mu);
  return next ? next[0] : null;
}

test("a held full turn carries the Journeys in motion as their tree, after the briefing", async () => {
  const dbPath = heldHome();
  const delivered = await held(dbPath, "Where do we stand this week?");
  assert.equal(delivered.kind, "full");
  assert.ok(carriesWhole(delivered.block, PANORAMA), delivered.block);
  assert.equal(
    sectionAfter(delivered.block, `=== persona_briefing/${PERSONA} ===`),
    "=== panorama ===",
  );
  for (const absent of ["`attic`", "`finished`"]) {
    assert.ok(!delivered.block.includes(absent), `${absent} is not in motion`);
  }
});

test("with no briefing, the panorama follows the persona's section", async () => {
  const dbPath = freshHome();
  holdConversation(dbPath);
  const delivered = await held(dbPath, "Where do we stand this week?");
  assert.ok(!delivered.block.includes("persona_briefing"));
  assert.equal(sectionAfter(delivered.block, `=== persona/${PERSONA} ===`), "=== panorama ===");
});

test("a delta carries the panorama again only after a Journey in it changed", async () => {
  const dbPath = heldHome();
  await held(dbPath, "First question");
  const quiet = await held(dbPath, "Second question");
  assert.equal(quiet.kind, "delta");
  assert.ok(!quiet.block.includes("panorama"), quiet.block);

  // A Journey out of motion changes nothing the panorama shows.
  rewrite(dbPath, "finished", (content) => `${content}\nMore notes.\n`);
  const still = await held(dbPath, "Third question");
  assert.ok(!still.block.includes("panorama"), still.block);

  rewrite(dbPath, "studio", (content) =>
    content.replace("**Stage:** Starting", "**Stage:** Shaping"),
  );
  const revised = await held(dbPath, "Fourth question");
  assert.equal(revised.kind, "delta");
  const expected = PANORAMA.replace("=== panorama ===", REVISED).replace(
    "- Studio (`studio`): Starting.",
    "- Studio (`studio`): Shaping.",
  );
  assert.ok(carriesWhole(revised.block, expected), revised.block);
  assert.equal(revised.block.split(REVISED).length, 2, "once");

  const after = await held(dbPath, "Fifth question");
  assert.ok(!after.block.includes("panorama"), after.block);
});

test("a full load after a compaction carries the panorama again", async () => {
  const dbPath = heldHome();
  await held(dbPath, "First question");
  forgetMirrorContext(dbPath, { sessionId: SESSION });
  const again = await held(dbPath, "After the summary");
  assert.equal(again.kind, "full");
  assert.ok(carriesWhole(again.block, PANORAMA), again.block);
  const delta = await held(dbPath, "And then");
  assert.ok(!delta.block.includes("panorama"), delta.block);
});

test("a Journey turn whose persona the doorman routes carries no panorama, full or delta", async () => {
  const dbPath = freshHome();
  writeBriefing(dbPath, BRIEFING);
  ensureConversation(dbPath, {
    sessionId: SESSION,
    journeyId: "studio",
    title: "Work",
    interface: "mirror-desktop-ts",
  });
  const used = providers();
  const full = await deliverMirrorContext(
    dbPath,
    { sessionId: SESSION, prompt: "Hold me to this week's plan.", journeyId: "studio" },
    { providers: used },
  );
  assert.equal(full.persona, PERSONA, "the routed persona is the coach");
  assert.ok(!full.block.includes("=== panorama"), full.block);

  rewrite(dbPath, "studio", (content) =>
    content.replace("**Stage:** Starting", "**Stage:** Shaping"),
  );
  const delta = await deliverMirrorContext(
    dbPath,
    { sessionId: SESSION, prompt: "And the next step?", journeyId: "studio" },
    { providers: used },
  );
  assert.equal(delta.kind, "delta");
  assert.ok(!delta.block.includes("=== panorama"), delta.block);
});

test("a turn with no subject carries no panorama, whatever persona it is routed to", async () => {
  const dbPath = freshHome();
  const used = providers();
  const full = await deliverMirrorContext(
    dbPath,
    { sessionId: SESSION, prompt: "Hold me to this week's plan." },
    { providers: used },
  );
  assert.ok(!full.block.includes("=== panorama"), full.block);
  rewrite(dbPath, "studio", (content) =>
    content.replace("**Stage:** Starting", "**Stage:** Shaping"),
  );
  const delta = await deliverMirrorContext(
    dbPath,
    { sessionId: SESSION, prompt: "And the next step?" },
    { providers: used },
  );
  assert.ok(!delta.block.includes("=== panorama"), delta.block);
});

test("a terminal turn carries no panorama, full or delta", async () => {
  const dbPath = freshHome();
  const db = openLiveWriteDatabase(dbPath);
  try {
    let tick = 0;
    const input = {
      identity: "ana-souza",
      sessionId: null,
      receptionEnabled: false,
      personaRouter: choosing(PERSONA),
      newId: () => `id-${++tick}`,
      nowIso: () => `2026-12-22T00:00:${String(tick++ % 60).padStart(2, "0")}.000000Z`,
    };
    const full = await runDoorman(db, { kind: "full", query: "Where do we stand?" }, input);
    assert.ok(full.stdout.includes(`=== persona/${PERSONA} ===`), full.stdout);
    assert.ok(!full.stdout.includes("=== panorama"), full.stdout);
    const delta = await runDoorman(db, { kind: "delta", query: "And then?" }, input);
    assert.ok(!delta.stdout.includes("panorama"), delta.stdout);
  } finally {
    db.close();
  }
});
