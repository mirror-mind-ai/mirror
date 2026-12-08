// A home that needs no archive yet (CR233).
//
// The front door makes a home's dated archive before a write once the newest is
// 20 hours old, and a home with none is due. So the first write of a fresh test
// home makes one: a zip in `backups/`, and a line in `front-door.log`. A test
// about something else, which counts those files or those lines, starts from a
// home archived a moment ago, as a home in use is.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { archiveStamp } from "#backup/zipBackup.ts";

/**
 * Give `home` an archive written now, so no write makes another. Answers its
 * name, which says `named`: a test that must tell this archive from one made
 * in the same second names it for an earlier moment.
 */
export function recentArchive(home: string, named = new Date()): string {
  const backups = join(home, "backups");
  mkdirSync(backups, { recursive: true });
  const name = `memory_${archiveStamp(named)}.zip`;
  // The rule reads its name and its time, and never opens it.
  writeFileSync(join(backups, name), "", { mode: 0o600 });
  return name;
}
