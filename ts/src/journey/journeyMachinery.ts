// What names a Journey and is not one of its records — CV9.DS11.US1.
//
// Two kinds of row are read by a Journey's key alone, with no foreign key, and
// outlive the Journey unless its deletion takes care of them:
//
//   - Machinery: the generated routing descriptor and the extension bindings
//     (CR202). Left behind, each wakes for a later Journey created under the
//     same slug: it is routed by the old descriptor, and an extension's context,
//     which can be a mailbox or a drive, goes into its Mirror context.
//   - Live choices: the default journey, the operating mode's journey, and an
//     open session's own mode. Left behind, the status line shows a mode active
//     for a Journey that does not exist.
//
// Both deletion paths call these inside their own transaction, so they cannot
// disagree: `removeJourney` (an empty leaf) and `deleteJourneyWithRecords`,
// whose preview shows the person each of them first.

import type { Database, WritableDatabase } from "#db/database.ts";
import {
  decodeMetadata,
  GLOBAL_OPERATING_MODE_SESSION_ID,
  GLOBAL_STICKY_DEFAULTS_SESSION_ID,
} from "#mirror/runtimeSession.ts";
import { OPERATING_MODE_METADATA_KEY } from "#mode/operatingMode.ts";
import { nowIso, pythonJsonDumps } from "#util/pyGenerators.ts";

/** Delete the Journey's routing descriptor and its extension bindings. */
export function deleteJourneyMachinery(db: WritableDatabase, journeyId: string): void {
  db.prepare("DELETE FROM identity_descriptors WHERE layer = 'journey' AND key = ?").run(journeyId);
  db.prepare("DELETE FROM _ext_bindings WHERE target_kind = 'journey' AND target_id = ?").run(
    journeyId,
  );
}

const JSON_AT = (path: string) =>
  `CASE WHEN json_valid(metadata) THEN json_extract(metadata, '${path}') END`;

/**
 * The mode rows that name the Journey: the global operating mode, and every
 * open session whose own mode does. A session of the Journey itself is left
 * out, because it is one of the Journey's records. A closed session's mode is
 * history, and is never cleared.
 */
export function journeyModeSessions(
  db: Database,
  journeyId: string,
): { sessionId: string; global: boolean }[] {
  return db
    .prepare(
      `SELECT session_id FROM runtime_sessions
       WHERE (session_id = ? AND ${JSON_AT("$.active_journey")} = ?)
          OR (session_id <> ? AND active = 1 AND journey IS NOT ?
              AND ${JSON_AT(`$.${OPERATING_MODE_METADATA_KEY}.active_journey`)} = ?)
       ORDER BY session_id`,
    )
    .all(
      GLOBAL_OPERATING_MODE_SESSION_ID,
      journeyId,
      GLOBAL_OPERATING_MODE_SESSION_ID,
      journeyId,
      journeyId,
    )
    .map((row) => String(row.session_id))
    .map((sessionId) => ({ sessionId, global: sessionId === GLOBAL_OPERATING_MODE_SESSION_ID }));
}

/**
 * Clear the live choices that name the Journey, keeping their rows: the default
 * persona stays, and so does each mode.
 *
 * The default journey's row names the Journey in its `journey` column, so a
 * caller that deletes the Journey's sessions calls this first: after that
 * delete, the default persona would be gone with the row.
 *
 * A mode is rewritten as its own writer writes it (`operatingMode.ts` pins the
 * bytes), with the journey set to none. An open session's `updated_at` is left
 * alone: the session updated last is the one a command with no session named
 * falls back to, and a deletion is not activity in it.
 */
export function clearJourneyLiveChoices(db: WritableDatabase, journeyId: string): void {
  const now = nowIso();
  db.prepare(
    "UPDATE runtime_sessions SET journey = NULL, updated_at = ? WHERE session_id = ? AND journey = ?",
  ).run(now, GLOBAL_STICKY_DEFAULTS_SESSION_ID, journeyId);
  for (const { sessionId, global } of journeyModeSessions(db, journeyId)) {
    setModeJourney(db, sessionId, global, null, global ? now : null);
  }
}

/**
 * Point one mode row at `journey`, or at none with null, rewritten as its own
 * writer writes it (`operatingMode.ts` pins the bytes). The global row's mode is
 * its whole metadata; a session's is under `operating_mode`. `updatedAt` is
 * written when given; null leaves the row's own.
 *
 * A deletion clears a mode with it, and a rename points it at the new slug
 * (CV9.DS11.US2).
 */
export function setModeJourney(
  db: WritableDatabase,
  sessionId: string,
  global: boolean,
  journey: string | null,
  updatedAt: string | null,
): void {
  const stored = db
    .prepare("SELECT metadata FROM runtime_sessions WHERE session_id = ?")
    .get(sessionId)?.metadata;
  const metadata = decodeMetadata(typeof stored === "string" ? stored : null);
  const mode = global ? metadata : metadata[OPERATING_MODE_METADATA_KEY];
  (mode as Record<string, unknown>).active_journey = journey;
  if (updatedAt === null) {
    db.prepare("UPDATE runtime_sessions SET metadata = ? WHERE session_id = ?").run(
      pythonJsonDumps(metadata),
      sessionId,
    );
  } else {
    db.prepare("UPDATE runtime_sessions SET metadata = ?, updated_at = ? WHERE session_id = ?").run(
      pythonJsonDumps(metadata),
      updatedAt,
      sessionId,
    );
  }
}
