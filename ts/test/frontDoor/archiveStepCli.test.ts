// The dated archive, through the front door itself (CR233): a command that
// writes makes it first when one is due, a turn's command and one that takes
// the pre-write copy alike. A read makes none, and neither does a preview, a
// dry run, or a host's call.
//
// No test sleeps: each sets the archive's modification time.

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { readZipEntry } from "#backup/zipReader.ts";
import { bootstrapDatabase } from "#db/bootstrap.ts";
import { type FrontDoorResult, spawnFrontDoor } from "#helpers/frontDoor.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { addJourney } from "#journey/journeyCalls.ts";

const HOUR = 60 * 60 * 1000;
const CLI = fileURLToPath(new URL("../../src/frontDoor/cli.ts", import.meta.url));

/** A bootstrapped home that has never been written through the front door. */
function scratchHome(): string {
  const home = tempDir("mirror-archive-cli-");
  bootstrapDatabase(join(home, "memory.db")).close();
  return home;
}

function environment(home: string): Record<string, string> {
  return {
    MEMORY_ENV: "production",
    MIRROR_HOME: home,
    MIRROR_USER: "",
    DB_PATH: "",
    XDG_CONFIG_HOME: join(home, "xdg"),
    OPENROUTER_API_KEY: "",
  };
}

function mirror(home: string, args: string[]): FrontDoorResult {
  return spawnFrontDoor(args, environment(home));
}

/** The front door, started and not waited for, so two can run at the same moment. */
function started(home: string, args: string[]): Promise<{ status: number | null; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [CLI, ...args], {
      env: { ...process.env, NODE_OPTIONS: "--no-warnings", ...environment(home) },
      stdio: ["ignore", "ignore", "pipe"],
    });
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });
    child.on("exit", (status) => resolve({ status, stderr }));
  });
}

function archives(home: string): string[] {
  const backups = join(home, "backups");
  return existsSync(backups)
    ? readdirSync(backups)
        .filter((name) => /^memory_\d{8}_\d{6}\.zip$/.test(name))
        .sort()
    : [];
}

/** Set every archive's modification time `hours` back. */
function age(home: string, hours: number): void {
  const at = new Date(Date.now() - hours * HOUR);
  for (const name of archives(home)) utimesSync(join(home, "backups", name), at, at);
}

/** The `archive` lines of the home's front-door log, as `[command, detail]`. */
function archiveLines(home: string): [string, string][] {
  const log = join(home, "front-door.log");
  if (!existsSync(log)) return [];
  return readFileSync(log, "utf8")
    .split("\n")
    .map((line) => line.split("\t"))
    .filter((parts) => (parts[5] ?? "").startsWith("archive"))
    .map((parts) => [parts[2] as string, parts[5] as string]);
}

/** How many `ego/probe` identity rows the archive's database holds. */
function probeRowsIn(home: string, archive: string): number {
  const member = readZipEntry(readFileSync(join(home, "backups", archive)), "memory.db");
  assert.ok(member, "the archive holds memory.db");
  const restored = join(tempDir("mirror-archive-cli-restore-"), "memory.db");
  writeFileSync(restored, member);
  const db = new DatabaseSync(restored, { readOnly: true });
  try {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM identity WHERE layer = 'ego' AND key = 'probe'")
      .get();
    return Number(row?.n);
  } finally {
    db.close();
  }
}

test("a read makes no archive", () => {
  const home = scratchHome();

  assert.equal(mirror(home, ["journeys"]).status, 0);

  assert.deepEqual(archives(home), []);
  assert.deepEqual(archiveLines(home), []);
});

test("a command that writes makes the archive first, and says so in the log", () => {
  const home = scratchHome();

  const set = mirror(home, ["identity", "set", "ego", "probe", "--content", "# One"]);

  assert.equal(set.status, 0, set.stderr);
  const [archive, ...others] = archives(home);
  assert.ok(archive, "the first write of a home with no archive makes one");
  assert.deepEqual(others, []);
  // First: the archive is the home as it was before this command wrote.
  assert.equal(probeRowsIn(home, archive), 0);
  const [[command, detail], ...more] = archiveLines(home) as [[string, string]];
  assert.equal(command, "identity");
  assert.match(detail, new RegExp(`^archive made=${archive} seconds=\\d+(\\.\\d)?$`));
  assert.deepEqual(more, []);
  // The copy that command takes is still taken.
  assert.ok(existsSync(join(home, "backups", "frontdoor-pre-write-backup.db")));
});

test("at 19 hours a write makes none, and at 21 hours it makes another", () => {
  const home = scratchHome();
  mirror(home, ["identity", "set", "ego", "probe", "--content", "# One"]);

  age(home, 19);
  assert.equal(mirror(home, ["identity", "set", "ego", "probe", "--content", "# Two"]).status, 0);
  assert.equal(archives(home).length, 1);

  age(home, 21);
  assert.equal(mirror(home, ["identity", "set", "ego", "probe", "--content", "# Three"]).status, 0);
  const made = archives(home);
  // Two, unless both were named in the same second: then the later replaced the earlier.
  assert.ok(made.length === 2 || made.length === 1);
  assert.equal(archiveLines(home).length, 2);
  // The second archive was made before `# Three` was written, and after `# One`.
  assert.equal(probeRowsIn(home, made.at(-1) as string), 1);
});

test("a turn's command makes the archive too", () => {
  const home = scratchHome();
  const payload = JSON.stringify({ session_id: "archive-step", prompt: "an ordinary prompt" });

  const logged = mirror(home, ["conversation-logger", "user-prompt", "--payload", payload]);

  assert.equal(logged.status, 0, logged.stderr);
  assert.equal(archives(home).length, 1);
  assert.equal(archiveLines(home)[0]?.[0], "conversation-logger");
});

/** How many conversations the home holds, and how many of them are closed. */
function conversations(home: string): { all: number; closed: number } {
  const db = new DatabaseSync(join(home, "memory.db"), { readOnly: true });
  try {
    const row = db
      .prepare("SELECT COUNT(*) AS n, COUNT(ended_at) AS closed FROM conversations")
      .get();
    return { all: Number(row?.n), closed: Number(row?.closed) };
  } finally {
    db.close();
  }
}

// A session's end is the one write a runtime may cut short: Codex runs that
// hook under 1 s and Grok under 1.5 s, and an archive took 3 to 4 s on the
// homes it was measured on. Until CR233's debt review a session's end that was
// the first write after the archive fell due made it, and a hook killed in the
// middle had closed nothing.
for (const [form, end] of [
  [
    "session-end, as the hooks run it",
    (id: string) => [
      "conversation-logger",
      "session-end",
      "--payload",
      JSON.stringify({ session_id: id }),
    ],
  ],
  ["session-end-pi, as Pi runs it", (id: string) => ["conversation-logger", "session-end-pi", id]],
] as const) {
  test(`a session's end makes no archive, though one is due, and the next write makes it: ${form}`, () => {
    const home = scratchHome();
    const prompt = (text: string): FrontDoorResult =>
      mirror(home, [
        "conversation-logger",
        "user-prompt",
        "--payload",
        JSON.stringify({ session_id: "ending", prompt: text }),
      ]);
    assert.equal(prompt("the day's first prompt").status, 0);
    assert.equal(archiveLines(home).length, 1, "the home's first write archived it");
    assert.deepEqual(conversations(home), { all: 1, closed: 0 });
    age(home, 21);

    const ended = mirror(home, end("ending"));

    assert.equal(ended.status, 0, ended.stderr);
    assert.deepEqual(conversations(home), { all: 1, closed: 1 }, "the session is closed");
    assert.equal(archives(home).length, 1, "and its end made no archive");
    assert.equal(archiveLines(home).length, 1);

    // Still due: the next write, a new session's first prompt, makes it.
    assert.equal(prompt("the next day's first prompt").status, 0);
    assert.equal(archiveLines(home).length, 2);
    assert.equal(archiveLines(home)[1]?.[0], "conversation-logger");
  });
}

test("a journey's preview and dry run make none, and its write makes one", () => {
  const home = scratchHome();
  const created = mirror(home, [
    "journey",
    "create",
    "probe-journey",
    "--description",
    "A probe journey for the archive step.",
  ]);
  assert.equal(created.status, 0, created.stderr);
  assert.equal(archives(home).length, 1, "creating a journey is a write");
  age(home, 21);

  assert.equal(mirror(home, ["journey", "delete", "probe-journey"]).status, 0);
  assert.equal(
    mirror(home, ["journey", "rename", "probe-journey", "probe-renamed", "--dry-run"]).status,
    0,
  );
  assert.equal(archiveLines(home).length, 1, "neither wrote, so neither archived");

  const renamed = mirror(home, ["journey", "rename", "probe-journey", "probe-renamed"]);
  assert.equal(renamed.status, 0, renamed.stderr);
  assert.deepEqual(
    archiveLines(home).map(([command]) => command),
    ["journey", "journey"],
  );
});

test("two writers at the same moment both write, and leave whole archives only", async () => {
  const home = scratchHome();

  const [one, two] = await Promise.all([
    started(home, ["identity", "set", "ego", "first", "--content", "# One"]),
    started(home, ["identity", "set", "ego", "second", "--content", "# Two"]),
  ]);

  assert.equal(one.status, 0, one.stderr);
  assert.equal(two.status, 0, two.stderr);
  // Nothing marks one of them as the maker: each may make an archive, and two made in
  // the same second share a name, so the later replaces the earlier whole.
  const made = archives(home);
  assert.ok(made.length === 1 || made.length === 2, `archives: ${made.join(", ")}`);
  for (const archive of made) {
    assert.ok(
      readZipEntry(readFileSync(join(home, "backups", archive)), "memory.db"),
      `${archive} holds a database`,
    );
  }
  assert.deepEqual(
    readdirSync(join(home, "backups")).filter((name) => name.endsWith(".partial")),
    [],
  );
  const db = new DatabaseSync(join(home, "memory.db"), { readOnly: true });
  try {
    const rows = db.prepare("SELECT key FROM identity WHERE layer = 'ego' ORDER BY key").all();
    assert.deepEqual(
      rows.map((row) => row.key),
      ["first", "second"],
    );
  } finally {
    db.close();
  }
});

test("a command refused before it opens anything makes no archive", () => {
  const home = scratchHome();

  // Refused by the journey call itself, after the route has handed it the request.
  const refused = mirror(home, ["journey", "create", "probe-journey", "--description", "Short."]);

  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /no journey was created/);
  assert.deepEqual(archives(home), []);
  assert.deepEqual(archiveLines(home), []);
});

test("a host's call makes no archive", () => {
  const home = scratchHome();

  addJourney(join(home, "memory.db"), {
    slug: "host-journey",
    name: "Host journey",
    description: "Created by a host, not through the front door.",
  });

  assert.deepEqual(archives(home), []);
  assert.deepEqual(archiveLines(home), []);
});
