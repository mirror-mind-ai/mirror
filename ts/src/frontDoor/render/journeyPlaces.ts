// What is filed under a journey's slug, or under a name no journey has, in the
// words the journey commands share (CV9.DS11.US2, CR250).
//
// The calls count by place (`#journey/journeyPlaces.ts`), under ids meant for code.
// A rename's refusal, a refile, and what a new journey took each say those counts
// to a person, and say them alike.

import { pyRepr } from "#util/pythonText.ts";
import { counted, type Noun, RECORDS } from "./journeyDeletion.ts";

/** What can be under a slug, by place, in the words a deletion uses for the same kinds. */
const HOLDERS: Readonly<Record<string, Noun>> = {
  ...RECORDS,
  children: ["child journey", "child journeys"],
  bindings: ["extension binding", "extension bindings"],
  session_ids: ["Builder or Explorer record", "Builder or Explorer records"],
  open_session_modes: ["open session's mode", "open sessions' modes"],
  closed_session_modes: ["closed session's mode", "closed sessions' modes"],
};

/** The places there is only one of. */
const ONLY: Readonly<Record<string, string>> = {
  default_journey: "the default journey",
  operating_mode: "the operating mode",
};

/** A list as prose has it: `a`, `a and b`, `a, b, and c`. */
export function joined(items: readonly string[]): string {
  if (items.length <= 2) return items.join(" and ");
  return `${items.slice(0, -1).join(", ")}, and ${items.at(-1)}`;
}

/**
 * Each place that holds something, in words. A child's parent is one thing,
 * though the calls count it in the metadata and in its projection.
 */
export function heldInWords(places: Readonly<Record<string, number>>): string[] {
  const held = new Map(Object.entries(places));
  const column = held.get("children_column");
  held.delete("children_column");
  if (column !== undefined && !held.has("children")) held.set("children", column);
  return [...held].map(([place, rows]) => {
    const only = ONLY[place];
    if (only !== undefined) return only;
    const table = place.slice(0, place.lastIndexOf("."));
    const noun: Noun = HOLDERS[place] ?? [
      `row of extension table ${pyRepr(table)}`,
      `rows of extension table ${pyRepr(table)}`,
    ];
    return counted(rows, noun);
  });
}

/**
 * What the places hold, as records a person has. A pseudo-session's id is left out:
 * its row is a session, already counted.
 */
export function recordsInWords(places: Readonly<Record<string, number>>): string[] {
  const { session_ids: _, ...records } = places;
  return heldInWords("runtime_sessions" in places ? records : places);
}

/** The places a refusal carries, as `<place>=<rows>`. */
export function placesOf(populated: readonly string[]): Record<string, number> {
  return Object.fromEntries(
    populated.map((entry) => {
      const at = entry.lastIndexOf("=");
      return [entry.slice(0, at), Number(entry.slice(at + 1))];
    }),
  );
}
