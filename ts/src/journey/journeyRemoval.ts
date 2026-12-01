// Conservative journey removal ported from the v0.31.9 Python domain operation.
//
// A journey is deletable only when it exists, has no metadata-authoritative
// children, and has no durable association in the closed inventory below. The
// complete check and the deletion share BEGIN IMMEDIATE so a competing writer
// that commits first is visible before the decision.
//
// An empty leaf has no records, and it can still be named by its key alone
// (CV9.DS11.US1). The port deleted the identity row and nothing else, so a
// later journey created under the same slug inherited what was left. The
// removal now takes the leaf's machinery with the row and clears the live
// choices that name it, as the deletion with records does
// (`journeyMachinery.ts`). The association inventory and its refusals are
// unchanged: none of this is a record, so none of it refuses.

import { type WritableDatabase, withTransaction } from "#db/database.ts";
import { clearJourneyLiveChoices, deleteJourneyMachinery } from "#journey/journeyMachinery.ts";

export interface JourneyAssociationCounts {
  child_journeys: number;
  journey_paths: number;
  identity_integrations: number;
  conversations: number;
  memories: number;
  tasks: number;
  attachments: number;
  runtime_sessions: number;
  explorer_stories: number;
  refinement_stories: number;
  change_requests: number;
  refinement_cursors: number;
}

export class JourneyRemovalError extends Error {
  readonly slug: string;
  readonly associations?: JourneyAssociationCounts;

  constructor(slug: string, message: string, associations?: JourneyAssociationCounts) {
    super(message);
    this.slug = slug;
    this.associations = associations;
  }
}

function count(db: WritableDatabase, sql: string, journey: string): number {
  const value = db.prepare(sql).get(journey)?.count;
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  throw new Error("journey association count did not return a number");
}

/**
 * Count the released closed inventory of records that removal would orphan.
 * Every query is a fixed literal. Child parentage comes only from valid JSON
 * metadata (CR050 semantic authority), never migration 017's projection.
 */
export function countJourneyAssociations(
  db: WritableDatabase,
  journey: string,
): JourneyAssociationCounts {
  return {
    child_journeys: count(
      db,
      `SELECT COUNT(*) AS count FROM identity
       WHERE layer = 'journey'
         AND CASE WHEN json_valid(metadata)
                  THEN json_extract(metadata, '$.parent_journey') END = ?`,
      journey,
    ),
    journey_paths: count(
      db,
      "SELECT COUNT(*) AS count FROM identity WHERE layer = 'journey_path' AND key = ?",
      journey,
    ),
    identity_integrations: count(
      db,
      "SELECT COUNT(*) AS count FROM identity_integrations WHERE layer = 'journey' AND key = ?",
      journey,
    ),
    conversations: count(
      db,
      "SELECT COUNT(*) AS count FROM conversations WHERE journey = ?",
      journey,
    ),
    memories: count(db, "SELECT COUNT(*) AS count FROM memories WHERE journey = ?", journey),
    tasks: count(db, "SELECT COUNT(*) AS count FROM tasks WHERE journey = ?", journey),
    attachments: count(
      db,
      "SELECT COUNT(*) AS count FROM attachments WHERE journey_id = ?",
      journey,
    ),
    runtime_sessions: count(
      db,
      "SELECT COUNT(*) AS count FROM runtime_sessions WHERE journey = ?",
      journey,
    ),
    explorer_stories: count(
      db,
      "SELECT COUNT(*) AS count FROM exploratory_stories WHERE journey = ?",
      journey,
    ),
    refinement_stories: count(
      db,
      "SELECT COUNT(*) AS count FROM builder_refinement_stories WHERE journey = ?",
      journey,
    ),
    change_requests: count(
      db,
      "SELECT COUNT(*) AS count FROM builder_change_requests WHERE journey = ?",
      journey,
    ),
    refinement_cursors: count(
      db,
      "SELECT COUNT(*) AS count FROM builder_refinement_cursors WHERE journey = ?",
      journey,
    ),
  };
}

const ASSOCIATED_RECORD_KEYS = [
  "journey_paths",
  "identity_integrations",
  "conversations",
  "memories",
  "tasks",
  "attachments",
  "runtime_sessions",
  "explorer_stories",
  "refinement_stories",
  "change_requests",
  "refinement_cursors",
] as const satisfies readonly (keyof JourneyAssociationCounts)[];

/**
 * Remove exactly one empty leaf journey, with what names it by key alone, or
 * throw without mutating state.
 */
export function removeJourney(db: WritableDatabase, journey: string): true {
  return withTransaction(db, () => {
    const exists = db
      .prepare("SELECT 1 AS present FROM identity WHERE layer = 'journey' AND key = ?")
      .get(journey);
    if (exists === undefined) {
      throw new JourneyRemovalError(journey, `Journey '${journey}' not found`);
    }

    const associations = countJourneyAssociations(db, journey);
    if (associations.child_journeys > 0) {
      throw new JourneyRemovalError(
        journey,
        `Journey '${journey}' has child journeys; move or remove them first`,
        associations,
      );
    }

    const details = ASSOCIATED_RECORD_KEYS.filter((key) => associations[key] > 0).map(
      (key) => `${key}=${associations[key]}`,
    );
    if (details.length > 0) {
      throw new JourneyRemovalError(
        journey,
        `Journey '${journey}' has associated records: ${details.join(", ")}`,
        associations,
      );
    }

    deleteJourneyMachinery(db, journey);
    clearJourneyLiveChoices(db, journey);
    // A display cache the Python web console generated for the journey. No
    // TypeScript code reads or writes it; an old home can still hold one.
    db.prepare(
      "DELETE FROM identity WHERE layer = 'scene_orientation' AND key = 'journey:' || ?",
    ).run(journey);
    db.prepare("DELETE FROM identity WHERE layer = 'journey' AND key = ?").run(journey);
    return true;
  });
}
