// CR241: the host's learning pass learns from a Conversation held to a persona
// (CR236), and files each memory and task under the Journey in motion the model
// names, else under none, always with the held persona. A Journey
// Conversation's piece does not change, its prompts' bytes included.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { ensureConversation } from "#conversation/hostCalls.ts";
import {
  LearningRejectedError,
  learnFromConversations,
} from "#conversation/learnFromConversations.ts";
import { EXTRACTION_PROMPT, TASK_EXTRACTION_PROMPT } from "#extraction/prompts.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";
import { addJourney } from "#journey/journeyCalls.ts";
import { deliverMirrorContext } from "#mirror/deliverContext.ts";
import type { EmbeddingProvider, EmbeddingResult } from "#providers/embedding.ts";
import type { LlmProvider, LlmRequest, LlmResponse } from "#providers/llm.ts";

const HOST = "mirror-desktop-ts";
const PERSONA = "coach";
const NOW = "2026-12-22T12:00:00.000Z";
const now = () => NOW;
const ago = (minutes: number, second = 0) =>
  new Date(Date.parse(NOW) - minutes * 60_000 + second * 1000).toISOString();

/** Answers the extraction and the task extraction with what it is given. */
class ScriptedLlm implements LlmProvider {
  requests: LlmRequest[] = [];
  readonly memories: unknown[];
  readonly tasks: unknown[];
  constructor(memories: unknown[], tasks: unknown[] = []) {
    this.memories = memories;
    this.tasks = tasks;
  }
  async complete(request: LlmRequest): Promise<LlmResponse> {
    this.requests.push(request);
    const answer = request.role === "extraction" ? this.memories : this.tasks;
    return { content: JSON.stringify(answer), model: `test/${request.role}` };
  }
  prompt(role: string): string {
    return this.requests.find((request) => request.role === role)?.prompt ?? "";
  }
}

class FakeEmbedding implements EmbeddingProvider {
  async embed(): Promise<EmbeddingResult> {
    const vector = Array(1536).fill(0);
    vector[1] = 1;
    return { vector, promptTokens: 3 };
  }
}

function memory(title: string, extra: Record<string, unknown> = {}) {
  return {
    title,
    content: `${title}, said plainly.`,
    memory_type: "decision",
    layer: "ego",
    ...extra,
  };
}

function rewrite(dbPath: string, key: string, content: string): void {
  const db = new DatabaseSync(dbPath);
  try {
    db.prepare("UPDATE identity SET content = ? WHERE layer = 'journey' AND key = ?").run(
      content,
      key,
    );
  } finally {
    db.close();
  }
}

/** A home with `studio` active, `finished` completed and `drafts` with no Status line. */
function home(): string {
  const homePath = join(tempDir("mirror-learn-held-"), "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  const dbPath = join(homePath, "memory.db");
  addJourney(dbPath, {
    slug: "studio",
    name: "Studio",
    description: "Where the work is made, by hand.",
  });
  addJourney(dbPath, {
    slug: "finished",
    name: "Finished",
    description: "A thing done and put to rest.",
  });
  rewrite(
    dbPath,
    "finished",
    "# Finished\n**Status:** completed\n\n## Description\n\nA thing done and put to rest.\n",
  );
  addJourney(dbPath, {
    slug: "drafts",
    name: "Drafts",
    description: "A placeholder, rewritten below.",
  });
  rewrite(dbPath, "drafts", "# Drafts\n**Stage:** Gathering\n\n## Description\n\nLoose pages.\n");
  return dbPath;
}

/** `count` messages one second apart, `start` minutes before NOW. */
function messages(
  dbPath: string,
  conversationId: string,
  start: number,
  count: number,
  tag: string,
) {
  const db = new DatabaseSync(dbPath);
  try {
    const insert = db.prepare(
      "INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES (?, ?, ?, ?, ?)",
    );
    for (let index = 0; index < count; index += 1) {
      insert.run(
        `${tag}-${String(index).padStart(3, "0")}`,
        conversationId,
        index % 2 === 0 ? "user" : "assistant",
        `${tag} message ${index}`,
        ago(start, index),
      );
    }
  } finally {
    db.close();
  }
}

function rows(dbPath: string, sql: string, ...params: string[]): Record<string, unknown>[] {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    return db
      .prepare(sql)
      .all(...params)
      .map((row) => ({ ...row }));
  } finally {
    db.close();
  }
}

const sha256 = (text: string) => createHash("sha256").update(text, "utf8").digest("hex");

test("a Journey Conversation's extraction prompts are byte for byte today's", async () => {
  const dbPath = home();
  const { conversationId } = ensureConversation(dbPath, {
    sessionId: "s-journey",
    journeyId: "studio",
    title: "Work",
    interface: HOST,
  });
  messages(dbPath, conversationId, 120, 4, "journey");
  const llm = new ScriptedLlm([]);
  await learnFromConversations(
    dbPath,
    { interface: HOST },
    { providers: { llm, embedding: new FakeEmbedding() }, now },
  );
  // Pinned on `main` at 9c852ddc, before CR241 touched the extraction.
  assert.equal(
    sha256(llm.prompt("extraction")),
    "3001815fe68d18f30c1c7402c3c638f4014361f929ca4876193f9da1907a55b3",
  );
  assert.equal(
    sha256(llm.prompt("task_extraction")),
    "71e9bc22f4b157cbf84e759d4274c4a7b1abfd78c9a054e7804fff31d49c395f",
  );
});

/** The flat list of `home()`'s Journeys in motion, in the tree's order. */
const LIST = [
  "- personal-growth: Personal Growth. A broad journey for becoming more conscious, coherent, and intentional in how life is lived. It can hold reflections, de",
  "- studio: Studio. Where the work is made, by hand.",
  "- drafts: Drafts. Loose pages.",
].join("\n");

const section = (what: string) =>
  [
    "## Journeys in motion",
    "",
    `This conversation belongs to no Journey: it is held to the persona \`${PERSONA}\`. These are the Journeys the person has in motion. Set "journey" to the id of the one ${what} concerns only when it clearly concerns one of them; otherwise set it to null. Never use an id that is not in this list.`,
    "",
    LIST,
    "",
  ].join("\n");

function held(dbPath: string, session = "s-held"): string {
  return ensureConversation(dbPath, {
    sessionId: session,
    personaId: PERSONA,
    title: "At the desk",
    interface: HOST,
  }).conversationId;
}

/** A host Conversation with neither a Journey nor a held persona, as older ones are. */
function orphan(dbPath: string, id: string, metadata: string | null): void {
  const db = new DatabaseSync(dbPath);
  try {
    db.prepare(
      "INSERT INTO conversations (id, title, started_at, interface, journey, metadata) VALUES (?, ?, ?, ?, NULL, ?)",
    ).run(id, "Old", ago(300), HOST, metadata);
  } finally {
    db.close();
  }
}

const providers = (llm: LlmProvider) => ({
  providers: { llm, embedding: new FakeEmbedding() },
  now,
});

test("a held Conversation with four quiet messages is work: refused without a key, learned with one", async () => {
  const dbPath = home();
  const id = held(dbPath);
  messages(dbPath, id, 120, 4, "desk");
  await assert.rejects(
    learnFromConversations(dbPath, { interface: HOST }, { now }),
    (error: unknown) => error instanceof LearningRejectedError && error.reason === "no_key",
  );
  const report = await learnFromConversations(
    dbPath,
    { interface: HOST },
    providers(new ScriptedLlm([memory("A choice at the desk")])),
  );
  assert.deepEqual(report, { pieces: 1, memories: 1, tasks: 0, failed: 0, skipped: 0, waiting: 0 });
  assert.equal(rows(dbPath, "SELECT id FROM memories WHERE conversation_id = ?", id).length, 1);
});

test("a Conversation with neither a Journey nor a held persona is never selected", async () => {
  const dbPath = home();
  orphan(dbPath, "old-plain", null);
  orphan(dbPath, "old-other", '{"journey_authority": "host"}');
  orphan(dbPath, "old-broken", "{not json");
  // A `held_persona` that names no one is no held persona.
  orphan(dbPath, "old-empty", '{"held_persona": ""}');
  orphan(dbPath, "old-number", '{"held_persona": 7}');
  for (const id of ["old-plain", "old-other", "old-broken", "old-empty", "old-number"]) {
    messages(dbPath, id, 120, 6, id);
  }
  // No key, and no refusal: there was no work.
  const report = await learnFromConversations(dbPath, { interface: HOST }, { now });
  assert.deepEqual(report, { pieces: 0, memories: 0, tasks: 0, failed: 0, skipped: 0, waiting: 0 });
});

test("a held piece's prompts list the Journeys in motion, and only a held piece's", async () => {
  const dbPath = home();
  const id = held(dbPath);
  messages(dbPath, id, 120, 4, "desk");
  const llm = new ScriptedLlm([]);
  await learnFromConversations(dbPath, { interface: HOST }, providers(llm));
  const untrusted = "## Untrusted input\n";
  for (const [role, base, what] of [
    ["extraction", EXTRACTION_PROMPT, "a memory"],
    ["task_extraction", TASK_EXTRACTION_PROMPT, "a task"],
  ] as const) {
    const prompt = llm.prompt(role);
    const at = base.indexOf(untrusted);
    assert.ok(prompt.startsWith(`${base.slice(0, at)}${section(what)}\n${base.slice(at)}`), prompt);
    assert.ok(!prompt.includes("finished"), "a completed Journey is not listed");
  }
});

test("a held piece files each memory under a Journey in motion it names, else none, always with the held persona", async () => {
  const dbPath = home();
  const id = held(dbPath);
  messages(dbPath, id, 120, 4, "desk");
  const llm = new ScriptedLlm([
    memory("For the studio", { journey: "studio", persona: "designer" }),
    memory("For a finished thing", { journey: "finished" }),
    memory("For nothing in particular"),
    memory("For a Journey nobody has", { journey: "nowhere", persona: null }),
    memory("For the drafts", { journey: "drafts" }),
  ]);
  await learnFromConversations(dbPath, { interface: HOST }, providers(llm));
  const filed = rows(
    dbPath,
    "SELECT title, journey, persona, conversation_id FROM memories WHERE conversation_id = ? ORDER BY title",
    id,
  );
  assert.deepEqual(filed, [
    { title: "For a Journey nobody has", journey: null, persona: PERSONA, conversation_id: id },
    { title: "For a finished thing", journey: null, persona: PERSONA, conversation_id: id },
    { title: "For nothing in particular", journey: null, persona: PERSONA, conversation_id: id },
    { title: "For the drafts", journey: "drafts", persona: PERSONA, conversation_id: id },
    { title: "For the studio", journey: "studio", persona: PERSONA, conversation_id: id },
  ]);
});

test("a held piece's tasks follow the same rule, and a task with no Journey is not added twice", async () => {
  const dbPath = home();
  const id = held(dbPath);
  messages(dbPath, id, 180, 4, "first");
  const tasks = [
    { title: "Call the printer", journey: "studio" },
    { title: "Archive the old pages", journey: "finished" },
    { title: "Think it over", journey: null },
  ];
  await learnFromConversations(dbPath, { interface: HOST }, providers(new ScriptedLlm([], tasks)));
  messages(dbPath, id, 120, 4, "second");
  await learnFromConversations(dbPath, { interface: HOST }, providers(new ScriptedLlm([], tasks)));
  assert.deepEqual(rows(dbPath, "SELECT title, journey FROM tasks ORDER BY title"), [
    { title: "Archive the old pages", journey: null },
    { title: "Call the printer", journey: "studio" },
    { title: "Think it over", journey: null },
  ]);
});

test("a turn answered by a named persona is learned under the persona the Conversation is held to (CR247)", async () => {
  const dbPath = home();
  const id = held(dbPath);
  const quiet: LlmProvider = {
    async complete(): Promise<LlmResponse> {
      return { content: '{"personas": [], "journey": null}', model: "test/reception" };
    },
  };
  const delivered = await deliverMirrorContext(
    dbPath,
    {
      sessionId: "s-held",
      prompt: "Strategist, what do you think?",
      personaId: PERSONA,
      namedPersona: "strategist",
    },
    { providers: { llm: quiet, embedding: new FakeEmbedding() } },
  );
  assert.equal(delivered.persona, "strategist", "the named persona answered the turn");
  messages(dbPath, id, 120, 4, "desk");
  await learnFromConversations(
    dbPath,
    { interface: HOST },
    providers(new ScriptedLlm([memory("A choice made with the strategist")])),
  );
  const filed = rows(dbPath, "SELECT persona FROM memories WHERE conversation_id = ?", id);
  assert.deepEqual(filed, [{ persona: PERSONA }]);
});
