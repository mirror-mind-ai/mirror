// One line for every refusal of a Journey call (CV9.DS11.US1).
//
// `mirror journey create`, `move`, and `delete` run the calls Mirror Desktop
// runs (`#journey/journeyCalls.ts`, `#journey/journeyDeletion.ts`), and a call
// refuses with a reason code meant for a host. This is the same refusal for a
// person, or for an agent deciding its next move: it leads with what did not
// happen, as every `Error:` line of the front door does, then gives the reason
// and what to do. Nothing was written, whatever the reason.
//
// The table is keyed by the reason, so a reason added to the calls does not
// compile until it has a line here.

import type { JourneyCallRejectedError, JourneyCallRejection } from "#journey/journeyCalls.ts";
import { PROGRAM } from "#util/program.ts";
import { pyRepr } from "#util/pythonText.ts";
import { shellWord } from "#util/shellWord.ts";
import { isKebabSlug } from "#util/slug.ts";
import { counted, type Noun, RECORDS } from "./journeyDeletion.ts";

export interface JourneyRefusalContext {
  /** What the command would have done to a journey. */
  verb: "created" | "moved" | "deleted" | "renamed";
  slug: string;
  /** For `rename`: the slug it would have taken. */
  newSlug?: string;
  /** The journey it would have gone under, for `create` and `move`. */
  parent?: string | null;
  /**
   * For `create`: the home already has a journey with this slug. The call's own
   * reason covers a taken slug and one outside its grammar; a caller that has
   * read the tree knows which.
   */
  slugTaken?: boolean;
}

const LIST = `Run \`${PROGRAM} journeys\` to list this home's.`;

/**
 * A journey's slug, as a command Mirror prints carries it. A slug inside the
 * grammar is a plain word. One from before the grammar can hold anything, a
 * newline included, and a printed line must stay one line, so the command names
 * the argument instead.
 */
export function commandSlug(slug: string): string {
  return isKebabSlug(slug) ? shellWord(slug) : "<slug>";
}

/** The command that previews a deletion. */
function previewCommand(slug: string): string {
  return `${PROGRAM} journey delete ${commandSlug(slug)}`;
}

/** The command that shows a journey. Only a slug a journey could be created under reaches it. */
function shown(slug: string): string {
  return `\`${PROGRAM} journey ${shellWord(slug)}\``;
}

type Reason = (context: JourneyRefusalContext, populated: readonly string[]) => string;

const GRAMMAR = "A slug has 3 to 80 characters: lowercase letters, digits, and single hyphens.";

/** What can hold a slug, by the rename's place, in the words its output uses. */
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

function joined(items: readonly string[]): string {
  if (items.length <= 2) return items.join(" and ");
  return `${items.slice(0, -1).join(", ")}, and ${items.at(-1)}`;
}

/**
 * A new slug in use, in words (CV9.DS11.US2): what holds it, by the call's
 * `<place>=<rows>`. A slug that is a journey is said so. A child's parent is
 * one thing, though the call counts it in the metadata and in its projection.
 */
function inUse(slug: string, populated: readonly string[]): string {
  const held = new Map(
    populated.map((entry) => {
      const at = entry.lastIndexOf("=");
      return [entry.slice(0, at), Number(entry.slice(at + 1))] as const;
    }),
  );
  if (held.has("journey")) return `${pyRepr(slug)} is already a journey. Choose another slug.`;
  const column = held.get("children_column");
  held.delete("children_column");
  if (column !== undefined && !held.has("children")) held.set("children", column);
  const words = [...held].map(([place, rows]) => {
    const only = ONLY[place];
    if (only !== undefined) return only;
    const table = place.slice(0, place.lastIndexOf("."));
    const noun: Noun = HOLDERS[place] ?? [
      `row of extension table ${pyRepr(table)}`,
      `rows of extension table ${pyRepr(table)}`,
    ];
    return counted(rows, noun);
  });
  return (
    `${pyRepr(slug)} is already in use, though no journey has it: held by ${joined(words)}. ` +
    "Choose another slug."
  );
}

const REASONS: Readonly<Record<JourneyCallRejection, Reason>> = {
  invalid_request: () => "the command is missing something the call needs.",
  invalid_or_duplicate_slug: ({ slug, newSlug, slugTaken }) =>
    newSlug !== undefined
      ? `${pyRepr(newSlug)} is not a slug a journey can take. ${GRAMMAR}`
      : slugTaken === true
        ? `${pyRepr(slug)} is already a journey. Choose another slug, or see it with ${shown(slug)}.`
        : `${pyRepr(slug)} is already a journey, or is not a slug a journey can take. ${GRAMMAR}`,
  invalid_name: () => "a name has at least 1 character, and at most 160.",
  invalid_description: () => "a description has at least 20 characters, and at most 4000.",
  invalid_status: () => "a status is one of active, completed, paused, planned.",
  invalid_path: () => "the path has to be an existing directory, and not a symbolic link.",
  invalid_position: () => "the position is outside the journey's siblings.",
  invalid_parent: ({ slug, parent }) =>
    `${pyRepr(slug)} cannot go under ${pyRepr(parent ?? "")}. ` +
    "A journey cannot be under itself or under one of its descendants.",
  unknown_parent: ({ parent }) =>
    `there is no journey ${pyRepr(parent ?? "")} to put it under. ${LIST}`,
  unknown_journey: ({ slug }) => `there is no journey ${pyRepr(slug)}. ${LIST}`,
  journey_changed: ({ slug }) =>
    `${pyRepr(slug)} no longer matches that preview. ` +
    `Run \`${previewCommand(slug)}\` again and use the command it prints.`,
  journey_not_empty: ({ slug }, populated) =>
    `${pyRepr(slug)} still has records (${populated.join(", ")}). ` +
    `\`${previewCommand(slug)}\` shows them, and the command that deletes them with it.`,
  journey_has_children: ({ slug }, populated) =>
    `${pyRepr(slug)} has child journeys (${populated.map((child) => pyRepr(child)).join(", ")}). ` +
    "Move or delete them first.",
  extension_rows_held: (_context, populated) =>
    `an extension still refers to its rows in ${populated.map((table) => pyRepr(table)).join(", ")}. ` +
    "That extension has to release them first.",
  backup_failed: () =>
    "the backup of the database could not be taken or verified. " +
    "Check the free space and the permissions of the home's backups folder.",
  journey_slug_in_use: ({ newSlug }, populated) => inUse(newSlug ?? "", populated),
  extension_rows_refused: (_context, populated) =>
    `the extension that owns ${populated.map((table) => pyRepr(table)).join(", ")} refused the change to its rows. ` +
    "That extension has to allow it first.",
  rename_incomplete: (_context, populated) =>
    `the rename did not add up at ${populated.join(", ")}, so nothing was changed. ` +
    "This is a defect in Mirror: report it.",
};

/** The refusal as one line, without its newline. */
export function renderJourneyRefusal(
  error: JourneyCallRejectedError,
  context: JourneyRefusalContext,
): string {
  return `Error: no journey was ${context.verb}: ${REASONS[error.reason](context, error.populated)}`;
}

/**
 * The one line a command prints when the journey it names does not exist, worded
 * as `build load`, `explore load`, and `journey set-path` word it, without its
 * newline. Nothing was written (CV9.DS11.US2).
 */
export function renderJourneyNotFound(slug: string): string {
  return `Error: journey ${pyRepr(slug)} not found.`;
}
