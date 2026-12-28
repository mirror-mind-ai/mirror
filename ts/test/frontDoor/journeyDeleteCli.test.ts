// CV9.DS11.US1: `mirror journey delete`, end to end through the front door.
//
// Two runs. The first shows everything the deletion will change and prints the
// command that does exactly that; the second is that command. Agents run the
// CLI without a terminal, so a prompt cannot be the confirmation, and a `--yes`
// would let a deletion run that nobody saw. Every refusal is one line on
// stderr, exit 1, and writes nothing: not a row, and not a file in `backups/`.

import assert from "node:assert/strict";
import { existsSync, mkdirSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import {
  addJourneyTo as add,
  journeyCliWorld,
  journeyPaths,
  assertRefused as refuses,
  sql,
  homeState as state,
  type JourneyCliWorld as World,
} from "#helpers/journeyCli.ts";

const NOW = "2026-11-30T12:00:00.000000Z";

function world(): World {
  return journeyCliWorld("mirror-journey-delete-cli-");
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
    "INSERT INTO consolidations (id, action, proposal, source_memory_ids, target_layer, target_key, status, created_at) VALUES ('co-b', 'identity_update', 'BILLING-WORDS', '[\"m-b\"]', 'ego', 'behavior', 'pending', ?)",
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

/** The home's journeys, by key, wherever they sit in the tree. */
function journeys(w: World): string[] {
  return journeyPaths(w).map((path) => path.split("/").at(-1) as string);
}

/** The confirming command a preview printed. */
function printedCommand(stdout: string): string {
  const command = /^ {2}(mirror journey delete .+)$/mu.exec(stdout)?.[1];
  assert.ok(command, `no command in:\n${stdout}`);
  return command;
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
    "  1 consolidation drawn from its memories",
    "  extension 'probe': the binding of capability 'context'",
    "  1 memory of another journey came from these conversations; it stays, and stops pointing at the deleted conversation",
    `Mirror first takes a snapshot of the whole database, in ${join(realpathSync(w.homePath), "backups")}, and never removes it.`,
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
  const backup = /^Snapshot: (\S+) \(\d+\.\d MB\)$/mu.exec(deleted.stdout)?.[1];
  assert.ok(backup, deleted.stdout);
  assert.match(backup, /backups\/pre-journey-deletion-billing-\d{8}T\d{6}Z-[0-9a-f]{12}\.db$/u);
  assert.ok(existsSync(backup));
  // CR233 took the front door's copy away from a turn's writes, and from no
  // other: a deletion still opens behind it, beside the backup it names.
  assert.ok(existsSync(join(w.homePath, "backups", "frontdoor-pre-write-backup.db")));
  assert.deepEqual(
    journeys(w).filter((key) => key === "billing" || key === "keeper"),
    ["keeper"],
  );
});

test("CR227: with `backups/` a link out of the home, both runs name the folder the snapshot is in", () => {
  const w = world();
  seed(w);
  const synced = join(realpathSync(w.root), "synced");
  mkdirSync(synced);
  rmSync(join(w.homePath, "backups"), { recursive: true, force: true });
  symlinkSync(synced, join(w.homePath, "backups"));

  const preview = w.run("journey", "delete", "billing");

  const shown = preview.stdout.split("\n");
  assert.ok(
    shown.includes(
      `Mirror first takes a snapshot of the whole database, in ${synced}, and never removes it.`,
    ),
    preview.stdout,
  );
  assert.ok(shown.includes("That folder is outside this home: its backups/ leads there."));
  assert.ok(shown.includes("No archive there holds this journey."));

  const deleted = w.paste(printedCommand(preview.stdout));

  const snapshot = /^Snapshot: (\S+) \(\d+\.\d MB\)$/mu.exec(deleted.stdout)?.[1];
  assert.ok(snapshot, deleted.stdout);
  assert.equal(dirname(snapshot), synced);
  assert.ok(existsSync(snapshot));
  // The home had no archive, so the deletion's own write made one first (CR233),
  // and it holds the journey too.
  assert.ok(
    deleted.stdout.includes(
      "\n1 archive made there since this journey began holds it too. It is removed 30 days after it was made.\n",
    ),
    deleted.stdout,
  );
});

test("CR226: a pending proposal drawn from a deleted journey cannot be applied after it", () => {
  const w = world();
  seed(w);
  assert.equal(w.paste(printedCommand(w.run("journey", "delete", "billing").stdout)).status, 0);

  const applied = w.run("consolidate", "apply", "co-b");

  assert.notEqual(applied.status, 0, applied.stdout);
  assert.doesNotMatch(w.run("identity", "get", "ego", "behavior").stdout, /BILLING-WORDS/u);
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
