// What `mirror journey delete` prints (CV9.DS11.US1).
//
// The preview is read by a person before they confirm, so it is written for
// comprehension: what goes, what stays and stops pointing at something deleted,
// and which live choices stop naming the journey. The receipt says the same of
// what was done, and names the snapshot. Mirror Desktop reads the same preview as
// JSON (`previewJourneyDeletion`); this is its text.
//
// Both close by saying where the copies are that still hold the journey (CR227):
// the snapshot this deletion takes, and the archives made while the journey lived.
// The folder is the one they really land in, and a folder outside the home is
// said to be, because a person who asks for a journey to be gone would not guess
// that their `backups/` link takes a copy of it into a synced folder.
//
// Two nouns: a *snapshot* is the copy Mirror takes before it changes the database,
// an *archive* is the dated zip.
//
// The label tables are keyed by the preview's own fields, so a kind added
// to the deletion does not compile until it has words here. A deletion the
// preview did not show is the one thing this command must never do.
//
// Everything the database supplied is printed escaped: a journey key, an
// extension id, a table name. A newline in one of them cannot forge a line.

import { basename, join } from "node:path";
import { RETENTION_DAYS } from "#backup/zipBackup.ts";
import type {
  JourneyDeletionCopies,
  JourneyDeletionPreview,
  JourneyDeletionReceipt,
  JourneyDetachedRecords,
  JourneyLastingChanges,
  JourneyOwnedContents,
  JourneyOwnRecords,
} from "#journey/journeyDeletion.ts";
import { pyRepr } from "#util/pythonText.ts";
import { AGENT_STOP } from "./agentStop.ts";

export type Noun = readonly [one: string, many: string];

/**
 * Rules 1 and 5: the journey's own records, in the order they are listed. A
 * rename lists what follows it by the same words (`journeyRename.ts`).
 */
export const RECORDS: Readonly<Record<keyof JourneyOwnRecords, Noun>> = {
  journey_paths: ["journey path", "journey paths"],
  scene_orientations: ["scene orientation", "scene orientations"],
  identity_integrations: ["identity integration", "identity integrations"],
  conversations: ["conversation", "conversations"],
  memories: ["memory", "memories"],
  tasks: ["task", "tasks"],
  attachments: ["attachment", "attachments"],
  runtime_sessions: ["session", "sessions"],
  explorer_stories: ["explorer story", "explorer stories"],
  refinement_stories: ["refinement story", "refinement stories"],
  change_requests: ["change request", "change requests"],
  refinement_cursors: ["refinement cursor", "refinement cursors"],
  descriptors: ["routing descriptor", "routing descriptors"],
};

/** Rule 2: what belongs to the deleted conversations and memories. */
const CONTENTS: Readonly<Record<keyof JourneyOwnedContents, Noun>> = {
  messages: ["message", "messages"],
  conversation_embeddings: ["conversation summary embedding", "conversation summary embeddings"],
  llm_calls: ["provider call", "provider calls"],
  memory_access_log: ["memory access log entry", "memory access log entries"],
  consolidations: [
    "consolidation drawn from its memories",
    "consolidations drawn from its memories",
  ],
};

/** Rule 3, in plain words: another journey's record that stays, and what it stops pointing at. */
const KEPT: Readonly<Record<keyof JourneyDetachedRecords, Noun>> = {
  memories: [
    "1 memory of another journey came from these conversations; it stays, and stops pointing at the deleted conversation",
    "memories of other journeys came from these conversations; they stay, and stop pointing at the deleted conversation",
  ],
  runtime_sessions: [
    "1 session of another journey used one of these conversations; it stays, and stops pointing at the deleted conversation",
    "sessions of other journeys used these conversations; they stay, and stop pointing at the deleted conversation",
  ],
  identity_integrations: [
    "1 identity integration cites one of these conversations or memories; it stays, and stops pointing at it",
    "identity integrations cite these conversations or memories; they stay, and stop pointing at them",
  ],
  change_requests: [
    "1 change request of another journey belongs to one of these refinement stories; it stays, with no story",
    "change requests of other journeys belong to these refinement stories; they stay, with no story",
  ],
  refinement_cursors: [
    "1 refinement cursor of another journey is focused on one of these stories or change requests; it stays, with no focus",
    "refinement cursors of other journeys are focused on these stories or change requests; they stay, with no focus",
  ],
};

/** Rule 2, for what stays: a change a deleted consolidation had already made (CR226). */
const LASTING: Readonly<Record<keyof JourneyLastingChanges, Noun>> = {
  consolidation_changes: [
    "1 accepted consolidation already changed your identity or another journey's memories. That change stays.",
    "accepted consolidations already changed your identity or other journeys' memories. Those changes stay.",
  ],
};

/** A line that is a sentence of its own: the singular carries its number. */
const sentence = (count: number, [one, many]: Noun): string =>
  count === 1 ? one : `${count} ${many}`;

export function counted(count: number, [one, many]: Noun): string {
  return count === 1 ? `1 ${one}` : `${count} ${many}`;
}

/** The lines of one table, for the kinds the preview counts above zero. */
export function lines<K extends string>(
  counts: Readonly<Record<K, number>>,
  nouns: Readonly<Record<K, Noun>>,
  line: (count: number, noun: Noun) => string,
): string[] {
  return (Object.keys(nouns) as K[])
    .filter((kind) => counts[kind] > 0)
    .map((kind) => line(counts[kind], nouns[kind]));
}

export function section(title: string, body: readonly string[]): string[] {
  return body.length === 0 ? [] : ["", `${title}:`, ...body.map((line) => `  ${line}`)];
}

/** Every change of the deletion, by what happens to it. Shared by the preview and the receipt. */
function changes(preview: JourneyDeletionPreview): string[] {
  const { cleared } = preview;
  return [
    ...section("Deleted", [
      `the journey ${pyRepr(preview.journeyId)}`,
      ...lines(preview.records, RECORDS, counted),
      ...lines(preview.contents, CONTENTS, counted),
    ]),
    ...section("Deleted from extensions", [
      ...preview.extensions.map(
        ({ extension, table, rows }) =>
          `${extension === null ? "no installed extension" : `extension ${pyRepr(extension)}`}: ` +
          `${counted(rows, ["row", "rows"])} in ${pyRepr(table)}`,
      ),
      ...preview.bindings.map(
        ({ extension, capability }) =>
          `extension ${pyRepr(extension)}: the binding of capability ${pyRepr(capability)}`,
      ),
    ]),
    ...section("Kept", [
      ...lines(preview.detached, KEPT, sentence),
      ...lines(preview.kept, LASTING, sentence),
    ]),
    ...section("No longer naming the journey", [
      ...(cleared.default_journey ? ["the default journey (the default persona stays)"] : []),
      ...(cleared.operating_mode ? ["the operating mode (the mode stays, with no journey)"] : []),
      ...(cleared.session_modes === 0
        ? []
        : [
            cleared.session_modes === 1
              ? "the mode of 1 open session"
              : `the modes of ${cleared.session_modes} open sessions`,
          ]),
    ]),
  ];
}

/** Which archives still hold the journey, and until when. */
function archivesLine({ archives }: JourneyDeletionCopies): string {
  if (archives === 0) return "No archive there holds this journey.";
  const removed = `removed ${RETENTION_DAYS} days after it was made.`;
  return archives === 1
    ? `1 archive made there since this journey began holds it too. It is ${removed}`
    : `${archives} archives made there since this journey began hold it too. Each is ${removed}`;
}

/**
 * A conversation may go on until the deletion, and goes with what it gained (CR253), so
 * the receipt can count more than the preview did (CR260). Said of whoever reads, and
 * not of how many sessions are open: a home still marks as open many that ended weeks
 * ago. It stands above the stop, so it has no "you" and no "confirm", which an agent
 * could take for its own yes. It names the count, because an agent shown the first
 * sentence alone could still tell the person it did not know why the count had changed.
 */
const STILL_GOING_ON =
  "If this conversation is one of the journey's, it is deleted too, with whatever is added to it " +
  "before then. So more messages can be deleted than are counted here.";

/**
 * The same, in the receipt, where the larger count is read. With the preview's sentence
 * alone, an agent gave the person the reason and added that nothing confirmed it (CR260).
 */
const COUNTED_SINCE = "This counts what was added to its conversations after the preview.";

/** What deleting the journey would change, and the command that does exactly that. */
export function renderJourneyDeletionPreview(
  preview: JourneyDeletionPreview,
  confirm: { command: string; copies: JourneyDeletionCopies },
): string {
  const { command, copies } = confirm;
  return `${[
    `Journey ${pyRepr(preview.journeyId)}: nothing has changed. Deleting it would change this.`,
    ...changes(preview),
    "",
    ...(preview.records.conversations > 0 ? [STILL_GOING_ON, ""] : []),
    `Mirror first takes a snapshot of the whole database, in ${copies.folder}, and never removes it.`,
    ...(copies.outsideHome ? ["That folder is outside this home: its backups/ leads there."] : []),
    archivesLine(copies),
    "",
    AGENT_STOP,
    "",
    "To delete exactly this, run:",
    `  ${command}`,
  ].join("\n")}\n`;
}

/** What the deletion changed, the snapshot it took first, and the archives that hold it too. */
export function renderJourneyDeletionReceipt(receipt: JourneyDeletionReceipt): string {
  const megabytes = (receipt.backup.sizeBytes / (1024 * 1024)).toFixed(1);
  return `${[
    `Deleted journey ${pyRepr(receipt.journeyId)}.`,
    ...changes(receipt.deleted),
    "",
    ...(receipt.deleted.records.conversations > 0 ? [COUNTED_SINCE, ""] : []),
    `Snapshot: ${join(receipt.copies.folder, basename(receipt.backup.path))} (${megabytes} MB)`,
    "It is the whole database as it was before the deletion. " +
      "Mirror never removes it: delete the file when you no longer need it.",
    archivesLine(receipt.copies),
  ].join("\n")}\n`;
}
