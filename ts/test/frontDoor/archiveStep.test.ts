// The front door's archive step (CR233): it makes the home's dated archive when
// one is due, says so in `front-door.log`, and never stands between a person
// and their write. A failure is one line a day, and not an error line, so
// `front_door_errors` does not report what `archive_overdue` already owns.

import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { ARCHIVE_FAILED } from "#backup/archiveDue.ts";
import { archiveBeforeWrite, withArchiveStep, withoutArchiveStep } from "#frontDoor/archiveStep.ts";
import { openLiveWriteDatabase } from "#frontDoor/liveBackup.ts";
import { tempDir } from "#helpers/tempDir.ts";

const HOUR = 60 * 60 * 1000;

function home(): { dir: string; dbPath: string; backups: string; log: string } {
  const dir = tempDir("mirror-archive-step-");
  const dbPath = join(dir, "memory.db");
  const db = new DatabaseSync(dbPath);
  db.exec("CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT)");
  db.close();
  return { dir, dbPath, backups: join(dir, "backups"), log: join(dir, "front-door.log") };
}

/** The log's lines, each split into its tab-separated fields. */
function lines(log: string): string[][] {
  if (!existsSync(log)) return [];
  return readFileSync(log, "utf8")
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => line.split("\t"));
}

test("a made archive is one line: the command, the archive, and the seconds it took", () => {
  const { dbPath, backups, log } = home();

  archiveBeforeWrite(dbPath, "conversation-logger");

  const [archive] = readdirSync(backups);
  const logged = lines(log);
  assert.equal(logged.length, 1);
  const [stamp, level, command, route, exit, detail] = logged[0] as string[];
  assert.match(stamp as string, /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/);
  assert.deepEqual([level, command, route, exit], ["INFO", "conversation-logger", "ts", "exit=0"]);
  assert.match(detail as string, /^archive made=memory_\d{8}_\d{6}\.zip seconds=\d+(\.\d)?$/);
  assert.ok((detail as string).includes(`made=${archive} `));
});

test("an archive that is not due writes no line", () => {
  const { dbPath, backups, log } = home();
  archiveBeforeWrite(dbPath, "identity");
  const [archive] = readdirSync(backups);
  const made = Date.now() - 19 * HOUR;
  utimesSync(join(backups, archive as string), new Date(made), new Date(made));

  archiveBeforeWrite(dbPath, "identity");

  assert.equal(lines(log).length, 1);
  assert.equal(readdirSync(backups).length, 1);
});

test("a failed archive is one line a day, and not an error line", () => {
  const { dbPath, backups, log } = home();
  writeFileSync(backups, "a file where the folder belongs");

  archiveBeforeWrite(dbPath, "conversation-logger");
  archiveBeforeWrite(dbPath, "mirror");

  const logged = lines(log);
  assert.equal(logged.length, 1, "the second failure of the day adds no line");
  const [, level, command, , exit, detail] = logged[0] as string[];
  assert.deepEqual([level, command, exit], ["INFO", "conversation-logger", "exit=0"]);
  assert.match(detail as string, new RegExp(`^${ARCHIVE_FAILED} reason=[A-Za-z_]+$`));
});

test("yesterday's failure does not silence today's", () => {
  const { dbPath, backups, log } = home();
  writeFileSync(backups, "a file where the folder belongs");
  const yesterday = new Date(Date.now() - 24 * HOUR).toISOString();
  writeFileSync(log, `${yesterday}\tINFO\tmirror\tts\texit=0\t${ARCHIVE_FAILED} reason=EEXIST\n`);

  archiveBeforeWrite(dbPath, "conversation-logger");

  assert.equal(lines(log).length, 2);
});

test("another command's line that only mentions a failure is not taken for one", () => {
  const { dbPath, backups, log } = home();
  writeFileSync(backups, "a file where the folder belongs");
  const today = new Date().toISOString();
  writeFileSync(log, `${today}\tINFO\t${ARCHIVE_FAILED}\tts\texit=0\t\n`);

  archiveBeforeWrite(dbPath, "conversation-logger");

  assert.equal(lines(log).length, 2);
});

test("the step never throws, whatever the log is", () => {
  const { dbPath, backups, log } = home();
  mkdirSync(log);

  assert.doesNotThrow(() => archiveBeforeWrite(dbPath, "identity"));
  assert.equal(readdirSync(backups).length, 1, "the archive is made all the same");

  const failing = home();
  writeFileSync(failing.backups, "a file where the folder belongs");
  mkdirSync(failing.log);
  assert.doesNotThrow(() => archiveBeforeWrite(failing.dbPath, "identity"));
});

function archives(backups: string): string[] {
  return existsSync(backups)
    ? readdirSync(backups).filter((name) => /^memory_\d{8}_\d{6}\.zip$/.test(name))
    : [];
}

test("for as long as a command runs, the archive is made where a live write opens", async () => {
  const { dbPath, backups, log } = home();

  await withArchiveStep("identity", () => {
    assert.deepEqual(archives(backups), [], "naming the step makes nothing");
    openLiveWriteDatabase(dbPath).close();
  });

  assert.equal(archives(backups).length, 1);
  assert.deepEqual(
    lines(log).map((fields) => fields[2]),
    ["identity"],
  );
});

test("outside a command a live write makes no archive: a host names no step", () => {
  const { dbPath, backups, log } = home();

  openLiveWriteDatabase(dbPath).close();

  assert.deepEqual(archives(backups), []);
  assert.deepEqual(lines(log), []);
});

test("a command run inside another puts the outer one's step back, and so does one that throws", async () => {
  const { dbPath, backups, log } = home();

  await withArchiveStep("outer", async () => {
    await withArchiveStep("inner", () => {});
    await assert.rejects(
      withArchiveStep("thrower", () => {
        throw new Error("refused");
      }),
    );
    openLiveWriteDatabase(dbPath).close();
  });

  assert.deepEqual(
    lines(log).map((fields) => fields[2]),
    ["outer"],
  );

  // And when the outer command is over, no step is left named.
  const [archive] = archives(backups);
  const old = new Date(Date.now() - 21 * HOUR);
  utimesSync(join(backups, archive as string), old, old);
  openLiveWriteDatabase(dbPath).close();
  assert.equal(archives(backups).length, 1);
});

test("work set apart inside a command makes no archive, and the command's step is put back", async () => {
  // A session's end runs this way (CR233's debt review): the hook that runs it
  // has named the step, and the front door has named it again.
  const { dbPath, backups, log } = home();

  await withArchiveStep("hook", async () => {
    await withoutArchiveStep(() => {
      openLiveWriteDatabase(dbPath).close();
    });
    assert.deepEqual(archives(backups), [], "the write set apart made none");
    await assert.rejects(
      withoutArchiveStep(() => {
        throw new Error("refused");
      }),
    );
    openLiveWriteDatabase(dbPath).close();
  });

  assert.equal(archives(backups).length, 1, "and the command's next write made it");
  assert.deepEqual(
    lines(log).map((fields) => fields[2]),
    ["hook"],
  );
});

test("a home with no database is left alone", () => {
  const dir = tempDir("mirror-archive-step-");

  archiveBeforeWrite(join(dir, "memory.db"), "identity");

  assert.deepEqual(readdirSync(dir), []);
});
