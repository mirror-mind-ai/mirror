// What `mirror journey create` and `mirror journey move` print (CV9.DS11.US1).
//
// One line that says what happened. `create` adds the next step, so a person is
// not left looking for the next command: a journey with no folder is shown how
// to give it one, as `build load` shows it, and one with a folder is shown how
// to load it. Between the two it says what the journey took, when its name already
// carried records: nothing separates them from its own later (CR250).
//
// A slug, a parent and a name are printed escaped. A command quotes the slug it
// carries (`#util/shellWord.ts`).

import { PROGRAM } from "#util/program.ts";
import { pyRepr } from "#util/pythonText.ts";
import { shellWord } from "#util/shellWord.ts";
import { joined, recordsInWords } from "./journeyPlaces.ts";

function place(parent: string | null): string {
  return parent === null ? "at the root" : `under ${pyRepr(parent)}`;
}

export function renderJourneyCreated(created: {
  slug: string;
  name: string;
  parent: string | null;
  projectPath: string | null;
  /** What the slug already carried, by place, read before the journey was made. */
  carried: Readonly<Record<string, number>>;
}): string {
  const { slug, name, parent, projectPath } = created;
  // A closed session's mode is history: a deleted journey leaves it, and it is no record.
  const { closed_session_modes: _, ...carried } = created.carried;
  const took = recordsInWords(carried);
  const folder = projectPath === null ? "" : `, with the project folder ${projectPath}`;
  const next =
    projectPath === null
      ? `To give it a project folder, run: ${PROGRAM} journey set-path ${shellWord(slug)} /path/to/project`
      : `To start working in it, run: ${PROGRAM} build load ${shellWord(slug)}`;
  return `${[
    `Created journey ${pyRepr(slug)}, named ${pyRepr(name)}, ${place(parent)}${folder}.`,
    ...(took.length === 0
      ? []
      : [`It took what was already filed under that name: ${joined(took)}.`]),
    next,
  ].join("\n")}\n`;
}

export function renderJourneyMoved(slug: string, parent: string | null): string {
  const destination = parent === null ? "to the root" : `under ${pyRepr(parent)}`;
  return `Moved journey ${pyRepr(slug)} ${destination}.\n`;
}

/** A move to where the journey already is: nothing to do, and not an error. */
export function renderJourneyAlreadyThere(slug: string, parent: string | null): string {
  return `Journey ${pyRepr(slug)} is already ${place(parent)}. Nothing changed.\n`;
}
