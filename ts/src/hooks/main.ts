#!/usr/bin/env node

// The single entry point every Mirror hook wrapper calls.
//
// CV22.DS10.TS5 plateau 1, decision D4. Twelve shell scripts across four
// runtimes each spawned the interpreter one to five times per event. They now
// run one Node process and name which hook they are (the Gemini CLI family,
// `gemini:*`, retired with CV21.DS8.US1; Antigravity is its successor):
//
//     node ts/src/hooks/main.ts claude:inject
//
// Arguments after the name are the hook's own; every current hook reads its
// payload from stdin and passes none. (The Codex wrapper's `codex:*` entries
// were the exception, until CV21.DS4.TS5 retired them with the wrapper: the
// plugin's Claude-family hooks are the Codex path now.)
//
// One entry rather than one file per hook because the generated wrappers then
// differ only in the hook name and their depth, and `hooks.test.ts` asserts
// that -- copies that can differ in only one place cannot drift the way the
// skill copies did (CR071, eleven skills, two runtimes wrong for months).
//
// Since CV22.DS10.US3 (D3, D5) the wrappers run this file through the
// `mirror-hook` bin (`bin/mirror-hook.js`), and it reads configuration and
// silences the sqlite warning itself, in `runAsEntry()`: the `--env-file`
// and `--no-warnings` flags the wrappers used to pass could only ever point
// at a checkout's `.env`, and an installed package has none.
//
// **A hook never fails the user's turn.** Every path returns 0 and every
// failure is recorded in `<mirror-home>/hooks.log` instead. That was the
// Python posture too (`2>/dev/null || true`), with one difference that
// matters: silence there hid nothing, because `python3` is on every macOS.
// Node is often absent from a GUI-launched runtime's PATH, so silence here
// would hide a NEW failure -- which is why the wrappers write the log line
// themselves when they cannot find a Node that runs this file. That is also
// why this file must exit 0: the wrappers read any other exit as Node failing.

import { pathToFileURL } from "node:url";
import { withArchiveStep } from "#frontDoor/archiveStep.ts";
import { exitQuietlyOnBrokenPipe } from "#runtime/brokenPipe.ts";
import { loadConfiguration, silenceExperimentalWarnings } from "#runtime/config.ts";
import { agyPreInvocation, agySessionStart, agyStop } from "./agy.ts";
import { claudeHook } from "./claude.ts";
import { readStdin } from "./payload.ts";
import { noteHookFailure } from "./runtime.ts";

async function dispatch(name: string): Promise<number> {
  const [runtime, hook] = name.split(":");

  switch (runtime) {
    case "claude":
      return claudeHook(hook ?? "");
    case "agy":
      // The Antigravity plugin's handlers (CV21.DS7.TS2), called through the
      // generated agy-form wrappers in `plugins/mirror-mind/agy/`.
      switch (hook) {
        case "session-start":
          return agySessionStart(readStdin());
        case "pre-invocation":
          return agyPreInvocation(readStdin());
        case "stop":
          return agyStop(readStdin());
        default:
          break;
      }
      break;
    default:
      break;
  }

  noteHookFailure("hooks", `unknown hook name: ${name}`);
  return 0;
}

/**
 * What the entry does, for the two ways it is started: this file run directly
 * (a checkout), or the `bin/mirror-hook.js` shim (D15). Configuration and the
 * warning filter run here and nowhere else, so importing this module does
 * neither.
 */
export async function runAsEntry(rawArgv = process.argv.slice(2)): Promise<number> {
  silenceExperimentalWarnings();
  const name = rawArgv[0] ?? "";
  // The try/catch below is the last line of defense, and it has one hole: a
  // stream's `error` event is not a throw in that `await` chain. A runtime
  // that gives up on a hook closes its pipe, and until CR148 the hook answered
  // the next write with an unhandled EPIPE, a stack trace into the host's log,
  // and exit 1 -- the one exit code this entry promises never to return. One
  // line in `hooks.log`, then the quiet exit the contract requires.
  exitQuietlyOnBrokenPipe((code) => {
    noteHookFailure(name || "hooks", "stdout closed early");
    process.exit(code);
  });
  loadConfiguration({ entryPath: import.meta.filename });
  try {
    // A hook that writes on its own, as Antigravity's do, makes the home's dated
    // archive first when one is due, as a front-door command does (CR233). A
    // front-door command the hook runs names its own step, and puts this one back.
    return await withArchiveStep(name || "hooks", () => dispatch(name));
  } catch (error) {
    // The last line of defense. A hook that throws must still not break the
    // turn, and must still leave a trace that it happened.
    noteHookFailure(name || "hooks", error instanceof Error ? error.message : String(error));
    return 0;
  }
}

// Run only when invoked as the entry, not when imported.
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  process.exitCode = await runAsEntry();
}
