// CV9.DS11.US2: `mirror journey rename`, end to end through the front door.
//
// The verb runs the call Mirror Desktop runs. It prints, in this order: what
// happened; what followed, by kind; what still names the old slug; what may
// still name it outside Mirror's reach; the name, which does not change; the
// open sessions; and, after a rename, one line for an agent that holds the old
// slug. A refusal is one line on stderr, exit 1, and writes nothing.

import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { everyRow } from "#helpers/everyRow.ts";
import {
  addJourneyTo as add,
  journeyCliWorld,
  journeyPaths,
  assertRefused as refuses,
  sql,
  homeState as state,
  type JourneyCliWorld as World,
} from "#helpers/journeyCli.ts";
import { shellWord } from "#util/shellWord.ts";

const NOW = "2026-12-02T12:00:00.000000Z";

function world(): World {
  return journeyCliWorld("mirror-journey-rename-cli-");
}

/** `kobana-billing`, with a child, a record of three kinds, and a binding of an extension. */
function billing(w: World): void {
  add(w, "kobana-billing");
  add(w, "kobana-billing-api", "kobana-billing");
  sql(
    w,
    "INSERT INTO conversations (id, started_at, interface, journey) VALUES ('c-1', ?, 'test', 'kobana-billing')",
    NOW,
  );
  sql(
    w,
    "INSERT INTO memories (id, memory_type, title, content, journey, created_at) VALUES ('m-1', 'note', 'x', 'x', 'kobana-billing', ?)",
    NOW,
  );
  sql(
    w,
    "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES ('t-1', 'kobana-billing', 'x', ?, ?)",
    NOW,
    NOW,
  );
  sql(
    w,
    "INSERT INTO _ext_bindings (extension_id, capability_id, target_kind, target_id, created_at) VALUES ('probe', 'context', 'journey', 'kobana-billing', ?)",
    NOW,
  );
}

/** What followed, and what still names the old slug: the same for the dry run and the rename. */
const BILLING_FOLLOWED = [
  "  1 conversation",
  "  1 memory",
  "  1 task",
  "  1 child journey: 'kobana-billing-api'",
  "  extension 'probe': the binding of capability 'context'",
];

test("`journey rename` renames, and says what followed, what still names the old slug, and the slug to use", () => {
  const w = world();
  billing(w);

  const renamed = w.run("journey", "rename", "kobana-billing", "billing");

  assert.equal(renamed.stderr, "");
  assert.equal(renamed.status, 0);
  assert.equal(
    renamed.stdout,
    [
      "Renamed journey 'kobana-billing' to 'billing'.",
      "",
      "Followed:",
      ...BILLING_FOLLOWED,
      "",
      "Still naming 'kobana-billing':",
      "  its document (1 mention): edit it with mirror identity edit journey billing",
      "  messages, titles, summaries, themes, and logs, as they were written",
      "",
      "It may also be named by extension 'probe', in its own files or in a column other than journey and journey_id.",
      "Its name is still 'kobana-billing'. Mirror Desktop changes a journey's name.",
      "Use 'billing' in every later command: 'kobana-billing' names no journey.",
      "",
    ].join("\n"),
  );
  assert.deepEqual(
    journeyPaths(w).filter((path) => path.startsWith("billing")),
    ["billing", "billing/kobana-billing-api"],
  );
  assert.match(w.run("journey", "billing").stdout, /^=== journey: billing ===\n/u);
});

test("`journey rename --dry-run` shows the same and changes nothing, and the command it prints renames", () => {
  const w = world();
  billing(w);
  const before = state(w);

  const shown = w.run("journey", "rename", "kobana-billing", "billing", "--dry-run");

  assert.equal(shown.stderr, "");
  assert.equal(shown.status, 0);
  const command = `mirror journey rename kobana-billing billing --mirror-home ${shellWord(w.homePath)}`;
  assert.equal(
    shown.stdout,
    [
      "Journey 'kobana-billing': nothing has changed. Renaming it to 'billing' would change this.",
      "",
      "Would follow:",
      ...BILLING_FOLLOWED,
      "",
      "Would still name 'kobana-billing':",
      "  its document (1 mention): edit it with mirror identity edit journey billing",
      "  messages, titles, summaries, themes, and logs, as they were written",
      "",
      "It may also be named by extension 'probe', in its own files or in a column other than journey and journey_id.",
      "Its name would stay 'kobana-billing'. Mirror Desktop changes a journey's name.",
      "",
      "To rename it, run:",
      `  ${command}`,
      "",
    ].join("\n"),
  );
  assert.deepEqual(state(w), before);

  const pasted = w.paste(command);
  assert.equal(pasted.status, 0, pasted.stderr);
  assert.match(pasted.stdout, /^Renamed journey 'kobana-billing' to 'billing'\.\n/u);
});

/** A journey whose slug predates the grammar: created under a plain one, then given `key`. */
function beforeTheGrammar(w: World, key: string): void {
  add(w, "before-the-grammar");
  sql(w, "UPDATE identity SET key = ? WHERE layer = 'journey' AND key = 'before-the-grammar'", key);
}

/** The command a dry run prints last. */
function printedCommand(stdout: string): string {
  return stdout.trimEnd().split("\n").at(-1) ?? "";
}

test("a slug from before the grammar is printed whole in the dry run's command, which renames when pasted", () => {
  const w = world();
  beforeTheGrammar(w, "Kobana Billing");

  const shown = w.run("journey", "rename", "Kobana Billing", "billing", "--dry-run");

  assert.equal(shown.status, 0, shown.stderr);
  const command = `mirror journey rename 'Kobana Billing' billing --mirror-home ${shellWord(w.homePath)}`;
  assert.equal(printedCommand(shown.stdout), `  ${command}`);
  const pasted = w.paste(command);
  assert.equal(pasted.status, 0, pasted.stderr);
  assert.ok(journeyPaths(w).includes("billing"));
});

test("a slug that would break the command's line is named <slug> in it", () => {
  const w = world();
  beforeTheGrammar(w, "kobana\nbilling");

  const shown = w.run("journey", "rename", "kobana\nbilling", "billing", "--dry-run");

  assert.equal(shown.status, 0, shown.stderr);
  assert.match(shown.stdout, /^Journey 'kobana\\nbilling': nothing has changed\./u);
  assert.equal(
    printedCommand(shown.stdout),
    `  mirror journey rename <slug> billing --mirror-home ${shellWord(w.homePath)}`,
  );
});

test("a seed file that names the old slug is named, with the edit that keeps `mirror seed` from creating it again", () => {
  const w = world();
  const byId = join(w.homePath, "identity", "journeys", "my-mirror.yaml");
  const byIdBytes = readFileSync(byId, "utf8");

  const growth = w.run("journey", "rename", "my-mirror", "growth");

  assert.equal(growth.status, 0, growth.stderr);
  assert.match(
    growth.stdout,
    new RegExp(
      `^  the seed file ${byId.replaceAll(/[.*+?^${}()|[\]\\]/gu, "\\$&")}: change its journey_id to growth, or \`mirror seed\` creates 'my-mirror' again$`,
      "mu",
    ),
  );
  assert.equal(readFileSync(byId, "utf8"), byIdBytes, "the file is left as it was");

  // A file with no journey_id names its journey by its own name.
  add(w, "kobana-billing");
  const byName = join(w.homePath, "identity", "journeys", "kobana-billing.yaml");
  writeFileSync(byName, "name: Kobana Billing\nstatus: active\n");
  const billed = w.run("journey", "rename", "kobana-billing", "billing");
  assert.match(
    billed.stdout,
    /^ {2}the seed file .*kobana-billing\.yaml: rename it to billing\.yaml, or `mirror seed` creates 'kobana-billing' again$/mu,
  );
});

test("the default journey, the operating mode and an open session follow, and the open session is named", () => {
  const w = world();
  add(w, "kobana-billing");
  const loaded = w.run("mirror", "load", "--journey", "kobana-billing", "--session-id", "s-1");
  assert.equal(loaded.status, 0, loaded.stderr);

  const renamed = w.run("journey", "rename", "kobana-billing", "billing");

  assert.equal(renamed.status, 0, renamed.stderr);
  for (const line of [
    "  the default journey (the default persona stays)",
    "  the operating mode's journey",
    "  1 open session's mode",
    "1 open session loaded it. What it holds follows, but an agent there still has the old slug: tell it the new one.",
  ]) {
    assert.ok(renamed.stdout.split("\n").includes(line), `${line}\n---\n${renamed.stdout}`);
  }
  assert.match(w.run("mode", "status", "--session-id", "s-1").stdout, /billing/u);
});

test("a session that still holds the old slug is refused, and the rename back still runs (CR254)", () => {
  // Until CR254 both commands said it had worked. The insight and the status went
  // under a name no journey has, and neither the rename back nor a refile could
  // bring them in, because a journey has one story and one path.
  const w = world();
  add(w, "kobana-billing");
  const story = (action: string, slug: string, text: string) =>
    w.run("explore", "story", action, slug, "--story", text);
  assert.equal(story("open", "kobana-billing", "Weeks of thinking").status, 0);
  assert.equal(w.run("journey", "update", "kobana-billing", "**Stage:** one").status, 0);
  assert.equal(w.run("journey", "rename", "kobana-billing", "billing").status, 0);
  const before = everyRow(w.dbPath);

  for (const late of [
    story("thicken", "kobana-billing", "The insight that mattered"),
    w.run("journey", "update", "kobana-billing", "**Stage:** two"),
  ]) {
    assert.equal(late.status, 1);
    assert.equal(late.stderr, "Error: journey 'kobana-billing' not found.\n");
    assert.equal(late.stdout, "");
  }
  assert.equal(everyRow(w.dbPath), before, "no row changed");

  assert.equal(story("thicken", "billing", "The insight that mattered").status, 0);
  assert.equal(w.run("journey", "rename", "billing", "kobana-billing").status, 0);
});

test("a rename to the slug the journey has says so, exits 0, and writes nothing", () => {
  const w = world();
  add(w, "kobana-billing");
  const before = state(w);

  const same = w.run("journey", "rename", "kobana-billing", "kobana-billing");

  assert.equal(same.stderr, "");
  assert.equal(same.status, 0);
  assert.equal(same.stdout, "Journey 'kobana-billing' already has that slug. Nothing changed.\n");
  assert.deepEqual(state(w), before);
});

test("each refusal is one line saying what to do, exits 1, and writes nothing", () => {
  const w = world();
  add(w, "kobana-billing");
  add(w, "taken");
  sql(
    w,
    "INSERT INTO conversations (id, started_at, interface, journey) VALUES ('c-o', ?, 'test', 'orphan-slug')",
    NOW,
  );
  for (const id of ["t-1", "t-2", "t-3"]) {
    sql(
      w,
      "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES (?, 'orphan-slug', 'x', ?, ?)",
      id,
      NOW,
      NOW,
    );
  }
  const before = state(w);
  const rename = (...args: string[]) => w.run("journey", "rename", ...args);

  refuses(
    w,
    rename("no-such-journey", "anything"),
    "Error: no journey was renamed: there is no journey 'no-such-journey'. Run `mirror journeys` to list this home's.",
    before,
  );
  refuses(
    w,
    rename("kobana-billing", "Not A Slug"),
    "Error: no journey was renamed: 'Not A Slug' is not a slug a journey can take. " +
      "A slug has 3 to 80 characters: lowercase letters, digits, and single hyphens.",
    before,
  );
  refuses(
    w,
    rename("kobana-billing", "taken"),
    "Error: no journey was renamed: 'taken' is already a journey. Choose another slug.",
    before,
  );
  refuses(
    w,
    rename("kobana-billing", "orphan-slug"),
    "Error: no journey was renamed: 'orphan-slug' is already in use, though no journey has it: " +
      "held by 1 conversation and 3 tasks. Choose another slug, or file them elsewhere first with " +
      "`mirror journey refile orphan-slug --to <slug>`.",
    before,
  );
});

test("a slug that old records hold is free for a rename once they are filed under the journey (CR250)", () => {
  const w = world();
  add(w, "kobana-billing");
  sql(
    w,
    "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES ('t-1', 'billing', 'x', ?, ?)",
    NOW,
    NOW,
  );
  assert.equal(w.run("journey", "rename", "kobana-billing", "billing").status, 1);

  const filed = w.run("journey", "refile", "billing", "--to", "kobana-billing", "--apply");
  assert.equal(filed.status, 0, filed.stderr);
  const renamed = w.run("journey", "rename", "kobana-billing", "billing");

  assert.equal(renamed.status, 0, renamed.stderr);
  assert.match(
    renamed.stdout,
    /^Renamed journey 'kobana-billing' to 'billing'\.\n\nFollowed:\n {2}1 task\n/u,
  );
});

test("a rename without its new slug is a usage error", () => {
  const w = world();
  add(w, "kobana-billing");

  const missing = w.run("journey", "rename", "kobana-billing");

  assert.equal(missing.status, 2);
  assert.equal(
    missing.stderr,
    "usage: journey rename <slug> <new-slug> [--dry-run] [--mirror-home PATH]\n" +
      "journey rename: error: the following arguments are required: new_slug\n",
  );
});

test("`journey status rename` still reads a journey whose slug is `rename`", () => {
  const w = world();
  add(w, "rename");

  const read = w.run("journey", "status", "rename");

  assert.equal(read.status, 0, read.stderr);
  assert.match(read.stdout, /^=== journey: rename ===\n/u);
});
