// What `mirror journey rename` prints (CV9.DS11.US2), in the order the plan's
// review set:
//
//   1. what happened, or with `--dry-run` that nothing has;
//   2. what followed the journey, by kind, in the words a deletion uses;
//   3. what still names the old slug: the seed file, with the edit that keeps
//      `mirror seed` from creating the old slug again, the journey's own
//      documents, a pending Plan preauthorization, and words;
//   4. what may still name it outside Mirror's reach: an extension's own data;
//   5. the name, which a rename does not change;
//   6. the sessions open in the journey;
//   7. after a rename, one line for an agent that holds the old slug, and after
//      a dry run, the command that renames.
//
// Mirror Desktop reads the same preview as JSON (`previewJourneyRename`); this
// is its text. Everything the database supplied is printed escaped, and a
// command quotes what it carries.

import type { JourneyRenamePreview, JourneyRenameReceipt } from "#journey/journeyRename.ts";
import type { JourneySeedFile } from "#seed/journeySeedFile.ts";
import { PROGRAM } from "#util/program.ts";
import { pyRepr } from "#util/pythonText.ts";
import { shellWord } from "#util/shellWord.ts";
import { counted, lines, RECORDS, section } from "./journeyDeletion.ts";

/** What a rename leaves as it was, read beside its preview. */
export interface RenameNotes {
  /** The seed file `mirror seed` would create the old slug from, if any. */
  seedFile: JourneySeedFile | null;
  /** How many times the journey's document, and its journey path, mention the old slug. */
  mentions: { journey: number; journey_path: number };
  /** The journey's name. */
  name: string;
}

/** What follows the journey, by kind. */
function followed(preview: JourneyRenamePreview): string[] {
  const { children, modes } = preview;
  return [
    ...lines(preview.records, RECORDS, counted),
    ...(children.length === 0
      ? []
      : [
          `${counted(children.length, ["child journey", "child journeys"])}: ` +
            children.map((child) => pyRepr(child)).join(", "),
        ]),
    ...preview.extensions.map(
      ({ extension, table, rows }) =>
        `${extension === null ? "no installed extension" : `extension ${pyRepr(extension)}`}: ` +
        `${counted(rows, ["row", "rows"])} in ${pyRepr(table)}`,
    ),
    ...preview.bindings.map(
      ({ extension, capability }) =>
        `extension ${pyRepr(extension)}: the binding of capability ${pyRepr(capability)}`,
    ),
    ...(modes.default_journey ? ["the default journey (the default persona stays)"] : []),
    ...(modes.operating_mode ? ["the operating mode's journey"] : []),
    ...(modes.open_sessions === 0
      ? []
      : [counted(modes.open_sessions, ["open session's mode", "open sessions' modes"])]),
    ...(modes.closed_sessions === 0
      ? []
      : [counted(modes.closed_sessions, ["closed session's mode", "closed sessions' modes"])]),
  ];
}

/** What a rename leaves naming the old slug. */
function stillNaming(preview: JourneyRenamePreview, notes: RenameNotes, done: boolean): string[] {
  const { journeyId: old, newJourneyId: renamed } = preview;
  const seed = notes.seedFile;
  const editJourney = `edit it with ${PROGRAM} identity edit journey ${shellWord(renamed)}`;
  const editPath = `edit it with ${PROGRAM} identity edit journey_path ${shellWord(renamed)}`;
  const seedCommand = `\`${PROGRAM} seed\``;
  return [
    ...(seed === null
      ? []
      : [
          `the seed file ${seed.path}: ` +
            (seed.namedBy === "journey_id"
              ? `change its journey_id to ${renamed}`
              : `rename it to ${renamed}.yaml`) +
            `, or ${seedCommand} creates ${pyRepr(old)} again`,
        ]),
    ...(notes.mentions.journey === 0
      ? []
      : [
          `its document (${counted(notes.mentions.journey, ["mention", "mentions"])}): ${editJourney}`,
        ]),
    ...(notes.mentions.journey_path === 0
      ? []
      : [
          `its journey path (${counted(notes.mentions.journey_path, ["mention", "mentions"])}): ` +
            editPath,
        ]),
    ...(preview.pending_preauthorization
      ? [
          done
            ? "a pending Plan preauthorization, which no longer applies: the Plan needs your approval again"
            : "a pending Plan preauthorization, which would no longer apply: the Plan would need your approval again",
        ]
      : []),
    "messages, titles, summaries, themes, and logs, as they were written",
  ];
}

/** The extensions whose own data may still name the old slug: the core moves only their journey columns. */
function outsideReach(preview: JourneyRenamePreview): string[] {
  const owners = [
    ...new Set([
      ...preview.bindings.map((binding) => binding.extension),
      ...preview.extensions.flatMap((rows) => (rows.extension === null ? [] : [rows.extension])),
    ]),
  ].sort();
  if (owners.length === 0) return [];
  const named = owners.map((owner) => pyRepr(owner));
  const list =
    named.length <= 2
      ? named.join(" and ")
      : `${named.slice(0, -1).join(", ")}, and ${named.at(-1)}`;
  return [
    `It may also be named by ${owners.length === 1 ? "extension" : "extensions"} ${list}, ` +
      `in ${owners.length === 1 ? "its" : "their"} own files or in a column other than journey and journey_id.`,
  ];
}

/** The name, the open sessions, as the rename did them or would. */
function closing(preview: JourneyRenamePreview, notes: RenameNotes, done: boolean): string[] {
  const open = preview.modes.open_sessions;
  return [
    ...outsideReach(preview),
    done
      ? `Its name is still ${pyRepr(notes.name)}. Mirror Desktop changes a journey's name.`
      : `Its name would stay ${pyRepr(notes.name)}. Mirror Desktop changes a journey's name.`,
    // What an open session holds follows, and its agent does not: it still has the slug
    // it loaded, and a command that uses it is refused (CR254). The person can say so.
    ...(open === 0
      ? []
      : [
          `${counted(open, ["open session loaded it", "open sessions loaded it"])}. ` +
            `What ${open === 1 ? "it holds" : "they hold"} ${done ? "follows" : "would follow"}, but an agent there ` +
            `${done ? "still has" : "would still have"} the old slug: tell it the new one.`,
        ]),
  ];
}

/** What renaming the journey would change, and the command that renames it. */
export function renderJourneyRenamePreview(
  preview: JourneyRenamePreview,
  notes: RenameNotes,
  command: string,
): string {
  const old = pyRepr(preview.journeyId);
  return `${[
    `Journey ${old}: nothing has changed. Renaming it to ${pyRepr(preview.newJourneyId)} would change this.`,
    ...section("Would follow", followed(preview)),
    ...section(`Would still name ${old}`, stillNaming(preview, notes, false)),
    "",
    ...closing(preview, notes, false),
    "",
    "To rename it, run:",
    `  ${command}`,
  ].join("\n")}\n`;
}

/** What the rename did, and the slug every later command uses. */
export function renderJourneyRenameReceipt(
  receipt: JourneyRenameReceipt,
  notes: RenameNotes,
): string {
  const preview = receipt.renamed;
  const old = pyRepr(preview.journeyId);
  const renamed = pyRepr(preview.newJourneyId);
  return `${[
    `Renamed journey ${old} to ${renamed}.`,
    ...section("Followed", followed(preview)),
    ...section(`Still naming ${old}`, stillNaming(preview, notes, true)),
    "",
    ...closing(preview, notes, true),
    `Use ${renamed} in every later command: ${old} names no journey.`,
  ].join("\n")}\n`;
}

/** A rename to the slug the journey has: nothing to do, and not an error. */
export function renderJourneyAlreadyNamed(slug: string): string {
  return `Journey ${pyRepr(slug)} already has that slug. Nothing changed.\n`;
}
