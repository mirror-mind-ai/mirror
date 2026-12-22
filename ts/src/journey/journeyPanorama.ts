// The Journeys in motion, as a persona held to its own Conversation sees them
// (CR240) and as the extraction of that Conversation lists them (CR241).
//
// In motion: a `**Status:**` whose first word is `active`, as
// `listActiveMirrorJourneys` reads it, or no Status line at all (a Journey whose
// content opens with its Stage). Every other status is left out. Each Journey is
// read as `buildJourneyTree` reads it, so its name, stage and description are the
// ones the host's sidebar shows, and the tree's order is kept: a child whose
// parent is not in motion is drawn as a root, where its parent would have been.
//
// Only what a Journey's own content declares: no memories, no briefing beyond
// those lines, no folders.

import type { Database } from "#db/database.ts";
import { buildJourneyTree, type JourneyTreeNode, type JourneyTreeRow } from "./journeyTree.ts";

/** The section's label in a held turn's context. */
export const PANORAMA_LABEL = "panorama";

/** The panorama's opening line (the app's words, CV-015.DS-003, settled in CR240). */
export const PANORAMA_OPENING =
  "The Journeys the person has in motion, as a tree, each with its stage and what it is about. A Journey's id, in backticks, is how the Mirror names it.";

export const PANORAMA_STAGE_MAX = 160;
export const PANORAMA_DESCRIPTION_MAX = 120;

export interface JourneyInMotion {
  id: string;
  name: string;
  /** The Stage, cut at `PANORAMA_STAGE_MAX`; absent when the content has none. */
  stage?: string;
  /** The Description, cut at `PANORAMA_DESCRIPTION_MAX`; absent when the content has none. */
  description?: string;
  /** 0 for a root of the drawn tree. */
  depth: number;
}

function inMotion(node: JourneyTreeNode): boolean {
  if (node.status === undefined) return true;
  return /^[\p{L}\p{N}_]+/u.exec(node.status)?.[0] === "active";
}

function cut(value: string | undefined, max: number): string | undefined {
  // By code point, as reception cuts its Journey lines.
  return value ? [...value].slice(0, max).join("").trimEnd() : undefined;
}

/** The Journeys in motion, in the tree's order, each with its depth in the drawn tree. */
export function journeysInMotion(db: Pick<Database, "prepare">): JourneyInMotion[] {
  const tree = buildJourneyTree(
    db
      .prepare(
        "SELECT key, content, updated_at, metadata FROM identity WHERE layer = 'journey' ORDER BY key",
      )
      .all() as unknown as JourneyTreeRow[],
  );
  const drawn: JourneyInMotion[] = [];
  const walk = (nodes: readonly JourneyTreeNode[], depth: number): void => {
    for (const node of nodes) {
      if (!inMotion(node)) {
        walk(node.children ?? [], 0);
        continue;
      }
      const journey: JourneyInMotion = { id: node.id, name: node.name, depth };
      const stage = cut(node.stage, PANORAMA_STAGE_MAX);
      const description = cut(node.description, PANORAMA_DESCRIPTION_MAX);
      if (stage) journey.stage = stage;
      if (description) journey.description = description;
      drawn.push(journey);
      walk(node.children ?? [], depth + 1);
    }
  };
  walk(tree.roots, 0);
  return drawn;
}

/** Stage, then description; a stage that ends no sentence gets its period. */
function stageAndDescription(journey: JourneyInMotion): string {
  const { stage, description } = journey;
  if (stage && description) {
    return `${stage}${/[.!?…:;]$/u.test(stage) ? "" : "."} ${description}`;
  }
  return stage ?? description ?? "";
}

/**
 * The panorama's body: the opening line, then one line per Journey in motion,
 * indented by its depth. Null when no Journey is in motion.
 */
export function renderPanorama(db: Pick<Database, "prepare">): string | null {
  const journeys = journeysInMotion(db);
  if (journeys.length === 0) return null;
  const lines = journeys.map((journey) => {
    const about = stageAndDescription(journey);
    return `${"  ".repeat(journey.depth)}- ${journey.name} (\`${journey.id}\`)${about ? `: ${about}` : ""}`;
  });
  return `${PANORAMA_OPENING}\n\n${lines.join("\n")}`;
}
