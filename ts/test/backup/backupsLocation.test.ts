// CR227: where a home's `backups/` leads, and which archives there were made since
// a moment.
//
// A person may make `backups/` a link into a synced folder, for the archives. Every
// whole copy Mirror takes of the database follows it. Mirror keeps following it, by
// the Navigator's decision of 2026-12-25, and says where that is.

import assert from "node:assert/strict";
import { mkdirSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { archivesMadeSince, backupsLocation } from "#backup/backupsLocation.ts";
import { tempDir } from "#helpers/tempDir.ts";

/** A temp directory by its real path: macOS reaches its own through a link. */
function world(): { root: string; home: string; dbPath: string } {
  const root = realpathSync(tempDir("mirror-backups-location-"));
  const home = join(root, "ana");
  mkdirSync(home);
  return { root, home, dbPath: join(home, "memory.db") };
}

test("a home's own backups folder is inside it, and so is one not made yet", () => {
  const { home, dbPath } = world();
  const own = { folder: join(home, "backups"), outsideHome: false };

  assert.deepEqual(backupsLocation(dbPath), own);
  mkdirSync(join(home, "backups"));
  assert.deepEqual(backupsLocation(dbPath), own);
});

test("a link is followed to the folder the copies really land in", () => {
  const { root, home, dbPath } = world();
  const synced = join(root, "Dropbox", "mirror", "backups");
  mkdirSync(synced, { recursive: true });
  // Through a second link, as a synced folder's own path can be.
  symlinkSync(join(root, "Dropbox"), join(root, "cloud"));
  symlinkSync(join(root, "cloud", "mirror", "backups"), join(home, "backups"));

  assert.deepEqual(backupsLocation(dbPath), { folder: synced, outsideHome: true });
});

test("a folder beside the home whose name begins with the home's is outside it", () => {
  const { root, home, dbPath } = world();
  mkdirSync(join(root, "ana-synced"));
  symlinkSync(join(root, "ana-synced"), join(home, "backups"));

  assert.deepEqual(backupsLocation(dbPath), {
    folder: join(root, "ana-synced"),
    outsideHome: true,
  });
});

test("a link to another folder of the home is followed, and is not outside", () => {
  const { home, dbPath } = world();
  mkdirSync(join(home, "kept"));
  symlinkSync(join(home, "kept"), join(home, "backups"));

  assert.deepEqual(backupsLocation(dbPath), { folder: join(home, "kept"), outsideHome: false });
});

test("a link whose folder is gone names the folder that is missing", () => {
  const { root, home, dbPath } = world();
  symlinkSync(join(root, "unplugged", "backups"), join(home, "backups"));

  assert.deepEqual(backupsLocation(dbPath), {
    folder: join(root, "unplugged", "backups"),
    outsideHome: true,
  });
});

test("a home reached through a link holds its own backups folder", () => {
  const { root, home } = world();
  symlinkSync(home, join(root, "by-another-name"));

  assert.deepEqual(backupsLocation(join(root, "by-another-name", "memory.db")), {
    folder: join(home, "backups"),
    outsideHome: false,
  });
});

test("the archives made since a moment are the dated ones from then on, oldest first", () => {
  const folder = world().home;
  for (const name of [
    "memory_20261203_090000.zip",
    "memory_20261201_090000.zip",
    "memory_20261202_090000.zip",
    // None of these is a dated archive.
    "memory_20261299_090000.zip",
    "memory_20261204_090000.zip.partial",
    "pre-journey-deletion-x-20261204T090000Z-0123456789ab.db",
    "notes.txt",
  ]) {
    writeFileSync(join(folder, name), "only its name is read");
  }

  // An archive's name is local time, so the moment is given in local time too.
  const names = (since: Date) =>
    archivesMadeSince(folder, since.getTime()).map((archive) => archive.name);
  assert.deepEqual(names(new Date(2026, 11, 2, 9, 0, 0)), [
    "memory_20261202_090000.zip",
    "memory_20261203_090000.zip",
  ]);
  // A name carries whole seconds. One made later in the moment's own second is not left out.
  assert.deepEqual(names(new Date(2026, 11, 3, 9, 0, 0, 900)), ["memory_20261203_090000.zip"]);
  assert.deepEqual(names(new Date(2026, 11, 3, 9, 0, 1)), []);
  assert.deepEqual(archivesMadeSince(join(folder, "absent"), 0), []);
});
