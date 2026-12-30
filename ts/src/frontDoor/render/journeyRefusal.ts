// One line for every refusal of a Journey call (CV9.DS11.US1).
//
// `mirror journey create`, `move`, `rename`, and `delete` run the calls Mirror
// Desktop runs (`#journey/journeyCalls.ts`, `#journey/journeyRename.ts`,
// `#journey/journeyDeletion.ts`), `refile` runs one of the same shape
// (`#journey/journeyRefile.ts`), and a call refuses with a reason code meant for a
// host. This is the same refusal for a person, or for an agent deciding its next
// move: it leads with what did not happen, as every `Error:` line of the front door
// does, then gives the reason and what to do. Nothing was written, whatever the
// reason.
//
// The table is keyed by the reason, so a reason added to the calls does not
// compile until it has a line here.

import type { JourneyCallRejectedError, JourneyCallRejection } from "#journey/journeyCalls.ts";
import { journeyPlaces } from "#journey/journeyInventory.ts";
import { PROGRAM } from "#util/program.ts";
import { pyRepr } from "#util/pythonText.ts";
import { shellWord } from "#util/shellWord.ts";
import { isKebabSlug } from "#util/slug.ts";
import { heldInWords, joined, placesOf } from "./journeyPlaces.ts";

export interface JourneyRefusalContext {
  /** What the command would have done to a journey, or for `refile`, to records. */
  verb: "created" | "moved" | "deleted" | "renamed" | "refiled";
  /** The journey the command names. For `refile`, the one the records would have gone to. */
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
 * The command that previews a deletion. A slug inside the grammar is a plain
 * word. One from before the grammar can hold anything, a newline included, and
 * a refusal must stay one line, so the command names the argument instead.
 */
function previewCommand(slug: string): string {
  return isKebabSlug(slug)
    ? `${PROGRAM} journey delete ${shellWord(slug)}`
    : `${PROGRAM} journey delete <slug>`;
}

/** The command that shows a journey. Only a slug a journey could be created under reaches it. */
function shown(slug: string): string {
  return `\`${PROGRAM} journey ${shellWord(slug)}\``;
}

type Reason = (context: JourneyRefusalContext, populated: readonly string[]) => string;

const GRAMMAR = "A slug has 3 to 80 characters: lowercase letters, digits, and single hyphens.";

/** The places a refile refuses, by the inventory's decision (CR250). */
const NOT_REFILED: ReadonlySet<string> = new Set(
  journeyPlaces()
    .filter((place) => place.refile === "refused")
    .map((place) => place.id),
);

/**
 * A new slug in use, in words (CV9.DS11.US2): what holds it, by the call's
 * `<place>=<rows>`. A slug that is a journey is said so. When only what a refile
 * moves holds it, the refusal ends with the command that clears it (CR250).
 */
function inUse(slug: string, populated: readonly string[]): string {
  const places = placesOf(populated);
  if ("journey" in places) return `${pyRepr(slug)} is already a journey. Choose another slug.`;
  const held = `held by ${joined(heldInWords(places))}`;
  const clears = Object.keys(places).every((place) => !NOT_REFILED.has(place));
  return (
    `${pyRepr(slug)} is already in use, though no journey has it: ${held}. Choose another slug` +
    (clears
      ? `, or file them elsewhere first with \`${PROGRAM} journey refile ${shellWord(slug)} --to <slug>\`.`
      : ".")
  );
}

/** What a journey can have one of, by the place whose key says so (CR250). */
const ONE_OF: Readonly<Record<string, string>> = {
  journey_paths: "a journey path",
  scene_orientations: "a scene orientation",
  attachments: "an attachment of the same name",
  explorer_stories: "an active explorer story",
  refinement_stories: "a refinement story of the same code",
  change_requests: "a change request of the same code",
  refinement_cursors: "a refinement cursor",
  session_ids: "a Builder or Explorer record",
};

/** What keeps a name from being refiled, and what a person can do about it (CR250). */
function notRefiled([name = "", ...held]: readonly string[]): string {
  const places = placesOf(held);
  return (
    `${pyRepr(name)} holds ${joined(heldInWords(places))}, which a refile does not move. ` +
    ("children" in places || "children_column" in places
      ? `Move the child journey first, with \`${PROGRAM} journey move <child> --parent <slug>\`.`
      : `\`${PROGRAM} runtime diagnose\` says what to do about it.`)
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
    `an extension's rows in ${populated.map((table) => pyRepr(table)).join(", ")} still point at what would go. ` +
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
  name_is_a_journey: (_context, [name = ""]) =>
    `${pyRepr(name)} is a journey, and its records stay with it. ` +
    `Run \`${PROGRAM} journey refile\` to list the names no journey has.`,
  nothing_filed: (_context, [name = ""]) =>
    `nothing is filed under ${pyRepr(name)}. ` +
    `Run \`${PROGRAM} journey refile\` to list the names that hold records.`,
  name_not_refiled: (_context, populated) => notRefiled(populated),
  needs_a_journey: (_context, [name = "", ...held]) =>
    `${pyRepr(name)} holds ${joined(heldInWords(placesOf(held)))}, which only a journey can have. ` +
    "File it under one with --to.",
  journey_has_its_own: (_context, [name = "", other = "", ...held]) =>
    `${pyRepr(name)} and ${pyRepr(other)} each have ` +
    `${joined(Object.keys(placesOf(held)).map((place) => ONE_OF[place] ?? place))}, ` +
    `and a journey cannot have two. File ${pyRepr(name)} under another journey.`,
  records_changed: () =>
    "what is filed under these names changed while the archive was made. Run the command again.",
  refile_incomplete: (_context, populated) =>
    `the refile did not add up at ${populated.join(", ")}, so nothing was changed. ` +
    "This is a defect in Mirror: report it.",
};

/** What did not happen: `no journey was created`, or for a refile, `nothing was refiled`. */
export function nothingWas(verb: JourneyRefusalContext["verb"]): string {
  return verb === "refiled" ? "nothing was refiled" : `no journey was ${verb}`;
}

/** The refusal as one line, without its newline. */
export function renderJourneyRefusal(
  error: JourneyCallRejectedError,
  context: JourneyRefusalContext,
): string {
  return `Error: ${nothingWas(context.verb)}: ${REASONS[error.reason](context, error.populated)}`;
}

/**
 * The one line a command prints when the journey it names does not exist, worded
 * as `build load`, `explore load`, and `journey set-path` word it, without its
 * newline. Nothing was written (CV9.DS11.US2).
 */
export function renderJourneyNotFound(slug: string): string {
  return `Error: journey ${pyRepr(slug)} not found.`;
}
