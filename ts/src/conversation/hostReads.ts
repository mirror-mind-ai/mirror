// The reads a host's sidebar is built from — CV24.DS3.
//
// Four calls for a host that embeds this core (Mirror Desktop 0.3), the first
// three replacing a route it took through Python:
//
//   - `readJourneyTree`: every Journey as a tree (was the Journey registry dump
//     CV22.DS10.TS4 retired as `journey-admin-verbs`; this is a new contract,
//     see `journey/journeyTree.ts`);
//   - `readJourney`: one Journey's content whole, the text the runtime delivers
//     on a turn (CR217). The tree carries only a collapsed `## Description`,
//     and a host's briefing panel needs every section;
//   - `listJourneyConversations`: one Journey's Conversations, newest first
//     (was the catalog script's `catalog`);
//   - `inspectConversation`: one Conversation by EXACT id (was its `inspect`),
//     and since CR243 the persona it is held to (CR236), if any.
//
// Like the Conversation calls (`hostCalls.ts`), each asks the migration report
// first and refuses a database that is not `current`, never migrates, and reads
// only the path it is given. Unlike them, each opens read-only: on a WAL
// database the only trace is the `-wal` and `-shm` every reader leaves.

import { listRecentConversationSummaries } from "#conversation/listing.ts";
import { heldPersona } from "#conversation/personaSubject.ts";
import { type Database, openDatabaseReadOnly } from "#db/database.ts";
import { inspectMigrationState } from "#db/migrationReport.ts";
import { JourneyCallRejectedError } from "#journey/journeyCalls.ts";
import {
  buildJourneyTree,
  type JourneyTree,
  type JourneyTreeRow,
  journeyNameOf,
  metadataOf,
} from "#journey/journeyTree.ts";
import { ConversationCallRejectedError, DatabaseNotCurrentError } from "./hostCalls.ts";

/** The catalog's bound, as Mirror Desktop's catalog script set it. */
const MAX_LIST_LIMIT = 100;

function withRead<T>(dbPath: string, read: (db: Database) => T): T {
  const report = inspectMigrationState(dbPath);
  if (report.state !== "current") throw new DatabaseNotCurrentError(report);
  const db = openDatabaseReadOnly(dbPath);
  try {
    return read(db);
  } finally {
    db.close();
  }
}

function text(value: unknown): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new ConversationCallRejectedError("invalid_request");
  }
  return value;
}

/** Every Journey in the home, as a tree in its stored sibling order. */
export function readJourneyTree(dbPath: string): JourneyTree {
  return withRead(dbPath, (db) =>
    buildJourneyTree(
      db
        .prepare(
          "SELECT key, content, updated_at, metadata FROM identity WHERE layer = 'journey' ORDER BY key",
        )
        .all() as unknown as JourneyTreeRow[],
    ),
  );
}

export interface JourneyContent {
  id: string;
  /** The tree's name for it. */
  name: string;
  /** The identity row's content, uncut; empty when it has none. */
  content: string;
  updatedAt: string;
}

/** One Journey's content whole, as the runtime delivers it to a turn. */
export function readJourney(dbPath: string, request: { journeyId: string }): JourneyContent {
  const journeyId = request?.journeyId;
  if (typeof journeyId !== "string" || journeyId.length === 0) {
    throw new JourneyCallRejectedError("invalid_request");
  }
  return withRead(dbPath, (db) => {
    const row = db
      .prepare(
        "SELECT key, content, updated_at, metadata FROM identity WHERE layer = 'journey' AND key = ?",
      )
      .get(journeyId) as unknown as JourneyTreeRow | undefined;
    if (!row) throw new JourneyCallRejectedError("unknown_journey");
    return {
      id: row.key,
      name: journeyNameOf(row, metadataOf(row.metadata)),
      content: row.content ?? "",
      updatedAt: row.updated_at,
    };
  });
}

export interface JourneyConversationEntry {
  conversationId: string;
  title: string | null;
  startedAt: string | null;
  messageCount: number;
  persona: string | null;
}

/** A Journey's Conversations, newest first, at most `limit` (1 to 100). */
export function listJourneyConversations(
  dbPath: string,
  request: { journeyId: string; limit: number },
): JourneyConversationEntry[] {
  const journeyId = text(request?.journeyId);
  const limit = request?.limit;
  if (
    typeof limit !== "number" ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > MAX_LIST_LIMIT
  ) {
    throw new ConversationCallRejectedError("invalid_request");
  }
  return withRead(dbPath, (db) =>
    listRecentConversationSummaries(db, { journey: journeyId, limit }).map((summary) => ({
      conversationId: summary.id,
      title: summary.title,
      startedAt: summary.started_at,
      messageCount: summary.message_count,
      persona: summary.persona,
    })),
  );
}

export interface ConversationInspection {
  conversationId: string;
  journeyId: string | null;
  title: string | null;
  startedAt: string | null;
  endedAt: string | null;
  messageCount: number;
  /**
   * CR243: the persona the Conversation is held to (CR236), or null when it holds
   * none, a Journey's included: held means no Journey and a `held_persona`.
   */
  personaId: string | null;
}

/** One Conversation by exact id; a prefix is never resolved. */
export function inspectConversation(
  dbPath: string,
  request: { conversationId: string },
): ConversationInspection {
  const conversationId = text(request?.conversationId);
  return withRead(dbPath, (db) => {
    const found = db
      .prepare(
        "SELECT id, journey, title, started_at, ended_at, metadata, " +
          "(SELECT COUNT(*) FROM messages WHERE conversation_id = c.id) AS message_count " +
          "FROM conversations c WHERE id = ?",
      )
      .get(conversationId);
    if (!found) throw new ConversationCallRejectedError("conversation_unavailable");
    const nullable = (value: unknown): string | null => (typeof value === "string" ? value : null);
    return {
      conversationId: String(found.id),
      journeyId: nullable(found.journey),
      title: nullable(found.title),
      startedAt: nullable(found.started_at),
      endedAt: nullable(found.ended_at),
      messageCount: Number(found.message_count),
      personaId: found.journey === null ? heldPersona(nullable(found.metadata)) : null,
    };
  });
}
