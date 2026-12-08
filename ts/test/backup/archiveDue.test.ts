// When a home's dated archive is due (CR233). The rule under test: an archive
// is due when the newest one is more than 20 hours old, by its modification
// time and not by the local time in its name, and a home with none is due. An
// archive that cannot be written is an outcome, never a throw.
//
// No test sleeps: each sets an archive's modification time.

import assert from "node:assert/strict";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import {
  ARCHIVE_DUE_AFTER_MS,
  archiveIfDue,
  archiveIsDue,
  newestArchiveInstant,
} from "#backup/archiveDue.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { inspectZip } from "#helpers/zipInspect.ts";

const HOUR = 60 * 60 * 1000;

/** A home holding a small database, and a private temp directory for snapshots. */
function home(): { dbPath: string; backups: string; scratch: string } {
  const dir = tempDir("mirror-archive-due-");
  const dbPath = join(dir, "memory.db");
  const db = new DatabaseSync(dbPath);
  db.exec("CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT)");
  db.exec("INSERT INTO notes (body) VALUES ('one')");
  db.close();
  const scratch = join(dir, "scratch");
  mkdirSync(scratch);
  return { dbPath, backups: join(dir, "backups"), scratch };
}

function archives(backups: string): string[] {
  return existsSync(backups)
    ? readdirSync(backups)
        .filter((name) => /^memory_\d{8}_\d{6}\.zip$/.test(name))
        .sort()
    : [];
}

/** Set a file's modification time to `ms`. */
function dated(path: string, ms: number): void {
  utimesSync(path, new Date(ms), new Date(ms));
}

/** An archive named for `named`, whose modification time is `modified`. */
function archive(backups: string, named: Date, modified: number): string {
  mkdirSync(backups, { recursive: true });
  const pad = (value: number) => String(value).padStart(2, "0");
  const name =
    `memory_${named.getFullYear()}${pad(named.getMonth() + 1)}${pad(named.getDate())}_` +
    `${pad(named.getHours())}${pad(named.getMinutes())}${pad(named.getSeconds())}.zip`;
  const path = join(backups, name);
  writeFileSync(path, "not a real archive: only its name and time are read");
  dated(path, modified);
  return name;
}

test("the rule is twenty hours", () => {
  assert.equal(ARCHIVE_DUE_AFTER_MS, 20 * HOUR);
});

test("a home with no archive is due, and gets one that holds the database", () => {
  const { dbPath, backups, scratch } = home();

  const outcome = archiveIfDue(dbPath, { tempDir: scratch });

  assert.equal(outcome.kind, "made");
  assert.deepEqual(archives(backups), outcome.kind === "made" ? [outcome.archive] : []);
  if (outcome.kind !== "made") return;
  assert.ok(outcome.seconds >= 0);
  assert.deepEqual(
    inspectZip(join(backups, outcome.archive)).map((member) => member.name),
    ["memory.db"],
  );
  // Owner-only, as `mirror backup` writes it.
  if (process.platform !== "win32") {
    assert.equal(statSync(join(backups, outcome.archive)).mode & 0o777, 0o600);
  }
  assert.deepEqual(readdirSync(scratch), [], "the snapshot's private directory is removed");
});

test("an archive 19 hours old is not followed, and one 21 hours old is", () => {
  const { dbPath, backups, scratch } = home();
  const now = Date.now();
  const first = archive(backups, new Date(now - 30 * HOUR), now - 19 * HOUR);

  assert.deepEqual(archiveIfDue(dbPath, { tempDir: scratch }), { kind: "not_due" });
  assert.deepEqual(archives(backups), [first]);

  dated(join(backups, first), now - 21 * HOUR);
  const outcome = archiveIfDue(dbPath, { tempDir: scratch });

  assert.equal(outcome.kind, "made");
  assert.equal(archives(backups).length, 2);
  // The new archive is the newest now, so the next write makes none.
  assert.deepEqual(archiveIfDue(dbPath, { tempDir: scratch }), { kind: "not_due" });
});

test("the age is the archive's modification time, not the local time in its name", () => {
  const now = Date.now();

  // Named three days ago, written an hour ago: a change of time zone can do this.
  const recent = home();
  archive(recent.backups, new Date(now - 72 * HOUR), now - 1 * HOUR);
  assert.equal(archiveIsDue(recent.backups, now), false);

  // Named a minute ago, written 21 hours ago.
  const old = home();
  archive(old.backups, new Date(now - 60 * 1000), now - 21 * HOUR);
  assert.equal(archiveIsDue(old.backups, now), true);
});

test("an archive dated after the present is ignored", () => {
  const { dbPath, backups, scratch } = home();
  const now = Date.now();
  const future = archive(backups, new Date(now - 48 * HOUR), now + 24 * HOUR);

  // Alone, it does not hold the archive back.
  assert.equal(newestArchiveInstant(backups, now), null);
  const outcome = archiveIfDue(dbPath, { tempDir: scratch });
  assert.equal(outcome.kind, "made");

  // And it does not make every later write archive again: the one just made counts.
  assert.deepEqual(archiveIfDue(dbPath, { tempDir: scratch }), { kind: "not_due" });
  assert.equal(archives(backups).length, 2);
  assert.ok(archives(backups).includes(future));
});

test("only a dated archive counts as one", () => {
  const { backups } = home();
  const now = Date.now();
  mkdirSync(backups);
  for (const name of [
    "frontdoor-pre-write-backup.db",
    "memory_notes.zip",
    "memory_20261301_000000.zip",
  ]) {
    writeFileSync(join(backups, name), "x");
  }

  assert.equal(newestArchiveInstant(backups, now + 1000), null);
  assert.equal(archiveIsDue(backups, now + 1000), true);
});

test("a database that does not exist is not archived, and no folder is made for it", () => {
  const dir = tempDir("mirror-archive-due-");

  assert.deepEqual(archiveIfDue(join(dir, "memory.db")), { kind: "not_due" });
  assert.equal(existsSync(join(dir, "backups")), false);
});

test("an archive that cannot be written is an outcome, and leaves nothing behind", () => {
  // `backups` is a file: a failure every platform can make.
  const { dbPath, backups, scratch } = home();
  writeFileSync(backups, "a file where the folder belongs");

  const outcome = archiveIfDue(dbPath, { tempDir: scratch });

  assert.equal(outcome.kind, "failed");
  assert.ok(outcome.kind === "failed" && /^[A-Za-z_]+$/.test(outcome.reason), "a category");
  assert.deepEqual(readdirSync(scratch), []);
});

test("a folder that cannot be written fails before the database is copied", {
  skip: process.platform === "win32" || process.getuid?.() === 0,
}, () => {
  const { dbPath, backups, scratch } = home();
  mkdirSync(backups);
  chmodSync(backups, 0o500);
  try {
    const outcome = archiveIfDue(dbPath, { tempDir: scratch });

    assert.deepEqual(outcome, { kind: "failed", reason: "EACCES" });
    assert.deepEqual(readdirSync(backups), []);
    assert.deepEqual(readdirSync(scratch), []);
  } finally {
    chmodSync(backups, 0o700);
  }
});

// Making a link needs a privilege on Windows that a runner may not have.
const NO_LINKS = process.platform === "win32";

test("a `backups` that links to a folder that is gone fails the same way", {
  skip: NO_LINKS,
}, () => {
  const { dbPath, backups, scratch } = home();
  symlinkSync(join(scratch, "a-synced-folder-that-is-not-mounted"), backups);

  const outcome = archiveIfDue(dbPath, { tempDir: scratch });

  assert.equal(outcome.kind, "failed");
  assert.deepEqual(readdirSync(scratch), []);
});

test("two archives in the same second leave one whole archive", () => {
  const { dbPath, backups, scratch } = home();
  const now = () => new Date(2026, 11, 8, 9, 30, 15);

  const first = archiveIfDue(dbPath, { tempDir: scratch, now });
  // Aged, so the second writer finds one due, as a writer that started beside the first would.
  dated(join(backups, archives(backups)[0] as string), now().getTime() - 21 * HOUR);
  const second = archiveIfDue(dbPath, { tempDir: scratch, now });

  assert.equal(first.kind, "made");
  assert.equal(second.kind, "made");
  assert.deepEqual(archives(backups), ["memory_20261208_093015.zip"]);
  assert.deepEqual(
    inspectZip(join(backups, "memory_20261208_093015.zip")).map((member) => member.name),
    ["memory.db"],
  );
  assert.deepEqual(
    readdirSync(backups).filter((name) => name.endsWith(".partial")),
    [],
  );
});
