// A memory or a task a model extracts is filed where its conversation is when it is
// written, not where it was when the model was asked (CR254).
//
// The model takes seconds to answer. In between, a person can rename the journey,
// move the conversation, or delete the journey, and the record used to go under the
// journey read at the start: a name no journey has. Mirror Desktop's learning pass
// was worse: it filed a memory under any journey the model named, one that never
// existed included. The terminal's extraction and that pass now ask one function
// (`placeNow`), as they write.
//
// A memory's persona was taken from the model's answer the same way (CR230): 61
// memories of the Navigator's development home are kept under his own name and the
// product's. It is asked in the same place.
//
// The model here is a stub that acts as the person would while it is "thinking",
// through the calls a host or the CLI makes.

import assert from "node:assert/strict";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { runConversationExtraction } from "#conversation/extraction.ts";
import { runExtractionWithAccounting } from "#conversation/extractionRun.ts";
import { ensureConversation, rebindConversationJourney } from "#conversation/hostCalls.ts";
import { learnFromConversations } from "#conversation/learnFromConversations.ts";
import { openLiveWriteDatabase } from "#frontDoor/liveBackup.ts";
import { write } from "#helpers/journeyResidue.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";
import { addJourney } from "#journey/journeyCalls.ts";
import { deleteJourneyWithRecords, previewJourneyDeletion } from "#journey/journeyDeletion.ts";
import { renameJourney } from "#journey/journeyRename.ts";
import { previewPersonaRename, renamePersona } from "#persona/personaRename.ts";
import type { EmbeddingProvider } from "#providers/embedding.ts";
import type { LlmProvider, LlmRequest } from "#providers/llm.ts";

const HOST = "desktop";
const NOW = "2026-12-30T12:00:00.000Z";
const embedding: EmbeddingProvider = {
  embed: async () => ({ vector: Array(1536).fill(0.1), promptTokens: 3 }),
};

/** What the model says a memory belongs to. A field left out is one it did not write. */
interface Named {
  journey?: string;
  persona?: string;
}

/** A model that answers one memory and one task, and does `meanwhile` before its first answer. */
class SlowModel implements LlmProvider {
  asked = 0;
  private readonly named: Named;
  private readonly meanwhile: () => void;

  constructor(meanwhile: () => void, named: Named = {}) {
    this.meanwhile = meanwhile;
    this.named = named;
  }

  async complete(request: LlmRequest) {
    this.asked += 1;
    if (this.asked === 1) this.meanwhile();
    const named = this.named;
    if (request.role === "extraction") {
      const memory = { title: "The decision", content: "It was made.", memory_type: "decision" };
      return { content: JSON.stringify([{ ...memory, layer: "ego", ...named }]) };
    }
    if (request.role === "task_extraction") {
      return { content: JSON.stringify([{ title: "Follow it up", ...named }]) };
    }
    return { content: "What was said." };
  }
}

interface World {
  dbPath: string;
  conversationId: string;
}

/** A home with the journeys `kia` and `other`, and a talk under `kia` with six messages. */
function world(): World {
  const homePath = join(tempDir("mirror-filed-as-written-"), "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  const dbPath = join(homePath, "memory.db");
  for (const slug of ["kia", "other"]) {
    addJourney(dbPath, { slug, name: slug, description: "A place for the work of this test." });
  }
  const { conversationId } = ensureConversation(dbPath, {
    sessionId: "s-1",
    journeyId: "kia",
    title: "A talk",
    interface: HOST,
  });
  write(dbPath, (db) => {
    for (let at = 0; at < 6; at += 1) {
      db.prepare(
        "INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES (?, ?, ?, ?, ?)",
      ).run(
        `m-${at}`,
        conversationId,
        at % 2 ? "assistant" : "user",
        `Message ${at}`,
        `2026-12-01T10:00:0${at}Z`,
      );
    }
  });
  return { dbPath, conversationId };
}

/** Where the memory and the task are filed: the journey, null for under none, undefined for not there. */
function filed({ dbPath }: World): { memory: unknown; task: unknown } {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    return {
      memory: db.prepare("SELECT journey FROM memories WHERE title = 'The decision'").get()
        ?.journey,
      task: db.prepare("SELECT journey FROM tasks WHERE title = 'Follow it up'").get()?.journey,
    };
  } finally {
    db.close();
  }
}

function deleteKia({ dbPath }: World): void {
  const { digest } = previewJourneyDeletion(dbPath, { journeyId: "kia" });
  deleteJourneyWithRecords(dbPath, { journeyId: "kia", expectedDigest: digest });
}

/** The two that learn: a terminal's close, and a host's pass over its idle Conversations. */
const LEARNERS: readonly [string, (w: World, llm: LlmProvider) => Promise<unknown>][] = [
  [
    "the terminal's extraction",
    async ({ dbPath, conversationId }, llm) => {
      const db = openLiveWriteDatabase(dbPath);
      try {
        await runExtractionWithAccounting(db, conversationId, (inner, id) =>
          runConversationExtraction(inner, id, { llm, embeddings: embedding }),
        );
      } finally {
        db.close();
      }
    },
  ],
  [
    "Desktop's learning pass",
    ({ dbPath }, llm) =>
      learnFromConversations(
        dbPath,
        { interface: HOST, idleMinutes: 30 },
        { providers: { llm, embedding }, now: () => NOW },
      ),
  ],
];

for (const [learner, learn] of LEARNERS) {
  test(`${learner}: a journey renamed while the model was asked is followed`, async () => {
    const w = world();
    const rename = () => renameJourney(w.dbPath, { journeyId: "kia", newJourneyId: "kia-app" });
    await learn(w, new SlowModel(rename));
    assert.deepEqual(filed(w), { memory: "kia-app", task: "kia-app" });
    // Nothing is left under the old slug, so the rename back still runs.
    renameJourney(w.dbPath, { journeyId: "kia-app", newJourneyId: "kia" });
  });

  test(`${learner}: a conversation moved while the model was asked is followed`, async () => {
    const w = world();
    const { dbPath, conversationId } = w;
    const move = () => rebindConversationJourney(dbPath, { conversationId, journeyId: "other" });
    await learn(w, new SlowModel(move));
    assert.deepEqual(filed(w), { memory: "other", task: "other" });
  });

  test(`${learner}: a journey deleted while the model was asked gets nothing, and it is no failure`, async () => {
    const w = world();
    const report = await learn(w, new SlowModel(() => deleteKia(w)));
    assert.deepEqual(filed(w), { memory: undefined, task: undefined });
    if (report !== undefined) {
      const { memories, tasks, failed, skipped, waiting } = report as Record<string, number>;
      assert.deepEqual([memories, tasks, failed, skipped, waiting], [0, 0, 0, 0, 0]);
    }
  });

  test(`${learner}: a journey the model names is used when it is there, and when it is still there`, async () => {
    const named = world();
    await learn(named, new SlowModel(() => {}, { journey: "other" }));
    assert.deepEqual(filed(named), { memory: "other", task: "other" });

    const gone = world();
    const rename = () =>
      renameJourney(gone.dbPath, { journeyId: "other", newJourneyId: "elsewhere" });
    await learn(gone, new SlowModel(rename, { journey: "other" }));
    assert.deepEqual(filed(gone), { memory: "kia", task: "kia" });
  });

  test(`${learner}: a journey the model made up is as if it had named none`, async () => {
    // Three memories of the Navigator's production home are filed under these words,
    // which the extraction prompt itself uses to say what goes in the field.
    const w = world();
    await learn(w, new SlowModel(() => {}, { journey: "slug or null" }));
    assert.deepEqual(filed(w), { memory: "kia", task: "kia" });
  });
}

test("a held persona's record goes under a journey in motion only while the journey is there", async () => {
  const w = world();
  write(w.dbPath, (db) => {
    db.prepare(
      "UPDATE conversations SET journey = NULL, metadata = json_set(COALESCE(metadata, '{}'), '$.held_persona', 'coach') WHERE id = ?",
    ).run(w.conversationId);
  });
  const rename = () => renameJourney(w.dbPath, { journeyId: "other", newJourneyId: "elsewhere" });
  const model = new SlowModel(rename, { journey: "other" });
  await learnFromConversations(
    w.dbPath,
    { interface: HOST, idleMinutes: 30 },
    { providers: { llm: model, embedding }, now: () => NOW },
  );
  assert.ok(model.asked > 0, "the held Conversation was learned from");
  assert.deepEqual(filed(w), { memory: null, task: null });
});

// --- the persona a memory is kept under (CR230) ---

/** The persona the memory is kept under; null for none. */
function keptUnder({ dbPath }: World): unknown {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    return db.prepare("SELECT persona FROM memories WHERE title = 'The decision'").get()?.persona;
  } finally {
    db.close();
  }
}

/** The talk, answered by `persona`. */
function answeredBy(persona: string | null): World {
  const w = world();
  write(w.dbPath, (db) => {
    db.prepare("UPDATE conversations SET persona = ? WHERE id = ?").run(persona, w.conversationId);
  });
  return w;
}

function renameTo({ dbPath }: World, persona: string, newPersona: string): void {
  const request = { persona, newPersona };
  const { digest } = previewPersonaRename(dbPath, request);
  renamePersona(dbPath, { ...request, expectedDigest: digest });
}

for (const [learner, learn] of LEARNERS) {
  test(`${learner}: a persona the model names is kept only when a persona has it (CR230)`, async () => {
    const real = answeredBy("coach");
    await learn(real, new SlowModel(() => {}, { persona: "writer" }));
    assert.equal(keptUnder(real), "writer");

    // The two the development home holds: the owner's name, and the product's.
    for (const invented of ["Vinícius", "Mirror"]) {
      const w = answeredBy("coach");
      await learn(w, new SlowModel(() => {}, { persona: invented }));
      assert.equal(keptUnder(w), "coach", invented);
      const quiet = answeredBy(null);
      await learn(quiet, new SlowModel(() => {}, { persona: invented }));
      assert.equal(keptUnder(quiet), null, invented);
    }
  });

  test(`${learner}: a persona renamed while the model was asked is followed (CR230)`, async () => {
    const w = answeredBy("coach");
    await learn(w, new SlowModel(() => renameTo(w, "coach", "trainer")));
    assert.equal(keptUnder(w), "trainer");
  });
}

test("a held persona renamed while the model was asked keeps its memory (CR230)", async () => {
  const w = world();
  write(w.dbPath, (db) => {
    db.prepare(
      "UPDATE conversations SET journey = NULL, persona = 'writer', metadata = json_set(COALESCE(metadata, '{}'), '$.held_persona', 'coach') WHERE id = ?",
    ).run(w.conversationId);
  });
  const model = new SlowModel(() => renameTo(w, "coach", "trainer"), { persona: "writer" });
  await learnFromConversations(
    w.dbPath,
    { interface: HOST, idleMinutes: 30 },
    { providers: { llm: model, embedding }, now: () => NOW },
  );
  assert.equal(keptUnder(w), "trainer");
});
