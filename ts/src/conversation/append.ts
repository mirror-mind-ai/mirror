// CV22.DS7.US5 slice B — the explicit conversation append boundary (v0.31.13).
//
// Ports `src/memory/services/conversation_append.py` and
// `MessageStore.append_conversation_messages`. This is a published contract
// for external shells, so rejections stay bounded and public, metadata is
// canonical JSON, batches are atomic, and replay is idempotent on the caller's
// message ids.
//
// KNOWN DIVERGENCE (registered for Debt Review): caller metadata containing an
// integer-valued float (`1.0`) serializes as `1.0` in Python and `1` in TS,
// because `JSON.parse` collapses the two before either core can see the
// difference. Non-integer floats (`1.5`) agree. Metadata bytes participate in
// the idempotency comparison, so a batch written by one core and replayed
// through the other with such metadata would raise `idempotency_conflict`.

import { type WritableDatabase, withTransaction } from "#db/database.ts";
import { compareByCodePoint } from "#util/pythonText.ts";
import { heldPersona } from "./personaSubject.ts";

export const APPEND_SCHEMA_VERSION = "1.0.0";
/** CR236: the persona-subject contract, `personaId` in place of `journeyId`. */
export const APPEND_SCHEMA_VERSION_PERSONA = "1.1.0";
export const MAX_PAYLOAD_BYTES = 262_144;
export const MAX_MESSAGES = 20;
export const MAX_CONTENT_BYTES = 51_200;
// Nautilus can durably queue a 64 KiB reply. A lower cap makes every retry fail.
const MAX_NAUTILUS_ASSISTANT_BYTES = 65_536;
export const MAX_METADATA_BYTES = 4_096;
const MICROSECOND_DIGITS = 6;

const MESSAGE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const SOURCE_INTERFACE_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const RFC3339_RE =
  /^(?<civil>\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(?<fraction>\d+))?(?<offset>Z|[+-]\d{2}:\d{2})$/;

export type AppendRejectionReason =
  | "malformed_request"
  | "unsupported_schema_version"
  | "limit_exceeded"
  | "conversation_not_found"
  | "journey_mismatch"
  | "persona_mismatch"
  | "duplicate_request_message_id"
  | "idempotency_conflict"
  | "persistence_failure";

const PUBLIC_MESSAGES: Record<AppendRejectionReason, string> = {
  malformed_request: "Request does not match the conversation append contract.",
  unsupported_schema_version: "Request schema version is unsupported.",
  limit_exceeded: "Request exceeds a conversation append limit.",
  conversation_not_found: "Conversation was not found.",
  journey_mismatch: "Conversation belongs to a different journey.",
  persona_mismatch: "Conversation is held to a different persona.",
  duplicate_request_message_id: "Request contains a duplicate message ID.",
  idempotency_conflict: "Message ID conflicts with persisted conversation data.",
  persistence_failure: "Conversation append could not be persisted.",
};

/** A bounded public rejection; never carries caller content. */
export class AppendRejectedError extends Error {
  readonly reason: AppendRejectionReason;
  readonly publicMessage: string;

  constructor(reason: AppendRejectionReason) {
    super(PUBLIC_MESSAGES[reason]);
    this.reason = reason;
    this.publicMessage = PUBLIC_MESSAGES[reason];
  }

  receipt(): Record<string, string> {
    return {
      schemaVersion: APPEND_SCHEMA_VERSION,
      status: "rejected",
      reason: this.reason,
      message: this.publicMessage,
    };
  }
}

export interface AppendMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  metadataJson: string;
}

/** The subject a batch is filed under: a Journey (1.0.0) or a persona (1.1.0). */
export type AppendSubject =
  | { kind: "journey"; journeyId: string }
  | { kind: "persona"; personaId: string };

export interface ConversationAppendRequest {
  schemaVersion: string;
  conversationId: string;
  subject: AppendSubject;
  sourceInterface: string;
  messages: AppendMessage[];
}

export interface AppendReceipt {
  schemaVersion: string;
  status: "accepted";
  conversationId: string;
  /** `journeyId` for 1.0.0, `personaId` for 1.1.0; exactly one is present. */
  journeyId?: string;
  personaId?: string;
  insertedCount: number;
  existingCount: number;
  messages: { id: string; state: "inserted" | "existing" }[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Python `json.dumps(..., ensure_ascii=False, sort_keys=True, separators=(",", ":"))`. */
export function canonicalJson(value: unknown): string {
  if (value === null) return "null";
  if (typeof value === "boolean" || typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number") {
    // Python passes allow_nan=False, so NaN/Infinity are contract failures.
    if (!Number.isFinite(value)) throw new AppendRejectedError("malformed_request");
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${value.map((item) => canonicalJson(item)).join(",")}]`;
  if (isRecord(value)) {
    const entries = Object.keys(value)
      .sort(compareByCodePoint)
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`);
    return `{${entries.join(",")}}`;
  }
  throw new AppendRejectedError("malformed_request");
}

/**
 * Idempotency comparison for stored message metadata (CV22.DS7.US10 slice B′).
 *
 * The contract is value-semantics ("same JSON value"), not byte-semantics.
 * Bytes remain the fast path, but rows written before Python collapsed
 * integer-valued floats carry `1.0` where the same request now canonicalizes
 * to `1`. Rejecting those as `idempotency_conflict` would break replay for
 * every caller that ever sent such a value, so equivalent JSON values compare
 * equal while genuinely different ones still conflict.
 *
 * Mirrors `metadata_matches` in `src/memory/storage/messages.py`.
 */
export function metadataMatches(stored: unknown, incoming: unknown): boolean {
  if (stored === incoming) return true;
  if (typeof stored !== "string" || typeof incoming !== "string") return false;
  try {
    return jsonValueEqual(JSON.parse(stored), JSON.parse(incoming));
  } catch {
    return false;
  }
}

/**
 * Compare decoded JSON values, keeping JSON's type classes distinct.
 *
 * Booleans are compared as booleans, never as numbers: Python's `True == 1`
 * makes this a live hazard on the oracle side, and accepting `{"flag": 1}` as a
 * replay of `{"flag": true}` would silently swallow a different payload.
 */
function jsonValueEqual(left: unknown, right: unknown): boolean {
  if (typeof left === "boolean" || typeof right === "boolean") {
    return typeof left === "boolean" && typeof right === "boolean" && left === right;
  }
  if (typeof left === "number" && typeof right === "number") return left === right;
  if (Array.isArray(left) && Array.isArray(right)) {
    return (
      left.length === right.length &&
      left.every((item, index) => jsonValueEqual(item, right[index]))
    );
  }
  if (isRecord(left) && isRecord(right)) {
    const leftKeys = Object.keys(left).sort();
    const rightKeys = Object.keys(right).sort();
    return (
      leftKeys.length === rightKeys.length &&
      leftKeys.every((key, index) => key === rightKeys[index]) &&
      leftKeys.every((key) => jsonValueEqual(left[key], right[key]))
    );
  }
  return left === right;
}

function isFiniteJson(value: unknown): boolean {
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.every((item) => isFiniteJson(item));
  if (isRecord(value)) return Object.values(value).every((item) => isFiniteJson(item));
  return false;
}

function utf8Length(value: string): number {
  return Buffer.byteLength(value, "utf8");
}

/**
 * Normalize RFC 3339 input to UTC microseconds. The fraction is padded or
 * truncated as a string so precision never passes through a millisecond-only
 * Date, mirroring the explicit normalization the Python side now performs.
 */
function normalizeTimestamp(value: unknown): string {
  if (typeof value !== "string") throw new AppendRejectedError("malformed_request");
  const match = RFC3339_RE.exec(value);
  const groups = match?.groups;
  if (!groups) throw new AppendRejectedError("malformed_request");

  const civil = groups.civil as string;
  const offset = groups.offset as string;
  const micros = (groups.fraction ?? "")
    .slice(0, MICROSECOND_DIGITS)
    .padEnd(MICROSECOND_DIGITS, "0");

  const year = Number(civil.slice(0, 4));
  const month = Number(civil.slice(5, 7));
  const day = Number(civil.slice(8, 10));
  const hour = Number(civil.slice(11, 13));
  const minute = Number(civil.slice(14, 16));
  const second = Number(civil.slice(17, 19));

  // `Date.UTC` silently rolls over (month 13 -> next January, second 60 -> next
  // minute), which Python's parser rejects, so the components must round-trip.
  const civilMs = Date.UTC(year, month - 1, day, hour, minute, second);
  const roundTrip = new Date(civilMs);
  if (
    roundTrip.getUTCFullYear() !== year ||
    roundTrip.getUTCMonth() !== month - 1 ||
    roundTrip.getUTCDate() !== day ||
    roundTrip.getUTCHours() !== hour ||
    roundTrip.getUTCMinutes() !== minute ||
    roundTrip.getUTCSeconds() !== second
  ) {
    throw new AppendRejectedError("malformed_request");
  }

  let utcMs = civilMs;
  if (offset !== "Z") {
    const offsetHours = Number(offset.slice(1, 3));
    const offsetMinutes = Number(offset.slice(4, 6));
    if (offsetHours > 23 || offsetMinutes > 59) {
      throw new AppendRejectedError("malformed_request");
    }
    const totalMinutes = offsetHours * 60 + offsetMinutes;
    utcMs -= (offset.startsWith("-") ? -1 : 1) * totalMinutes * 60_000;
  }
  return `${new Date(utcMs).toISOString().slice(0, 19)}.${micros}Z`;
}

function requiredString(value: unknown): string {
  if (typeof value !== "string" || !value) throw new AppendRejectedError("malformed_request");
  return value;
}

const ENVELOPE_KEYS = [
  "schemaVersion",
  "conversationId",
  "journeyId",
  "sourceInterface",
  "messages",
];
const PERSONA_ENVELOPE_KEYS = [
  "schemaVersion",
  "conversationId",
  "personaId",
  "sourceInterface",
  "messages",
];
const MESSAGE_REQUIRED_KEYS = ["id", "role", "content", "createdAt"];

function sameKeySet(actual: string[], expected: string[]): boolean {
  return actual.length === expected.length && expected.every((key) => actual.includes(key));
}

function parseMessage(raw: unknown, sourceInterface: string): AppendMessage {
  if (!isRecord(raw)) throw new AppendRejectedError("malformed_request");
  const keys = Object.keys(raw);
  const allowed = new Set([...MESSAGE_REQUIRED_KEYS, "metadata"]);
  if (
    !MESSAGE_REQUIRED_KEYS.every((key) => keys.includes(key)) ||
    !keys.every((key) => allowed.has(key))
  ) {
    throw new AppendRejectedError("malformed_request");
  }

  const id = raw.id;
  if (typeof id !== "string" || !MESSAGE_ID_RE.test(id)) {
    throw new AppendRejectedError("malformed_request");
  }
  const role = raw.role;
  if (role !== "user" && role !== "assistant") {
    throw new AppendRejectedError("malformed_request");
  }
  const content = raw.content;
  if (typeof content !== "string" || !content) {
    throw new AppendRejectedError("malformed_request");
  }
  const contentLimit =
    sourceInterface === "nautilus-harness" && role === "assistant"
      ? MAX_NAUTILUS_ASSISTANT_BYTES
      : MAX_CONTENT_BYTES;
  if (utf8Length(content) > contentLimit) {
    throw new AppendRejectedError("limit_exceeded");
  }

  const callerMetadata = raw.metadata ?? {};
  if (!isRecord(callerMetadata) || !isFiniteJson(callerMetadata)) {
    throw new AppendRejectedError("malformed_request");
  }
  const metadataJson = canonicalJson({
    callerMetadata,
    mirrorAppend: { schemaVersion: APPEND_SCHEMA_VERSION, sourceInterface },
  });
  if (utf8Length(metadataJson) > MAX_METADATA_BYTES) {
    throw new AppendRejectedError("limit_exceeded");
  }

  return { id, role, content, createdAt: normalizeTimestamp(raw.createdAt), metadataJson };
}

export function parseAppendRequest(payload: unknown): ConversationAppendRequest {
  if (!isRecord(payload)) throw new AppendRejectedError("malformed_request");
  const version = payload.schemaVersion;
  // A non-string version is malformed; a string one is merely unsupported.
  if (typeof version !== "string") throw new AppendRejectedError("malformed_request");

  let subject: AppendSubject;
  if (version === APPEND_SCHEMA_VERSION) {
    if (!sameKeySet(Object.keys(payload), ENVELOPE_KEYS)) {
      throw new AppendRejectedError("malformed_request");
    }
    subject = { kind: "journey", journeyId: requiredString(payload.journeyId) };
  } else if (version === APPEND_SCHEMA_VERSION_PERSONA) {
    if (!sameKeySet(Object.keys(payload), PERSONA_ENVELOPE_KEYS)) {
      throw new AppendRejectedError("malformed_request");
    }
    subject = { kind: "persona", personaId: requiredString(payload.personaId) };
  } else {
    throw new AppendRejectedError("unsupported_schema_version");
  }

  const conversationId = requiredString(payload.conversationId);
  const sourceInterface = payload.sourceInterface;
  if (typeof sourceInterface !== "string" || !SOURCE_INTERFACE_RE.test(sourceInterface)) {
    throw new AppendRejectedError("malformed_request");
  }

  const rawMessages = payload.messages;
  if (!Array.isArray(rawMessages)) throw new AppendRejectedError("malformed_request");
  if (rawMessages.length < 1 || rawMessages.length > MAX_MESSAGES) {
    throw new AppendRejectedError("limit_exceeded");
  }

  const messages: AppendMessage[] = [];
  const seen = new Set<string>();
  for (const raw of rawMessages) {
    const message = parseMessage(raw, sourceInterface);
    if (seen.has(message.id)) {
      throw new AppendRejectedError("duplicate_request_message_id");
    }
    seen.add(message.id);
    messages.push(message);
  }
  return { schemaVersion: version, conversationId, subject, sourceInterface, messages };
}

/**
 * Classify and append one validated batch inside a single owned transaction:
 * all-or-nothing, so a conflict anywhere leaves the batch unwritten.
 */
export function appendConversationMessages(
  db: WritableDatabase,
  request: ConversationAppendRequest,
): AppendReceipt {
  const states = withTransaction(db, () => {
    const conversation = db
      .prepare("SELECT journey, metadata FROM conversations WHERE id = ?")
      .get(request.conversationId);
    if (conversation === undefined) {
      throw new AppendRejectedError("conversation_not_found");
    }
    if (request.subject.kind === "journey") {
      if (conversation.journey !== request.subject.journeyId) {
        throw new AppendRejectedError("journey_mismatch");
      }
    } else {
      const held = heldPersona(
        typeof conversation.metadata === "string" ? conversation.metadata : null,
      );
      if (held === null || held !== request.subject.personaId) {
        throw new AppendRejectedError("persona_mismatch");
      }
    }

    const placeholders = request.messages.map(() => "?").join(",");
    const rows = db
      .prepare(
        `SELECT id, conversation_id, role, content, created_at, metadata
         FROM messages WHERE id IN (${placeholders})`,
      )
      .all(...request.messages.map((message) => message.id));
    const existing = new Map(rows.map((row) => [String(row.id), row]));

    const classified: ("inserted" | "existing")[] = [];
    const absent: AppendMessage[] = [];
    for (const message of request.messages) {
      const row = existing.get(message.id);
      if (row === undefined) {
        classified.push("inserted");
        absent.push(message);
        continue;
      }
      if (
        row.conversation_id !== request.conversationId ||
        row.role !== message.role ||
        row.content !== message.content ||
        row.created_at !== message.createdAt ||
        !metadataMatches(row.metadata, message.metadataJson)
      ) {
        throw new AppendRejectedError("idempotency_conflict");
      }
      classified.push("existing");
    }

    for (const message of absent) {
      db.prepare(
        `INSERT INTO messages
           (id, conversation_id, role, content, created_at, token_count, metadata)
         VALUES (?, ?, ?, ?, ?, NULL, ?)`,
      ).run(
        message.id,
        request.conversationId,
        message.role,
        message.content,
        message.createdAt,
        message.metadataJson,
      );
    }
    return classified;
  });

  const insertedCount = states.filter((state) => state === "inserted").length;
  const receipt: AppendReceipt = {
    schemaVersion: request.schemaVersion,
    status: "accepted",
    conversationId: request.conversationId,
    insertedCount,
    existingCount: states.length - insertedCount,
    messages: request.messages.map((message, index) => ({
      id: message.id,
      state: states[index] as "inserted" | "existing",
    })),
  };
  if (request.subject.kind === "journey") receipt.journeyId = request.subject.journeyId;
  else receipt.personaId = request.subject.personaId;
  return receipt;
}
