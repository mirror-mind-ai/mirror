// Durable, redacted observability for the front door (CR026).
//
// The front door is a production write path that previously left no trace of
// backup failures, guard refusals, SQLITE_BUSY, or resolution problems. This
// appends a metadata-only line per invocation to `<mirror home>/front-door.log`
// (beside `mirror-logger.log`), under a fail-quietly contract: logging never
// throws and never blocks the user command.
//
// Redaction is structural (RS005/CR033): a `FrontDoorLogEntry` carries only the
// command name, the route, the exit code, and a short error CATEGORY — never
// argv payloads (`--content`) or stdin. Callers must not put argument values in
// `detail`.

import { appendFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { StatementRefusedError } from "#db/database.ts";

export interface FrontDoorLogEntry {
  command: string | null;
  /**
   * `retired` (CV22.DS10.TS4) is a route like the other two: the front door
   * answered, and the answer was that the surface no longer exists. It is
   * logged so "my command disappeared" stays answerable from the log after the
   * story that removed it is history.
   *
   * `usage` (CV22.DS10.TS5) is the front door's answer for a name it does not
   * know -- the answer Python owned until TS5 deleted it.
   */
  route: "ts" | "retired" | "usage";
  exitCode: number;
  /** A short, content-free note or error category. Never argument values. */
  detail?: string;
  /**
   * The non-zero exit is the command's answer, not a failure: `runtime
   * diagnose` exits 1 to say "attention needed". Logged at INFO, so the line
   * does not count as a front-door error -- which `front_door_errors` reads,
   * and which each diagnose with findings then fed, one line per run.
   */
  verdict?: boolean;
  /**
   * The reverse of `verdict`: the command exits 0 by contract, and something it
   * was for did not happen. A hook must never fail its turn, so a prompt whose
   * log the turn writer refused still exits 0 (CR233). Logged at ERROR, so
   * `front_door_errors` counts it.
   */
  failure?: boolean;
}

/**
 * What an error gives the log: its name, a category. Never its message, which
 * can quote what a person typed.
 *
 * One exception (CR233): a statement a narrowed writer refused is said in its
 * own words. They are the head of the SQL text, which is code: a value travels
 * as a bound parameter and is never in it.
 */
export function errorDetail(error: unknown): string {
  if (error instanceof StatementRefusedError) return error.message;
  return error instanceof Error ? error.name : "unknown error";
}

/** The log path for a resolved database path (sibling of the DB). */
export function frontDoorLogPath(dbPath: string): string {
  return join(dirname(dbPath), "front-door.log");
}

/** Append one redacted line. Fail-quietly: any error is swallowed. */
export function logFrontDoor(logPath: string | null, entry: FrontDoorLogEntry): void {
  if (!logPath) return;
  try {
    const level = !entry.failure && (entry.exitCode === 0 || entry.verdict) ? "INFO" : "ERROR";
    const detail = entry.detail ? entry.detail.replace(/[\r\n\t]+/g, " ") : "";
    const line = [
      new Date().toISOString(),
      level,
      entry.command ?? "(none)",
      entry.route,
      `exit=${entry.exitCode}`,
      detail,
    ].join("\t");
    appendFileSync(logPath, `${line}\n`);
  } catch {
    // Logging must never break the user command (fail-quietly contract).
  }
}
