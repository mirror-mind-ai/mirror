// CR250: `mirror journey refile`, end to end through the front door.
//
// Three forms of one verb. Alone, it lists the names records are filed under and no
// journey has. With names and a destination, it shows what filing them would do,
// changes nothing, and prints the command that does it. That command carries
// `--apply`: it makes the home's archive, verifies it, and files. A refusal is one
// line on stderr, exit 1, and writes nothing.

import assert from "node:assert/strict";
import { readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { everyRow } from "#helpers/everyRow.ts";
import {
  addJourneyTo as add,
  journeyCliWorld,
  assertRefused as refuses,
  sql,
  homeState as state,
  type JourneyCliWorld as World,
} from "#helpers/journeyCli.ts";
import { verifyBackupArchive } from "#runtime/backup.ts";
import { shellWord } from "#util/shellWord.ts";

const NOW = "2026-12-28T12:00:00.000000Z";

function world(): World {
  return journeyCliWorld("mirror-journey-refile-cli-");
}

function conversation(w: World, id: string, journey: string | null): void {
  sql(
    w,
    "INSERT INTO conversations (id, started_at, interface, journey) VALUES (?, ?, 'test', ?)",
    id,
    NOW,
    journey,
  );
}

function memory(w: World, id: string, name: string, title: string, from: string | null): void {
  sql(
    w,
    "INSERT INTO memories (id, memory_type, title, content, journey, conversation_id, created_at) VALUES (?, 'note', ?, 'x', ?, ?, ?)",
    id,
    title,
    name,
    from,
    NOW,
  );
}

function task(w: World, id: string, name: string, title: string): void {
  sql(
    w,
    "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
    id,
    name,
    title,
    "2026-12-28T13:00:00.000000Z",
    NOW,
  );
}

/** Two journeys, and four names no journey has: each way the list has of placing one. */
function leftovers(w: World): void {
  add(w, "kobana");
  add(w, "mirror");
  conversation(w, "c-kobana", "kobana");
  conversation(w, "c-mirror", "mirror");
  memory(w, "m-1", "billing-api", "Retries back off", "c-kobana");
  memory(w, "m-2", "billing-api", "Retries back off", "c-kobana");
  task(w, "t-1", "billing-api", "Webhook retries on the billing API");
  memory(w, "m-3", "invoices", "Invoice numbers restart each year", "c-kobana");
  memory(w, "m-4", "old-site", "The landing page needs one call to action", "c-kobana");
  memory(w, "m-5", "old-site", "The landing page needs one call to action", "c-mirror");
  task(w, "t-2", "printer", "Buy toner");
}

/** Which journey each record is filed under, by its id. */
function filedUnder(w: World): Record<string, string | null> {
  const rows = JSON.parse(everyRow(w.dbPath)) as [string, Record<string, unknown>[]][];
  const records = new Map(rows);
  return Object.fromEntries(
    ["memories", "tasks"].flatMap((table) =>
      (records.get(table) ?? []).map((row) => [String(row.id), row.journey as string | null]),
    ),
  );
}

function archives(w: World): string[] {
  return readdirSync(join(w.homePath, "backups")).filter((name) => /^memory_.*\.zip$/u.test(name));
}

/** The commands an output prints, each as a person would copy it. */
function printed(stdout: string): string[] {
  return [...stdout.matchAll(/mirror journey refile [^\n]*/gu)].map((match) => match[0]);
}

test("`journey refile` lists the names no journey has, by where their memories came from, and changes nothing", () => {
  const w = world();
  leftovers(w);
  const before = state(w);
  const home = `--mirror-home ${shellWord(w.homePath)}`;

  const listed = w.run("journey", "refile");

  assert.equal(listed.stderr, "");
  assert.equal(listed.status, 0);
  assert.equal(
    listed.stdout,
    [
      "7 records are filed under 4 names no journey has. No journey shows them.",
      "",
      "Their memories came from conversations of 'kobana':",
      `  'billing-api'  2 memories, 1 task  "Webhook retries on the billing API"`,
      `  'invoices'     1 memory  "Invoice numbers restart each year"`,
      `  To file them there:  mirror journey refile billing-api invoices --to kobana ${home}`,
      "",
      "Its memories came from more than one place:",
      `  'old-site'     2 memories  "The landing page needs one call to action"`,
      "                 from conversations of 'kobana' (1) and 'mirror' (1)",
      "",
      "Nothing says where this came from:",
      `  'printer'      1 task  "Buy toner"`,
      "",
      `To file a name's records elsewhere:  mirror journey refile <name>... --to <slug> ${home}`,
      `To file them under no journey:       mirror journey refile <name>... --to-none ${home}`,
      "Each shows what it would change, and changes nothing until you add --apply.",
      "",
    ].join("\n"),
  );
  assert.deepEqual(state(w), before);
});

test("a home with nothing left over says so", () => {
  const w = world();
  add(w, "kobana");
  const listed = w.run("journey", "refile");
  assert.equal(listed.status, 0);
  assert.equal(
    listed.stdout,
    "Every record in this home is filed under a journey it has, or under none.\n",
  );
});

test("the command the list prints shows what it would file, and the command that prints files it", () => {
  const w = world();
  leftovers(w);
  const before = state(w);
  const home = `--mirror-home ${shellWord(w.homePath)}`;

  const command = printed(w.run("journey", "refile").stdout)[0] as string;
  const shown = w.paste(command);

  assert.equal(shown.stderr, "");
  assert.equal(shown.status, 0);
  const apply = `mirror journey refile billing-api invoices --to kobana --apply ${home}`;
  assert.equal(
    shown.stdout,
    [
      "Nothing has changed. This would file these records under 'kobana':",
      "",
      "  'billing-api': 2 memories and 1 task",
      "  'invoices': 1 memory",
      "",
      "Afterwards they are records of 'kobana' like any other, and nothing tells them apart.",
      "Mirror makes an archive of the home first. Restoring it is the way back.",
      "",
      "If you are an agent, stop here: show this to the person, and run the command only when they confirm.",
      "",
      "To file them, run:",
      `  ${apply}`,
      "",
    ].join("\n"),
  );
  assert.deepEqual(state(w), before);

  const filed = w.paste(apply);

  assert.equal(filed.stderr, "");
  assert.equal(filed.status, 0);
  // One archive, though the home had none and its own was due.
  const [archive, ...others] = archives(w);
  assert.deepEqual(others, []);
  const path = join(w.homePath, "backups", archive as string);
  assert.equal(
    filed.stdout,
    [
      "Filed under 'kobana': 3 memories and 1 task.",
      "Nothing is filed under 'billing-api' or 'invoices' any more.",
      `Archive: ${path} (verified)`,
      `2 names no journey has are left. To list them, run: mirror journey refile ${home}`,
      "",
    ].join("\n"),
  );
  assert.equal(verifyBackupArchive(path).valid, true);
  assert.deepEqual(filedUnder(w), {
    "m-1": "kobana",
    "m-2": "kobana",
    "m-3": "kobana",
    "m-4": "old-site",
    "m-5": "old-site",
    "t-1": "kobana",
    "t-2": "printer",
  });
});

test("`--to-none` leaves the records under no journey, and the last receipt says no name is left", () => {
  const w = world();
  task(w, "t-1", "printer", "Buy toner");

  const shown = w.bare("journey", "refile", "printer", "--to-none");
  assert.equal(
    shown.stdout,
    [
      "Nothing has changed. This would file these records under no journey:",
      "",
      "  'printer': 1 task",
      "",
      "Afterwards nothing says which name they were under.",
      "Mirror makes an archive of the home first. Restoring it is the way back.",
      "",
      "If you are an agent, stop here: show this to the person, and run the command only when they confirm.",
      "",
      "To file them, run:",
      "  mirror journey refile printer --to-none --apply",
      "",
    ].join("\n"),
  );

  const filed = w.paste("mirror journey refile printer --to-none --apply");
  assert.equal(filed.status, 0, filed.stderr);
  assert.match(
    filed.stdout,
    /^Filed under no journey: 1 task\.\nNothing is filed under 'printer' any more\.\n/u,
  );
  assert.match(filed.stdout, /\nNo name without a journey is left\.\n$/u);
  assert.deepEqual(filedUnder(w), { "t-1": null });
});

test("a name with a space, a quote, a dash in front, or that is a help flag is filed by the commands as printed", () => {
  const w = world();
  add(w, "kobana");
  conversation(w, "c-1", "kobana");
  const names = ["slug or null", "it's; touch PWNED", "--help", "-x", "--apply"];
  names.forEach((name, index) => {
    memory(w, `m-${index}`, name, "x", "c-1");
  });

  const command = printed(w.run("journey", "refile").stdout)[0] as string;
  assert.match(command, / --to kobana .* -- /u, "the names come after the options end");
  const shown = w.paste(command);
  assert.equal(shown.status, 0, shown.stderr);
  for (const name of names) assert.ok(shown.stdout.includes(name), name);

  const filed = w.paste(printed(shown.stdout)[0] as string);

  assert.equal(filed.status, 0, filed.stderr);
  assert.deepEqual([...new Set(Object.values(filedUnder(w)))], ["kobana"]);
});

test("a name that would break the line, or that a terminal would obey, is printed escaped, and named <name> in a command", () => {
  for (const [name, escaped] of [
    ["two\nlines", "'two\\nlines'"],
    ["red \u001b[31m", "'red \\x1b[31m'"],
    ["back\u202ewards", "'back\\u202ewards'"],
  ] as const) {
    const w = world();
    add(w, "kobana");
    conversation(w, "c-1", "kobana");
    memory(w, "m-1", name, "x", "c-1");

    const listed = w.run("journey", "refile").stdout;

    assert.ok(listed.includes(`  ${escaped}  1 memory`), listed);
    assert.ok(!listed.includes(name), "the name reaches the terminal as it is");
    assert.match(printed(listed)[0] as string, /^mirror journey refile <name> --to kobana /u);
  }
});

test("each refusal is one line saying what is in the way, exits 1, writes nothing, and makes no archive", () => {
  const w = world();
  leftovers(w);
  sql(
    w,
    "INSERT INTO exploratory_stories (id, journey, title, created_at, updated_at) VALUES ('e-1', 'printer', 'x', ?, ?)",
    NOW,
    NOW,
  );
  sql(
    w,
    "INSERT INTO _ext_bindings (extension_id, capability_id, target_kind, target_id, created_at) VALUES ('probe', 'context', 'journey', 'old-site', ?)",
    NOW,
  );
  const before = state(w);
  const nothing = "Error: nothing was refiled: ";
  for (const [args, reason] of [
    [
      ["mirror", "--to", "kobana"],
      "'mirror' is a journey, and its records stay with it. Run `mirror journey refile` to list the names no journey has.",
    ],
    [
      ["invoices", "nobody", "--to", "kobana"],
      "nothing is filed under 'nobody'. Run `mirror journey refile` to list the names that hold records.",
    ],
    [
      ["invoices", "--to", "gone"],
      "there is no journey 'gone'. Run `mirror journeys` to list this home's.",
    ],
    [
      ["printer", "--to-none"],
      "'printer' holds 1 explorer story, which only a journey can have. File it under one with --to.",
    ],
    [
      ["old-site", "--to", "kobana"],
      "'old-site' holds 1 extension binding, which a refile does not move. `mirror runtime diagnose` says what to do about it.",
    ],
  ] as const) {
    refuses(w, w.run("journey", "refile", ...args), `${nothing}${reason}`, before);
    refuses(w, w.run("journey", "refile", ...args, "--apply"), `${nothing}${reason}`, before);
  }
});

test("with no archive to be had, nothing is refiled", () => {
  const w = world();
  leftovers(w);
  // A file where the folder goes: no archive can be written.
  rmSync(join(w.homePath, "backups"), { recursive: true });
  writeFileSync(join(w.homePath, "backups"), "");
  const before = filedUnder(w);

  const refused = w.run("journey", "refile", "invoices", "--to", "kobana", "--apply");

  assert.equal(
    refused.stderr,
    "Error: nothing was refiled: the backup of the database could not be taken or verified. " +
      "Check the free space and the permissions of the home's backups folder.\n",
  );
  assert.equal(refused.status, 1);
  assert.deepEqual(filedUnder(w), before);
});

test("a refile that names no destination, two, or no name is a usage error", () => {
  const w = world();
  leftovers(w);
  const before = state(w);
  const usage =
    "usage: journey refile [<name>... (--to SLUG | --to-none) [--apply]] [--mirror-home PATH]\n";
  for (const [args, problem] of [
    [["invoices"], "one of the arguments --to --to-none is required"],
    [["invoices", "--apply"], "one of the arguments --to --to-none is required"],
    [
      ["invoices", "--to", "kobana", "--to-none"],
      "argument --to-none: not allowed with argument --to",
    ],
    [["--to", "kobana"], "the following arguments are required: name"],
    [["--apply"], "the following arguments are required: name"],
    [["invoices", "--too", "kobana"], "unrecognized arguments: --too"],
  ] as const) {
    const answer = w.run("journey", "refile", ...args);
    assert.equal(answer.stderr, `${usage}journey refile: error: ${problem}\n`, args.join(" "));
    assert.equal(answer.status, 2);
    assert.equal(answer.stdout, "");
  }
  assert.deepEqual(state(w), before);
});

test("`journey status refile` still reads a journey whose slug is `refile`", () => {
  const w = world();
  add(w, "refile");
  assert.match(w.run("journey", "status", "refile").stdout, /^=== journey: refile ===\n/u);
});

test("`journey refile --help` answers its usage, and lists nothing", () => {
  const w = world();
  leftovers(w);
  const help = w.run("journey", "refile", "--help");
  assert.equal(help.status, 0);
  assert.match(help.stdout, /^usage: /u);
  assert.match(
    help.stdout,
    /journey refile \[<name>\.\.\. \(--to SLUG \| --to-none\) \[--apply\]\]/u,
  );
  assert.ok(!help.stdout.includes("billing-api"));
});

test("`runtime diagnose` says so in a note, and answers the same with it and without it", () => {
  const w = world();
  add(w, "kobana");
  // Each run is one front-door log line, and a line that is not an error changes nothing here.
  const without = w.run("runtime", "diagnose");
  task(w, "t-1", "printer", "Buy toner");

  const said = w.run("runtime", "diagnose");

  const note =
    "\n[note] records_under_unknown_journeys: 1 record is filed under 1 name no journey has\n" +
    "No journey shows it. `mirror journey refile` lists it, and files it where you choose.\n";
  assert.ok(said.stdout.includes(note), said.stdout);
  assert.equal(said.stdout.replace(note, ""), without.stdout);
  assert.equal(said.status, without.status);
  assert.ok(!said.stdout.includes("printer"));
});
