// The hook layer (CV22.DS10.TS5 plateau 1, decision D4).
//
// Twelve shell scripts across four runtimes used to spawn the interpreter
// between one and five times per event, and reach into the Python core's hook
// and CLI internals, which were never commands. Their replacement is one
// Node entry point, and these are the properties it has to keep.
//
// The cross-engine proof lived elsewhere and could only exist while Python
// did: `scripts/ts5/hook_rowdiff.sh` ran the old hook and the new one against
// two copies of the same database and diffed the rows (10/10 identical, TS5
// test guide). It died with Python at plateau 3; these cases did not.

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { after, describe, test } from "node:test";
import { bootstrapDatabase } from "#db/bootstrap.ts";
import { openDatabaseForBootstrap } from "#db/database.ts";
import { recentArchive } from "#helpers/recentArchive.ts";
import { parseHookPayload } from "#hooks/payload.ts";
import { noteHookFailure } from "#hooks/runtime.ts";
import {
  HOOK_NODE_CANDIDATES,
  hookFailureFindings,
  hookNodeFindings,
  isExecutableFile,
  RETIRED_REVERT_GATES,
  staleRevertGateFindings,
} from "#runtime/diagnose.ts";
import type { RuntimeStatusReport } from "#runtime/status.ts";

const REPO_ROOT = resolve(import.meta.dirname, "..", "..", "..");
const roots: string[] = [];

function tmpHome(): string {
  const root = mkdtempSync(join(tmpdir(), "mirror-hooks-"));
  roots.push(root);
  return root;
}

after(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

describe("payload parsing", () => {
  test("reads prompt and session id", () => {
    const payload = parseHookPayload('{"session_id":"abc","prompt":"hello"}');
    assert.equal(payload.sessionId, "abc");
    assert.equal(payload.prompt, "hello");
  });

  test("malformed JSON is empty, never a throw", () => {
    // Python's `extract_prompt` caught JSONDecodeError and returned "". A hook
    // that throws on an unrecognized payload breaks the user's turn.
    for (const input of ["", "not json", "null", "[]", "{", '{"prompt":123}']) {
      const payload = parseHookPayload(input);
      assert.equal(payload.prompt, "", input);
      assert.equal(payload.sessionId, "", input);
    }
  });

  test("a non-string prompt is not coerced", () => {
    assert.equal(parseHookPayload('{"prompt":{"text":"x"}}').prompt, "");
  });
});

/** A mirror home whose database this core refuses: it carries a migration from a newer core. */
function refusingHome(): string {
  const home = tmpHome();
  bootstrapDatabase(join(home, "memory.db")).close();
  const db = openDatabaseForBootstrap(join(home, "memory.db"));
  try {
    db.prepare("INSERT INTO _migrations (id, applied_at) VALUES (?, ?)").run(
      "999_from_the_future",
      "2026-09-25T00:00:00Z",
    );
  } finally {
    db.close();
  }
  return home;
}

function runHook(hook: string, home: string, payload: Record<string, unknown>): void {
  execFileSync(process.execPath, [join(REPO_ROOT, "ts/src/hooks/main.ts"), hook], {
    encoding: "utf8",
    env: {
      ...process.env,
      // Pinned: CI runs the suite with MEMORY_ENV=test, which names
      // memory_test.db -- a fresh file the core would NOT refuse.
      MEMORY_ENV: "production",
      MIRROR_HOME: home,
      MIRROR_USER: "",
      OPENROUTER_API_KEY: "",
      NODE_OPTIONS: "--no-warnings",
    },
    input: JSON.stringify(payload),
    stdio: ["pipe", "pipe", "pipe"],
    timeout: 30_000,
  });
}

describe("the hooks log", () => {
  // The invariant the security lens asked for at the Plan review: nothing a hook
  // entry logs -- on success or on failure -- contains what the user said or
  // what the model answered. Hook entries run in-process and bypass the CLI,
  // where `frontDoorLog` enforces redaction, so the rule is tested here.
  //
  // Through a REAL failure, not a hand-written reason. The first version of this
  // test called `noteHookFailure` with a reason that never held a prompt and
  // asserted the line did not say "prompt" -- it could not fail, and the Gemini
  // CLI hooks were writing both sides of the conversation into this file
  // whenever the logger exited non-zero (TS5 handoff review, finding P1). That
  // runtime retired (CV21.DS8.US1); the invariant did not, so the same walk
  // runs through the Claude-family hooks every living plugin runtime shares.
  test("a failed turn is recorded without the prompt or the reply", () => {
    const home = refusingHome();
    runHook("claude:user-prompt", home, {
      session_id: "s-p1",
      hook_event_name: "UserPromptSubmit",
      prompt: "SENTINEL-PROMPT about something private",
    });
    runHook("claude:stop", home, {
      session_id: "s-p1",
      hook_event_name: "Stop",
      last_assistant_message: "SENTINEL-RESPONSE with private advice",
    });

    const log = readFileSync(join(home, "hooks.log"), "utf8");
    assert.match(log, /claude:user-prompt: `conversation-logger user-prompt` exited \d+/);
    assert.match(log, /claude:stop: `conversation-logger stop` exited \d+/);
    assert.doesNotMatch(log, /SENTINEL|private|s-p1/);
    assert.doesNotMatch(readFileSync(join(home, "front-door.log"), "utf8"), /SENTINEL/);
  });

  test("only the first line of a multi-line failure is written", () => {
    const home = tmpHome();
    noteHookFailure("claude:user-prompt", "first line\nSECRET SECOND LINE", {
      MIRROR_HOME: home,
      MIRROR_USER: "",
    } as NodeJS.ProcessEnv);

    const line = readFileSync(join(home, "hooks.log"), "utf8");
    assert.match(line, /first line/);
    assert.doesNotMatch(line, /SECRET SECOND LINE/);
  });

  test("an unconfigured home is silent rather than throwing", () => {
    assert.doesNotThrow(() => noteHookFailure("claude:inject", "reason", {} as NodeJS.ProcessEnv));
  });
});

describe("diagnose reports the transition's leftovers", () => {
  test("a stale revert gate is named as inert", () => {
    const findings = staleRevertGateFindings({
      MIRROR_TS_BUILD: "0",
      MIRROR_TS_SEARCH: "0",
    } as NodeJS.ProcessEnv);

    assert.equal(findings.length, 1);
    assert.equal(findings[0]?.code, "stale_revert_gate");
    assert.match(findings[0]?.subject ?? "", /MIRROR_TS_BUILD, MIRROR_TS_SEARCH/);
    assert.match(findings[0]?.detail ?? "", /inert/);
  });

  test("a replay fixture gate is NOT reported: it chooses a fixture, not an engine", () => {
    assert.deepEqual(
      staleRevertGateFindings({ MIRROR_TS_BUILD_LLM_REPLAY: "1" } as NodeJS.ProcessEnv),
      [],
    );
  });

  test("an empty value is not a set gate", () => {
    assert.deepEqual(staleRevertGateFindings({ MIRROR_TS_BUILD: "" } as NodeJS.ProcessEnv), []);
  });

  test("a LIVE control that shares the prefix is not called inert (F8)", () => {
    // The first version matched every non-_REPLAY `MIRROR_TS_*` name, and would
    // have told a user to delete the MCP wallet guards' switch and consult's
    // context input -- both of which still do something.
    assert.deepEqual(
      staleRevertGateFindings({
        MIRROR_TS_MCP_GUARDS: "0",
        MIRROR_TS_CONSULT_CONTEXT: "some context",
      } as NodeJS.ProcessEnv),
      [],
    );
  });

  test("no retired gate is still READ anywhere in the core", () => {
    // The list is a claim that these names choose nothing any more. A name on
    // it that some module still reads would make diagnose call a live control
    // inert. CODE is graded, not prose: a comment recording that a gate left
    // is history, while a declaration or a read is a gate that did not.
    const src = join(import.meta.dirname, "..", "..", "src");
    const readers: string[] = [];
    for (const file of readdirSync(src, { recursive: true, encoding: "utf8" })) {
      if (!file.endsWith(".ts") || file === join("runtime", "diagnose.ts")) continue;
      const text = readFileSync(join(src, file), "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, "");
      for (const gate of RETIRED_REVERT_GATES) {
        if (new RegExp(`${gate}(?![A-Z_])`).test(text)) readers.push(`${file}: ${gate}`);
      }
    }
    assert.deepEqual(readers, []);
  });

  test("unresolvable node is a warning, because every hook would skip silently", () => {
    const findings = hookNodeFindings(
      { PATH: "/nowhere", HOME: "/nohome" } as NodeJS.ProcessEnv,
      () => false,
    );

    assert.equal(findings.length, 1);
    assert.equal(findings[0]?.code, "hook_node_unresolvable");
    assert.match(findings[0]?.recommendation ?? "", /MIRROR_NODE/);
  });

  test("node is looked for with the platform's PATH separator and executable name", () => {
    // Splitting on `:` cut `C:\Program Files\nodejs` into `C` and a path, and
    // `/node` never matched `node.exe`: the finding fired on every Windows
    // install that had Node. Both platforms, on every host: CI runs this file
    // on macOS and Ubuntu only, so the Windows branch is proved here or not at all.
    const probed: string[] = [];
    const windows = hookNodeFindings(
      { PATH: "C:\\Windows;C:\\Program Files\\nodejs", HOME: "C:\\Users\\h" } as NodeJS.ProcessEnv,
      (p) => {
        probed.push(p);
        return p === "C:\\Program Files\\nodejs\\node.exe";
      },
      "win32",
    );
    assert.deepEqual(windows, []);
    assert.ok(probed.includes("C:\\Windows\\node.exe"), probed.join(" "));
    assert.ok(
      !probed.some((p) => p === "C:\\Windows\\node" || p.startsWith("C\\")),
      probed.join(" "),
    );

    probed.length = 0;
    const posixFound = hookNodeFindings(
      { PATH: "/usr/bin:/opt/node/bin", HOME: "/h" } as NodeJS.ProcessEnv,
      (p) => {
        probed.push(p);
        return p === "/opt/node/bin/node";
      },
      "linux",
    );
    assert.deepEqual(posixFound, []);
    assert.deepEqual(
      probed,
      ["/usr/bin/node", "/opt/node/bin/node"],
      "byte-for-byte the old lookup",
    );

    // The host's own platform, as runtime diagnose calls it.
    const dir = process.platform === "win32" ? "C:\\Program Files\\nodejs" : "/opt/node/bin";
    const expected = join(dir, process.platform === "win32" ? "node.exe" : "node");
    assert.deepEqual(
      hookNodeFindings({ PATH: dir, HOME: "/h" } as NodeJS.ProcessEnv, (p) => p === expected),
      [],
    );
  });

  test("a relative MIRROR_NODE is not counted as resolvable, on either platform (CR192)", () => {
    // Every hook refuses it; diagnose counting it would vouch for a value no
    // hook uses. The installer's Windows form is absolute, and counts.
    for (const [platform, value, home] of [
      ["linux", "bin/node", "/h"],
      ["win32", "C:node.exe", "C:\\h"],
    ] as const) {
      const findings = hookNodeFindings(
        { MIRROR_NODE: value, PATH: "", HOME: home } as NodeJS.ProcessEnv,
        (p) => p === value,
        platform,
      );
      assert.equal(findings[0]?.code, "hook_node_unresolvable", `${platform}: ${value}`);
    }
    const installer = "C:\\Program Files\\nodejs\\node.exe";
    assert.deepEqual(
      hookNodeFindings(
        { MIRROR_NODE: installer, PATH: "", HOME: "C:\\h" } as NodeJS.ProcessEnv,
        (p) => p === installer,
        "win32",
      ),
      [],
    );
  });

  test("isExecutableFile: an executable that is not a directory (CR192)", () => {
    // What every reader of MIRROR_NODE accepts. X_OK alone passes a directory.
    const root = tmpHome();
    const executable = join(root, "node");
    const plain = join(root, "plain");
    writeFileSync(executable, "", { mode: 0o755 });
    writeFileSync(plain, "", { mode: 0o644 });
    assert.equal(isExecutableFile(executable), true);
    assert.equal(isExecutableFile(plain), false);
    assert.equal(isExecutableFile(root), false, "a directory");
    assert.equal(isExecutableFile(join(root, "missing")), false);
  });

  test("node on PATH, or MIRROR_NODE set, reports nothing", () => {
    assert.deepEqual(
      hookNodeFindings({ PATH: "/usr/bin", HOME: "/h" } as NodeJS.ProcessEnv, () => true),
      [],
    );
    assert.deepEqual(
      hookNodeFindings(
        { MIRROR_NODE: "/opt/node", PATH: "", HOME: "/h" } as NodeJS.ProcessEnv,
        (p) => p === "/opt/node",
      ),
      [],
    );
  });
});

/** A stand-in for a Node too old to run a hook: it fails as one does, before main.ts starts. */
function brokenNode(): string {
  const path = join(tmpHome(), "node");
  writeFileSync(path, '#!/bin/sh\necho "node: bad option: --env-file-if-exists" >&2\nexit 9\n', {
    mode: 0o755,
  });
  return path;
}

describe("a hook that cannot run is recorded, never silent (N1)", () => {
  // The wrappers promised that an UNRESOLVABLE Node is recorded. A Node that is
  // found and cannot run the hook -- a stale one earlier on a GUI runtime's
  // PATH -- used to fail before main.ts started, with exit 9 on a stderr no
  // runtime shows and nothing in hooks.log: "Mirror stopped remembering" (TS5
  // handoff review, finding N1).
  test("a Node that is found but cannot run the hook: exit 0 and one hooks.log line", () => {
    const home = tmpHome();
    const result = spawnSync("bash", [join(REPO_ROOT, ".claude/hooks/log-user-prompt.sh")], {
      env: { HOME: home, MIRROR_HOME: home, MIRROR_NODE: brokenNode(), PATH: "/usr/bin:/bin" },
      input: "{}",
      encoding: "utf8",
    });

    assert.equal(result.status, 0, "a hook never fails the user's turn");
    const log = readFileSync(join(home, "hooks.log"), "utf8");
    assert.match(log, /claude:user-prompt: node exited 9/);
    assert.match(log, /Node 24 or later/);
  });

  test("an npm shell shim beside node_modules resolves to the package's own bin", () => {
    // On Windows npm writes no symlink: its global `mirror-hook` is a POSIX
    // shell shim with `node_modules/` beside it, and Node ran the shim as
    // JavaScript: `node exited 1` in hooks.log on every hook, no conversation
    // ever logged from Claude Code there. The wrapper runs the bin the shim
    // wraps. Modeled here as a prefix in that shape; the fake Node records
    // the entry it was handed.
    const home = tmpHome();
    const prefix = join(home, "npm");
    const bin = join(prefix, "node_modules", "mirror-mind", "bin");
    mkdirSync(bin, { recursive: true });
    writeFileSync(
      join(prefix, "mirror-hook"),
      '#!/bin/sh\nexec node "$0/../node_modules/mirror-mind/bin/mirror-hook.js" "$@"\n',
      {
        mode: 0o755,
      },
    );
    writeFileSync(join(bin, "mirror-hook.js"), "");
    const fakeNode = join(home, "node");
    writeFileSync(fakeNode, `#!/bin/sh\nprintf '%s\\n' "$1" > "${join(home, "entry")}"\nexit 0\n`, {
      mode: 0o755,
    });

    const result = spawnSync(
      "bash",
      [join(REPO_ROOT, "plugins/mirror-mind/hooks/log-user-prompt.sh")],
      {
        env: {
          HOME: home,
          MIRROR_HOME: home,
          MIRROR_BIN: prefix,
          MIRROR_NODE: fakeNode,
          PATH: "/usr/bin:/bin",
        },
        input: "{}",
        encoding: "utf8",
      },
    );

    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(join(home, "entry"), "utf8").trim(), join(bin, "mirror-hook.js"));
  });

  test("the line lands in the home the core uses, even when MIRROR_USER is only in .env", () => {
    // The first wrappers fell back to ~/.mirror-minds/default -- a home the core
    // never resolves and nobody reads -- whenever the environment lacked
    // MIRROR_HOME, which is every GUI launch of a checkout configured by .env.
    const root = tmpHome();
    const repo = join(root, "checkout");
    const home = join(root, "home");
    mkdirSync(join(repo, ".claude/hooks"), { recursive: true });
    mkdirSync(home);
    copyFileSync(
      join(REPO_ROOT, ".claude/hooks/session-start.sh"),
      join(repo, ".claude/hooks/session-start.sh"),
    );
    writeFileSync(join(repo, ".env"), 'OTHER=1\nMIRROR_USER="someone"\n');

    const result = spawnSync("bash", [join(repo, ".claude/hooks/session-start.sh")], {
      env: { HOME: home, MIRROR_NODE: brokenNode(), PATH: "/usr/bin:/bin" },
      input: "",
      encoding: "utf8",
    });

    assert.equal(result.status, 0);
    assert.match(
      readFileSync(join(home, ".mirror-minds/someone/hooks.log"), "utf8"),
      /claude:session-start: node exited 9/,
    );
    assert.ok(!existsSync(join(home, ".mirror-minds/default")), "no invented home");
  });

  test("the wrappers and diagnose search the same places for Node", () => {
    // Two copies of one list had already drifted: diagnose counted
    // /usr/bin/node as resolvable, the wrappers never looked there. The
    // wrappers look first in one place diagnose cannot know: beside the entry
    // they found, since an npm global bin holds the `node` that installed the
    // package next to `mirror-hook` -- and a system /usr/local/bin/node can be
    // years older (CI's Ubuntu runner has one that cannot run the shim).
    const body = readFileSync(join(REPO_ROOT, ".claude/hooks/session-start.sh"), "utf8");
    const listed = body.match(/^for candidate in (.*); do$/m)?.[1] ?? "";
    const quoted = (candidate: string) => (candidate.includes("$") ? `"${candidate}"` : candidate);
    assert.equal(
      listed,
      ['"$(dirname "$ENTRY")/node"', ...HOOK_NODE_CANDIDATES.map(quoted)].join(" "),
    );
  });

  test("diagnose reports recent hook failures from hooks.log, never their reasons", () => {
    // Diagnose runs in the caller's shell, which is not a GUI runtime's, so its
    // node check cannot see what a hook sees. hooks.log can: it is written from
    // hook context. Reasons stay in the file -- a diagnosis gets pasted.
    const home = tmpHome();
    writeFileSync(
      join(home, "hooks.log"),
      [
        "2026-09-01T00:00:00Z claude:inject: an old failure, outside the window",
        "2026-09-24T10:00:00Z claude:user-prompt: node exited 9 SECRET-REASON",
        "2026-09-25T09:00:00.123Z claude:stop: `conversation-logger stop` exited 2",
        "not a log line",
        "",
      ].join("\n"),
    );
    const report = { db_path: join(home, "memory.db") } as RuntimeStatusReport;

    const findings = hookFailureFindings(report, new Date("2026-09-25T12:00:00Z"));

    assert.equal(findings.length, 1);
    assert.equal(findings[0]?.code, "hook_failures_recorded");
    assert.match(findings[0]?.detail ?? "", /2 hook failure\(s\) in the last 7 days/);
    assert.match(findings[0]?.detail ?? "", /latest 2026-09-25T09:00:00\.123Z, claude:stop/);
    assert.doesNotMatch(JSON.stringify(findings), /SECRET|exited|conversation-logger/);
  });

  test("no hooks.log, or nothing recent in it, is no finding", () => {
    const home = tmpHome();
    const report = { db_path: join(home, "memory.db") } as RuntimeStatusReport;
    assert.deepEqual(hookFailureFindings(report, new Date("2026-09-25T12:00:00Z")), []);
    writeFileSync(join(home, "hooks.log"), "2026-08-01T00:00:00Z claude:inject: old\n");
    assert.deepEqual(hookFailureFindings(report, new Date("2026-09-25T12:00:00Z")), []);
  });
});

/**
 * CR192: a scratch world to run a wrapper in as a runtime runs it, from a
 * project that holds an executable `bin/node`, so a relative MIRROR_NODE has
 * something to wrongly run. First on the PATH are stand-ins: a `node` that
 * records the entry it was handed and answers `{"ran":"path-node"}`, a `date`
 * whose day the test sets, so the once-a-day rule cannot flake at midnight
 * UTC, and the `mirror-hook` the plugin's forms look for.
 */
function nodeWorld() {
  const root = tmpHome();
  const project = join(root, "project");
  const home = join(root, "home");
  const standIns = join(root, "stand-ins");
  mkdirSync(join(project, "bin"), { recursive: true });
  mkdirSync(home);
  mkdirSync(standIns);
  const projectNodeRan = join(root, "project-node-ran");
  writeFileSync(join(project, "bin", "node"), `#!/bin/sh\ntouch "${projectNodeRan}"\n`, {
    mode: 0o755,
  });
  const entries = join(root, "entries");
  writeFileSync(
    join(standIns, "node"),
    `#!/bin/sh\nprintf '%s\\n' "$1" >> "${entries}"\nprintf '{"ran":"path-node"}\\n'\n`,
    { mode: 0o755 },
  );
  writeFileSync(
    join(standIns, "date"),
    '#!/bin/sh\ncase "$*" in *%H*) echo "$FAKE_DAY"T10:00:00Z ;; *) echo "$FAKE_DAY" ;; esac\n',
    { mode: 0o755 },
  );
  writeFileSync(join(standIns, "mirror-hook"), "", { mode: 0o755 });
  const lines = (path: string) =>
    existsSync(path) ? readFileSync(path, "utf8").split("\n").filter(Boolean) : [];
  return {
    root,
    project,
    home,
    projectNodeRan,
    run: (wrapper: string, env: Record<string, string>, day = "2026-11-04") =>
      spawnSync("bash", [join(REPO_ROOT, wrapper)], {
        cwd: project,
        env: {
          HOME: home,
          MIRROR_HOME: home,
          PATH: `${standIns}:/usr/bin:/bin`,
          FAKE_DAY: day,
          ...env,
        },
        input: "{}",
        encoding: "utf8",
      }),
    log: () => lines(join(home, "hooks.log")),
    entries: () => lines(entries),
  };
}

/** The one refusal line, in the extension's words (CR191), as a wrapper writes it. */
function refusal(hook: string, value: string, reason: string, day = "2026-11-04"): string {
  return `${day}T10:00:00Z ${hook}: MIRROR_NODE=${value} is ${reason}; searching the PATH and the usual places instead`;
}

describe("CR192: a wrapper uses MIRROR_NODE only as an absolute path to an executable file", () => {
  // The rule's pattern, and the installer's Windows form run for real, are in
  // `mirrorNodeRule.test.ts`, which the Windows CI job runs under Git Bash.
  test("a relative value is never run: one line says why, and the hook runs through the PATH", () => {
    const w = nodeWorld();
    const result = w.run(".claude/hooks/log-user-prompt.sh", { MIRROR_NODE: "bin/node" });

    assert.equal(result.status, 0, result.stderr);
    assert.ok(!existsSync(w.projectNodeRan), "the project's bin/node never ran");
    assert.deepEqual(w.log(), [refusal("claude:user-prompt", "bin/node", "relative")]);
    assert.deepEqual(w.entries(), [join(realpathSync(REPO_ROOT), "bin", "mirror-hook.js")]);
    assert.equal(result.stdout, '{"ran":"path-node"}\n', "the refusal adds nothing to stdout");
  });

  test("each value it will not use is refused with its reason, and every hook still runs", () => {
    const w = nodeWorld();
    const notExecutable = join(w.root, "node-without-x");
    writeFileSync(notExecutable, "#!/bin/sh\n", { mode: 0o644 });
    const cases: [string, string][] = [
      [w.project, "a directory"],
      [join(w.root, "nowhere", "node"), "missing"],
      [notExecutable, "not executable"],
      ["node", "relative"],
      ["./node", "relative"],
      ["C:node.exe", "relative"],
      // The Windows installer's form: absolute by the rule, and no file here.
      ["C:\\Program Files\\nodejs\\node.exe", "missing"],
    ];
    for (const [value, reason] of cases) {
      const before = w.log().length;
      const result = w.run(".claude/hooks/log-user-prompt.sh", { MIRROR_NODE: value });
      assert.equal(result.status, 0, `${value}: ${result.stderr}`);
      assert.deepEqual(
        w.log().slice(before),
        [refusal("claude:user-prompt", value, reason)],
        value,
      );
    }
    assert.equal(w.entries().length, cases.length, "every hook ran, through the PATH");
  });

  test("a valid absolute value outranks the PATH and writes nothing", () => {
    const w = nodeWorld();
    const ran = join(w.root, "valid-node-ran");
    const valid = join(w.root, "valid-node");
    writeFileSync(valid, `#!/bin/sh\ntouch "${ran}"\n`, { mode: 0o755 });

    const result = w.run(".claude/hooks/log-user-prompt.sh", { MIRROR_NODE: valid });

    assert.equal(result.status, 0, result.stderr);
    assert.ok(existsSync(ran), "MIRROR_NODE ran the hook");
    assert.deepEqual(w.entries(), [], "the PATH's node did not");
    assert.deepEqual(w.log(), []);
  });

  test("a refusal is written once a day: later hooks that day add nothing, the next day adds one", () => {
    // Run one after another. Claude Code runs the two prompt hooks in parallel,
    // so the first refusal of a day can be written twice; that is expected.
    const w = nodeWorld();
    for (const wrapper of [
      ".claude/hooks/mirror-inject.sh",
      ".claude/hooks/log-user-prompt.sh",
      ".claude/hooks/log-assistant-reply.sh",
    ]) {
      w.run(wrapper, { MIRROR_NODE: "bin/node" });
    }
    assert.deepEqual(w.log(), [refusal("claude:inject", "bin/node", "relative")]);

    w.run(".claude/hooks/log-user-prompt.sh", { MIRROR_NODE: "bin/node" }, "2026-11-05");
    assert.deepEqual(w.log(), [
      refusal("claude:inject", "bin/node", "relative"),
      refusal("claude:user-prompt", "bin/node", "relative", "2026-11-05"),
    ]);
    assert.equal(w.entries().length, 4, "every hook ran");
  });

  test("a line break in the value cannot forge a second hooks.log line", () => {
    // diagnose's parser counts any line shaped `<stamp> <runtime>:<hook>: `.
    const w = nodeWorld();
    w.run(".claude/hooks/log-user-prompt.sh", {
      MIRROR_NODE: "bin/node\n2026-11-04T00:00:00Z claude:stop: forged",
    });

    assert.deepEqual(w.log(), [
      refusal("claude:user-prompt", "bin/node2026-11-04T00:00:00Z claude:stop: forged", "relative"),
    ]);
    const report = { db_path: join(w.home, "memory.db") } as RuntimeStatusReport;
    const findings = hookFailureFindings(report, new Date("2026-11-04T12:00:00Z"));
    assert.match(
      findings[0]?.detail ?? "",
      /^1 hook failure\(s\) in the last 7 days, latest \S+, claude:user-prompt /,
    );
  });

  test("the plugin's bin and agy forms refuse the same way, and agy's stdout stays the entry's", () => {
    const w = nodeWorld();
    const bin = w.run("plugins/mirror-mind/hooks/log-user-prompt.sh", { MIRROR_NODE: "bin/node" });
    const agy = w.run("plugins/mirror-mind/agy/session-start.sh", { MIRROR_NODE: "./bin/node" });

    assert.equal(bin.status, 0, bin.stderr);
    assert.equal(agy.status, 0, agy.stderr);
    assert.equal(agy.stdout, '{"ran":"path-node"}\n', "agy reads stdout as its protocol");
    assert.deepEqual(w.log(), [
      refusal("claude:user-prompt", "bin/node", "relative"),
      refusal("agy:session-start", "./bin/node", "relative"),
    ]);
    assert.ok(!existsSync(w.projectNodeRan));
  });

  test("the logging helpers and the Node search are the same text in all three forms", () => {
    // One fragment each in the generator. Nothing compared the agy template's
    // copies with the others' before CR192, and the copies could drift.
    const sections = (path: string) => {
      const body = readFileSync(join(REPO_ROOT, path), "utf8");
      return {
        helpers: /^env_file_value\(\) \{[\s\S]*?^note\(\) \{[\s\S]*?^\}$/m.exec(body)?.[0],
        search: /^NODE=""$[\s\S]*?^done$/m.exec(body)?.[0],
      };
    };
    const tree = sections(".claude/hooks/session-start.sh");
    assert.ok(tree.helpers && tree.search, "both found in the tree form");
    assert.deepEqual(sections("plugins/mirror-mind/hooks/session-start.sh"), tree);
    assert.deepEqual(sections("plugins/mirror-mind/agy/session-start.sh"), tree);
  });
});

/**
 * CR197: a scratch world to run a plugin wrapper in as a runtime runs it, from a
 * project that holds an executable `bin/mirror-hook` whose JavaScript leaves a
 * marker, so a relative MIRROR_BIN has something to wrongly run. Node is real
 * (MIRROR_NODE names this one), so whatever entry a wrapper picks really runs.
 * First on the PATH are stand-ins: the `mirror-hook` the search finds, whose
 * JavaScript records the hook it ran for and answers `{"ran":"path-hook"}`; a
 * `node` that execs this one, for when MIRROR_NODE is refused too; and a `date`
 * whose day the test sets, so the once-a-day rule cannot flake at midnight UTC.
 */
function binWorld() {
  const root = tmpHome();
  const project = join(root, "project");
  const home = join(root, "home");
  const standIns = join(root, "stand-ins");
  mkdirSync(join(project, "bin"), { recursive: true });
  mkdirSync(home);
  mkdirSync(standIns);
  const projectBinRan = join(root, "project-bin-ran");
  writeFileSync(
    join(project, "bin", "mirror-hook"),
    `require("node:fs").writeFileSync(${JSON.stringify(projectBinRan)}, "ran");\n`,
    { mode: 0o755 },
  );
  const hooksRan = join(root, "hooks-ran");
  writeFileSync(
    join(standIns, "mirror-hook"),
    [
      `require("node:fs").appendFileSync(${JSON.stringify(hooksRan)}, (process.argv[2] ?? "") + "\\n");`,
      `process.stdout.write('{"ran":"path-hook"}\\n');`,
      "",
    ].join("\n"),
    { mode: 0o755 },
  );
  writeFileSync(join(standIns, "node"), `#!/bin/sh\nexec "${process.execPath}" "$@"\n`, {
    mode: 0o755,
  });
  writeFileSync(
    join(standIns, "date"),
    '#!/bin/sh\ncase "$*" in *%H*) echo "$FAKE_DAY"T10:00:00Z ;; *) echo "$FAKE_DAY" ;; esac\n',
    { mode: 0o755 },
  );
  const lines = (path: string) =>
    existsSync(path) ? readFileSync(path, "utf8").split("\n").filter(Boolean) : [];
  return {
    root,
    projectBinRan,
    run: (wrapper: string, env: Record<string, string>, day = "2026-11-07") =>
      spawnSync("bash", [join(REPO_ROOT, wrapper)], {
        cwd: project,
        env: {
          HOME: home,
          MIRROR_HOME: home,
          MIRROR_NODE: process.execPath,
          PATH: `${standIns}:/usr/bin:/bin`,
          FAKE_DAY: day,
          ...env,
        },
        input: "{}",
        encoding: "utf8",
      }),
    log: () => lines(join(home, "hooks.log")),
    hooksRan: () => lines(hooksRan),
  };
}

/** The one MIRROR_BIN refusal line, in MIRROR_NODE's words (CR192), as a wrapper writes it. */
function binRefusal(hook: string, value: string, reason: string, day = "2026-11-07"): string {
  return `${day}T10:00:00Z ${hook}: MIRROR_BIN=${value} is ${reason}; searching the PATH and the usual places instead`;
}

describe("CR197: a plugin wrapper uses MIRROR_BIN only as an absolute path to a directory holding mirror-hook", () => {
  // The pattern is MIRROR_NODE's, held equal in `mirrorNodeRule.test.ts`, which
  // also runs a wrapper with the forward-slash drive form under Git Bash.
  const PROMPT = "plugins/mirror-mind/hooks/log-user-prompt.sh";

  test("a relative value is never used: the project's bin/mirror-hook never runs, one line says why, and the hook runs through the PATH", () => {
    const w = binWorld();
    const result = w.run(PROMPT, { MIRROR_BIN: "bin" });

    assert.equal(result.status, 0, result.stderr);
    assert.ok(!existsSync(w.projectBinRan), "the project's bin/mirror-hook never ran");
    assert.deepEqual(w.log(), [binRefusal("claude:user-prompt", "bin", "relative")]);
    assert.deepEqual(w.hooksRan(), ["claude:user-prompt"]);
    assert.equal(result.stdout, '{"ran":"path-hook"}\n', "the refusal adds nothing to stdout");
  });

  test("each value it will not use is refused with its reason, and every hook still runs", () => {
    const w = binWorld();
    const aFile = join(w.root, "a-file");
    writeFileSync(aFile, "");
    const empty = join(w.root, "empty-bin");
    mkdirSync(empty);
    const notExecutable = join(w.root, "bin-without-x");
    mkdirSync(notExecutable);
    writeFileSync(join(notExecutable, "mirror-hook"), "", { mode: 0o644 });
    const binIsDirectory = join(w.root, "bin-holding-a-directory");
    mkdirSync(join(binIsDirectory, "mirror-hook"), { recursive: true });
    const without = "a directory without an executable mirror-hook";
    const cases: [string, string][] = [
      [join(w.root, "nowhere"), "missing"],
      [aFile, "not a directory"],
      [empty, without],
      [notExecutable, without],
      [binIsDirectory, without],
      ["./bin", "relative"],
      ["~/bin", "relative"],
      ["C:bin", "relative"],
      // The forward-slash drive form a Windows machine sets: absolute by the
      // rule, and no file here.
      ["C:/Users/someone/.mirror/bin", "missing"],
    ];
    for (const [value, reason] of cases) {
      const before = w.log().length;
      const result = w.run(PROMPT, { MIRROR_BIN: value });
      assert.equal(result.status, 0, `${value}: ${result.stderr}`);
      assert.deepEqual(
        w.log().slice(before),
        [binRefusal("claude:user-prompt", value, reason)],
        value,
      );
    }
    assert.equal(w.hooksRan().length, cases.length, "every hook ran, through the PATH");
    assert.ok(!existsSync(w.projectBinRan));
  });

  test("a valid absolute value outranks the PATH and writes nothing", () => {
    const w = binWorld();
    const prefix = join(w.root, "prefix-bin");
    mkdirSync(prefix);
    const ran = join(w.root, "prefix-hook-ran");
    writeFileSync(
      join(prefix, "mirror-hook"),
      `require("node:fs").writeFileSync(${JSON.stringify(ran)}, process.argv[2] ?? "");\n`,
      { mode: 0o755 },
    );

    const result = w.run(PROMPT, { MIRROR_BIN: prefix });

    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(ran, "utf8"), "claude:user-prompt", "MIRROR_BIN's mirror-hook ran");
    assert.deepEqual(w.hooksRan(), [], "the PATH's did not");
    assert.deepEqual(w.log(), []);
  });

  test("a refusal is written once a day, and a line break in the value cannot forge a second line", () => {
    // Run one after another. Claude Code runs the two prompt hooks in parallel,
    // so the first refusal of a day can be written twice; that is expected.
    const w = binWorld();
    w.run("plugins/mirror-mind/hooks/mirror-inject.sh", { MIRROR_BIN: "bin" });
    w.run(PROMPT, { MIRROR_BIN: "bin" });
    w.run(PROMPT, { MIRROR_BIN: "bin" }, "2026-11-08");
    w.run(PROMPT, { MIRROR_BIN: "bin\n2026-11-08T00:00:00Z claude:stop: forged" }, "2026-11-08");

    assert.deepEqual(w.log(), [
      binRefusal("claude:inject", "bin", "relative"),
      binRefusal("claude:user-prompt", "bin", "relative", "2026-11-08"),
      binRefusal(
        "claude:user-prompt",
        "bin2026-11-08T00:00:00Z claude:stop: forged",
        "relative",
        "2026-11-08",
      ),
    ]);
    assert.equal(w.hooksRan().length, 4, "every hook ran");
  });

  test("with MIRROR_BIN and MIRROR_NODE both refused, one run writes both lines, the bin's first, and the hook still runs", () => {
    const w = binWorld();
    const result = w.run(PROMPT, { MIRROR_BIN: "bin", MIRROR_NODE: "bin/node" });

    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(w.log(), [
      binRefusal("claude:user-prompt", "bin", "relative"),
      refusal("claude:user-prompt", "bin/node", "relative", "2026-11-07"),
    ]);
    assert.deepEqual(w.hooksRan(), ["claude:user-prompt"]);
  });

  test("the agy form refuses the same way, and agy's stdout stays the entry's", () => {
    const w = binWorld();
    const result = w.run("plugins/mirror-mind/agy/session-start.sh", { MIRROR_BIN: "./bin" });

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, '{"ran":"path-hook"}\n', "agy reads stdout as its protocol");
    assert.deepEqual(w.log(), [binRefusal("agy:session-start", "./bin", "relative")]);
    assert.ok(!existsSync(w.projectBinRan));
  });
});

describe("the wrapper forms", () => {
  // Three forms, counted per group, never as a total baked into a name (the
  // TS5 lesson): five tree wrappers resolve the tree from their own file;
  // the plugin's five bin wrappers find the installed `mirror-hook`,
  // because Claude Code copies a plugin into its own cache; and the
  // plugin's two agy wrappers (CV21.DS7.TS2) are the bin search behind a
  // stdin gate, because Antigravity's PreInvocation fires before every
  // model call and blocks the agent loop on each hook.
  const TREE_WRAPPERS = [
    ".claude/hooks/session-start.sh",
    ".claude/hooks/log-user-prompt.sh",
    ".claude/hooks/log-session-end.sh",
    ".claude/hooks/mirror-inject.sh",
    ".claude/hooks/log-assistant-reply.sh",
  ];
  const BIN_WRAPPERS = [
    "plugins/mirror-mind/hooks/session-start.sh",
    "plugins/mirror-mind/hooks/log-user-prompt.sh",
    "plugins/mirror-mind/hooks/log-session-end.sh",
    "plugins/mirror-mind/hooks/mirror-inject.sh",
    "plugins/mirror-mind/hooks/log-assistant-reply.sh",
  ];
  const AGY_WRAPPERS = [
    "plugins/mirror-mind/agy/session-start.sh",
    "plugins/mirror-mind/agy/pre-invocation.sh",
    "plugins/mirror-mind/agy/stop.sh",
  ];
  const WRAPPERS = [...TREE_WRAPPERS, ...BIN_WRAPPERS, ...AGY_WRAPPERS];

  const normalized = (path: string) =>
    readFileSync(join(REPO_ROOT, path), "utf8")
      .replace(/^HOOK=".*"$/m, 'HOOK="<NAME>"')
      .replace(/^GATE='.*'$/m, "GATE='<GATE>'")
      .replace(/\$HERE\/\.\.[./]*/g, "$HERE/<DEPTH>");

  test("within a form, differ only in the hook name and the depth to the tree root", () => {
    // CR071 is why this is asserted rather than trusted: eleven skills reached
    // the front door on Pi while still calling Python on Claude Code and the
    // published plugin, for commands flipped as far back as DS3, and nothing
    // failed -- because Python answered correctly. Copies drift silently.
    for (const group of [TREE_WRAPPERS, BIN_WRAPPERS, AGY_WRAPPERS]) {
      const bodies = group.map(normalized);
      for (const [index, body] of bodies.entries()) {
        assert.equal(body, bodies[0], `${group[index]} differs beyond its hook name`);
      }
    }
  });

  test("the two forms share everything but how the entry is found", () => {
    // The generator fills two placeholders per form; nothing else may differ.
    // Both forms run the same entry the same way, so a fix to the Node search
    // or the hooks.log contract reaches the plugin and the tree alike. The bin
    // search ends where it gives up, `exit 0` and `fi`: since CR197 its
    // MIRROR_BIN check closes an `if` of its own before that.
    const strip = (body: string) =>
      body
        .replace(/^# Resolve the tree from THIS FILE[\s\S]*?^REPO_ROOT=.*$/m, "<LOCATE>")
        .replace(/^# This wrapper is the Claude plugin's[\s\S]*?^REPO_ROOT=""$/m, "<LOCATE>")
        .replace(/^ENTRY="\$REPO_ROOT\/bin\/mirror-hook\.js"$/m, "<ENTRY>")
        .replace(/^# Find the bin\.[\s\S]*?^ {2}exit 0\nfi$/m, "<ENTRY>");
    const tree = strip(normalized(TREE_WRAPPERS[0] ?? ""));
    const bin = strip(normalized(BIN_WRAPPERS[0] ?? ""));
    assert.match(tree, /<LOCATE>[\s\S]*<ENTRY>/);
    assert.equal(tree, bin);
  });

  test("both forms run the bin, never ts/src/hooks/main.ts, and pass no flag", () => {
    // Under `npm root -g` every wrapper sits below node_modules, where Node
    // will not strip types (D15); and `--env-file` could only ever name a
    // checkout's .env (D3).
    for (const path of WRAPPERS) {
      const body = readFileSync(join(REPO_ROOT, path), "utf8")
        .split("\n")
        .filter((line) => !line.trimStart().startsWith("#"))
        .join("\n");
      assert.doesNotMatch(body, /hooks\/main\.ts/, path);
      assert.doesNotMatch(body, /--env-file|--no-warnings|NODE_OPTIONS/, path);
      assert.match(body, /"\$NODE" "\$ENTRY" "\$HOOK" "\$@"/, path);
    }
  });

  test("none of them INVOKES an interpreter", () => {
    // Matched on invocation shapes, not on the word: the template's comment
    // explains why Node resolution matters by contrasting it with
    // /usr/bin/python3, and a guard that cannot tell a comment from a command
    // is one people learn to work around.
    for (const path of WRAPPERS) {
      const body = readFileSync(join(REPO_ROOT, path), "utf8")
        .split("\n")
        .filter((line) => !line.trimStart().startsWith("#"))
        .join("\n");
      assert.doesNotMatch(body, /python3? /, path);
      assert.doesNotMatch(body, /\buv (run|sync)\b/, path);
      assert.doesNotMatch(body, /-m memory/, path);
    }
  });

  test("the tree form resolves the tree from its own file, never the cwd", () => {
    // A runtime spawns hooks from whatever directory the session is in.
    for (const path of TREE_WRAPPERS) {
      const body = readFileSync(join(REPO_ROOT, path), "utf8");
      assert.match(body, /BASH_SOURCE/, path);
      assert.match(body, /ENTRY="\$REPO_ROOT\/bin\/mirror-hook\.js"/, path);
    }
  });

  test("the bin form takes no relative path to any tree, and reads no tree .env", () => {
    // Claude Code copies a plugin into its cache; `../../..` from there is
    // nothing. The TS5 "hook window" was exactly this, and the bin form closes it.
    for (const path of BIN_WRAPPERS) {
      const body = readFileSync(join(REPO_ROOT, path), "utf8")
        .split("\n")
        .filter((line) => !line.trimStart().startsWith("#"))
        .join("\n");
      assert.doesNotMatch(body, /BASH_SOURCE|\.\.\//, path);
      assert.match(body, /^REPO_ROOT=""$/m, path);
      assert.match(body, /MIRROR_BIN/, path);
      assert.match(body, /command -v mirror-hook/, path);
    }
  });

  test("the generator reproduces exactly what is committed", () => {
    const result = execFileSync(
      "bash",
      [join(REPO_ROOT, "scripts/generate_hook_wrappers.sh"), "--check"],
      { encoding: "utf8" },
    );
    assert.match(result, /in sync/);
  });

  test("every wrapper on disk is covered by this list", () => {
    // A wrapper added to a hooks directory and not listed here would escape
    // every assertion above.
    const found: string[] = [];
    for (const dir of [".claude/hooks", "plugins/mirror-mind/hooks", "plugins/mirror-mind/agy"]) {
      for (const entry of readdirSync(join(REPO_ROOT, dir))) {
        if (entry.endsWith(".sh")) found.push(`${dir}/${entry}`);
      }
    }
    assert.deepEqual(found.sort(), [...WRAPPERS].sort());
  });
});

// The MCP launcher's cases moved to `ts/test/mcp/mcpEntry.test.ts` with the
// launcher itself: since CV21.DS2.US6 the manifest carries its search inline,
// and the entry's text is held equal to the wrappers' search there.

describe("the Claude allowlist", () => {
  const allow = (
    JSON.parse(readFileSync(join(REPO_ROOT, ".claude/settings.json"), "utf8")) as {
      permissions: { allow: string[] };
    }
  ).permissions.allow;

  test("grants no blanket node and no interpreter", () => {
    // `Bash(node *)` is an auto-approved arbitrary-execution grant. So were the
    // interpreter grants TS5 dropped (`python3 -c` ran any code it was given).
    assert.ok(!allow.some((entry) => /^Bash\(node \*\)$/.test(entry)), "no blanket node grant");
    assert.ok(!allow.some((entry) => entry.includes("python")), "no interpreter grant remains");
  });

  test("grants the model nothing under ts/src/hooks: hooks run outside permissions", () => {
    // Claude Code runs hooks itself; `permissions.allow` governs the model's
    // Bash tool. A hook-entry grant therefore authorizes nothing a hook needs
    // and lets the model run hook entries unasked -- `claude:session-end`
    // closes the session and pays for extraction (TS5 handoff review, P2).
    assert.deepEqual(
      allow.filter((entry) => entry.includes("ts/src/hooks")),
      [],
    );
  });

  test("any front-door grant matches the invocation the skills actually make", () => {
    // A prefix rule is only a grant if the command starts with it. The skills
    // used to run the front door behind NODE_OPTIONS and --env-file, so the
    // grant TS5 first wrote, `Bash(node ts/src/frontDoor/cli.ts *)`, matched no
    // skill invocation -- and the Python-era grant it replaced had not matched
    // the interpreter form the skills used then either. The walk had to
    // approve every call. Since CV22.DS10.US3 (D7) every skill invokes
    // `mirror <command>`, so a grant, if one is ever written, is `Bash(mirror:*)`
    // and nothing else. Checked against the real form, so a stale grant cannot
    // pass as a live one.
    const invocations = new Set<string>();
    const skillsDir = join(REPO_ROOT, ".claude/skills");
    for (const skill of readdirSync(skillsDir)) {
      const body = readFileSync(join(skillsDir, skill, "SKILL.md"), "utf8");
      for (const match of body.matchAll(/^\s*(mirror [a-z][^\n]*)/gm))
        invocations.add(match[1] ?? "");
    }
    assert.ok(invocations.size > 0, "the skills invoke the front door");
    assert.ok(
      [...invocations].every(
        (invocation) => !/node |cli\.ts|NODE_OPTIONS|--env-file/.test(invocation),
      ),
      "no skill names the checkout form",
    );

    for (const entry of allow.filter((grant) => /^Bash\(mirror[ :]/.test(grant))) {
      const prefix = entry.replace(/^Bash\(/, "").replace(/(:\*| \*)\)$/, "");
      for (const invocation of invocations) {
        assert.ok(
          invocation.startsWith(prefix),
          `${entry} does not match the skills' invocation: ${invocation}`,
        );
      }
    }
  });
});

describe("the entry point runs", () => {
  test("an unknown hook name is recorded and exits 0", () => {
    // A hook must never fail the user's turn, whatever it is asked to do.
    const home = tmpHome();
    mkdirSync(home, { recursive: true });
    const result = execFileSync(
      process.execPath,
      [join(REPO_ROOT, "ts/src/hooks/main.ts"), "nonsense:hook"],
      {
        encoding: "utf8",
        env: { ...process.env, MIRROR_HOME: home, MIRROR_USER: "", NODE_OPTIONS: "--no-warnings" },
        input: "",
      },
    );
    assert.equal(result, "");
    assert.match(readFileSync(join(home, "hooks.log"), "utf8"), /unknown hook name/);
  });

  test("SessionStart hands the runtime the Operating Instructions, unless the project is this tree (D13)", () => {
    // An installed package reaches Claude Code (and, until CV21.DS8.US1,
    // Gemini CLI) through hooks, skills, and an MCP server -- nothing that
    // reads a CLAUDE.md. Without this a session wired to the package answers
    // /mm-mirror and still routes no mode and signs no persona (US3's second
    // panel pass). The runtime reads SessionStart's
    // `hookSpecificOutput.additionalContext`, so the session-start hook hands
    // over AGENTS.md from its own tree, where it matches the core it ships
    // with -- and stays quiet inside the checkout, whose CLAUDE.md imports
    // that same file.
    const home = tmpHome();
    const run = (hook: string, projectDir: string) =>
      execFileSync(process.execPath, [join(REPO_ROOT, "ts/src/hooks/main.ts"), hook], {
        encoding: "utf8",
        env: {
          ...process.env,
          MEMORY_ENV: "production",
          MIRROR_HOME: home,
          MIRROR_USER: "",
          CLAUDE_PROJECT_DIR: projectDir,
          NODE_OPTIONS: "--no-warnings",
        },
        input: "{}",
        timeout: 30_000,
      });
    const agents = readFileSync(join(REPO_ROOT, "AGENTS.md"), "utf8");
    const context = (output: string) =>
      (
        JSON.parse(output) as {
          hookSpecificOutput: { hookEventName: string; additionalContext: string };
        }
      ).hookSpecificOutput;

    const elsewhere = context(run("claude:session-start", join(home, "some-project")));
    assert.equal(elsewhere.hookEventName, "SessionStart");
    assert.equal(elsewhere.additionalContext, agents);

    // Inside the checkout the project already carries the file.
    assert.equal(run("claude:session-start", REPO_ROOT), "", "Claude printed nothing before D13");
  });

  // CR233: a home is archived before a write, once its newest archive is 20
  // hours old. Until then this hook ran `backup --silent` after the close: an
  // archive for every session that ended, and none where a session end never
  // reaches Mirror.
  //
  // And none when one is due (CR233's debt review). A session's end is a write,
  // and the first write after an archive falls due makes it: 3 to 4 s on the
  // homes measured, inside a hook Codex gives 1 s and Grok 1.5 s. So a session's
  // end leaves the archive to the next write.
  for (const [hours, when] of [
    [1, "an hour after the last one"],
    [21, "when one is due"],
  ] as const) {
    test(`the session-end hook closes the session and makes no archive: ${when}`, () => {
      const home = tmpHome();
      bootstrapDatabase(join(home, "memory.db")).close();
      // Archived then, under that hour's name: a second archive cannot hide behind it.
      const then = new Date(Date.now() - hours * 60 * 60 * 1000);
      const archived = recentArchive(home, then);
      utimesSync(join(home, "backups", archived), then, then);

      execFileSync(
        process.execPath,
        [join(REPO_ROOT, "ts/src/hooks/main.ts"), "claude:session-end"],
        {
          encoding: "utf8",
          env: {
            ...process.env,
            MEMORY_ENV: "production",
            MIRROR_HOME: home,
            MIRROR_USER: "",
            DB_PATH: "",
            OPENROUTER_API_KEY: "",
            NODE_OPTIONS: "--no-warnings",
          },
          input: JSON.stringify({ session_id: "cr233-session-end" }),
          timeout: 30_000,
        },
      );

      assert.deepEqual(
        readdirSync(join(home, "backups")).filter((name) => /^memory_.*\.zip$/.test(name)),
        [archived],
      );
      const logged = readFileSync(join(home, "front-door.log"), "utf8")
        .split("\n")
        .filter((line) => line !== "")
        .map((line) => line.split("\t"));
      assert.deepEqual(
        logged.map((fields) => [fields[2], fields[5] ?? ""]),
        [["conversation-logger", ""]],
        "the close, and neither a `backup` nor an archive",
      );
    });
  }

  test("a hook with no stdin at all does not hang or throw", () => {
    const home = tmpHome();
    writeFileSync(join(home, "placeholder"), "", "utf8");
    assert.doesNotThrow(() =>
      execFileSync(
        process.execPath,
        [join(REPO_ROOT, "ts/src/hooks/main.ts"), "claude:session-end"],
        {
          encoding: "utf8",
          env: {
            ...process.env,
            MIRROR_HOME: home,
            MIRROR_USER: "",
            NODE_OPTIONS: "--no-warnings",
          },
          input: "",
          timeout: 30_000,
        },
      ),
    );
  });
});
