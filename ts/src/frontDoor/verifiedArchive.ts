// The dated archive a change that cannot be taken back rests on (CR250): made, read
// back, and only then relied on.
//
// Null when there is none to rely on, whatever the reason. The caller refuses before
// it opens the home for writing, and its refusal says what to check.

import { dirname } from "node:path";
import { createZipBackup } from "#backup/zipBackup.ts";
import { verifyBackupArchive } from "#runtime/backup.ts";

export interface ArchiveSteps {
  /** Write the archive: its path, or null when there was no database to archive. */
  make: (dbPath: string) => string | null;
  /** Read it back: whether it holds the database, whole. */
  verify: (archivePath: string) => { valid: boolean };
}

const STEPS: ArchiveSteps = {
  make: (dbPath) =>
    createZipBackup({ dbPath, mirrorHome: dirname(dbPath), backupDir: null, silent: true }),
  verify: verifyBackupArchive,
};

/** The path of an archive of the home `dbPath` is in, made now and verified, or null. */
export function verifiedArchive(dbPath: string, steps: ArchiveSteps = STEPS): string | null {
  let archive: string | null;
  try {
    archive = steps.make(dbPath);
  } catch {
    // No space, no permission, a file in the way: there is no archive.
    return null;
  }
  return archive !== null && steps.verify(archive).valid ? archive : null;
}
