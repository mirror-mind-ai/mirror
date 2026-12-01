// What `mirror journey create` and `mirror journey move` print (CV9.DS11.US1).
//
// One line that says what happened. `create` adds the next step, so a person is
// not left looking for the next command: a journey with no folder is shown how
// to give it one, as `build load` shows it, and one with a folder is shown how
// to load it.
//
// A slug, a parent and a name are printed escaped. A command quotes the slug it
// carries (`#util/shellWord.ts`).

import { PROGRAM } from "#util/program.ts";
import { pyRepr } from "#util/pythonText.ts";
import { shellWord } from "#util/shellWord.ts";

function place(parent: string | null): string {
  return parent === null ? "at the root" : `under ${pyRepr(parent)}`;
}

export function renderJourneyCreated(created: {
  slug: string;
  name: string;
  parent: string | null;
  projectPath: string | null;
}): string {
  const { slug, name, parent, projectPath } = created;
  const folder = projectPath === null ? "" : `, with the project folder ${projectPath}`;
  const next =
    projectPath === null
      ? `To give it a project folder, run: ${PROGRAM} journey set-path ${shellWord(slug)} /path/to/project`
      : `To start working in it, run: ${PROGRAM} build load ${shellWord(slug)}`;
  return `Created journey ${pyRepr(slug)}, named ${pyRepr(name)}, ${place(parent)}${folder}.\n${next}\n`;
}

export function renderJourneyMoved(slug: string, parent: string | null): string {
  const destination = parent === null ? "to the root" : `under ${pyRepr(parent)}`;
  return `Moved journey ${pyRepr(slug)} ${destination}.\n`;
}

/** A move to where the journey already is: nothing to do, and not an error. */
export function renderJourneyAlreadyThere(slug: string, parent: string | null): string {
  return `Journey ${pyRepr(slug)} is already ${place(parent)}. Nothing changed.\n`;
}
