// CR233 — a statement the turn writer refuses costs that turn its log, and must
// not go unsaid.
//
// A hook never fails its turn: `conversation-logger user-prompt` exits 0
// whatever happened, and until CR233 a prompt whose log failed left no line
// anywhere. A refusal is now an error line in `front-door.log`, in the
// refusal's own words, which `runtime diagnose` counts as `front_door_errors`.
//
// No statement of a turn is refused today, so these tests refuse one on
// purpose: the handle under the turn's functions throws what the turn writer
// would.

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { bootstrapDatabase } from "#db/bootstrap.ts";
import { StatementRefusedError, type WritableDatabase } from "#db/database.ts";
import { runConversationLoggerRoute } from "#frontDoor/conversationLoggerRoute.ts";
import { errorDetail, logFrontDoor } from "#frontDoor/frontDoorLog.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { frontDoorErrorFindings } from "#runtime/diagnose.ts";
import type { RuntimeStatusReport } from "#runtime/status.ts";

const TURN_WRITER = "this connection may form only a turn's statements";

/** `db`, refusing every statement `refused` matches, as the turn writer refuses. */
function refusing(db: WritableDatabase, refused: RegExp): WritableDatabase {
  return {
    prepare(sql: string) {
      if (refused.test(sql.trim())) throw new StatementRefusedError(TURN_WRITER, sql);
      return db.prepare(sql);
    },
    exec: (sql: string) => db.exec(sql),
    close: () => db.close(),
  };
}

function home(): { dbPath: string; log: string } {
  const dir = tempDir("mirror-turn-refusal-");
  const dbPath = join(dir, "memory.db");
  bootstrapDatabase(dbPath).close();
  return { dbPath, log: join(dir, "front-door.log") };
}

function lines(log: string): string[][] {
  if (!existsSync(log)) return [];
  return readFileSync(log, "utf8")
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => line.split("\t"));
}

function errorsCounted(dbPath: string): number {
  const report = { db_path: dbPath } as unknown as RuntimeStatusReport;
  const [finding] = frontDoorErrorFindings(report);
  return finding === undefined ? 0 : Number(/^(\d+) /.exec(finding.detail)?.[1]);
}

const quiet = { stdout: () => {}, stderr: () => {} };

test("a refused prompt log exits 0, and is one error line in the refusal's own words", async () => {
  const { dbPath, log } = home();
  const db = bootstrapDatabase(dbPath);
  try {
    const payload = JSON.stringify({ session_id: "refused", prompt: "words a person typed" });

    const code = await runConversationLoggerRoute(
      refusing(db, /^INSERT INTO messages/i),
      dbPath,
      ["conversation-logger", "user-prompt", "--payload", payload],
      quiet,
    );

    assert.equal(code, 0, "a hook never fails its turn");
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM messages").get()?.n, 0, "the log is lost");
    const logged = lines(log);
    assert.equal(logged.length, 1);
    const [, level, command, route, exit, detail] = logged[0] as string[];
    assert.deepEqual(
      [level, command, route, exit],
      ["ERROR", "conversation-logger", "ts", "exit=0"],
    );
    assert.match(
      detail as string,
      new RegExp(`^${TURN_WRITER}; refused: INSERT INTO messages \\(`),
    );
    assert.ok(!(detail as string).includes("words a person typed"), "a statement, never a value");
    assert.equal(errorsCounted(dbPath), 1, "`runtime diagnose` counts it");
  } finally {
    db.close();
  }
});

test("a refused reply log says so on stdout, as before, and in the log", async () => {
  const { dbPath, log } = home();
  const db = bootstrapDatabase(dbPath);
  try {
    const turn = { session_id: "refused", turn_id: "t1" };
    await runConversationLoggerRoute(
      db,
      dbPath,
      [
        "conversation-logger",
        "user-prompt",
        "--payload",
        JSON.stringify({ ...turn, prompt: "a prompt" }),
      ],
      quiet,
    );
    assert.deepEqual(lines(log), [], "a logged prompt writes no line of its own here");

    const printed: string[] = [];
    const code = await runConversationLoggerRoute(
      refusing(db, /^INSERT INTO messages/i),
      dbPath,
      [
        "conversation-logger",
        "stop",
        "--payload",
        JSON.stringify({ ...turn, last_assistant_message: "a reply" }),
      ],
      { stdout: (line) => printed.push(line), stderr: () => {} },
    );

    assert.equal(code, 0);
    assert.equal(printed.length, 1);
    assert.match(printed[0] as string, /^reply failed: .*; refused: INSERT INTO messages/);
    assert.deepEqual(
      lines(log).map((fields) => fields[1]),
      ["ERROR"],
    );
  } finally {
    db.close();
  }
});

test("a turn that fails for another reason is not taken for a refusal", async () => {
  const { dbPath, log } = home();
  const db = bootstrapDatabase(dbPath);
  try {
    const failing: WritableDatabase = {
      prepare(sql: string) {
        if (/^INSERT INTO messages/i.test(sql.trim())) throw new Error("database is locked");
        return db.prepare(sql);
      },
      exec: (sql: string) => db.exec(sql),
      close: () => db.close(),
    };

    const code = await runConversationLoggerRoute(
      failing,
      dbPath,
      [
        "conversation-logger",
        "user-prompt",
        "--payload",
        JSON.stringify({ session_id: "busy", prompt: "a prompt" }),
      ],
      quiet,
    );

    assert.equal(code, 0);
    assert.deepEqual(lines(log), []);
  } finally {
    db.close();
  }
});

test("the log's detail for an error: its name, and a refusal in its own words", () => {
  assert.equal(
    errorDetail(new StatementRefusedError(TURN_WRITER, "DELETE FROM messages WHERE id = ?")),
    `${TURN_WRITER}; refused: DELETE FROM messages WHERE id = ?`,
  );
  assert.equal(errorDetail(new TypeError("words a person typed")), "TypeError");
  assert.equal(errorDetail("words a person typed"), "unknown error");
});

test("a failure is logged at ERROR though the command exits 0", () => {
  const { log } = home();

  logFrontDoor(log, { command: "x", route: "ts", exitCode: 0, failure: true, detail: "refused" });
  logFrontDoor(log, { command: "x", route: "ts", exitCode: 0, detail: "fine" });

  assert.deepEqual(
    lines(log).map((fields) => [fields[1], fields[4], fields[5]]),
    [
      ["ERROR", "exit=0", "refused"],
      ["INFO", "exit=0", "fine"],
    ],
  );
});
