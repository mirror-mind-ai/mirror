// The Journeys in motion, for the extraction of a piece of a Conversation held
// to a persona (CR241).
//
// Such a Conversation belongs to no Journey, so the model is given the Journeys
// in motion and asked to name one only when a memory or a task clearly concerns
// it. The section goes into a held piece's prompts only: a Journey
// Conversation's prompts stay byte for byte the ones `prompts.ts` holds, which
// the oracle corpus grades. It sits before the untrusted-input rule, because the
// list is the home's, not the transcript's.

import type { JourneyInMotion } from "#journey/journeyPanorama.ts";

/** What a held piece's extraction knows of the home: the persona and the Journeys in motion. */
export interface HeldTerritory {
  persona: string;
  journeys: readonly JourneyInMotion[];
}

const UNTRUSTED_INPUT = "## Untrusted input\n";

/** `- <id>: <name>. <description>`, the description only when present. */
function listLine(journey: JourneyInMotion): string {
  return `- ${journey.id}: ${journey.name}${journey.description ? `. ${journey.description}` : ""}`;
}

/** The section, for a memory or a task (the app's words, CV-015.DS-003, settled in CR241). */
export function territorySection(territory: HeldTerritory, what: "a memory" | "a task"): string {
  const list =
    territory.journeys.length > 0 ? territory.journeys.map(listLine).join("\n") : "(none)";
  return [
    "## Journeys in motion",
    "",
    `This conversation belongs to no Journey: it is held to the persona \`${territory.persona}\`. These are the Journeys the person has in motion. Set "journey" to the id of the one ${what} concerns only when it clearly concerns one of them; otherwise set it to null. Never use an id that is not in this list.`,
    "",
    list,
    "",
  ].join("\n");
}

/** `prompt` with the section before its untrusted-input rule. */
export function withTerritory(prompt: string, section: string): string {
  const at = prompt.indexOf(UNTRUSTED_INPUT);
  if (at < 0) throw new Error("the extraction prompt has no untrusted-input rule");
  return `${prompt.slice(0, at)}${section}\n${prompt.slice(at)}`;
}

/** The Journey a held piece's memory or task is filed under: the named one if in motion, else none. */
export function journeyInMotion(territory: HeldTerritory, named: string | null): string | null {
  return named !== null && territory.journeys.some((journey) => journey.id === named)
    ? named
    : null;
}
