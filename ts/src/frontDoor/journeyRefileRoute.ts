// `mirror journey refile`: the records left under a name no journey has, from the CLI
// (CR250).
//
//   journey refile                                         lists the names
//   journey refile <name>... (--to SLUG | --to-none)       shows what would change
//   journey refile <name>... (--to SLUG | --to-none) --apply   files them
//
// The dry run is the default, as in the home's other repairs: afterwards nothing
// tells the records apart from the journey's own, so the person sees them first and
// an archive is made before. The order of an apply is what keeps a refusal free:
// decide on a read, then archive and verify, then file in one transaction that
// decides again (`#journey/journeyRefile.ts`). The archive comes before the home is
// opened for writing, so the front door finds a fresh one and makes no second.
//
// A name is any text. One that begins with a dash is given after `--`, and the
// commands printed here put it there. Routing lets a `--help` through when it comes
// after `--`, because one production home has a name that is exactly that.

import { openDatabaseReadOnly } from "#db/database.ts";
import { JourneyCallRejectedError } from "#journey/journeyCalls.ts";
import {
  countRecordsUnderUnknownNames,
  previewRefile,
  readRecordsUnderUnknownNames,
  refileRecords,
} from "#journey/journeyRefile.ts";
import { PROGRAM } from "#util/program.ts";
import { shellWord } from "#util/shellWord.ts";
import { parseArgs } from "#util/strictArgs.ts";
import {
  answering,
  HOME_OPTIONS,
  type JourneyCallsAnswer,
  type JourneyCallsIo,
  usageError,
} from "./journeyCallsRoute.ts";
import {
  renderRefilePreview,
  renderRefileReceipt,
  renderUnknownNames,
} from "./render/journeyRefile.ts";

const REFILE_USAGE =
  "usage: journey refile [<name>... (--to SLUG | --to-none) [--apply]] [--mirror-home PATH]";

/**
 * What a terminal obeys instead of showing: a control character, a line or paragraph
 * break, and the marks that turn text around. Quoting stops a shell, and not these.
 */
const OBEYED = /[\p{Cc}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]/u;

/** A printed `refile` command. Names that would read as options go after `--`, all of them. */
function command(names: readonly string[], options: readonly string[]): string {
  // A name with such a character is not printed as it is: the command names it instead.
  const words = names.map((name) => (OBEYED.test(name) ? "<name>" : shellWord(name)));
  const verb = [PROGRAM, "journey", "refile"];
  return names.some((name) => name.startsWith("-"))
    ? [...verb, ...options, "--", ...words].join(" ")
    : [...verb, ...words, ...options].join(" ");
}

function namesLeft(dbPath: string): number {
  const db = openDatabaseReadOnly(dbPath);
  try {
    return countRecordsUnderUnknownNames(db).names;
  } finally {
    db.close();
  }
}

export function runJourneyRefileRoute(
  args: readonly string[],
  io: JourneyCallsIo,
): JourneyCallsAnswer {
  const parsed = parseArgs(args, {
    flags: ["--to-none", "--apply"],
    valued: ["--to", ...HOME_OPTIONS],
    positionals: true,
  });
  const names = parsed.positionals;
  const to = parsed.values.get("--to");
  const toNone = parsed.flags.has("--to-none");
  const apply = parsed.flags.has("--apply");
  const problem =
    parsed.error ??
    (to !== undefined && toNone
      ? "argument --to-none: not allowed with argument --to"
      : names.length > 0 && to === undefined && !toNone
        ? "one of the arguments --to --to-none is required"
        : names.length === 0 && (to !== undefined || toNone || apply)
          ? "the following arguments are required: name"
          : null);
  if (problem !== null) return usageError(REFILE_USAGE, "journey refile", problem);
  const dbPath = io.resolveDbPath(args);
  if (dbPath === null) return { stdout: "", stderr: "", exitCode: 2 };
  io.ensureReady(dbPath);

  const home = HOME_OPTIONS.flatMap((option) => {
    const value = parsed.values.get(option);
    return value === undefined ? [] : [option, shellWord(value)];
  });
  return answering({ verb: "refiled", slug: to ?? "" }, () => {
    if (names.length === 0) {
      return renderUnknownNames(readRecordsUnderUnknownNames(dbPath), {
        fileThere: (those, journeyId) => command(those, ["--to", shellWord(journeyId), ...home]),
        elsewhere: [PROGRAM, "journey", "refile", "<name>...", "--to", "<slug>", ...home].join(" "),
        toNone: [PROGRAM, "journey", "refile", "<name>...", "--to-none", ...home].join(" "),
      });
    }
    const request = { names, journeyId: to ?? null };
    const shown = previewRefile(dbPath, request);
    if (!apply) {
      const destination = to === undefined ? ["--to-none"] : ["--to", shellWord(to)];
      const those = shown.names.map(({ name }) => name);
      return renderRefilePreview(shown, command(those, [...destination, "--apply", ...home]));
    }
    const archive = io.archive(dbPath);
    if (archive === null) throw new JourneyCallRejectedError("backup_failed");
    return renderRefileReceipt(refileRecords(dbPath, request, shown), {
      archive,
      namesLeft: namesLeft(dbPath),
      list: [PROGRAM, "journey", "refile", ...home].join(" "),
    });
  });
}
