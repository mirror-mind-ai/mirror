// Where a home's `backups/` leads, and which dated archives are there (CR227).
//
// Every whole copy Mirror takes of a home's database goes into `backups/`: the
// dated archives, the snapshot before a write that can replace or delete, the one
// before a migration, and the named one before a deletion, which Mirror never
// removes. A person may have made that folder a link into a synced one, for the
// archives, and then every copy goes there.
//
// Mirror follows the link, by the Navigator's decision of 2026-12-25. Moving its
// own copies into a folder of the home was offered and declined. What it owes the
// person is to say where they land, and this is the one place that works it out:
// a Journey's deletion says it before it is confirmed, and `runtime diagnose`
// says it of any home.
//
// Nothing here writes, and nothing throws: the callers are saying something true
// about a folder beside work that must not fail for it.

import { readdirSync, readlinkSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { backupsDirFor } from "./archiveDue.ts";
import { parseArchiveStamp } from "./zipBackup.ts";

export interface BackupsLocation {
  /** The folder the copies land in, every link followed. */
  folder: string;
  /** That folder is not inside the home. */
  outsideHome: boolean;
}

/** `path` with every link followed. A link whose folder is gone answers that folder's name. */
function followed(path: string): string {
  try {
    return realpathSync(path);
  } catch {
    // Not there yet, or a link to what is not there.
  }
  try {
    return resolve(dirname(path), readlinkSync(path));
  } catch {
    return path;
  }
}

/** Where the `backups/` of the home `dbPath` is in leads. */
export function backupsLocation(dbPath: string): BackupsLocation {
  const home = followed(dirname(dbPath));
  // From the home's real path, so a home reached through a link holds its own folder.
  const folder = followed(backupsDirFor(join(home, "memory.db")));
  const way = relative(home, folder);
  // Another drive has no relative way to it, on Windows.
  const outsideHome = way === ".." || way.startsWith(`..${sep}`) || isAbsolute(way);
  return { folder, outsideHome };
}

export interface DatedArchive {
  name: string;
  made: Date;
}

/**
 * The dated archives in `folder` made from `sinceMs` on, oldest first, by the
 * local time in their names. One made before something existed cannot hold it.
 *
 * A name carries whole seconds, so one from the moment's own second is counted:
 * whether it was made just before or just after, its name cannot say, and the
 * callers are telling a person where something may still be.
 */
export function archivesMadeSince(folder: string, sinceMs: number): DatedArchive[] {
  const since = Math.floor(sinceMs / 1000) * 1000;
  let names: string[];
  try {
    names = readdirSync(folder);
  } catch {
    return [];
  }
  return names
    .map((name) => ({ name, made: parseArchiveStamp(name) }))
    .filter((entry): entry is DatedArchive => entry.made !== null)
    .filter((entry) => entry.made.getTime() >= since)
    .sort((a, b) => a.made.getTime() - b.made.getTime());
}
