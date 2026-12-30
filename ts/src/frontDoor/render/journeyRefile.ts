// What `mirror journey refile` prints (CR250): the names records are filed under and
// no journey has, what filing some of them would do, and what it did.
//
// The list has to let a person place a name they may not have seen in a year. So
// each line has the title of the name's newest record beside its counts, and the
// names whose memories all came from one journey's conversations are together, with
// the command that files them there. It says where memories came from. It never says
// where they belong, because a memory is about what it is about.
//
// A name is any text, and often a model's: it is printed escaped, and whole, since
// the command needs it whole. A title is someone's words, cut to fit and stripped of
// what a terminal would obey. The commands come from the route, already quoted.

import { PLACE_STATEMENTS } from "#journey/journeyPlaces.ts";
import type { PlacesHeld, RefilePreview, UnknownJourneyName } from "#journey/journeyRefile.ts";
import { clipCodePoints } from "#util/clipCodePoints.ts";
import { pyRepr, pySplitWhitespace } from "#util/pythonText.ts";
import { AGENT_STOP } from "./agentStop.ts";
import { joined, recordsInWords } from "./journeyPlaces.ts";

/** The commands the list ends with, for the home it was asked of. */
export interface RefileCommands {
  /** The command that files these names under this journey. */
  fileThere: (names: readonly string[], journeyId: string) => string;
  elsewhere: string;
  toNone: string;
}

const TITLE_WIDTH = 60;
/** The names' column stops growing here, so one long name does not push every line out. */
const NAME_WIDTH = 28;

function titled(title: string | null): string {
  if (title === null) return "";
  const line = pySplitWhitespace(title)
    .join(" ")
    .replaceAll(/[\p{Cc}\p{Cf}]/gu, "");
  return `  "${clipCodePoints(line, TITLE_WIDTH)}"`;
}

/** Where the memories came from, for a name one journey does not explain. */
function cameFrom({ origins, unexplained }: UnknownJourneyName): string {
  const journeys = joined(
    origins.map(({ journeyId, memories }) => `${pyRepr(journeyId)} (${memories})`),
  );
  const rest = unexplained === 0 ? "" : `, and ${unexplained} from no journey's conversation`;
  return `from conversations of ${journeys}${rest}`;
}

/** Every name a record is filed under and no journey has, by what is known of each. */
export function renderUnknownNames(
  names: readonly UnknownJourneyName[],
  commands: RefileCommands,
): string {
  if (names.length === 0) {
    return "Every record in this home is filed under a journey it has, or under none.\n";
  }
  const width = Math.min(NAME_WIDTH, Math.max(...names.map(({ name }) => pyRepr(name).length)));
  const line = ({ name, places, newestTitle }: UnknownJourneyName): string =>
    `  ${pyRepr(name).padEnd(width)}  ${recordsInWords(places).join(", ")}${titled(newestTitle)}`;
  /** One name's memories, or several names'. */
  const whose = (entries: readonly UnknownJourneyName[]): string =>
    entries.length === 1 ? "Its" : "Their";

  // One journey explains a name when every memory under it came from that journey's
  // conversations. In the order of the list, most records first.
  const explained = new Map<string, UnknownJourneyName[]>();
  const several: UnknownJourneyName[] = [];
  const silent: UnknownJourneyName[] = [];
  for (const entry of names) {
    const [only, ...others] = entry.origins;
    if (only === undefined) silent.push(entry);
    else if (others.length > 0 || entry.unexplained > 0) several.push(entry);
    else explained.set(only.journeyId, [...(explained.get(only.journeyId) ?? []), entry]);
  }
  const recordsOf = (entries: readonly UnknownJourneyName[]): number =>
    entries.reduce((sum, { records }) => sum + records, 0);

  const total = recordsOf(names);
  return `${[
    `${total} ${total === 1 ? "record is" : "records are"} filed under ` +
      `${names.length} ${names.length === 1 ? "name" : "names"} no journey has. ` +
      `No journey shows ${total === 1 ? "it" : "them"}.`,
    ...[...explained]
      .sort(([, a], [, b]) => recordsOf(b) - recordsOf(a))
      .flatMap(([journeyId, entries]) => [
        "",
        `${whose(entries)} memories came from conversations of ${pyRepr(journeyId)}:`,
        ...entries.map(line),
        `  To file them there:  ${commands.fileThere(
          entries.map(({ name }) => name),
          journeyId,
        )}`,
      ]),
    ...(several.length === 0
      ? []
      : [
          "",
          `${whose(several)} memories came from more than one place:`,
          ...several.flatMap((entry) => [
            line(entry),
            `${" ".repeat(width + 4)}${cameFrom(entry)}`,
          ]),
        ]),
    ...(silent.length === 0
      ? []
      : [
          "",
          `Nothing says where ${silent.length === 1 ? "this" : "these"} came from:`,
          ...silent.map(line),
        ]),
    "",
    `To file a name's records elsewhere:  ${commands.elsewhere}`,
    `To file them under no journey:       ${commands.toNone}`,
    "Each shows what it would change, and changes nothing until you add --apply.",
  ].join("\n")}\n`;
}

function destination(journeyId: string | null): string {
  return journeyId === null ? "under no journey" : `under ${pyRepr(journeyId)}`;
}

/** What filing the names' records would do, and the command that does it. */
export function renderRefilePreview(preview: RefilePreview, command: string): string {
  const { journeyId, names } = preview;
  return `${[
    `Nothing has changed. This would file these records ${destination(journeyId)}:`,
    "",
    ...names.map(({ name, places }) => `  ${pyRepr(name)}: ${joined(recordsInWords(places))}`),
    "",
    journeyId === null
      ? "Afterwards nothing says which name they were under."
      : `Afterwards they are records of ${pyRepr(journeyId)} like any other, and nothing tells them apart.`,
    "Mirror makes an archive of the home first. Restoring it is the way back.",
    "",
    AGENT_STOP,
    "",
    "To file them, run:",
    `  ${command}`,
  ].join("\n")}\n`;
}

/** Every place the names held, summed, in the order the places are read; an extension's last. */
function together(names: RefilePreview["names"]): PlacesHeld {
  const sum: PlacesHeld = Object.fromEntries(PLACE_STATEMENTS.map(({ place }) => [place, 0]));
  for (const { places } of names) {
    for (const [place, rows] of Object.entries(places)) sum[place] = (sum[place] ?? 0) + rows;
  }
  return Object.fromEntries(Object.entries(sum).filter(([, rows]) => rows > 0));
}

/** The names, as a sentence says none of them is left; past a handful, how many they were. */
function anyOf(names: readonly string[]): string {
  if (names.length > 5) return `those ${names.length} names`;
  const quoted = names.map((name) => pyRepr(name));
  if (quoted.length <= 2) return quoted.join(" or ");
  return `${quoted.slice(0, -1).join(", ")}, or ${quoted.at(-1)}`;
}

/** What was filed, the archive that undoes it, and what is left to place. */
export function renderRefileReceipt(
  filed: RefilePreview,
  after: { archive: string; namesLeft: number; list: string },
): string {
  const { archive, namesLeft, list } = after;
  return `${[
    `Filed ${destination(filed.journeyId)}: ${joined(recordsInWords(together(filed.names)))}.`,
    `Nothing is filed under ${anyOf(filed.names.map(({ name }) => name))} any more.`,
    `Archive: ${archive} (verified)`,
    namesLeft === 0
      ? "No name without a journey is left."
      : `${namesLeft} ${namesLeft === 1 ? "name no journey has is" : "names no journey has are"} left. ` +
        `To list ${namesLeft === 1 ? "it" : "them"}, run: ${list}`,
  ].join("\n")}\n`;
}
