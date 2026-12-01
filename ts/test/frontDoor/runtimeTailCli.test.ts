// CV22.DS7.TS3 plateau 5 — `welcome` and the read-only `runtime` subcommands
// through the REAL front door, gated off by default.
//
// The unit goldens grade the renders; this grades the wiring: argument
// handling, exit codes, the gate, and the boundary that keeps DS10's updater
// on Python. Every invocation runs the actual CLI entry point in a child
// process, so the routing table, dispatch, and the front-door log are all in
// the path a user's command takes.

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { bootstrapDatabase } from "#db/bootstrap.ts";
import { openDatabaseForBootstrap } from "#db/database.ts";
import { assertNamesNoInterpreter } from "#helpers/noInterpreter.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { packageVersion } from "#runtime/version.ts";
import { compareSemver } from "#util/semver.ts";
import { stageMirrorPackage } from "../support/mirrorTree.ts";

const CLI = fileURLToPath(new URL("../../src/frontDoor/cli.ts", import.meta.url));
const REPO_ROOT = fileURLToPath(new URL("../../..", import.meta.url));

const GIT_ENV = {
  GIT_AUTHOR_NAME: "Mirror Fixture",
  GIT_AUTHOR_EMAIL: "fixture@example.invalid",
  GIT_COMMITTER_NAME: "Mirror Fixture",
  GIT_COMMITTER_EMAIL: "fixture@example.invalid",
  GIT_AUTHOR_DATE: "2026-09-01T12:00:00+00:00",
  GIT_COMMITTER_DATE: "2026-09-01T12:00:00+00:00",
  GIT_TERMINAL_PROMPT: "0",
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_SYSTEM: "/dev/null",
};

interface Fixture {
  root: string;
  home: string;
  repo: string;
  cleanup: () => void;
}

function fixture(): Fixture {
  const root = tempDir("runtime-tail-cli-");
  const home = join(root, "mirror-home");
  mkdirSync(home, { recursive: true });
  bootstrapDatabase(join(home, "memory.db")).close();

  const repo = join(root, "repo");
  mkdirSync(repo, { recursive: true });
  const git = (...args: string[]): void => {
    execFileSync("git", args, { cwd: repo, env: { ...process.env, ...GIT_ENV }, encoding: "utf8" });
  };
  git("init", "--initial-branch=stable");
  writeFileSync(join(repo, "pyproject.toml"), '[project]\nname = "mirror"\nversion = "9.9.9"\n');
  stageMirrorPackage(repo, { version: "9.9.9" });
  mkdirSync(join(repo, "docs", "releases"), { recursive: true });
  writeFileSync(
    join(repo, "docs", "releases", "v9.9.9.md"),
    "# v9.9.9 — Fixture release\n\n## Highlights\n\n- One thing\n",
  );
  git("add", ".");
  git("commit", "-m", "fixture");

  return { root, home, repo, cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

interface RunResult {
  status: number;
  stdout: string;
  stderr: string;
}

/**
 * `cwd` defaults to the fixture repository, which pins git inspection and the
 * package version. Until CV22.DS10.TS5, tests that exercised the Python
 * fallback had to pass the real repo root instead, because the interpreter
 * needed the project it lived in; the fallback is gone, and the parameter
 * stays for the tests that want this checkout on purpose.
 */
function runCli(
  f: Fixture,
  args: readonly string[],
  env: NodeJS.ProcessEnv = {},
  cwd: string = f.repo,
): RunResult {
  const result = spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    encoding: "utf8",
    env: {
      PATH: process.env.PATH,
      HOME: f.root,
      NODE_OPTIONS: "--no-warnings",
      MIRROR_HOME: f.home,
      MIRROR_USER: "mirror-home",
      // Keep the corpus off this machine and off the network.
      MEMORY_ENV: "",
      MIRROR_WELCOME_REMOTE_UPDATE_CHECK: "off",
      ...env,
    },
  });
  return {
    status: result.status ?? -1,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

function logLines(f: Fixture): string[] {
  const path = join(f.home, "front-door.log");
  if (!existsSync(path)) return [];
  return readFileSync(path, "utf8").split("\n").filter(Boolean);
}

test("a leftover tail gate is inert: welcome and the runtime reads still answer from TS (D3)", () => {
  // These were the revert controls (`=0` handed the tail back to Python). The
  // revert left with the Python engine at CV22.DS10.TS5; a value left in a
  // shell now changes nothing, and nothing is spawned.
  const f = fixture();
  try {
    const welcome = runCli(f, ["welcome", "--mirror-home", f.home], { MIRROR_TS_WELCOME: "0" });
    assert.equal(welcome.status, 0, welcome.stderr);
    assert.match(welcome.stdout, /◇ Mirror · mirror-home/);

    const version = runCli(f, ["runtime", "version"], { MIRROR_TS_RUNTIME_READS: "0" });
    assert.match(version.stdout, /^Mirror runtime version\n/);

    const lines = logLines(f);
    assert.ok(
      lines.some((line) => line.includes("\twelcome\tts\t")),
      lines.join("\n"),
    );
    assert.ok(
      lines.some((line) => line.includes("\truntime\tts\t")),
      lines.join("\n"),
    );
    assert.ok(!lines.some((line) => line.includes("\tpython\t")), lines.join("\n"));
  } finally {
    f.cleanup();
  }
});

test("welcome answers from TS by default, card and status line alike", () => {
  const f = fixture();
  try {
    const env = {};

    const card = runCli(f, ["welcome", "--mirror-home", f.home], env);
    assert.equal(card.status, 0, card.stderr);
    assert.match(card.stdout, /^◇ Mirror · mirror-home\n/);
    // The running tree's version (US3), and the channel this install follows,
    // as `runtime channel` reports it (CR135). It used to be the cwd's marker:
    // this fixture repository has none, so the card said `stable` while this
    // checkout could follow `main`.
    const channel = /^Update channel: (\w+)$/m.exec(runCli(f, ["runtime", "channel"]).stdout)?.[1];
    assert.ok(channel, "runtime channel named no channel");
    assert.match(
      card.stdout,
      new RegExp(
        `Version ${(packageVersion(REPO_ROOT) ?? "").replaceAll(".", "\\.")} · channel ${channel}\\n`,
      ),
    );
    assert.match(
      card.stdout,
      /0 journeys · 0 personas · 0 memories · 0 conversations · since today/,
    );
    assert.match(card.stdout, /→ Where shall we begin\?\n$/);

    const line = runCli(f, ["welcome", "--status-line", "--mirror-home", f.home], env);
    assert.equal(line.status, 0, line.stderr);
    assert.equal(line.stdout, "◇ mirror-home · ◌ Mirror Mode · ✓\n");

    assert.ok(
      logLines(f).some((entry) => entry.includes("\twelcome\tts\t")),
      "expected the front-door log to record welcome on ts",
    );
  } finally {
    f.cleanup();
  }
});

test("the card and the status line are the same from any directory (CR135)", () => {
  // The install is this checkout, wherever the person stands. Three
  // directories: one outside any repository, someone else's project whose
  // `origin/stable` is one commit ahead, tagged, and fetched, and the
  // checkout itself. The remote check stays off, so nothing reaches the
  // network; the local "commits behind" line and the channel line used to
  // come from the cwd, and are graded here through the real route.
  const f = fixture();
  try {
    const outside = join(f.root, "outside");
    mkdirSync(outside);
    const remote = join(f.root, "unrelated-remote.git");
    const unrelated = join(f.root, "unrelated");
    mkdirSync(unrelated);
    const git = (cwd: string, ...args: string[]): void => {
      execFileSync("git", args, { cwd, env: { ...process.env, ...GIT_ENV }, encoding: "utf8" });
    };
    git(f.root, "init", "-q", "--bare", remote);
    git(unrelated, "init", "-q", "--initial-branch=stable");
    writeFileSync(join(unrelated, "A"), "a\n");
    git(unrelated, "add", ".");
    git(unrelated, "commit", "-q", "-m", "A");
    git(unrelated, "remote", "add", "origin", remote);
    git(unrelated, "push", "-q", "origin", "stable");
    writeFileSync(join(unrelated, "B"), "b\n");
    git(unrelated, "add", ".");
    git(unrelated, "commit", "-q", "-m", "B");
    git(unrelated, "tag", "v9.9.9");
    git(unrelated, "push", "-q", "origin", "stable", "v9.9.9");
    git(unrelated, "reset", "-q", "--hard", "HEAD~1");
    git(unrelated, "fetch", "-q", "origin");

    const from = (cwd: string): { card: string; line: string } => ({
      card: runCli(f, ["welcome", "--mirror-home", f.home], {}, cwd).stdout,
      line: runCli(f, ["welcome", "--status-line", "--mirror-home", f.home], {}, cwd).stdout,
    });
    const home = from(REPO_ROOT);
    assert.match(home.card, /^◇ Mirror · mirror-home\n/);
    for (const cwd of [outside, unrelated]) {
      const there = from(cwd);
      assert.equal(there.card, home.card, `the card changed in ${cwd}`);
      assert.equal(there.line, home.line, `the status line changed in ${cwd}`);
      assert.doesNotMatch(there.card, /v9\.9\.9/);
    }
  } finally {
    f.cleanup();
  }
});

test("MIRROR_WELCOME=off silences the card on both engines", () => {
  const f = fixture();
  try {
    // Both engines honour the kill switch, which is why it is asserted on
    // both: a gate that silences one core and not the other would make the
    // flip itself user-visible.
    for (const env of [{}, { MIRROR_TS_WELCOME: "0" }]) {
      const result = runCli(
        f,
        ["welcome", "--mirror-home", f.home],
        { ...env, MIRROR_WELCOME: "off" },
        REPO_ROOT,
      );
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stdout, "", `expected silence with ${JSON.stringify(env)}`);
    }
  } finally {
    f.cleanup();
  }
});

test("runtime version and release-notes answer from TS with exit 0", () => {
  const f = fixture();
  try {
    const env = {};

    // The version is the RUNNING tree's (this checkout's), not the fixture
    // repository's at the cwd (US3): from /tmp an installed package would
    // otherwise say `unknown`. Since CR138 the repository rows are too: the
    // install is this checkout, and the fixture repository the CLI runs from
    // is never inspected. Until then this test pinned the fixture's `Git
    // branch: stable` here, the defect itself.
    const version = runCli(f, ["runtime", "version"], env);
    assert.equal(version.status, 0, version.stderr);
    const shipped = packageVersion(REPO_ROOT) ?? "";
    assert.match(
      version.stdout,
      new RegExp(`^Mirror runtime version\\n\\nVersion: ${shipped.replaceAll(".", "\\.")}\\n`),
    );
    assert.doesNotMatch(version.stdout, /Version: 9\.9\.9/);
    assert.match(version.stdout, new RegExp(`^Repository: ${realpathSync(REPO_ROOT)}$`, "m"));
    assert.ok(!version.stdout.includes(f.repo), "the fixture repository at the cwd was inspected");
    // The channel row is what `runtime channel` says for this checkout, which
    // differs by machine (a developer's marker, CI's default), so it is
    // compared, not pinned.
    const channelLine = (text: string): string | undefined =>
      /^Update channel: \S+$/m.exec(text)?.[0];
    const channel = runCli(f, ["runtime", "channel"], env);
    assert.equal(channelLine(version.stdout), channelLine(channel.stdout), channel.stdout);

    // The notes come from the tree that holds the running front door -- this
    // checkout -- not from the cwd's fixture repository (US3 D8: the notes
    // ship in the package, and a skill's cwd is the user's project).
    const latest = runCli(f, ["runtime", "release-notes"], env);
    assert.equal(latest.status, 0, latest.stderr);
    assert.doesNotMatch(latest.stdout, /Fixture release/);
    // The newest stable note. A release-train preview (X.Y.Z-next.N) has a note the
    // reader does not list, so a preview checkout answers with the stable before it;
    // a stable checkout's newest note is its own.
    const newest = readdirSync(join(REPO_ROOT, "docs", "releases"))
      .filter((name) => /^v\d+\.\d+\.\d+\.md$/.test(name))
      .map((name) => name.slice(0, -3))
      .sort(compareSemver)
      .at(-1) as string;
    if (/^\d+\.\d+\.\d+$/.test(shipped)) assert.equal(newest, `v${shipped}`);
    assert.match(latest.stdout, new RegExp(`Release: ${newest.replaceAll(".", "\\.")} `));
    // An explicit version and the `latest` default resolve to the same note.
    assert.equal(runCli(f, ["runtime", "release-notes", newest], env).stdout, latest.stdout);
    assert.equal(runCli(f, ["runtime", "release-notes", "latest"], env).stdout, latest.stdout);
    // A version with no note is "not found", not a crash.
    const missing = runCli(f, ["runtime", "release-notes", "v0.0.1"], env);
    assert.equal(missing.status, 0);
    assert.match(missing.stdout, /Release notes: not found/);
  } finally {
    f.cleanup();
  }
});

test("runtime status and diagnose carry the oracle's exit codes", () => {
  const f = fixture();
  try {
    const env = {};

    // The database is bootstrapped, but since CR138 the repository graded is
    // the install's own -- this checkout, which runs the CLI -- not the
    // fixture repo it runs from, and this checkout's tree is the developer's
    // or CI's. The fixture home is also a fresh temp dir whose permissions are
    // the process umask's. So `status` may legitimately be either verdict, and
    // what must hold is that the exit code AGREES with the rendered verdict.
    // Where the repository rows come from is pinned in-process, in
    // runtimeInstallReads.test.ts.
    const status = runCli(f, ["runtime", "status", "--mirror-home", f.home], env);
    assert.match(status.stdout, /^Mirror runtime status\n/);
    const ready = /\nStatus: ready\n$/.test(status.stdout);
    assert.equal(status.status, ready ? 0 : 1, status.stdout);

    const diagnose = runCli(f, ["runtime", "diagnose", "--mirror-home", f.home], env);
    assert.match(diagnose.stdout, /^Mirror runtime drift diagnosis\n/);
    const noFindings = /\nFindings: 0\n/.test(diagnose.stdout);
    assert.equal(diagnose.status, noFindings ? 0 : 1, diagnose.stdout);

    // The reason this story exists: the TS-authored migration is KNOWN here,
    // so the false alarm Python raises on every TS-migrated install is gone.
    assert.doesNotMatch(diagnose.stdout, /core_migration_unknown/);
    assert.doesNotMatch(status.stdout, /017_journey_parent_column/);
  } finally {
    f.cleanup();
  }
});

test("the updater answers from TS", () => {
  // Was "the DS10 updater stays on Python" until CV22.DS10.US2 plateau 3
  // ported it. `--check` is still the cheapest updater path and needs no
  // network, so it is still what this grades. (Its revert control,
  // `MIRROR_TS_RUNTIME_UPDATE=0`, left with the Python engine at CV22.DS10.TS5.)
  const f = fixture();
  try {
    const answered = runCli(f, ["runtime", "update", "--check"], {});
    assert.match(answered.stdout, /^Mirror runtime update check$/m);
    assertNamesNoInterpreter(answered.stdout);
    assert.ok(
      logLines(f).some((line) => line.includes("\truntime\tts\t")),
      "expected the front-door log to record runtime update on ts",
    );
  } finally {
    f.cleanup();
  }
});

test("an unknown runtime subcommand is answered by TS: usage, exit 2, no Python", () => {
  // CV22.DS10.US2 plateau 1. The oracle answers these through argparse, which
  // names `__main__.py` -- a Python artifact that cannot survive TS5. TS owns
  // the answer now, in argparse's SHAPE but in the product's vocabulary. The
  // deviation is deliberate and recorded in the plan's \u00a7A.
  const f = fixture();
  try {
    for (const sub of ["pull", "stable", "publish"]) {
      const result = runCli(f, ["runtime", sub], {});
      assert.equal(result.status, 2, `${sub}: ${result.stderr}`);
      assert.match(result.stderr, /invalid choice: '\w+'/, sub);
      assert.match(result.stderr, /^usage: runtime /m, sub);
      // The choice list must name what this build really answers.
      assert.match(result.stderr, /status/, sub);
      assert.equal(result.stdout, "", sub);
      // Answered before dispatch by the front door's usage answer (D2): the
      // oracle was not spawned, and the log records the route that answered.
      assert.ok(
        logLines(f).some((line) => line.includes("\truntime\tusage\t")),
        `${sub}: expected the front-door log to record runtime on usage`,
      );
    }

    // Bare `runtime` carries argparse's OTHER message, and the same exit.
    const bare = runCli(f, ["runtime"], {});
    assert.equal(bare.status, 2, bare.stderr);
    assert.match(bare.stderr, /the following arguments are required: command/);
  } finally {
    f.cleanup();
  }
});

test("no runtime render tells a user to run Python", () => {
  // CV22.DS10.US2 \u00a7F. `update --check` printed the Python invocation of
  // `runtime update` as its recommendation on BOTH engines -- the TypeScript
  // core instructing the user back into the interpreter this migration was
  // deleting. Graded against every shape the retired-surface guard forbids.
  const f = fixture();
  try {
    // `release-notes` is graded on a version with no note: the renderer's own
    // words. Since US3 the notes come from this tree, and the shipped ones are
    // history -- the retired-surface guard treats `docs/releases/` the same
    // way, and a 0.31.x note legitimately records the invocation it retired.
    for (const argv of [
      ["runtime", "version"],
      ["runtime", "release-notes", "v0.0.1"],
      ["runtime", "status", "--mirror-home", f.home],
      ["welcome", "--mirror-home", f.home],
    ]) {
      const result = runCli(f, argv, { MIRROR_TS_RUNTIME_READS: "1" });
      assertNamesNoInterpreter(result.stdout, argv.join(" "));
    }
  } finally {
    f.cleanup();
  }
});

test("the status line reaches the database read-only: no bootstrap, no migration", () => {
  const f = fixture();
  try {
    const dbPath = join(f.home, "memory.db");
    const before = readFileSync(dbPath);
    const result = runCli(f, ["welcome", "--status-line", "--mirror-home", f.home], {});
    assert.equal(result.status, 0, result.stderr);
    // Byte-identical: a diagnostic that migrates the database it reads would
    // report a state it created, and the per-turn path must never write.
    assert.deepEqual(readFileSync(dbPath), before);
  } finally {
    f.cleanup();
  }
});

test("an unbootstrapped home still renders, with zeroes", () => {
  const f = fixture();
  try {
    const empty = join(f.root, "empty-home");
    mkdirSync(empty, { recursive: true });
    const card = runCli(f, ["welcome", "--mirror-home", empty], {});
    assert.equal(card.status, 0, card.stderr);
    assert.match(card.stdout, /0 journeys · 0 personas · 0 memories · 0 conversations/);
    // The card must not have created a database as a side effect.
    assert.equal(existsSync(join(empty, "memory.db")), false);

    const line = runCli(f, ["welcome", "--status-line", "--mirror-home", empty], {});
    assert.equal(line.stdout, "◇ empty-home · ✓\n");
  } finally {
    f.cleanup();
  }
});

test("REPO_ROOT stays out of the fixture: the CLI under test is this checkout", () => {
  // Guards the harness itself -- a mistyped path here would silently test
  // nothing, since spawnSync reports a non-zero status either way.
  assert.ok(existsSync(CLI), `front door entry not found at ${CLI}`);
  assert.ok(existsSync(join(REPO_ROOT, "package.json")));
});

test("release-notes tells a positional from an option value", () => {
  const f = fixture();
  try {
    const env = {};
    const latest = runCli(f, ["runtime", "release-notes"], env).stdout;

    // `--ref pending` names a REF; the positional is still absent, so this is
    // the `latest` lookup, not the pending bundle. Walking the argument list
    // is the only way to tell the two apart.
    const refNamedPending = runCli(f, ["runtime", "release-notes", "--ref", "pending"], env);
    assert.equal(refNamedPending.stdout, latest);
    assert.doesNotMatch(refNamedPending.stdout, /Current version:/);

    // The bare positional IS the bundle, and it renders the bundle header.
    // Its exit is not asserted: since CR134 the bundle reads THIS checkout's
    // channel ref, which a developer machine has and CI's shallow clone does
    // not, so it is `none` (0) here and `unknown` (1) there. Its sources are
    // pinned in-process, in pendingReleaseNotes.test.ts.
    const bundle = runCli(f, ["runtime", "release-notes", "pending", "--no-fetch"], env);
    assert.ok(bundle.status === 0 || bundle.status === 1, bundle.stderr);
    assert.match(bundle.stdout, /^Mirror runtime release notes\n/);
    assert.match(
      bundle.stdout,
      new RegExp(`Current version: v${(packageVersion(REPO_ROOT) ?? "").replaceAll(".", "\\.")}`),
    );

    // `--from` takes a value too, and its value is not the positional.
    const fromOnly = runCli(f, ["runtime", "release-notes", "--from", "v0.1.0"], env);
    assert.equal(fromOnly.stdout, latest);
  } finally {
    f.cleanup();
  }
});

test("runtime backup creates, verifies, and exits on the VERIFICATION", () => {
  // CV22.DS10.US2 plateau 2. `runtime backup` is not the `backup` command:
  // it is the updater's safety stage, so the exit code follows the
  // verification rather than the creation. An archive that was written but
  // does not open is a failure here -- that is the point of the stage.
  const f = fixture();
  try {
    const created = runCli(f, ["runtime", "backup", "--mirror-home", f.home], {});
    assert.equal(created.status, 0, created.stderr);
    assert.match(created.stdout, /^Mirror runtime backup\n\n/);
    assert.match(created.stdout, /^Verification result: valid$/m);
    assert.match(created.stdout, /^Manual recovery route:$/m);
    assertNamesNoInterpreter(created.stdout);

    const archive = /^Backup: (.+)$/m.exec(created.stdout)?.[1];
    assert.ok(archive, "the render must name the archive it created");
    const verified = runCli(f, ["runtime", "backup", "--verify", archive], {});
    assert.equal(verified.status, 0, verified.stderr);
    assert.match(verified.stdout, /^Mirror runtime backup verification\n\n/);
    assert.match(verified.stdout, /^Verification result: valid$/m);

    // The archive it just wrote holds a WAL-mode database, which is the shape
    // that made `mode=ro` alone insufficient. This is the end-to-end pin.
    assert.match(verified.stdout, /^Entries: memory\.db$/m);
  } finally {
    f.cleanup();
  }
});

test("runtime backup refuses a missing database and an unreadable archive", () => {
  const f = fixture();
  try {
    const empty = join(f.root, "no-db-home");
    mkdirSync(empty, { recursive: true });
    const missing = runCli(f, ["runtime", "backup", "--mirror-home", empty], {});
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /^Database not found: /m);
    assert.equal(missing.stdout, "");

    const garbage = join(f.root, "not-a-zip.zip");
    writeFileSync(garbage, "nope\n");
    const bad = runCli(f, ["runtime", "backup", "--verify", garbage], {});
    assert.equal(bad.status, 1);
    assert.match(bad.stdout, /Verification note: backup file is not a readable zip/);
    assert.match(bad.stdout, /^Verification result: invalid$/m);
  } finally {
    f.cleanup();
  }
});

// --- CV22.DS10.TS5, debt D-025: a declined migration must FAIL --------------

test("runtime migrate exits non-zero when the engine declines, and zero when it does not", () => {
  // The exit code is the whole fix. `update.ts` fails its migrate stage on a
  // non-zero code and nothing else, so this is what turns "the engine refused
  // work it could not safely do" from `[✓] migrate: nothing pending` into a
  // failed stage that stops the update and tells the operator to restore.
  const f = fixture();
  try {
    const healthy = runCli(f, ["runtime", "migrate"]);
    assert.equal(healthy.status, 0, healthy.stderr);
    assert.match(healthy.stdout, /^Migrate result: nothing pending$/m);

    // Make the database look newer than this core: the structural decline.
    const db = openDatabaseForBootstrap(join(f.home, "memory.db"));
    try {
      db.prepare("INSERT INTO _migrations (id, applied_at) VALUES (?, ?)").run(
        "999_from_the_future",
        "2026-01-01T00:00:00Z",
      );
    } finally {
      db.close();
    }

    const declined = runCli(f, ["runtime", "migrate"]);

    assert.equal(declined.status, 1, "a declined migration is not a success");
    assert.match(declined.stdout, /^Migrate result: declined$/m);
    assert.match(declined.stdout, /^Declined: .*999_from_the_future/m);
    assert.doesNotMatch(declined.stdout, /nothing pending/);
  } finally {
    f.cleanup();
  }
});

test("CR104: runtime diagnose reports each journey or persona key from before the grammar", () => {
  // The unit tests grade identityKeyFindings; this grades that diagnose calls it.
  // Deleting that call once left every test green (CR104's handoff review).
  const f = fixture();
  try {
    const clean = runCli(f, ["runtime", "diagnose", "--mirror-home", f.home]);
    assert.doesNotMatch(clean.stdout, /identity_key_outside_grammar/u);

    const db = openDatabaseForBootstrap(join(f.home, "memory.db"));
    try {
      const plant = db.prepare(
        "INSERT INTO identity (id, layer, key, content, version, created_at, updated_at) " +
          "VALUES (?, ?, ?, '# Planted', '1.0.0', 't', 't')",
      );
      plant.run("planted-journey", "journey", "x;touch PWNED");
      plant.run("planted-persona", "persona", "Mixed_Case");
      plant.run("fitting-journey", "journey", "mirror-ts-core");
    } finally {
      db.close();
    }

    const reported = runCli(f, ["runtime", "diagnose", "--mirror-home", f.home]);
    assert.equal(reported.status, 1, reported.stderr);
    assert.match(
      reported.stdout,
      /^\[attention\] identity_key_outside_grammar: 'x;touch PWNED'\nSubject: journey\n/mu,
    );
    assert.match(
      reported.stdout,
      /^\[attention\] identity_key_outside_grammar: 'Mixed_Case'\nSubject: persona\n/mu,
    );
    assert.equal(reported.stdout.match(/identity_key_outside_grammar/gu)?.length, 2);
  } finally {
    f.cleanup();
  }
});

test("runtime diagnose reports a binding and a descriptor left by a journey that is gone", () => {
  // The unit tests grade orphanedJourneyReferenceFindings; this grades that diagnose calls it.
  const f = fixture();
  try {
    const clean = runCli(f, ["runtime", "diagnose", "--mirror-home", f.home]);
    assert.doesNotMatch(clean.stdout, /orphaned_journey_reference/u);

    const db = openDatabaseForBootstrap(join(f.home, "memory.db"));
    try {
      db.prepare(
        "INSERT INTO _ext_bindings (extension_id, capability_id, target_kind, target_id, created_at) " +
          "VALUES ('mailbox', 'inbox', 'journey', 'gone', 't')",
      ).run();
      db.prepare(
        "INSERT INTO identity_descriptors (layer, key, descriptor, generated_at) " +
          "VALUES ('journey', 'gone', 'x', 't')",
      ).run();
    } finally {
      db.close();
    }

    const reported = runCli(f, ["runtime", "diagnose", "--mirror-home", f.home]);
    assert.equal(reported.status, 1, reported.stderr);
    assert.match(
      reported.stdout,
      /^\[attention\] orphaned_journey_reference: 'mailbox\/inbox' is bound to journey 'gone'\nSubject: extension binding\n/mu,
    );
    assert.match(
      reported.stdout,
      /^\[attention\] orphaned_journey_reference: generated for journey 'gone'\nSubject: routing descriptor\n/mu,
    );
    assert.equal(reported.stdout.match(/orphaned_journey_reference/gu)?.length, 2);
  } finally {
    f.cleanup();
  }
});
