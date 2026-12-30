import { metadataDict } from "#conversation/closeTail.ts";
import { heldPersona } from "#conversation/personaSubject.ts";
import { resolveUserName } from "#conversation/userName.ts";
import { type Database, type WritableDatabase, withTransaction } from "#db/database.ts";
import { embeddingToBytes } from "#db/decode.ts";
import { optionalString, requireString } from "#db/rowDecode.ts";
import {
  curateAgainstExisting,
  type ExistingMemoryForCuration,
  type ExtractedMemory,
  type ExtractionMessage,
  type ExtractionStatus,
  extractMemoriesWithStatus,
  extractTasks,
  formatTranscript,
  naiveSummary,
  type OnLlmCall,
} from "#extraction/conversation.ts";
import { type HeldTerritory, journeyInMotion } from "#extraction/territory.ts";
import { identityRowExists, journeyExists } from "#identity/identityRead.ts";
import { createMemoryRow } from "#memory/memoryWrite.ts";
import { chatLedgerHook, embeddingLedgerHook } from "#observability/ledgerHooks.ts";
import { resolveExtractionModel } from "#providers/config.ts";
import {
  addEmbeddingProvenance,
  type EmbeddingAttemptInfo,
  type EmbeddingProvider,
  generateEmbeddingSafely,
} from "#providers/embedding.ts";
import type { LlmProvider } from "#providers/llm.ts";
import { newId, nowIso, pythonJsonDumps, pythonJsonDumpsEnsureAscii } from "#util/pyGenerators.ts";

export interface ConversationExtractionOptions {
  llm: LlmProvider;
  embeddings: EmbeddingProvider;
  now?: () => string;
  id?: () => string;
  summarize?: boolean;
  twoPass?: boolean;
  curationExisting?: readonly ExistingMemoryForCuration[];
  /**
   * Model-call ledger (CV9.E2.S13/S14). Python's `_make_logger(role,
   * conversation_id)` writes one `llm_calls` row per successful call in
   * `extraction`, `curation`, `task_extraction`, and `summary`; the embedding
   * rows were already logged. Off by default so the DS5 unit surface stays
   * ledger-free; the front door turns it on.
   */
  ledger?: boolean;
}

export interface ConversationExtractionResult {
  memoryIds: string[];
  taskIds: string[];
  extracted: number;
}

interface ConversationRow {
  id: string;
  persona: string | null;
  journey: string | null;
  metadata: string | null;
}

export async function runConversationExtraction(
  db: WritableDatabase,
  conversationId: string,
  options: ConversationExtractionOptions,
): Promise<ConversationExtractionResult> {
  const conv = getConversation(db, conversationId);
  const messages = getMessages(db, conversationId);
  if (!conv?.journey || messages.length < 4) {
    return { memoryIds: [], taskIds: [], extracted: 0 };
  }

  const now = options.now ?? nowIso;
  const id = options.id ?? newId;
  const userName = resolveUserName(db);
  const ledger = options.ledger ? llmLedger(db, conversationId, now) : undefined;

  // A failure anywhere below propagates unmodified. Python records it -- the
  // `llm_failed` status, the attempt counter, and quarantine at the max --
  // OUTSIDE this orchestration, in `_run_extraction`; the port keeps that
  // accounting in `extractionRun.ts` for the same reason: the stored metadata
  // key order depends on it being written once, there, never partly here.
  const outcome = await extractMemoriesWithStatus(options.llm, messages, {
    persona: conv.persona,
    journey: conv.journey,
    userName,
    onLlmCall: ledger?.("extraction"),
  });
  let extractedMemories: ExtractedMemory[] = outcome.memories;
  const extractionStatus: ExtractionStatus = outcome.status;

  if (options.twoPass && extractedMemories.length > 0) {
    extractedMemories = await curateAgainstExisting(
      options.llm,
      extractedMemories,
      options.curationExisting ?? [],
      { onLlmCall: ledger?.("curation") },
    );
  }

  const filing: Filing = { conversationId, journey: conv.journey, persona: conv.persona };
  const taskIds = await persistExtractedTasks(db, options.llm, messages, {
    ...filing,
    userName,
    now,
    id,
    onLlmCall: ledger?.("task_extraction"),
  });

  const summaryText =
    options.summarize === false
      ? naiveSummary(messages)
      : await replayedSummary(options.llm, messages, userName, ledger?.("summary"));
  const finalSummary = summaryText || naiveSummary(messages);

  // Stage EVERY network embedding first -- the summary and each memory -- so a
  // failure leaves nothing persisted. The retry then starts clean and does not
  // duplicate rows or re-spend on embeddings (AI-03 / CV9.E2.S9).
  //
  // This mirrors Python's `_extract_and_persist` deliberately. The port
  // originally interleaved embed -> insert per memory, which is invisible
  // under replay -- replayed embeddings never fail -- and becomes a partial
  // write the moment a live provider is on the other end: memories 1..n-1
  // persisted, `extracted` unset, and a retry that inserts them a second time
  // with a second paid embedding each (CV22.DS8.US2 plan review).
  const summaryEmbeddingBytes = finalSummary
    ? embeddingToBytes(
        // Logged to the ledger (AI-09/D-003), but NOT provenance-stamped:
        // conversation_embeddings has no metadata column, matching Python's own
        // narrower scope (add_embedding_provenance is called from
        // add_memory/add_attachment only, never from the summary path).
        await generateEmbeddingSafely(options.embeddings, finalSummary, {
          onAttempt: logEmbeddingAttempt(db, conversationId, now),
        }),
      )
    : null;

  const stagedMemories: { memory: (typeof extractedMemories)[number]; embedding: Uint8Array }[] =
    [];
  for (const memory of extractedMemories) {
    const embeddingText = `${memory.title}. ${memory.content}${memory.context ? ` Context: ${memory.context}` : ""}`;
    const embedding = await generateEmbeddingSafely(options.embeddings, embeddingText, {
      onAttempt: logEmbeddingAttempt(db, conversationId, now),
    });
    stagedMemories.push({ memory, embedding: embeddingToBytes(embedding) });
  }

  // All embeddings succeeded -- only local writes remain. One transaction, so no
  // rename, move or deletion comes between the question of where a memory goes and
  // the memory (CR254).
  return withTransaction(db, () => {
    // The conversation was deleted while the model was asked. What was learned from
    // it goes with it, and that is no failure to count against it.
    if (placeNow(db, filing) === null) return { memoryIds: [], taskIds: [], extracted: 0 };
    if (summaryEmbeddingBytes !== null && finalSummary) {
      db.prepare(
        `INSERT INTO conversation_embeddings (conversation_id, summary_embedding) VALUES (?, ?) ` +
          `ON CONFLICT(conversation_id) DO UPDATE SET summary_embedding = excluded.summary_embedding`,
      ).run(conversationId, summaryEmbeddingBytes);
      db.prepare("UPDATE conversations SET summary = ? WHERE id = ?").run(
        finalSummary.slice(0, 1000),
        conversationId,
      );
    }

    const memoryIds: string[] = [];
    for (const { memory, embedding } of stagedMemories) {
      const memoryId = id();
      const place = placeNow(db, filing, memory);
      insertMemory(db, memoryId, conversationId, { ...memory, ...place }, embedding, now());
      memoryIds.push(memoryId);
    }

    const metadata = metadataDict(conv.metadata);
    metadata.extracted = true;
    metadata.extraction_status = extractionStatus.status;
    if (
      extractionStatus.dropped &&
      Object.values(extractionStatus.dropped).some((count) => count > 0)
    ) {
      metadata.extraction_dropped = extractionStatus.dropped;
    }
    db.prepare("UPDATE conversations SET metadata = ? WHERE id = ?").run(
      pythonJsonDumps(metadata),
      conversationId,
    );

    return { memoryIds, taskIds, extracted: memoryIds.length };
  });
}

/**
 * Where what a model learns from a conversation may be filed: the conversation, with
 * the journey and the persona it had when the model was asked. A held persona's (CR241)
 * has no journey, and carries the journeys in motion the answer may name.
 */
export type Filing = { conversationId: string; persona: string | null } & (
  | { journey: string; territory?: undefined }
  | { journey: null; territory: HeldTerritory }
);

/** What a record belongs to: a journey and a persona, or none. */
export interface Place {
  journey: string | null;
  persona: string | null;
}

/**
 * Where one memory or task goes, asked as it is written and never before (CR254).
 *
 * The model answers seconds after it was asked, and what it names is a word: by then
 * the journey may have been renamed, or the conversation moved or deleted, and there
 * may never have been one. So the journey it names is used when it is another one and
 * a journey has it (CV9.DS11.US2), and otherwise the record goes where its
 * conversation is now. The same for the persona (CR230). A held persona's record is
 * always that persona's, and goes only under a journey in motion that the model named
 * and that is still there.
 *
 * Null when the conversation is gone. Ask inside the transaction that writes.
 */
export function placeNow(
  db: Database,
  filing: Filing,
  named: Place = { journey: null, persona: null },
): Place | null {
  const conversation = db
    .prepare("SELECT journey, persona, metadata FROM conversations WHERE id = ?")
    .get(filing.conversationId);
  if (conversation === undefined) return null;
  if (filing.territory) {
    const inMotion = journeyInMotion(filing.territory, named.journey);
    return {
      journey: inMotion !== null && journeyExists(db, inMotion) ? inMotion : null,
      persona: heldPersona(optionalString(conversation, "metadata")) ?? filing.territory.persona,
    };
  }
  const another = (layer: string, name: string | null, asked: string | null): string | null =>
    name !== null && name !== asked && identityRowExists(db, layer, name) ? name : null;
  return {
    journey:
      another("journey", named.journey, filing.journey) ?? optionalString(conversation, "journey"),
    persona:
      another("persona", named.persona, filing.persona) ?? optionalString(conversation, "persona"),
  };
}

export async function persistExtractedTasks(
  db: WritableDatabase,
  llm: LlmProvider,
  messages: readonly ExtractionMessage[],
  options: Filing & {
    userName: string;
    now: () => string;
    id: () => string;
    onLlmCall?: OnLlmCall;
  },
): Promise<string[]> {
  try {
    const tasks = await extractTasks(llm, messages, {
      journey: options.journey,
      userName: options.userName,
      onLlmCall: options.onLlmCall,
      ...(options.territory ? { territory: options.territory } : {}),
    });
    return withTransaction(db, () => {
      const inserted: string[] = [];
      for (const task of tasks) {
        const place = placeNow(db, options, { journey: task.journey, persona: null });
        // The conversation was deleted while the model was asked, and its tasks go with it.
        if (place === null) break;
        const { journey } = place;
        // `IS`, so a task with no Journey finds its twin: `NULL = NULL` is never true.
        const existing = db
          .prepare(
            "SELECT id FROM tasks WHERE title LIKE ? AND journey IS ? ORDER BY created_at DESC",
          )
          .all(`%${task.title}%`, journey);
        if (existing.length > 0) continue;
        const taskId = options.id();
        const now = options.now();
        db.prepare(
          `INSERT INTO tasks ` +
            `(id, journey, title, status, due_date, scheduled_at, time_hint, stage, context, source, created_at, updated_at, completed_at, metadata) ` +
            `VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          taskId,
          journey,
          task.title,
          "todo",
          task.due_date,
          null,
          null,
          task.stage,
          task.context,
          "conversation",
          now,
          now,
          null,
          null,
        );
        inserted.push(taskId);
      }
      return inserted;
    });
  } catch {
    return [];
  }
}

async function replayedSummary(
  llm: LlmProvider,
  messages: readonly ExtractionMessage[],
  userName: string,
  onLlmCall?: OnLlmCall,
): Promise<string> {
  try {
    const prompt = formatTranscript(messages, userName);
    const response = await llm.complete({
      role: "summary",
      prompt,
      model: resolveExtractionModel(),
      temperature: 0.3,
    });
    onLlmCall?.(response, prompt);
    return response.content.trim();
  } catch {
    return naiveSummary(messages);
  }
}

function getConversation(db: WritableDatabase, conversationId: string): ConversationRow | null {
  const row = db
    .prepare("SELECT id, persona, journey, metadata FROM conversations WHERE id = ?")
    .get(conversationId);
  if (!row) return null;
  return {
    id: requireString(row, "id"),
    persona: optionalString(row, "persona"),
    journey: optionalString(row, "journey"),
    metadata: optionalString(row, "metadata"),
  };
}

function getMessages(db: WritableDatabase, conversationId: string): ExtractionMessage[] {
  return db
    .prepare("SELECT role, content FROM messages WHERE conversation_id = ? ORDER BY created_at ASC")
    .all(conversationId)
    .map((row) => ({ role: requireString(row, "role"), content: requireString(row, "content") }));
}

/**
 * The close tail's two ledger hooks. Roles match Python's `build_llm_logger`
 * roles so the `llm_calls` ledger agrees across engines; the orchestration's
 * clock stamps every row.
 */
function llmLedger(
  db: WritableDatabase,
  conversationId: string,
  now: () => string,
): (role: string) => OnLlmCall {
  return (role) => chatLedgerHook(db, role, { conversationId, now });
}

function logEmbeddingAttempt(
  db: WritableDatabase,
  conversationId: string,
  now: () => string,
): (info: EmbeddingAttemptInfo) => void {
  return embeddingLedgerHook(db, { conversationId, now });
}

export function insertMemory(
  db: WritableDatabase,
  id: string,
  conversationId: string,
  memory: ExtractedMemory,
  embedding: Uint8Array,
  createdAt: string,
): void {
  createMemoryRow(db, {
    id,
    conversationId,
    memoryType: memory.memory_type,
    layer: memory.layer,
    title: memory.title,
    content: memory.content,
    context: memory.context,
    journey: memory.journey,
    persona: memory.persona,
    // Memory tags go through `services/memory.py`'s plain `json.dumps(tags)`,
    // which keeps `ensure_ascii=True` -- unlike conversation tags above.
    tags: memory.tags.length > 0 ? pythonJsonDumpsEnsureAscii(memory.tags) : null,
    createdAt,
    embedding,
    metadata: addEmbeddingProvenance(null),
  });
}
