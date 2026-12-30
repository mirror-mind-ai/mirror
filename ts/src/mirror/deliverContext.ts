// CV24.DS6: Mirror's context for a host's turn -- the one doorman as a call.
//
// The terminal reaches the doorman through `mirror doorman` (CV9.DS8.US5): the
// Pi extension runs the bin before every turn and hands the printed block to
// the model as a hidden message. Mirror Desktop hosts this core in its own
// process, with no `mirror` bin, no environment and no skills, so it asks here
// instead, with the same decision, the same rendering and the same write.
//
// Three things differ from the command, each on purpose:
//
//   1. The key is an argument. The command's providers read
//      `OPENROUTER_API_KEY` from the environment, which the bins fill from
//      `~/.config/mirror/env`; a host keeps its key itself (Desktop: the
//      Keychain) and passes it per call. This module reads no environment
//      variable, and the extension context it collects runs with none.
//   2. A host's Conversation is in Mirror Mode from its first turn. On the
//      terminal the skill starts Mirror Mode and the doorman takes over from
//      the next turn; a host loads no skills, so an ordinary first turn would
//      get nothing, and so would every turn after it. Here a session not yet
//      in Mirror Mode gets the full folder, routed from the prompt, with the
//      Conversation's Journey; after that, the doorman decides as it always
//      does. A command turn still gets nothing (CR160's rule).
//   3. A delivering turn without a key is refused, not degraded: the host
//      says the turn went without Mirror's context instead of sending half of
//      it. A turn that delivers nothing needs no key.
//   4. The turn waits on this call, so each provider call is tried once,
//      within its own bound (`hostProviderEnv`). The command retries twice
//      with backoff; on a hanging network that is over a minute before the
//      person's turn starts. A failed call degrades, as on the terminal.
//
// The write goes through the front door's turn writer, exactly as
// `mirror doorman` writes, and only for a `current` database, as every other
// host call. Until CR233 it went behind the pre-write snapshot: a copy of the
// whole database before every turn that delivered, on the call the turn waits
// on. The turn writer can form a turn's statements and no other, so it takes
// none. A host names no step before a live write, so this call archives
// nothing either.

import { basename, dirname } from "node:path";
import { isCommandTurn } from "#conversation/commandTurn.ts";
import { DatabaseNotCurrentError } from "#conversation/hostCalls.ts";
import { heldPersona } from "#conversation/personaSubject.ts";
import { type Database, openDatabaseReadOnly } from "#db/database.ts";
import { inspectMigrationState } from "#db/migrationReport.ts";
import { openLiveTurnDatabase } from "#frontDoor/liveBackup.ts";
import { journeyExists } from "#identity/identityRead.ts";
import type { ProviderConfig } from "#providers/config.ts";
import { type EmbeddingProvider, LiveEmbeddingProvider } from "#providers/embedding.ts";
import { LiveLlmProvider, type LlmProvider } from "#providers/llm.ts";
import type { OpenRouterClient } from "#providers/openrouter.ts";
import { newId, nowIso } from "#util/pyGenerators.ts";
import {
  type DoormanDecision,
  type DoormanSessionState,
  decideDoorman,
  forgetDoormanDelivery,
  readDoormanSessionState,
  runDoorman,
} from "./doorman.ts";
import { LivePersonaRouter, type PersonaRouter } from "./personaRouter.ts";
import { getRuntimeSession } from "./runtimeSession.ts";

export type MirrorContextRejection =
  | "invalid_request"
  | "no_key"
  | "persona_mismatch"
  | "unknown_persona"
  // CR254: the Journey the request names does not exist.
  | "unknown_journey";

/** A call's own refusal; nothing was written. */
export class MirrorContextRejectedError extends Error {
  readonly reason: MirrorContextRejection;

  constructor(reason: MirrorContextRejection) {
    super(reason);
    this.reason = reason;
  }
}

export interface DeliverMirrorContextRequest {
  /** The host's session for the Conversation, as `ensureConversation` was given it. */
  sessionId: string;
  /** What the person typed. */
  prompt: string;
  /** The Conversation's Journey: the full folder is loaded with it. */
  journeyId?: string | null;
  /** CR237: a persona's Conversation, held to this persona; mutually exclusive with `journeyId`. */
  personaId?: string | null;
  /**
   * CR244: the persona the person chose to answer this turn of a Journey's
   * Conversation. It takes the router's place and keeps the Journey.
   * CR247: beside `personaId` it is one turn of a persona's Conversation, which
   * stays held to `personaId`; equal to it, the turn is an ordinary held turn.
   * A persona the home does not keep is `unknown_persona`.
   */
  namedPersona?: string | null;
}

export interface DeliverMirrorContextOptions {
  /** The OpenRouter key for this call; never read from anywhere else. */
  apiKey?: string | null;
  /** Reception's classifier for the full folder; on unless turned off. */
  receptionEnabled?: boolean;
  /** Tests only: providers in place of the live ones the key would build. */
  providers?: { llm?: LlmProvider; embedding?: EmbeddingProvider; personaRouter?: PersonaRouter };
}

export interface DeliveredMirrorContext {
  kind: DoormanDecision["kind"];
  /** The hidden message's text; empty when the turn gets nothing. */
  block: string;
  /** The session's persona and Journey after the delivery. */
  persona: string | null;
  /**
   * CR204: the persona's own name, from its metadata, for a host to show; `null` when it has
   * none or the turn has no persona. Display text only: `persona` stays the id.
   */
  personaName: string | null;
  journey: string | null;
}

/** The doorman's decision for a host's turn (rule 2 above); pure. */
export function decideHostTurn(input: {
  prompt: string;
  state: DoormanSessionState | null;
}): DoormanDecision {
  const decided = decideDoorman(input);
  // In Mirror Mode the doorman answers nothing only for a command turn, which
  // gets nothing here too; so its nothing stands for a command alone.
  if (decided.kind !== "nothing" || isCommandTurn(input.prompt)) return decided;
  return { kind: "full", query: input.prompt };
}

function requiredText(value: unknown, limit: number): string {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > limit) {
    throw new MirrorContextRejectedError("invalid_request");
  }
  return value;
}

function assertCurrent(dbPath: string): void {
  const report = inspectMigrationState(dbPath);
  if (report.state !== "current") throw new DatabaseNotCurrentError(report);
}

/**
 * CR237: a persona's turn is held to the persona its Conversation is held to.
 * Anything else is refused before the turn opens the database for writing.
 */
function assertHeldPersona(db: Database, sessionId: string, personaId: string): void {
  const session = getRuntimeSession(db, sessionId);
  const conversationId = session?.conversationId;
  if (conversationId == null) throw new MirrorContextRejectedError("persona_mismatch");
  const row = db.prepare("SELECT metadata FROM conversations WHERE id = ?").get(conversationId);
  const held = heldPersona(typeof row?.metadata === "string" ? row.metadata : null);
  if (held !== personaId) throw new MirrorContextRejectedError("persona_mismatch");
}

/** CR244: a named persona must be one the home keeps; refused before any write. */
function assertPersonaExists(db: Database, persona: string): void {
  const found = db
    .prepare("SELECT 1 AS found FROM identity WHERE layer = 'persona' AND key = ?")
    .get(persona);
  if (!found) throw new MirrorContextRejectedError("unknown_persona");
}

/**
 * The providers' environment for a host call: the key, one attempt per call,
 * and the embedding bounded like reception (10 s). A full turn makes one
 * reception call, one persona-routing call (CR203) and, with attachments, one
 * embedding; a delta, one embedding and one routing call made beside it. So a
 * delta waits at most about 10 s on its providers and a full turn about 30 s,
 * only when every call runs to its bound; the routing settings are the
 * defaults, since a host passes no environment.
 */
export function hostProviderEnv(apiKey: string): Record<string, string> {
  return {
    OPENROUTER_API_KEY: apiKey,
    MEMORY_LLM_MAX_RETRIES: "0",
    MEMORY_LLM_TIMEOUT_RECEPTION: "10",
    MEMORY_LLM_TIMEOUT_EMBEDDING: "10",
  };
}

/** The live providers a key builds for a host call; `createClient` is the tests' seam. */
export function hostProviders(
  apiKey: string,
  createClient?: (config: ProviderConfig) => OpenRouterClient,
): { llm: LlmProvider; embedding: EmbeddingProvider; personaRouter: PersonaRouter } {
  const env = hostProviderEnv(apiKey);
  return {
    llm: new LiveLlmProvider({ env, ...(createClient ? { createClient } : {}) }),
    embedding: new LiveEmbeddingProvider({ env, ...(createClient ? { createClient } : {}) }),
    personaRouter: new LivePersonaRouter({ env, ...(createClient ? { createClient } : {}) }),
  };
}

const MAX_PROMPT_CHARS = 200_000;
const MAX_ID_CHARS = 4_096;

/**
 * Mirror's context for one turn of the Conversation `request.sessionId` names:
 * nothing, the full folder, or a delta, rendered as the hidden message's text
 * and recorded as `mirror doorman` records it.
 */
export async function deliverMirrorContext(
  dbPath: string,
  request: DeliverMirrorContextRequest,
  options: DeliverMirrorContextOptions = {},
): Promise<DeliveredMirrorContext> {
  const sessionId = requiredText(request?.sessionId, MAX_ID_CHARS);
  const prompt = requiredText(request?.prompt, MAX_PROMPT_CHARS);
  const journeyId = request?.journeyId ?? null;
  const personaId = request?.personaId ?? null;
  const requestedNamed = request?.namedPersona ?? null;
  if (journeyId !== null && typeof journeyId !== "string") {
    throw new MirrorContextRejectedError("invalid_request");
  }
  if (personaId !== null && typeof personaId !== "string") {
    throw new MirrorContextRejectedError("invalid_request");
  }
  if (journeyId !== null && personaId !== null) {
    throw new MirrorContextRejectedError("invalid_request");
  }
  if (
    requestedNamed !== null &&
    (typeof requestedNamed !== "string" || requestedNamed.length === 0)
  ) {
    throw new MirrorContextRejectedError("invalid_request");
  }
  // CR247: the held persona named is the held turn, not a call for another.
  const namedPersona = requestedNamed === personaId ? null : requestedNamed;
  assertCurrent(dbPath);

  const read = openDatabaseReadOnly(dbPath);
  let decision: DoormanDecision;
  try {
    // A window that still shows a renamed Journey's old slug would make it the
    // default Journey again, and the session's. Asked before any provider is.
    if (journeyId !== null && !journeyExists(read, journeyId)) {
      throw new MirrorContextRejectedError("unknown_journey");
    }
    if (personaId !== null) assertHeldPersona(read, sessionId, personaId);
    if (namedPersona !== null) assertPersonaExists(read, namedPersona);
    decision = decideHostTurn({
      prompt,
      state: readDoormanSessionState(read, sessionId),
    });
  } finally {
    read.close();
  }
  if (decision.kind === "nothing")
    return { kind: "nothing", block: "", persona: null, personaName: null, journey: null };

  const apiKey = typeof options.apiKey === "string" ? options.apiKey.trim() : "";
  if (!apiKey && !options.providers) throw new MirrorContextRejectedError("no_key");
  const receptionEnabled = options.receptionEnabled !== false;
  const { llm, embedding, personaRouter } = options.providers ?? hostProviders(apiKey);

  const db = openLiveTurnDatabase(dbPath);
  try {
    const mirrorHome = dirname(dbPath);
    const rendered = await runDoorman(db, decision, {
      identity: basename(mirrorHome),
      databasePath: dbPath,
      mirrorHome,
      user: basename(mirrorHome),
      sessionId,
      journey: decision.kind === "full" && personaId === null ? journeyId : undefined,
      heldPersona: personaId ?? undefined,
      namedPersona: namedPersona ?? undefined,
      receptionEnabled,
      llmProvider: receptionEnabled ? llm : undefined,
      embeddingProvider: embedding,
      personaRouter,
      extensionRuntime: { environment: {} },
      newId,
      nowIso,
    });
    const state = readDoormanSessionState(db, sessionId);
    const persona = state?.persona ?? null;
    return {
      kind: decision.kind,
      block: rendered.stdout,
      persona,
      personaName: persona ? personaName(db, persona) : null,
      journey: state?.journey ?? null,
    };
  } finally {
    db.close();
  }
}

/** CR204: the `name` the seed kept in a persona's metadata, when it kept one. */
function personaName(db: Database, key: string): string | null {
  const row = db
    .prepare("SELECT metadata FROM identity WHERE layer = 'persona' AND key = ?")
    .get(key);
  if (typeof row?.metadata !== "string") return null;
  try {
    const name: unknown = (JSON.parse(row.metadata) as Record<string, unknown> | null)?.name;
    return typeof name === "string" && name.trim() ? name.trim() : null;
  } catch {
    return null;
  }
}

/**
 * The host compacted the Conversation's transcript: the folder left it, so the
 * next turn delivers it whole again. An unknown session is nothing to mark.
 */
export function forgetMirrorContext(dbPath: string, request: { sessionId: string }): void {
  const sessionId = requiredText(request?.sessionId, MAX_ID_CHARS);
  assertCurrent(dbPath);
  const read = openDatabaseReadOnly(dbPath);
  let known: boolean;
  try {
    known = readDoormanSessionState(read, sessionId) !== null;
  } finally {
    read.close();
  }
  // Nothing to mark, so the database is not opened for writing.
  if (!known) return;
  const db = openLiveTurnDatabase(dbPath);
  try {
    forgetDoormanDelivery(db, sessionId, nowIso());
  } finally {
    db.close();
  }
}
