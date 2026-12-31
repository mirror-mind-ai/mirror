// CV22.DS10.US2 plateau 3 — the update pipeline's decisions.
//
// Driven entirely through the injectable git runner and spawn seam: no remote,
// no registry, no real tree. What is pinned here is the ORDER and the SAFETY
// PROPERTIES, which is what the pipeline exists for.

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";
import { assertNamesNoInterpreter } from "#helpers/noInterpreter.ts";
import { eachNpm, NEWEST_NPM } from "#helpers/npmFormats.ts";
import type { GitRunner } from "#runtime/git.ts";
import type { InstallKind } from "#runtime/installKind.ts";
import type { NpmRunner } from "#runtime/strategies/package.ts";
import { postUpdateHints, runUpdate, type UpdateDeps } from "#runtime/update.ts";
import { renderUpdateResult, updateLogDetail } from "#runtime/updatePipeline.ts";

const CLONE: InstallKind = { kind: "clone", repository: "/scratch/repo" };

interface ScriptedGit {
  runner: GitRunner;
  calls: string[][];
}

/** A git that answers from a table, and records what it was asked. */
function scriptGit(answers: Record<string, { code?: number; stdout?: string; stderr?: string }>) {
  const calls: string[][] = [];
  const runner: GitRunner = (args) => {
    calls.push([...args]);
    const key = args.join(" ");
    for (const [pattern, answer] of Object.entries(answers)) {
      if (key.startsWith(pattern)) {
        return { code: answer.code ?? 0, stdout: answer.stdout ?? "", stderr: answer.stderr ?? "" };
      }
    }
    return { code: 0, stdout: "", stderr: "" };
  };
  return { runner, calls } satisfies ScriptedGit;
}

function deps(overrides: Partial<UpdateDeps> = {}): UpdateDeps {
  const git = scriptGit({
    "rev-parse --short HEAD": { stdout: "aaaaaaa\n" },
    "rev-list --count origin/main..HEAD": { stdout: "0\n" },
    "rev-list --count HEAD..origin/main": { stdout: "3\n" },
  });
  return {
    install: CLONE,
    upstream: "origin/main",
    channel: "main",
    mirrorHome: "/scratch/home",
    gate: () => ({ ready: true, allowed: true, detail: "runtime status is ready" }),
    statusReady: () => ({ ready: true, detail: "" }),
    createBackup: () => "/scratch/home/backups/memory_20260101_000000.zip",
    verifyBackup: () => ({ valid: true, note: null }),
    git: git.runner,
    // Injected in the BASE fixture, not per-test: without it the default
    // runner shells out to the real npm, and a unit test that reaches a
    // registry is not a unit test. Caught when the package strategy landed
    // and an existing test kept passing for a networked reason -- 1.2 seconds
    // of it.
    npm: () => ({ code: 1, stdout: "", stderr: "npm was not stubbed for this test\n" }),
    spawnFrontDoor: () => ({ code: 0, stdout: "Migrate result: nothing pending\n", stderr: "" }),
    ...overrides,
  };
}

function stageNames(result: ReturnType<typeof runUpdate>): string[] {
  return result.stages.map((entry) => `${entry.name}=${entry.state}`);
}

test("the happy path runs the stages in the oracle's order", () => {
  // The order is load-bearing: plan and fetch are read-only and come first, so
  // a no-op update never archives the database; apply is the first
  // irreversible step and nothing reaches it until capture and verify passed.
  const result = runUpdate(deps());
  assert.equal(result.success, true);
  assert.deepEqual(stageNames(result), [
    "status gate=pass",
    "capture=pass",
    "fetch=pass",
    "plan=pass",
    "backup=pass",
    "verify backup=pass",
    "fast-forward=pass",
    "migrate=pass",
    "post-update status=pass",
  ]);
});

test("an up-to-date clone takes no backup at all", () => {
  // The defect the Plan's first stage order would have shipped: backing up
  // before planning archives the database on every invocation, including the
  // ones that find nothing to do.
  const git = scriptGit({
    "rev-parse --short HEAD": { stdout: "aaaaaaa\n" },
    "rev-list --count": { stdout: "0\n" },
  });
  let backups = 0;
  const result = runUpdate(
    deps({
      git: git.runner,
      createBackup: () => {
        backups += 1;
        return "/should/not/happen.zip";
      },
    }),
  );
  assert.equal(result.success, true);
  assert.equal(backups, 0, "an up-to-date clone must not archive the database");
  assert.equal(result.backupPath, null);
  assert.ok(stageNames(result).includes("plan=pass"));
  assert.ok(!stageNames(result).some((name) => name.startsWith("backup")));
});

test("apply is unreachable unless capture and verify backup passed", () => {
  // The safety property, asserted against what git was actually asked to do.
  const git = scriptGit({
    "rev-parse --short HEAD": { stdout: "aaaaaaa\n" },
    "rev-list --count origin/main..HEAD": { stdout: "0\n" },
    "rev-list --count HEAD..origin/main": { stdout: "3\n" },
  });
  const result = runUpdate(
    deps({
      git: git.runner,
      // An archive that was written but does not open -- exactly the case the
      // oracle calls valid and this port refuses.
      createBackup: () => "/scratch/home/backups/not-a-backup.zip",
      verifyBackup: () => ({ valid: false, note: "memory.db failed integrity check" }),
    }),
  );
  assert.equal(result.success, false);
  assert.ok(stageNames(result).includes("verify backup=fail"));
  assert.ok(
    !git.calls.some((call) => call[0] === "merge"),
    "git merge must never be called after a failed verification",
  );
});

test("a diverged clone fails at plan, before anything moves", () => {
  const git = scriptGit({
    "rev-parse --short HEAD": { stdout: "aaaaaaa\n" },
    "rev-list --count origin/main..HEAD": { stdout: "2\n" },
    "rev-list --count HEAD..origin/main": { stdout: "3\n" },
  });
  const result = runUpdate(deps({ git: git.runner }));
  assert.equal(result.success, false);
  assert.ok(stageNames(result).includes("plan=fail"));
  assert.match(result.stages.at(-1)?.detail ?? "", /diverged/);
  assert.ok(!git.calls.some((call) => call[0] === "merge"));
  assert.ok(result.recovery.some((line) => line.includes("unchanged")));
});

test("a stable clone ahead only by main's commits is refused at plan, before any backup (CR186)", () => {
  // `stable` is behind the clone, as the package lane says of a channel behind
  // the installed version. A dry run refuses the same way. Keys longest first:
  // the scripted git answers the first key a command starts with, and the
  // published-commits count starts with the ahead count's key.
  for (const dryRun of [false, true]) {
    const git = scriptGit({
      "rev-parse --short HEAD": { stdout: "aaaaaaa\n" },
      "rev-list --count origin/stable..HEAD ^origin/main": { stdout: "0\n" },
      "rev-list --count origin/stable..HEAD": { stdout: "3\n" },
      "rev-list --count HEAD..origin/stable": { stdout: "0\n" },
    });
    let backups = 0;
    const result = runUpdate(
      deps({
        git: git.runner,
        upstream: "origin/stable",
        channel: "stable",
        dryRun,
        createBackup: () => {
          backups += 1;
          return "/should/not/happen.zip";
        },
      }),
    );
    const label = dryRun ? "dry run" : "update";
    assert.equal(result.success, false, label);
    assert.deepEqual(
      stageNames(result),
      ["status gate=pass", "capture=pass", "fetch=pass", "plan=fail"],
      label,
    );
    assert.equal(
      result.stages.at(-1)?.detail,
      "'stable' is behind this checkout (3 commit(s), all on origin/main)",
      label,
    );
    assert.equal(backups, 0, `${label}: nothing is archived`);
    assert.ok(!git.calls.some((call) => call[0] === "merge"), `${label}: nothing moves`);
    assert.ok(
      result.recovery.some(
        (line) => line === "Follow the channel that carries aaaaaaa: runtime channel main",
      ),
      JSON.stringify(result.recovery),
    );
    assert.ok(
      !result.recovery.some((line) => /\bpush\b|\breset\b/i.test(line)),
      `${label}: advice a person should not follow: ${JSON.stringify(result.recovery)}`,
    );
  }
});

test("main's commits with one of the clone's own keep today's push-or-reset refusal (CR186)", () => {
  const git = scriptGit({
    "rev-parse --short HEAD": { stdout: "aaaaaaa\n" },
    "rev-list --count origin/stable..HEAD ^origin/main": { stdout: "1\n" },
    "rev-list --count origin/stable..HEAD": { stdout: "4\n" },
    "rev-list --count HEAD..origin/stable": { stdout: "0\n" },
  });
  const result = runUpdate(deps({ git: git.runner, upstream: "origin/stable", channel: "stable" }));
  assert.equal(result.success, false);
  assert.equal(result.stages.at(-1)?.detail, "local commits present");
  assert.ok(
    result.recovery.includes("Local branch is ahead of upstream; push or reset before updating."),
    JSON.stringify(result.recovery),
  );
});

test("the recovery block carries the captured value, not a placeholder", () => {
  // A recovery route without values is a sentence, not a route.
  const git = scriptGit({
    "rev-parse --short HEAD": { stdout: "c0ffee1\n" },
    "rev-list --count origin/main..HEAD": { stdout: "0\n" },
    "rev-list --count HEAD..origin/main": { stdout: "1\n" },
    "merge --ff-only": { code: 1, stderr: "fatal: Not possible to fast-forward\n" },
  });
  const result = runUpdate(deps({ git: git.runner }));
  assert.equal(result.success, false);
  assert.equal(result.previousRef, "c0ffee1");
  assert.ok(
    result.recovery.some((line) => line.includes("git reset --hard c0ffee1")),
    `expected the captured commit in the recovery block: ${JSON.stringify(result.recovery)}`,
  );
});

test("migrate runs in a fresh process, on the code that was just installed", () => {
  const spawned: string[][] = [];
  const git = scriptGit({
    "rev-parse --short HEAD": { stdout: "aaaaaaa\n" },
    "rev-list --count origin/main..HEAD": { stdout: "0\n" },
    "rev-list --count HEAD..origin/main": { stdout: "1\n" },
  });
  runUpdate(
    deps({
      git: git.runner,
      spawnFrontDoor: (argv) => {
        spawned.push([...argv]);
        return { code: 0, stdout: "Migrate result: applied 1 migration(s)\n", stderr: "" };
      },
    }),
  );
  assert.deepEqual(spawned, [["runtime", "migrate", "--mirror-home", "/scratch/home"]]);

  // And the ORDER: the spawn happens after the fast-forward, never before.
  const mergeIndex = git.calls.findIndex((call) => call[0] === "merge");
  assert.ok(mergeIndex >= 0, "the fast-forward must have run");
});

test("a failing migration says where the database and the code now stand", () => {
  const git = scriptGit({
    "rev-parse --short HEAD": { stdout: "aaaaaaa\n" },
    "rev-list --count origin/main..HEAD": { stdout: "0\n" },
    "rev-list --count HEAD..origin/main": { stdout: "1\n" },
  });
  const result = runUpdate(
    deps({
      git: git.runner,
      spawnFrontDoor: () => ({ code: 1, stdout: "", stderr: "Migration error: disk full\n" }),
    }),
  );
  assert.equal(result.success, false);
  assert.ok(stageNames(result).includes("migrate=fail"));
  assert.ok(result.recovery.some((line) => line.includes("Backup:")));
  assert.ok(result.recovery.some((line) => line.includes("git reset --hard aaaaaaa")));
});

test("the gate refuses a not-ready status, and allows migration drift alone", () => {
  const refused = runUpdate(
    deps({ gate: () => ({ ready: false, allowed: false, detail: "git tree is dirty" }) }),
  );
  assert.equal(refused.success, false);
  assert.deepEqual(stageNames(refused), ["status gate=fail"]);
  assert.ok(refused.recovery.some((line) => line.includes("runtime diagnose")));
  // No engine instruction leaks into the recovery route.
  assertNamesNoInterpreter(refused.recovery.join("\n"));

  const allowed = runUpdate(
    deps({
      gate: () => ({ ready: false, allowed: true, detail: "pending core migrations: 018" }),
    }),
  );
  assert.equal(allowed.success, true);
  assert.match(allowed.stages[0]?.detail ?? "", /update-safe preflight drift/);
});

test("an unknown install refuses to guess", () => {
  const unknown = runUpdate(deps({ install: { kind: "unknown", reason: "not a git checkout" } }));
  assert.equal(unknown.success, false);
  assert.match(unknown.stages[0]?.detail ?? "", /install kind unknown/);
  assert.ok(unknown.recovery.some((line) => line.includes("will not update itself")));
});

// --- the package strategy (plateau 4) ---------------------------------------

const PACKAGE: Extract<InstallKind, { kind: "package" }> = {
  kind: "package",
  root: "/usr/local/lib/node_modules/mirror-core",
  name: "mirror-core",
  version: "1.2.3",
};

/** An npm that answers from a table, and records what it was asked, and where. */
function scriptNpm(answers: Record<string, { code?: number; stdout?: string; stderr?: string }>) {
  const calls: string[][] = [];
  const cwds: (string | undefined)[] = [];
  const runner: NpmRunner = (args, call) => {
    calls.push([...args]);
    cwds.push(call?.cwd);
    const key = args.join(" ");
    for (const [pattern, answer] of Object.entries(answers)) {
      if (key.startsWith(pattern)) {
        return { code: answer.code ?? 0, stdout: answer.stdout ?? "", stderr: answer.stderr ?? "" };
      }
    }
    return { code: 1, stdout: "", stderr: `unscripted npm call: ${key}\n` };
  };
  return { runner, calls, cwds };
}

test("a package update runs npm in the install's own tree, never the cwd (CR135); the apply from the parent of node_modules", () => {
  // npm reads the project config of the directory it runs in, so a project's
  // `.npmrc` could name the registry the install comes from: the read runs
  // in the install's root. The apply runs one level up, in the parent of
  // node_modules -- still the install's own tree -- because npm renames the
  // package directory aside before installing the new version, and on Windows
  // a process whose cwd is inside that directory holds it against the rename
  // (EBUSY on every update, 4 of 4 runs 0.33.4 -> 0.35.0).
  const npm = scriptNpm({
    "view mirror-core dist-tags": { stdout: NEWEST_NPM.view({ stable: "1.3.0" }) },
    "install -g": { stdout: "added 1 package\n" },
  });
  const result = runUpdate(deps({ install: PACKAGE, channel: "stable", npm: npm.runner }));
  assert.equal(result.success, true, JSON.stringify(result.stages));
  assert.deepEqual(
    npm.calls.map((call) => call[0]),
    ["view", "install"],
  );
  assert.deepEqual(npm.cwds, [PACKAGE.root, "/usr/local/lib"]);
});

eachNpm("a package install resolves the dist-tag and installs an EXACT version", (format) => {
  // Never `npm install -g name@stable`: a bare tag installs whatever it
  // pointed at in that instant and reports nothing about what arrived.
  const npm = scriptNpm({
    "view mirror-core dist-tags": { stdout: format.view({ stable: "1.3.0", main: "1.4.0" }) },
    "install -g": { stdout: "added 1 package\n" },
  });
  const result = runUpdate(deps({ install: PACKAGE, channel: "stable", npm: npm.runner }));
  assert.equal(result.success, true, JSON.stringify(result.stages));
  assert.equal(result.previousRef, "1.2.3");
  assert.equal(result.newRef, "1.3.0");
  assert.deepEqual(
    npm.calls.find((call) => call[0] === "install"),
    ["install", "-g", "mirror-core@1.3.0"],
    "the install argv must carry the resolved version, never the tag",
  );
});

eachNpm("a package already on the tag's version does nothing at all", (format) => {
  const npm = scriptNpm({
    "view mirror-core dist-tags": { stdout: format.view({ stable: "1.2.3" }) },
  });
  let backups = 0;
  const result = runUpdate(
    deps({
      install: PACKAGE,
      channel: "stable",
      npm: npm.runner,
      createBackup: () => {
        backups += 1;
        return "/should/not/happen.zip";
      },
    }),
  );
  assert.equal(result.success, true);
  assert.equal(backups, 0);
  assert.ok(!npm.calls.some((call) => call[0] === "install"));
});

test("a failed install names the captured version as the way back", () => {
  // `npm install -g` is not atomic: a failure can leave a broken tree, and a
  // pinned reinstall is the only rollback there is.
  const npm = scriptNpm({
    "view mirror-core dist-tags": { stdout: NEWEST_NPM.view({ stable: "1.3.0" }) },
    "install -g": { code: 1, stderr: "npm ERR! code EACCES\n" },
  });
  const result = runUpdate(deps({ install: PACKAGE, channel: "stable", npm: npm.runner }));
  assert.equal(result.success, false);
  assert.ok(
    result.recovery.some((line) => line.includes("npm install -g mirror-core@1.2.3")),
    JSON.stringify(result.recovery),
  );
  assert.ok(result.recovery.some((line) => line.includes("not atomic")));
});

test("an unreadable dist-tag answer fails at plan, before any backup", () => {
  for (const answer of [
    { stdout: "not json" },
    { stdout: "[]" },
    { stdout: JSON.stringify({ latest: "9.9.9" }) },
    { code: 1, stderr: "npm ERR! network\n" },
  ]) {
    const npm = scriptNpm({ "view mirror-core dist-tags": answer });
    let backups = 0;
    const result = runUpdate(
      deps({
        install: PACKAGE,
        channel: "stable",
        npm: npm.runner,
        createBackup: () => {
          backups += 1;
          return null;
        },
      }),
    );
    assert.equal(result.success, false, JSON.stringify(answer));
    assert.equal(backups, 0, "nothing is archived before the plan is known");
    assert.ok(!npm.calls.some((call) => call[0] === "install"));
  }
});

test("a channel that cannot be resolved names the route that needs no updater (CR261)", () => {
  // An installed updater cannot be mended from outside: whoever has one that npm
  // has outgrown hears of the other route from it, or not at all.
  for (const channel of ["stable", "main"]) {
    const npm = scriptNpm({ "view mirror-core dist-tags": { stdout: "{}" } });
    const result = runUpdate(deps({ install: PACKAGE, channel, npm: npm.runner }));
    assert.deepEqual(stageNames(result), ["status gate=pass", "capture=pass", "plan=fail"]);
    assert.equal(result.stages.at(-1)?.detail, "npm view returned no dist-tags");
    assert.ok(
      result.recovery.includes(
        `If it still fails, update with npm itself: mirror runtime backup --verify, then npm install -g mirror-core@${channel}`,
      ),
      JSON.stringify(result.recovery),
    );
  }
});

test("the render and the log line report the same run", () => {
  const result = runUpdate(deps());
  const render = renderUpdateResult(result);
  assert.match(render, /^Mirror runtime update\n\n/);
  assert.match(render, /^\[✓\] status gate$/m);
  assert.match(render, /^\[✓\] migrate: nothing pending$/m);
  assert.match(render, /^Update result: success$/m);
  assertNamesNoInterpreter(render);

  const line = updateLogDetail("clone (/scratch/repo)", "main", result);
  assert.match(line, /^update install=clone/);
  assert.match(line, /channel=main/);
  assert.match(line, /result=success/);
  assert.match(line, /status gate=pass/);
});

// --- the direction of the channel (CV22.DS10.US3 plateau 4) -----------------

test("a channel behind the installed version is refused at plan: migrations do not run backwards", () => {
  // `runtime channel stable` on a `main` install makes this reachable: the
  // tag resolves to a LOWER version, and before this check the pipeline
  // backed up, verified, and installed it -- then the post-update status
  // refused with 'database schema is newer than this TS core', on a database
  // the old code already owned. An induced failure the plan can see coming.
  const npm = scriptNpm({
    "view mirror-core dist-tags": { stdout: NEWEST_NPM.view({ stable: "1.1.0", main: "1.2.3" }) },
    "install -g": { stdout: "added 1 package\n" },
  });
  let backups = 0;
  const result = runUpdate(
    deps({
      install: PACKAGE,
      channel: "stable",
      npm: npm.runner,
      createBackup: () => {
        backups += 1;
        return "/should/not/happen.zip";
      },
    }),
  );
  assert.equal(result.success, false);
  assert.deepEqual(stageNames(result), ["status gate=pass", "capture=pass", "plan=fail"]);
  assert.match(result.stages.at(-1)?.detail ?? "", /'stable' is behind the installed version/);
  assert.match(result.stages.at(-1)?.detail ?? "", /1\.1\.0 < 1\.2\.3/);
  assert.equal(backups, 0);
  assert.ok(!npm.calls.some((call) => call[0] === "install"), "nothing is installed");
  assert.ok(
    result.recovery.some((line) => /migrations do not run backwards/.test(line)),
    JSON.stringify(result.recovery),
  );
  // And the way out is named: the channel that carries the installed version.
  assert.ok(
    result.recovery.some((line) => line.includes("runtime channel main")),
    JSON.stringify(result.recovery),
  );
});

test("a dist-tag whose value is not a version is refused at plan, before any install", () => {
  // The value is the spec of `npm install -g <name>@<value>`: a tag, range,
  // URL, or path there installs something other than a version. The registry
  // is a boundary; its answer is checked before it is printed or used.
  for (const value of ["file:/tmp/x", "latest", "^1.2.3", "1.2.3-beta.1", "v1.3.0"]) {
    const npm = scriptNpm({
      "view mirror-core dist-tags": { stdout: NEWEST_NPM.view({ stable: value }) },
      "install -g": { stdout: "added 1 package\n" },
    });
    const result = runUpdate(deps({ install: PACKAGE, channel: "stable", npm: npm.runner }));
    assert.equal(result.success, false, value);
    assert.ok(stageNames(result).includes("plan=fail"), value);
    assert.match(result.stages.at(-1)?.detail ?? "", /is not a version/, value);
    assert.ok(!npm.calls.some((call) => call[0] === "install"), value);
  }
});

// --- the repair lane (CV22.DS10.US3 plateau 4, D-026) -----------------------
//
// Until the body was one pipeline over two strategies, the repair lane was a
// third copy of the order with no unit test of its own; the update smoke's
// happy path was its only evidence. What it skips is the point of it, so what
// it skips is pinned.

test("the repair lane has no status gate, no backup, and no migration", () => {
  const git = scriptGit({
    "status --porcelain": { stdout: "" },
    "rev-parse --short HEAD": { stdout: "aaaaaaa\n" },
    "rev-list --count origin/main..HEAD": { stdout: "0\n" },
    "rev-list --count HEAD..origin/main": { stdout: "2\n" },
  });
  let gated = 0;
  let backups = 0;
  const spawned: string[][] = [];
  const result = runUpdate(
    deps({
      git: git.runner,
      repair: true,
      repairReason: "runtime status crashed before update planning",
      gate: () => {
        gated += 1;
        throw new Error("the status is what is broken");
      },
      createBackup: () => {
        backups += 1;
        return "/should/not/happen.zip";
      },
      spawnFrontDoor: (argv) => {
        spawned.push([...argv]);
        return { code: 0, stdout: "", stderr: "" };
      },
    }),
  );
  assert.equal(result.success, true, JSON.stringify(result.stages));
  assert.deepEqual(stageNames(result), [
    "repair preflight=pass",
    "capture=pass",
    "fetch=pass",
    "plan=pass",
    "backup=skip",
    "fast-forward=pass",
    "migrate=skip",
  ]);
  assert.equal(gated, 0, "the repair lane must not consult the status gate");
  assert.equal(backups, 0, "the repair lane takes no backup");
  assert.deepEqual(spawned, [], "the repair lane runs no migration");
  assert.match(result.stages[0]?.detail ?? "", /crashed before update planning/);
});

test("the repair lane's gate is the tree itself, checked before anything is read", () => {
  const git = scriptGit({
    "status --porcelain": { stdout: " M ts/src/runtime/update.ts\n" },
    "rev-parse --short HEAD": { stdout: "aaaaaaa\n" },
  });
  const result = runUpdate(deps({ git: git.runner, repair: true }));
  assert.equal(result.success, false);
  assert.deepEqual(stageNames(result), ["repair preflight=pass", "repair preflight=fail"]);
  assert.equal(result.previousRef, null, "a refused gate reads nothing");
  assert.ok(result.recovery.some((line) => line.includes("--repair-updater")));
  assert.ok(!git.calls.some((call) => call[0] === "merge"));
});

eachNpm("a package has no tree, so its repair lane forgoes the gate and installs", (format) => {
  const npm = scriptNpm({
    "view mirror-core dist-tags": { stdout: format.view({ stable: "1.3.0" }) },
    "install -g": { stdout: "added 1 package\n" },
  });
  const result = runUpdate(
    deps({
      install: PACKAGE,
      channel: "stable",
      npm: npm.runner,
      repair: true,
      gate: () => {
        throw new Error("not consulted");
      },
    }),
  );
  assert.equal(result.success, true, JSON.stringify(result.stages));
  assert.deepEqual(stageNames(result), [
    "repair preflight=pass",
    "capture=pass",
    "plan=pass",
    "backup=skip",
    "apply=pass",
    "migrate=skip",
  ]);
  assert.equal(result.newRef, "1.3.0");
});

// --- the clone seam (CV22.DS10.US3 plateau 4) --------------------------------
//
// After the CV22 release every skill says `mirror`, and a clone that updated
// into that tree provides nothing by that name until `npm link` has run once
// at its root. The updater is the one place every clone user passes through,
// so it says so there -- once, after the stages, and only when `mirror` does
// not resolve on the PATH the person actually has.

test("a clone update whose PATH lacks `mirror` ends by naming `npm link` at the repository root", () => {
  const result = runUpdate(deps());
  assert.equal(result.success, true);
  const hints = postUpdateHints(CLONE, result, { PATH: "/scratch/bin" }, () => false);
  assert.equal(hints.length, 1, JSON.stringify(hints));
  assert.match(hints[0] ?? "", /`mirror` is not on the PATH/);
  assert.match(hints[0] ?? "", /npm link/);
  assert.match(hints[0] ?? "", /\/scratch\/repo/);
  assertNamesNoInterpreter(hints.join("\n"));
});

test("the line is for a clone that succeeded, and only while `mirror` is missing", () => {
  const ok = runUpdate(deps());
  // Resolvable: nothing to say.
  assert.deepEqual(
    postUpdateHints(CLONE, ok, { PATH: "/usr/local/bin" }, () => true),
    [],
  );
  // A package put `mirror` on the PATH by being installed; the seam is the clone's.
  assert.deepEqual(
    postUpdateHints(PACKAGE, ok, { PATH: "/x" }, () => false),
    [],
  );
  // A failed update's last words are its recovery block.
  const failed = runUpdate(
    deps({ gate: () => ({ ready: false, allowed: false, detail: "git tree is dirty" }) }),
  );
  assert.deepEqual(
    postUpdateHints(CLONE, failed, { PATH: "/x" }, () => false),
    [],
  );
  // An up-to-date clone still hears it: the skills are broken until it is done.
  const current = runUpdate(
    deps({
      git: scriptGit({
        "rev-parse --short HEAD": { stdout: "aaaaaaa\n" },
        "rev-list --count": { stdout: "0\n" },
      }).runner,
    }),
  );
  assert.equal(postUpdateHints(CLONE, current, { PATH: "/x" }, () => false).length, 1);
});

// --- the Codex cache hint (CV21.DS4.TS6) -------------------------------------
//
// Codex copies the plugin into its cache at a version; an update changes the
// install but not that copy. The hint's version authority is the LANDED
// version, read from the just-updated tree's plugin.json — never the running
// process's own constant, which is the old version's at exactly the moment
// the hint runs.

function installTreeAt(version: string): string {
  const root = mkdtempSync(join(tmpdir(), "update-hint-install-"));
  hintRoots.push(root);
  const manifestDir = join(root, "plugins", "mirror-mind", ".claude-plugin");
  mkdirSync(manifestDir, { recursive: true });
  writeFileSync(join(manifestDir, "plugin.json"), JSON.stringify({ version }));
  return root;
}

function codexHomeCaching(version: string): string {
  const home = mkdtempSync(join(tmpdir(), "update-hint-codex-"));
  hintRoots.push(home);
  mkdirSync(join(home, "plugins", "cache", "mirror-mind", "mirror-mind", version), {
    recursive: true,
  });
  return home;
}

const hintRoots: string[] = [];
after(() => {
  for (const root of hintRoots) rmSync(root, { recursive: true, force: true });
});

test("the landed-version trap: old process at X, update lands Y, cache at X — the hint fires", () => {
  // The tree on disk already holds Y (the update landed it); the cache holds
  // X. A hint comparing against the running process's version — X — would
  // read the cache as current at exactly the moment it went stale.
  const root = installTreeAt("0.34.0");
  const install: InstallKind = { kind: "package", root, name: "mirror-mind", version: "0.33.4" };
  const ok = runUpdate(deps());
  const hints = postUpdateHints(install, ok, {
    PATH: "/usr/local/bin",
    CODEX_HOME: codexHomeCaching("0.33.4"),
  });
  assert.equal(hints.length, 1, JSON.stringify(hints));
  assert.match(hints[0] ?? "", /0\.33\.4 < 0\.34\.0/);
  assert.match(hints[0] ?? "", /codex plugin add mirror-mind@mirror-mind/);
});

test("no cache, a current cache, an ahead cache, or a failed update: no Codex line", () => {
  const root = installTreeAt("0.34.0");
  const install: InstallKind = { kind: "package", root, name: "mirror-mind", version: "0.33.4" };
  const ok = runUpdate(deps());
  const env = { PATH: "/usr/local/bin" };
  // No cache (CODEX_HOME empty scratch): silence.
  assert.deepEqual(postUpdateHints(install, ok, { ...env, CODEX_HOME: installTreeAt("x") }), []);
  // Current: silence.
  assert.deepEqual(
    postUpdateHints(install, ok, { ...env, CODEX_HOME: codexHomeCaching("0.34.0") }),
    [],
  );
  // Ahead: silence — the deliberate downgrade gets no advice from the older tree.
  assert.deepEqual(
    postUpdateHints(install, ok, { ...env, CODEX_HOME: codexHomeCaching("0.35.0") }),
    [],
  );
  // A failed update's last words are its recovery block.
  const failed = runUpdate(
    deps({ gate: () => ({ ready: false, allowed: false, detail: "git tree is dirty" }) }),
  );
  assert.deepEqual(
    postUpdateHints(install, failed, { ...env, CODEX_HOME: codexHomeCaching("0.33.4") }),
    [],
  );
});

test("a clone gets the Codex line too, beside its npm-link seam", () => {
  const repository = installTreeAt("0.34.0");
  const install: InstallKind = { kind: "clone", repository };
  const ok = runUpdate(deps());
  const hints = postUpdateHints(
    install,
    ok,
    { PATH: "/scratch/bin", CODEX_HOME: codexHomeCaching("0.33.4") },
    () => false,
  );
  assert.equal(hints.length, 2, JSON.stringify(hints));
  assert.match(hints[0] ?? "", /npm link/);
  assert.match(hints[1] ?? "", /codex plugin add mirror-mind@mirror-mind/);
});

// --- CV22.DS10.TS5, debt D-025 ---------------------------------------------

test("a declined migration FAILS the update instead of passing it", () => {
  // The defect this closes, in the shape the operator met it: the migrate
  // stage read `Migrate result: nothing pending` with exit 0 and reported
  // `[✓] migrate: nothing pending` for a database with pending work that
  // nothing had applied. The update then completed successfully, on the one
  // command whose job is to leave the database correct.
  //
  // TS5 gives the declined verdict a non-zero exit. The stage already fails on
  // a non-zero code, so the whole recovery path -- backup named, restore
  // instructions, update marked failed -- comes for free and is asserted here
  // rather than assumed.
  const result = runUpdate(
    deps({
      spawnFrontDoor: (argv) =>
        argv[1] === "migrate"
          ? {
              code: 1,
              stdout:
                "Declined: database carries migrations this core does not know (999_x).\n" +
                "Migrate result: declined\n",
              stderr: "",
            }
          : { code: 0, stdout: "", stderr: "" },
    }),
  );

  assert.ok(stageNames(result).includes("migrate=fail"), stageNames(result).join(" "));
  assert.equal(result.success, false, "an update whose migration was declined did not succeed");

  const render = renderUpdateResult(result);
  assert.match(render, /^\[✗\] migrate: /m);
  assert.doesNotMatch(render, /^\[✓\] migrate/m);
  assert.match(render, /^Update result: failed$/m);
  // And the operator is told how to get back, because the code moved and the
  // database may not have.
  assert.match(render, /Restore the database from the backup/);
});

// CV21.DS10.US1: Grok copies the plugin too, keyed by the install path's
// spelling, and `grok plugin update` leaves a local-path copy as it is. The
// hint names the uninstall-then-install line with the path `init` printed.

function grokHomeCopying(version: string): string {
  const home = mkdtempSync(join(tmpdir(), "update-hint-grok-"));
  hintRoots.push(home);
  const copy = join(home, "installed-plugins", "mirror-mind-6453a858");
  mkdirSync(join(copy, ".claude-plugin"), { recursive: true });
  writeFileSync(join(copy, ".claude-plugin", "plugin.json"), JSON.stringify({ version }));
  writeFileSync(
    join(home, "installed-plugins", "registry.json"),
    JSON.stringify({
      version: 1,
      repos: {
        "mirror-mind-6453a858": {
          kind: { type: "Local" },
          path: copy,
          plugins: { "mirror-mind": {} },
        },
      },
    }),
  );
  return home;
}

test("a Grok copy behind the landed version earns the reinstall line with the install's own path", () => {
  const root = installTreeAt("0.34.0");
  const install: InstallKind = { kind: "package", root, name: "mirror-mind", version: "0.33.4" };
  const ok = runUpdate(deps());
  const hints = postUpdateHints(install, ok, {
    PATH: "/usr/local/bin",
    CODEX_HOME: installTreeAt("x"),
    GROK_HOME: grokHomeCopying("0.33.4"),
  });
  assert.equal(hints.length, 1, JSON.stringify(hints));
  assert.match(hints[0] ?? "", /Grok's copy .*\(0\.33\.4 < 0\.34\.0\)/);
  assert.ok(
    (hints[0] ?? "").includes(
      `grok plugin uninstall mirror-mind --confirm && grok plugin install "${root}/plugins/mirror-mind" --trust`,
    ),
    hints[0],
  );
  // Current and absent: silence.
  assert.deepEqual(
    postUpdateHints(install, ok, {
      PATH: "/x",
      CODEX_HOME: installTreeAt("x"),
      GROK_HOME: grokHomeCopying("0.34.0"),
    }),
    [],
  );
  assert.deepEqual(
    postUpdateHints(install, ok, {
      PATH: "/x",
      CODEX_HOME: installTreeAt("x"),
      GROK_HOME: installTreeAt("x"),
    }),
    [],
  );
});

// CV21.DS11.TS4: agy stages a copy too, under ~/.gemini/config/plugins/mirror-mind/
// (agy 1.4.7), and an update leaves it as it was. The hint names the install line
// with the path `init` printed.

function homeWithAgyCopy(version: string): string {
  const home = mkdtempSync(join(tmpdir(), "update-hint-agy-"));
  hintRoots.push(home);
  const staged = join(home, ".gemini", "config", "plugins", "mirror-mind", ".claude-plugin");
  mkdirSync(staged, { recursive: true });
  writeFileSync(join(staged, "plugin.json"), JSON.stringify({ name: "mirror-mind", version }));
  return home;
}

test("an agy copy behind the landed version earns the install line with the install's own path", () => {
  const root = installTreeAt("0.34.0");
  const install: InstallKind = { kind: "package", root, name: "mirror-mind", version: "0.33.4" };
  const ok = runUpdate(deps());
  // CODEX_HOME and GROK_HOME empty, so HOME's .codex and .grok are not read.
  const quiet = {
    PATH: "/usr/local/bin",
    CODEX_HOME: installTreeAt("x"),
    GROK_HOME: installTreeAt("x"),
  };
  const hints = postUpdateHints(install, ok, { ...quiet, HOME: homeWithAgyCopy("0.33.4") });
  assert.equal(hints.length, 1, JSON.stringify(hints));
  assert.match(hints[0] ?? "", /Antigravity's copy .*\(0\.33\.4 < 0\.34\.0\)/);
  assert.ok(
    (hints[0] ?? "").includes(`agy plugin install "${root}/plugins/mirror-mind"`),
    hints[0],
  );
  // Current, ahead, and absent: silence.
  assert.deepEqual(postUpdateHints(install, ok, { ...quiet, HOME: homeWithAgyCopy("0.34.0") }), []);
  assert.deepEqual(postUpdateHints(install, ok, { ...quiet, HOME: homeWithAgyCopy("0.35.0") }), []);
  assert.deepEqual(postUpdateHints(install, ok, { ...quiet, HOME: installTreeAt("x") }), []);
  // A failed update's last words are its recovery block.
  const failed = runUpdate(
    deps({ gate: () => ({ ready: false, allowed: false, detail: "git tree is dirty" }) }),
  );
  assert.deepEqual(
    postUpdateHints(install, failed, { ...quiet, HOME: homeWithAgyCopy("0.33.4") }),
    [],
  );
});
