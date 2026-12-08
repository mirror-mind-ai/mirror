// When a home's dated archive is due, and making it (CR233).
//
// Mirror used to archive a home when a session ended: as many archives as a day
// had sessions that ended, none while a session stayed open, and none on a
// runtime whose session end never reaches Mirror. The rule here follows the home
// instead: when Mirror is about to write and the newest dated archive is more
// than 20 hours old, the archive is made first. A home with no archive is due.
//
// The age is the newest archive's modification time, an instant, and not the
// local time in its name: read back in another time zone, the name moves by the
// difference. The newest is picked by name, which costs one `stat`. A name can
// misorder two archives made around a change of zone, and that can only make
// the newest look older than it is, so the next archive comes early, never
// late. An archive dated after the present is ignored, or a clock set wrong
// once would hold every later archive back.
//
// Nothing here marks one process as the maker. Two writers at the same moment
// may each make an archive, and if they share a second, the later rename
// replaces the earlier whole file with another whole file. A mark left behind by
// a killed process would stop every archive after it without a sound, and
// that is the one failure this rule may not have.
//
// The caller decides who archives. The front door does, before a command that
// writes (`#frontDoor/archiveStep.ts`). No function that opens a database
// does, so a host that embeds the core is not made to wait.

import { accessSync, constants, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { createZipBackup, parseArchiveStamp } from "./zipBackup.ts";

/** An archive older than this is followed by another at the next write. */
export const ARCHIVE_DUE_AFTER_MS = 20 * 60 * 60 * 1000;

/**
 * What the log detail of a failed archive begins with. The front door's step
 * writes it, and `runtime diagnose` reads it back.
 */
export const ARCHIVE_FAILED = "archive_failed";

/**
 * A file written a moment ago can carry a time a fraction past the clock's
 * reading. Past this, an archive's time is in the future and is ignored.
 */
const FUTURE_TOLERANCE_MS = 60 * 1000;

/** Where a home's dated archives are written: `backups/` beside the database. */
export function backupsDirFor(dbPath: string): string {
  return join(dirname(dbPath), "backups");
}

/**
 * The modification time of the newest dated archive in `backupsDir`, or null
 * when it holds none. Only `memory_YYYYMMDD_HHMMSS.zip` counts. An archive
 * dated after `nowMs` is passed over for the next newest.
 */
export function newestArchiveInstant(backupsDir: string, nowMs: number): number | null {
  let names: string[];
  try {
    names = readdirSync(backupsDir);
  } catch {
    return null;
  }
  const dated = names
    .map((name) => ({ name, stamp: parseArchiveStamp(name) }))
    .filter((entry): entry is { name: string; stamp: Date } => entry.stamp !== null)
    .sort((a, b) => b.stamp.getTime() - a.stamp.getTime());
  for (const { name } of dated) {
    let modified: number;
    try {
      modified = statSync(join(backupsDir, name)).mtimeMs;
    } catch {
      continue;
    }
    if (modified <= nowMs + FUTURE_TOLERANCE_MS) return modified;
  }
  return null;
}

/** Is the home whose archives are in `backupsDir` due another? */
export function archiveIsDue(backupsDir: string, nowMs: number): boolean {
  const newest = newestArchiveInstant(backupsDir, nowMs);
  return newest === null || nowMs - newest > ARCHIVE_DUE_AFTER_MS;
}

export type ArchiveOutcome =
  /** The newest archive is recent enough, or there is no database to archive. */
  | { kind: "not_due" }
  /** `archive` is the file's name, and `seconds` what the write that made it waited. */
  | { kind: "made"; archive: string; seconds: number }
  /** `reason` is a category, an error code or name, never a path or a message. */
  | { kind: "failed"; reason: string };

export interface ArchiveIfDueOptions {
  /** Injected so a test can name the moment; production reads the clock. */
  now?: () => Date;
  /** Where the snapshot's private directory is made; the OS temp dir by default. */
  tempDir?: string;
}

function category(error: unknown): string {
  const code = (error as NodeJS.ErrnoException | null)?.code;
  if (typeof code === "string" && /^[A-Za-z_]+$/.test(code)) return code;
  const name = error instanceof Error ? error.name : "";
  return /^[A-Za-z_]+$/.test(name) ? name : "Error";
}

/**
 * Archive the home of `dbPath` when one is due. Never throws: an archive that
 * cannot be written is the `failed` outcome, and the caller's write goes ahead.
 *
 * The folder is tried before the database is copied, so the failure a person is
 * most likely to meet, a `backups/` that cannot be written or a link whose
 * folder is gone, costs a system call and not a snapshot.
 */
export function archiveIfDue(dbPath: string, options: ArchiveIfDueOptions = {}): ArchiveOutcome {
  const now = options.now ?? (() => new Date());
  try {
    if (!existsSync(dbPath)) return { kind: "not_due" };
    const backupsDir = backupsDirFor(dbPath);
    if (!archiveIsDue(backupsDir, now().getTime())) return { kind: "not_due" };

    const started = performance.now();
    mkdirSync(backupsDir, { recursive: true, mode: 0o700 });
    accessSync(backupsDir, constants.W_OK);
    const archivePath = createZipBackup({
      dbPath,
      mirrorHome: null,
      // Named, so the deprecated `BACKUP_DIR` warning is not printed into a hook.
      backupDir: backupsDir,
      silent: true,
      now,
      ...(options.tempDir !== undefined ? { tempDir: options.tempDir } : {}),
      stdout: () => {},
      stderr: () => {},
    });
    if (archivePath === null) return { kind: "not_due" };
    const seconds = Math.round((performance.now() - started) / 100) / 10;
    return { kind: "made", archive: basename(archivePath), seconds };
  } catch (error) {
    return { kind: "failed", reason: category(error) };
  }
}
