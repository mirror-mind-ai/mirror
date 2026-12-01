// CV9.DS11.US1: `mirror journey delete`, end to end through the front door.
//
// Two runs. The first shows everything the deletion will change and prints the
// command that does exactly that; the second is that command. Agents run the
// CLI without a terminal, so a prompt cannot be the confirmation, and a `--yes`
// would let a deletion run that nobody saw. Every refusal is one line on
// stderr, exit 1, and writes nothing: not a row, and not a file in `backups/`.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { everyRow } from "#helpers/everyRow.ts";
import { type FrontDoorResult, spawnFrontDoor } from "#helpers/frontDoor.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";
import { addJourney } from "#journey/journeyCalls.ts";

const NOW = "2026-11-30T12:00:00.000000Z";
const DESCRIPTION = "A place for the work this test needs.";

interface World {
  homePath: string;
  dbPath: string;
  /** Run the front door against this home, and nothing else on the machine. */
  run: (...args: string[]) => FrontDoorResult;
  /** The same, with the home named by the environment alone. */
  bare: (...args: string[]) => FrontDoorResult;
  /** Run a command the front door printed, as a person would paste it. */
  paste: (command: string) => FrontDoorResult;
}

function world(): World {
  const root = tempDir("mirror-journey-delete-cli-");
  const homePath = join(root, "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  const osHome = join(root, "os-home");
  const config = join(root, "config");
  for (const path of [osHome, config]) mkdirSync(path);
  const env = {
    MIRROR_HOME: homePath,
    MIRROR_USER: "",
    DB_PATH: "",
    MEMORY_DIR: "",
    MEMORY_PROD_DIR: "",
    HOME: osHome,
    XDG_CONFIG_HOME: config,
    MIRROR_SESSION_ID: "",
    CLAUDE_CODE_SESSION_ID: "",
    CODEX_SESSION_ID: "",
  };
  return {
    homePath,
    dbPath: join(homePath, "memory.db"),
    run: (...args) => spawnFrontDoor([...args, "--mirror-home", homePath], env),
    bare: (...args) => spawnFrontDoor(args, env),
    paste: (command) => spawnFrontDoor(pastedArguments(command, root), env),
  };
}

/**
 * The arguments a printed command carries, as `sh` reads them: `mirror` is
 * defined to print each argument on its own line. A home's path is quoted in
 * the command, so splitting on spaces would not be what a paste does.
 */
function pastedArguments(command: string, cwd: string): string[] {
  const stub = `mirror() { for a in "$@"; do printf '%s\\n' "$a"; done; }`;
  const result = spawnSync("sh", ["-c", `${stub}; ${command}`], { cwd, encoding: "utf8" });
  assert.equal(result.status, 0, `${command}\n${result.stderr}`);
  return result.stdout.split("\n").slice(0, -1);
}

function add(w: World, slug: string, parentId: string | null = null): void {
  addJourney(w.dbPath, { slug, name: slug, description: DESCRIPTION, parentId });
}

function sql(w: World, statement: string, ...params: (string | null)[]): void {
  const db = new DatabaseSync(w.dbPath);
  try {
    db.exec("PRAGMA foreign_keys = ON");
    db.prepare(statement).run(...params);
  } finally {
    db.close();
  }
}

/** `billing` with a conversation, a memory, a task, a descriptor and a binding; `keeper` beside it. */
function seed(w: World): void {
  add(w, "billing");
  add(w, "keeper");
  sql(
    w,
    "INSERT INTO conversations (id, started_at, interface, journey) VALUES ('c-b', ?, 'test', 'billing')",
    NOW,
  );
  sql(
    w,
    "INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES ('msg-b', 'c-b', 'user', 'x', ?)",
    NOW,
  );
  sql(
    w,
    "INSERT INTO memories (id, memory_type, title, content, journey, created_at) VALUES ('m-b', 'note', 'x', 'x', 'billing', ?)",
    NOW,
  );
  sql(
    w,
    "INSERT INTO memories (id, memory_type, title, content, journey, conversation_id, created_at) VALUES ('m-k', 'note', 'x', 'x', 'keeper', 'c-b', ?)",
    NOW,
  );
  sql(
    w,
    "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES ('t-b', 'billing', 'x', ?, ?)",
    NOW,
    NOW,
  );
  sql(
    w,
    "INSERT INTO identity_descriptors (layer, key, descriptor, generated_at) VALUES ('journey', 'billing', 'x', ?)",
    NOW,
  );
  sql(
    w,
    "INSERT INTO _ext_bindings (extension_id, capability_id, target_kind, target_id, created_at) VALUES ('probe', 'context', 'journey', 'billing', ?)",
    NOW,
  );
}

/** Every file in the home's `backups/`, with its bytes. */
function backups(w: World): string[] {
  const dir = join(w.homePath, "backups");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .sort()
    .map(
      (name) =>
        `${name} ${createHash("sha256")
          .update(readFileSync(join(dir, name)))
          .digest("hex")}`,
    );
}

function journeys(w: World): string[] {
  const db = new DatabaseSync(w.dbPath, { readOnly: true });
  try {
    return db
      .prepare("SELECT key FROM identity WHERE layer = 'journey' ORDER BY key")
      .all()
      .map((row) => String(row.key));
  } finally {
    db.close();
  }
}

/** The confirming command a preview printed. */
function printedCommand(stdout: string): string {
  const command = /^ {2}(mirror journey delete .+)$/mu.exec(stdout)?.[1];
  assert.ok(command, `no command in:\n${stdout}`);
  return command;
}

/** Assert a refusal: one line on stderr, exit 1, nothing on stdout, nothing written. */
function refuses(
  w: World,
  result: FrontDoorResult,
  line: string,
  before: [string, string[]],
): void {
  assert.equal(result.stderr, `${line}\n`);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.equal(everyRow(w.dbPath), before[0]);
  assert.deepEqual(backups(w), before[1]);
}

function state(w: World): [string, string[]] {
  return [everyRow(w.dbPath), backups(w)];
}

test("`journey delete <slug>` shows what will go and the command that deletes it, and changes nothing", () => {
  const w = world();
  seed(w);
  const before = state(w);

  const preview = w.run("journey", "delete", "billing");

  assert.equal(preview.status, 0, preview.stderr);
  assert.equal(preview.stderr, "");
  assert.match(preview.stdout, /^Journey 'billing': nothing has changed\. /u);
  for (const line of [
    "  the journey 'billing'",
    "  1 conversation",
    "  1 memory",
    "  1 task",
    "  1 routing descriptor",
    "  1 message",
    "  extension 'probe': the binding of capability 'context'",
    "  1 memory of another journey came from these conversations; it stays, and stops pointing at the deleted conversation",
    `The whole database is copied to ${join(w.homePath, "backups")} first. Mirror never removes that copy.`,
  ]) {
    assert.ok(preview.stdout.split("\n").includes(line), `missing: ${line}\n${preview.stdout}`);
  }
  assert.match(
    printedCommand(preview.stdout),
    /^mirror journey delete billing --confirm [0-9a-f]{64} --mirror-home \S+$/u,
  );
  assert.deepEqual(state(w), before);
});

test("the printed command carries a slug from before the grammar as one word", () => {
  const w = world();
  seed(w);
  const hostile = "x;touch PWNED";
  sql(w, "UPDATE identity SET key = ? WHERE layer = 'journey' AND key = 'keeper'", hostile);

  const preview = w.run("journey", "delete", hostile);

  assert.equal(preview.status, 0, preview.stderr);
  assert.match(preview.stdout, /^Journey 'x;touch PWNED': nothing has changed\. /u);
  const deleted = w.paste(printedCommand(preview.stdout));
  assert.equal(deleted.status, 0, deleted.stderr);
  assert.ok(!journeys(w).includes(hostile));
  assert.ok(!existsSync(join(w.homePath, "..", "PWNED")));
});

test("the printed command deletes exactly what the preview showed, and names the backup it took", () => {
  const w = world();
  seed(w);
  const command = printedCommand(w.run("journey", "delete", "billing").stdout);

  const deleted = w.paste(command);

  assert.equal(deleted.status, 0, deleted.stderr);
  assert.equal(deleted.stderr, "");
  assert.match(deleted.stdout, /^Deleted journey 'billing'\.\n/u);
  assert.ok(deleted.stdout.split("\n").includes("  1 conversation"), deleted.stdout);
  const backup = /^Backup: (\S+) \(\d+\.\d MB\)$/mu.exec(deleted.stdout)?.[1];
  assert.ok(backup, deleted.stdout);
  assert.match(backup, /backups\/pre-journey-deletion-billing-\d{8}T\d{6}Z-[0-9a-f]{12}\.db$/u);
  assert.ok(existsSync(backup));
  assert.deepEqual(
    journeys(w).filter((key) => key === "billing" || key === "keeper"),
    ["keeper"],
  );
});

test("a home that changed after the preview is refused, and nothing is written", () => {
  const w = world();
  seed(w);
  const command = printedCommand(w.run("journey", "delete", "billing").stdout);
  sql(
    w,
    "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES ('t-late', 'billing', 'x', ?, ?)",
    NOW,
    NOW,
  );
  const before = state(w);

  refuses(
    w,
    w.paste(command),
    "Error: no journey was deleted: 'billing' no longer matches that preview. " +
      "Run `mirror journey delete billing` again and use the command it prints.",
    before,
  );
});

test("a digest no preview printed is refused the same way", () => {
  const w = world();
  seed(w);
  const before = state(w);

  refuses(
    w,
    w.run("journey", "delete", "billing", "--confirm", "0".repeat(64)),
    "Error: no journey was deleted: 'billing' no longer matches that preview. " +
      "Run `mirror journey delete billing` again and use the command it prints.",
    before,
  );
});

test("a journey with child journeys is refused, naming them, with or without a digest", () => {
  const w = world();
  add(w, "kia");
  add(w, "kia-desktop", "kia");
  add(w, "kia-backend", "kia");
  const before = state(w);
  const line =
    "Error: no journey was deleted: 'kia' has child journeys ('kia-backend', 'kia-desktop'). " +
    "Move or delete them first.";

  refuses(w, w.run("journey", "delete", "kia"), line, before);
  refuses(w, w.run("journey", "delete", "kia", "--confirm", "0".repeat(64)), line, before);
});

test("an unknown journey is refused", () => {
  const w = world();
  seed(w);
  const before = state(w);

  refuses(
    w,
    w.run("journey", "delete", "nowhere"),
    "Error: no journey was deleted: there is no journey 'nowhere'. " +
      "Run `mirror journeys` to list this home's.",
    before,
  );
});

test("a command that is not `delete <slug> [--confirm DIGEST]` is a usage error, and runs nothing", () => {
  const w = world();
  seed(w);
  const before = state(w);
  const usage = "usage: journey delete <slug> [--confirm DIGEST] [--mirror-home PATH]\n";

  for (const [args, error] of [
    [[], "the following arguments are required: slug"],
    // No flag skips the preview: a deletion nobody saw is the one thing this command must not do.
    [["billing", "--yes"], "unrecognized arguments: --yes"],
    [["billing", "--force"], "unrecognized arguments: --force"],
    [["billing", "keeper"], "unrecognized arguments: keeper"],
    [["billing", "--confirm"], "argument --confirm: expected one argument"],
  ] as const) {
    const result = w.bare("journey", "delete", ...args);
    assert.equal(result.stderr, `${usage}journey delete: error: ${error}\n`, args.join(" "));
    assert.equal(result.status, 2);
    assert.equal(result.stdout, "");
  }
  assert.deepEqual(state(w), before);
  assert.ok(journeys(w).includes("billing"));
});

test("`journey status delete` still reads a journey whose slug is `delete`", () => {
  const w = world();
  add(w, "delete");

  const status = w.run("journey", "status", "delete");

  assert.equal(status.status, 0, status.stderr);
  assert.match(status.stdout, /^=== journey: delete ===\n/u);
  assert.ok(journeys(w).includes("delete"));
});
