// A turn's writes through the front door itself (CR233): a logged prompt and its
// reply take no copy of the database, and every other write still does. With a
// `backups/` that cannot be written, a turn is still logged, because it no
// longer needs to write there.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { bootstrapDatabase } from "#db/bootstrap.ts";
import { type FrontDoorResult, spawnFrontDoor } from "#helpers/frontDoor.ts";
import { recentArchive } from "#helpers/recentArchive.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { frontDoorErrorFindings } from "#runtime/diagnose.ts";
import type { RuntimeStatusReport } from "#runtime/status.ts";

/** A bootstrapped home, archived a moment ago: no write here is the one that archives it. */
function scratchHome(): string {
  const home = tempDir("mirror-turn-cli-");
  bootstrapDatabase(join(home, "memory.db")).close();
  recentArchive(home);
  return home;
}

function mirror(home: string, args: string[]): FrontDoorResult {
  return spawnFrontDoor(args, {
    MEMORY_ENV: "production",
    MIRROR_HOME: home,
    MIRROR_USER: "",
    DB_PATH: "",
    XDG_CONFIG_HOME: join(home, "xdg"),
    OPENROUTER_API_KEY: "",
  });
}

const COPY = "frontdoor-pre-write-backup.db";

/** The pre-write copy's hash, or null when the home has none. */
function copyOf(home: string): string | null {
  const path = join(home, "backups", COPY);
  return existsSync(path) ? createHash("sha256").update(readFileSync(path)).digest("hex") : null;
}

function messages(home: string): string[] {
  const db = new DatabaseSync(join(home, "memory.db"), { readOnly: true });
  try {
    return db
      .prepare("SELECT role, content FROM messages ORDER BY created_at, rowid")
      .all()
      .map((row) => `${row.role}: ${row.content}`);
  } finally {
    db.close();
  }
}

/** The home's `front-door.log`, as `[level, command, detail]`. */
function logged(home: string): [string, string, string][] {
  const log = join(home, "front-door.log");
  if (!existsSync(log)) return [];
  return readFileSync(log, "utf8")
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => line.split("\t"))
    .map((parts) => [parts[1] as string, parts[2] as string, parts[5] ?? ""]);
}

function prompt(home: string, sessionId: string, turnId: string, text: string): FrontDoorResult {
  const payload = JSON.stringify({ session_id: sessionId, turn_id: turnId, prompt: text });
  return mirror(home, ["conversation-logger", "user-prompt", "--payload", payload]);
}

function reply(home: string, sessionId: string, turnId: string, text: string): FrontDoorResult {
  const payload = JSON.stringify({
    session_id: sessionId,
    turn_id: turnId,
    last_assistant_message: text,
  });
  return mirror(home, ["conversation-logger", "stop", "--payload", payload]);
}

test("a logged prompt and its reply take no copy of the database", () => {
  const home = scratchHome();

  assert.equal(prompt(home, "turn-cli", "t1", "an ordinary prompt").status, 0);
  const answered = reply(home, "turn-cli", "t1", "its reply");

  assert.equal(answered.status, 0, answered.stderr);
  assert.match(answered.stdout, /^reply logged/);
  assert.deepEqual(messages(home), ["user: an ordinary prompt", "assistant: its reply"]);
  assert.equal(copyOf(home), null, "no pre-write copy was written");
});

test("a turn leaves the copy another command took as it was", () => {
  const home = scratchHome();
  assert.equal(mirror(home, ["identity", "set", "ego", "probe", "--content", "# One"]).status, 0);
  const before = copyOf(home);
  assert.ok(before, "a command that changes what a person wrote still takes the copy");

  prompt(home, "turn-cli", "t1", "an ordinary prompt");
  reply(home, "turn-cli", "t1", "its reply");

  assert.equal(messages(home).length, 2);
  assert.equal(copyOf(home), before);
});

test("the older forms, log-user and log-assistant, take none either", () => {
  const home = scratchHome();

  const user = mirror(home, ["conversation-logger", "log-user", "turn-cli", "by arguments"]);
  const assistant = mirror(home, ["conversation-logger", "log-assistant", "turn-cli", "answered"]);

  assert.equal(user.status, 0, user.stderr);
  assert.equal(assistant.status, 0, assistant.stderr);
  assert.deepEqual(messages(home), ["user: by arguments", "assistant: answered"]);
  assert.equal(copyOf(home), null);
});

test("a session's start and end still open behind the copy", () => {
  const home = scratchHome();
  prompt(home, "turn-cli", "t1", "an ordinary prompt");
  assert.equal(copyOf(home), null);

  const ended = mirror(home, [
    "conversation-logger",
    "session-end",
    "--payload",
    JSON.stringify({ session_id: "turn-cli" }),
  ]);
  assert.equal(ended.status, 0, ended.stderr);
  const afterEnd = copyOf(home);
  assert.ok(afterEnd, "a session's end takes the copy");

  const other = scratchHome();
  assert.equal(mirror(other, ["conversation-logger", "session-start", "--fast"]).status, 0);
  assert.ok(copyOf(other), "a session's start takes the copy");
});

test("with a backups folder that cannot be written, a turn is still logged", () => {
  // `backups` is a file: nothing can be written into it, on any platform. Until
  // CR233 the prompt's log needed its copy there, so the prompt was lost.
  const home = tempDir("mirror-turn-cli-");
  bootstrapDatabase(join(home, "memory.db")).close();
  writeFileSync(join(home, "backups"), "a file where the folder belongs");

  const first = prompt(home, "turn-cli", "t1", "the first prompt");
  const second = prompt(home, "turn-cli", "t2", "the second prompt");

  assert.equal(first.status, 0, first.stderr);
  assert.equal(second.status, 0, second.stderr);
  assert.deepEqual(messages(home), ["user: the first prompt", "user: the second prompt"]);
  // The archive that could not be made is one line that day, and not an error line.
  const archive = logged(home).filter(([, , detail]) => detail.startsWith("archive"));
  assert.equal(archive.length, 1);
  assert.match(archive[0]?.[2] ?? "", /^archive_failed reason=[A-Za-z_]+$/);
  assert.deepEqual(
    logged(home).map(([level]) => level),
    ["INFO", "INFO", "INFO"],
  );
  const report = { db_path: join(home, "memory.db") } as unknown as RuntimeStatusReport;
  assert.deepEqual(frontDoorErrorFindings(report), [], "`front_door_errors` does not count it");
});
