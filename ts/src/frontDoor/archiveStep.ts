// The front door's archive step (CR233): before a command writes, make the
// home's dated archive when one is due (`#backup/archiveDue.ts` holds the rule).
//
// The step runs where a live write is opened (`setBeforeLiveWrite`), and only
// in a process that asked for it: `withArchiveStep` names it for as long as a
// command runs, and the CLI and the hook entry are the two callers. So:
//
//   - a command that only reads never runs it, and neither does one that is
//     refused before it opens anything: a refusal writes nothing, an archive
//     included;
//   - every write the front door makes runs it, whichever function opens the
//     database, a journey call's own open among them;
//   - a host that embeds the core never runs it, because it names nothing;
//   - a session's end never runs it (`withoutArchiveStep`). It is the one write
//     a runtime may cut short, and the archive is longer than the time it is
//     given, so the archive is left to the next write.
//
// The plan first put the step beside the one that readies the database, called
// by each route. A refused `journey create` then made an archive: the call
// checks its request after the route has handed it over.
//
// What happened is recorded in `front-door.log`, as the migration on open is:
//
//   - a made archive, by its name and the seconds the write waited for it, so
//     the wait can be watched as a home grows;
//   - a failed one, by its category, once a UTC day. It is logged at INFO, not
//     ERROR: `runtime diagnose` counts ERROR lines as `front_door_errors`, and
//     `archive_overdue` is the finding that owns an archive that is not made.
//
// The step never throws and never changes the command's exit: an archive that
// cannot be written must not cost the person their write.

import { closeSync, fstatSync, openSync, readSync } from "node:fs";
import { ARCHIVE_FAILED, type ArchiveIfDueOptions, archiveIfDue } from "#backup/archiveDue.ts";
import { frontDoorLogPath, logFrontDoor } from "./frontDoorLog.ts";
import { setBeforeLiveWrite } from "./liveBackup.ts";

/** A busy day's lines fit in far less; a failure further back than this is logged again. */
const LOG_TAIL_BYTES = 256 * 1024;

function logTail(logPath: string): string {
  let fd: number;
  try {
    fd = openSync(logPath, "r");
  } catch {
    return "";
  }
  try {
    const size = fstatSync(fd).size;
    const length = Math.min(size, LOG_TAIL_BYTES);
    const buffer = Buffer.alloc(length);
    readSync(fd, buffer, 0, length, size - length);
    return buffer.toString("utf8");
  } catch {
    return "";
  } finally {
    closeSync(fd);
  }
}

/** Does the log already hold a failed archive from the UTC day of `now`? */
function failureRecordedToday(logPath: string, now: Date): boolean {
  const day = now.toISOString().slice(0, 10);
  return logTail(logPath)
    .split("\n")
    .some((line) => {
      if (!line.startsWith(day)) return false;
      const detail = line.split("\t")[5] ?? "";
      return detail.startsWith(`${ARCHIVE_FAILED} `);
    });
}

/**
 * For as long as `work` runs, make the home's archive before each live write
 * it opens, recorded under `command`. The step named before is put back when
 * `work` settles, so a command run inside another, as a hook runs the front
 * door, leaves the outer one's step as it found it.
 */
export async function withArchiveStep<T>(
  command: string | null,
  work: () => Promise<T> | T,
): Promise<T> {
  const previous = setBeforeLiveWrite((dbPath) => archiveBeforeWrite(dbPath, command));
  try {
    return await work();
  } finally {
    setBeforeLiveWrite(previous);
  }
}

/**
 * For as long as `work` runs, no live write it opens makes the archive, whoever
 * named the step: the front door, or the hook that ran the front door. The step
 * is put back when `work` settles.
 *
 * A session's end runs inside this. Codex runs its session-end hook under 1 s
 * and Grok under 1.5 s, and an archive took 3 to 4 s on the homes it was
 * measured on: a session's end that was the first write after the archive fell
 * due made it, and a hook killed in the middle had closed nothing. The archive
 * stays due, and the next write makes it.
 */
export async function withoutArchiveStep<T>(work: () => Promise<T> | T): Promise<T> {
  const previous = setBeforeLiveWrite(null);
  try {
    return await work();
  } finally {
    setBeforeLiveWrite(previous);
  }
}

/**
 * Archive the home of `dbPath` when one is due, and record it. `command` is the
 * front door's name for the command, as in every other line of the log.
 */
export function archiveBeforeWrite(
  dbPath: string,
  command: string | null,
  options: ArchiveIfDueOptions = {},
): void {
  try {
    const outcome = archiveIfDue(dbPath, options);
    if (outcome.kind === "not_due") return;
    const logPath = frontDoorLogPath(dbPath);
    if (outcome.kind === "made") {
      logFrontDoor(logPath, {
        command,
        route: "ts",
        exitCode: 0,
        detail: `archive made=${outcome.archive} seconds=${outcome.seconds}`,
      });
      return;
    }
    if (failureRecordedToday(logPath, new Date())) return;
    logFrontDoor(logPath, {
      command,
      route: "ts",
      exitCode: 0,
      detail: `${ARCHIVE_FAILED} reason=${outcome.reason}`,
    });
  } catch {
    // The write goes ahead, whatever this step met.
  }
}
