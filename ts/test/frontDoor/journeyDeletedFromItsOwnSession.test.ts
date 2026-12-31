// A journey deleted from a session filed under it (CR253): the route the
// `mm-journey` skill prescribes, from the place a person is most likely to ask.
//
// The skill shows the preview, ends the turn, and confirms on a later one. Each end
// of a turn adds a message to the journey's own conversation, so until CR253 the
// confirmation was always refused, the skill said to begin again, and the next one was
// refused too. And what the session did afterwards nobody had seen, because no session
// had ever outlived its journey: the reply that told the person it was done counted as
// a lost one, and `runtime diagnose` would have reported a failing hook for a week.
//
// Turns are logged here as the runtimes log them: by the commands Pi's extension
// runs, and by the hooks the plugin gives Claude Code, Codex and Grok.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import {
  addJourneyTo,
  homeEnv,
  type JourneyCliWorld,
  journeyCliWorld,
} from "#helpers/journeyCli.ts";
import { namedIn } from "#helpers/journeyResidue.ts";

const HOOK_BIN = resolve(import.meta.dirname, "..", "..", "..", "bin", "mirror-hook.js");
const SESSION = "s-own";
const DOOMED = "zq-doomed";
const COUNTED_SINCE = /^This counts what was added to its conversations after the preview\.$/mu;
const GOING_ON = /^If this conversation is one of the journey's, .+ counted here\.$/mu;

type Log = (w: JourneyCliWorld, event: "prompt" | "reply", turn: string, words: string) => string;

/** What a runtime hands Mirror at each end of a turn. */
function payload(event: "prompt" | "reply", turn: string, words: string): string {
  const said = event === "prompt" ? { prompt: words } : { last_assistant_message: words };
  return JSON.stringify({ session_id: SESSION, turn_id: turn, prompt_id: turn, ...said });
}

const RUNTIMES: readonly [string, Log][] = [
  [
    "Pi's extension",
    (w, event, turn, words) => {
      const command = event === "prompt" ? "user-prompt" : "stop";
      const said = payload(event, turn, words);
      return w.bare("conversation-logger", command, "--interface", "pi", "--payload", said).stdout;
    },
  ],
  [
    "the plugin's hooks",
    (w, event, turn, words) => {
      const hook = event === "prompt" ? "claude:user-prompt" : "claude:stop";
      const result = spawnSync(process.execPath, ["--no-warnings", HOOK_BIN, hook], {
        encoding: "utf8",
        input: payload(event, turn, words),
        env: { ...process.env, ...homeEnv(w.root, w.homePath) },
      });
      assert.equal(result.status, 0, result.stderr);
      return result.stdout;
    },
  ],
];

const LOADS: readonly [string, string[]][] = [
  // The suite runs from a checkout, which `build load` guards.
  ["build load", ["build", "load", DOOMED, "--session-id", SESSION, "--ignore-production-role"]],
  ["mirror load", ["mirror", "load", "--journey", DOOMED, "--session-id", SESSION]],
];

function one(w: JourneyCliWorld, statement: string): Record<string, unknown> {
  const db = new DatabaseSync(w.dbPath, { readOnly: true });
  try {
    return { ...db.prepare(statement).get() };
  } finally {
    db.close();
  }
}

for (const [runtime, log] of RUNTIMES) {
  for (const [load, argv] of LOADS) {
    test(`${load}, turns logged by ${runtime}: shown, confirmed on the next turn, and deleted`, () => {
      const w = journeyCliWorld("mirror-own-session-");
      addJourneyTo(w, DOOMED);
      const loaded = w.run(...argv);
      assert.equal(loaded.status, 0, loaded.stderr);

      log(w, "prompt", "t-1", "Delete this journey.");
      const shown = w.run("journey", "delete", DOOMED);
      assert.match(shown.stdout, /^ {2}1 conversation$/mu, "the session's talk is the journey's");
      assert.match(shown.stdout, /^ {2}1 message$/mu);
      assert.match(shown.stdout, GOING_ON, "and it may still go on (CR260)");
      const command = shown.stdout.match(/^ {2}(mirror journey delete .+)$/mu)?.[1] ?? "";
      log(w, "reply", "t-1", "This is what it takes. Shall I?");
      log(w, "prompt", "t-2", "Yes.");

      const deleted = w.paste(command);

      assert.equal(deleted.stderr, "");
      assert.equal(deleted.status, 0);
      assert.match(deleted.stdout, /^ {2}3 messages$/mu, "the receipt counts what was said since");
      assert.match(deleted.stdout, COUNTED_SINCE, "and says so");
      assert.doesNotMatch(deleted.stdout, GOING_ON, "and nothing goes on after it");
      assert.deepEqual(namedIn(w.dbPath, DOOMED), []);

      // The reply that says so has no conversation to go to, and is not a lost one.
      log(w, "reply", "t-2", "Deleted. The snapshot is in backups/.");
      assert.equal(existsSync(join(w.homePath, "hooks.log")), false, "no hook failure is recorded");
      assert.equal(one(w, "SELECT COUNT(*) AS n FROM messages").n, 0);

      // And the talk goes on, in a conversation with no journey.
      log(w, "prompt", "t-3", "What is next?");
      log(w, "reply", "t-3", "Nothing is.");
      assert.deepEqual(
        one(
          w,
          `SELECT c.journey, COUNT(*) AS messages FROM runtime_sessions s
             JOIN conversations c ON c.id = s.conversation_id
             JOIN messages m ON m.conversation_id = c.id WHERE s.session_id = '${SESSION}'`,
        ),
        { journey: null, messages: 2 },
      );
    });
  }
}
