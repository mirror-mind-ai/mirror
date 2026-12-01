// `mirror journey delete`: the Journey calls, from the CLI (CV9.DS11.US1).
//
// Mirror Desktop creates, moves and deletes Journeys through calls
// (`#journey/journeyCalls.ts`, `#journey/journeyDeletion.ts`). The CLI runs the
// same calls, so one behavior has one implementation. This module reads the
// arguments, calls, and hands back what to print; the words are the renderers'
// (`render/journeyDeletion.ts`, `render/journeyRefusal.ts`).
//
// The seam. A call takes a database path and opens its own connection behind
// the front door's snapshot, so a verb here never runs inside the front door's
// live-write connection: that would be two writers on one file. A verb
// resolves the path, readies the database as every CLI write does (a home that
// needs a migration gets it), and then calls.
//
// Deletion is confirmed by digest, in two runs. `journey delete <slug>` prints
// the preview and the exact command that deletes what it showed; that command
// carries the preview's digest, and the call refuses when the home no longer
// matches it. Agents run the CLI without a terminal, so a prompt cannot be the
// confirmation, and a `--yes` would let a deletion run that nobody saw: no flag
// skips the preview.
//
// A refusal the preview can already see is answered from the preview, which
// only reads: a Journey with children, or a digest that no longer matches. So a
// refused deletion writes nothing at all, not even the front door's pre-write
// snapshot. The call checks both again inside its transaction.

import { dirname, join } from "node:path";
import { DatabaseNotCurrentError } from "#conversation/hostCalls.ts";
import { JourneyCallRejectedError } from "#journey/journeyCalls.ts";
import { deleteJourneyWithRecords, previewJourneyDeletion } from "#journey/journeyDeletion.ts";
import { PROGRAM } from "#util/program.ts";
import { shellWord } from "#util/shellWord.ts";
import { parseArgs } from "#util/strictArgs.ts";
import {
  renderJourneyDeletionPreview,
  renderJourneyDeletionReceipt,
} from "./render/journeyDeletion.ts";
import { type JourneyRefusalContext, renderJourneyRefusal } from "./render/journeyRefusal.ts";

export interface JourneyCallsAnswer {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export interface JourneyCallsIo {
  /** The database path from argv and the environment; null when unconfigured and already reported. */
  resolveDbPath: (args: readonly string[]) => string | null;
  /** Bootstrap a missing database and apply a pending migration, as every CLI write does. */
  ensureReady: (dbPath: string) => void;
}

/** The options that choose the home. A printed command repeats the ones it was given. */
const HOME_OPTIONS = ["--mirror-home", "--db-path"] as const;

const DELETE_USAGE = "usage: journey delete <slug> [--confirm DIGEST] [--mirror-home PATH]";

function usageError(usage: string, program: string, message: string): JourneyCallsAnswer {
  return { stdout: "", stderr: `${usage}\n${program}: error: ${message}\n`, exitCode: 2 };
}

/** Run a call and answer its refusal as one line on stderr, exit 1. */
function answering(context: JourneyRefusalContext, call: () => string): JourneyCallsAnswer {
  try {
    return { stdout: call(), stderr: "", exitCode: 0 };
  } catch (error) {
    if (error instanceof JourneyCallRejectedError) {
      return { stdout: "", stderr: `${renderJourneyRefusal(error, context)}\n`, exitCode: 1 };
    }
    if (error instanceof DatabaseNotCurrentError) {
      return {
        stdout: "",
        stderr:
          `Mirror TS front door: the database is ${error.state}, not current, ` +
          `so no journey was ${context.verb}. ` +
          `\`${PROGRAM} runtime diagnose\` says what it needs.\n`,
        exitCode: 2,
      };
    }
    throw error;
  }
}

/** `journey delete <slug> [--confirm DIGEST] [--mirror-home PATH] [--db-path PATH]`. */
export function runJourneyDeleteRoute(
  args: readonly string[],
  io: JourneyCallsIo,
): JourneyCallsAnswer {
  const parsed = parseArgs(args, {
    flags: [],
    valued: ["--confirm", ...HOME_OPTIONS],
    positionals: true,
  });
  const [slug, ...extra] = parsed.positionals;
  const problem =
    parsed.error ??
    (slug === undefined
      ? "the following arguments are required: slug"
      : extra.length > 0
        ? `unrecognized arguments: ${extra.join(" ")}`
        : null);
  if (problem !== null || slug === undefined) {
    return usageError(DELETE_USAGE, "journey delete", problem ?? "");
  }
  const dbPath = io.resolveDbPath(args);
  if (dbPath === null) return { stdout: "", stderr: "", exitCode: 2 };
  io.ensureReady(dbPath);

  const digest = parsed.values.get("--confirm");
  return answering({ verb: "deleted", slug }, () => {
    const preview = previewJourneyDeletion(dbPath, { journeyId: slug });
    if (preview.children.length > 0) {
      throw new JourneyCallRejectedError("journey_has_children", preview.children);
    }
    if (digest === undefined) {
      const home = HOME_OPTIONS.flatMap((option) => {
        const value = parsed.values.get(option);
        return value === undefined ? [] : [option, shellWord(value)];
      });
      return renderJourneyDeletionPreview(preview, {
        command: [
          PROGRAM,
          "journey",
          "delete",
          shellWord(slug),
          "--confirm",
          preview.digest,
          ...home,
        ].join(" "),
        backupsDir: join(dirname(dbPath), "backups"),
      });
    }
    if (digest !== preview.digest) throw new JourneyCallRejectedError("journey_changed");
    return renderJourneyDeletionReceipt(
      deleteJourneyWithRecords(dbPath, { journeyId: slug, expectedDigest: digest }),
    );
  });
}
