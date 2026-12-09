// Pre-write backup and restore for the front door's sanctioned live writes.
//
// Since CR233 a turn's writes are not among them: a logged prompt, a logged
// reply, and the doorman's delivery open through `openLiveTurnDatabase`, which
// takes no snapshot, because its handle can form no statement a snapshot would
// undo. What follows is every other routed write, the ones that can replace or
// delete.
//
// Each of those takes a fresh snapshot first; `openDatabaseForWrite`
// refuses to open without a hash-verified record of it. The snapshot is taken
// with `VACUUM INTO` (WAL-correct — see `snapshotDatabaseTo`), stored under the
// mirror home's `backups/` directory (the same convention the Python backup
// tooling uses), and permission-tightened to owner-only.
//
// Overwrite-window semantics, stated plainly: the backup file has a FIXED name
// and is replaced before EVERY write, so it always holds the state immediately
// before the most recent routed write — and nothing older. If a write corrupts
// data and another routed write runs before anyone notices, the corrupted
// state becomes the backed-up state. The backup is a last-write undo, not an
// archive; scheduled archives remain `mm-backup`'s job.
//
// Concurrent writers (CV22.DS10.TS5, finding F21). Until F21 every writer
// removed the fixed file and recreated it in place with `VACUUM INTO`, with no
// coordination. Two writers at the same instant broke each other: the second
// `VACUUM INTO` found the tables the first was still creating ("table
// conversations already exists"), or one removed the file the other was still
// writing ("disk I/O error"), and the losing write was aborted. Claude Code
// runs its two prompt hooks at once and both write, so the Navigator walk lost
// two injections in three prompts; Pi had been losing turns in daily use.
//
// So each writer now snapshots into a staging file of its own, the gate
// verifies THAT file -- which no other writer can touch -- and only then is it
// promoted to the fixed name by an atomic rename. The fixed name keeps its
// meaning (the state before the most recently promoted write) and can no
// longer be observed half-written. Under true concurrency "the most recent
// write" is whichever promoted last; nothing stronger was ever true.
//
// One residue remains possible: a writer KILLED between its snapshot and its
// rename leaves its staging file, the size of the database. Each write sweeps
// those before taking its own -- a staging file whose process no longer runs
// and which is older than any snapshot takes (TS5 handoff review, finding N4).

import { chmodSync, copyFileSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { stagingToken, sweepAbandoned } from "#backup/staging.ts";
import { type BackupRecord, requireBackup, sha256File } from "#db/backupGate.ts";
import {
  openDatabaseForTurnWrites,
  openDatabaseForWrite,
  snapshotDatabaseTo,
  type WritableDatabase,
} from "#db/database.ts";

const BACKUP_DIR_NAME = "backups";
const BACKUP_FILE_NAME = "frontdoor-pre-write-backup.db";

/** Where the pre-write backup for a given live database lives. */
export function backupPathFor(dbPath: string): string {
  return join(dirname(dbPath), BACKUP_DIR_NAME, BACKUP_FILE_NAME);
}

/** A step a process asks to have run before each live write it opens. It must not throw. */
export type BeforeLiveWrite = (dbPath: string) => void;

let beforeLiveWrite: BeforeLiveWrite | null = null;

/**
 * Name the step to run before each live write this process opens, and answer
 * the one it replaces, so a caller can put it back. `null` names none.
 *
 * Mirror's own processes, the CLI and the hook entry, name the home's dated
 * archive here for as long as a command runs (`archiveStep.ts`, CR233). It runs
 * where the write is opened and nowhere earlier, so a command that is refused
 * before it opens anything makes no archive, as it takes no copy. A host that
 * embeds the core names nothing, and its calls open as they always did.
 */
export function setBeforeLiveWrite(step: BeforeLiveWrite | null): BeforeLiveWrite | null {
  const previous = beforeLiveWrite;
  beforeLiveWrite = step;
  return previous;
}

/** The name a writer gives its staging file: `<fixed name>.<pid>-<12 hex>.staging`. */
const STAGING_FILE = /^frontdoor-pre-write-backup\.db\.(\d+)-[0-9a-f]{12}\.staging$/;

/**
 * Open the live database for ONE routed write, behind a verified pre-write
 * snapshot. The only sanctioned way to open a live `memory.db` for writing.
 *
 * 0. The step the process named with `setBeforeLiveWrite`, when it named one.
 * 1. Snapshot into a staging file unique to this process and call
 *    (WAL-correct via `VACUUM INTO`; owner-only: 0700 dir, 0600 file).
 * 2. The backup gate verifies the staging file's hash, and the database opens.
 * 3. The staging file is promoted to the fixed name by an atomic rename.
 *
 * A failure at any step aborts the write and removes the staging file, so a
 * failed snapshot never leaves a half-written file under the fixed name. A
 * staging file a KILLED writer left behind is swept first (finding N4).
 */
export function openLiveWriteDatabase(dbPath: string): WritableDatabase {
  beforeLiveWrite?.(dbPath);
  const backupPath = backupPathFor(dbPath);
  mkdirSync(dirname(backupPath), { recursive: true, mode: 0o700 });
  sweepAbandoned(dirname(backupPath), STAGING_FILE);
  const staging = `${backupPath}.${stagingToken()}.staging`;
  let db: WritableDatabase | null = null;
  try {
    snapshotDatabaseTo(dbPath, staging);
    chmodSync(staging, 0o600);
    db = openDatabaseForWrite(dbPath, { path: staging, sha256: sha256File(staging) });
    renameSync(staging, backupPath);
    return db;
  } catch (error) {
    db?.close();
    throw error;
  } finally {
    // A no-op after the rename; the cleanup when anything before it failed.
    rmSync(staging, { force: true });
  }
}

/**
 * Open the live database for a turn's writes (CR233): a logged prompt, a logged
 * reply, the doorman's delivery.
 *
 * No snapshot is taken. The handle can form a turn's statements and no other
 * (`narrowToTurnWrites`), so it cannot delete a row or change what a person
 * wrote, and there is nothing for a copy to undo. The step the process named
 * runs first, as before any live write: the write that opens a day is the one
 * that archives the home, and it is nearly always a turn's.
 */
export function openLiveTurnDatabase(dbPath: string): WritableDatabase {
  beforeLiveWrite?.(dbPath);
  return openDatabaseForTurnWrites(dbPath);
}

/**
 * Restore the live database from a verified pre-write backup: re-verify the
 * record's hash, copy the snapshot over the live file, and remove stale
 * `-wal`/`-shm` sidecars so SQLite cannot replay post-backup pages over the
 * restored state. Callers must ensure nothing holds the database open.
 */
export function restoreFromBackup(backup: BackupRecord, dbPath: string): void {
  requireBackup(backup);
  copyFileSync(backup.path, dbPath);
  rmSync(`${dbPath}-wal`, { force: true });
  rmSync(`${dbPath}-shm`, { force: true });
  chmodSync(dbPath, 0o600);
}
