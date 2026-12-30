// CV9.DS11.US1: `mirror journey create` and `mirror journey move`, end to end
// through the front door.
//
// Each verb runs the call Mirror Desktop runs, so the tree a host reads is the
// tree the CLI wrote. A refusal is one line on stderr, exit 1, and writes
// nothing: not a row, and not a file in `backups/`.

import assert from "node:assert/strict";
import { mkdirSync, realpathSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import {
  addJourneyTo as add,
  DESCRIPTION,
  journeyCliWorld,
  journeyPaths,
  assertRefused as refuses,
  sql,
  homeState as state,
  type JourneyCliWorld as World,
} from "#helpers/journeyCli.ts";

const NOW = "2026-11-30T12:00:00.000000Z";

/** A fresh home holds the template's journeys; these tests name their own. */
function world(): World {
  return journeyCliWorld("mirror-journey-create-move-cli-");
}

/** The paths of the journeys a test made, leaving the template's out. */
function paths(w: World, ...roots: string[]): string[] {
  return journeyPaths(w).filter((path) => roots.includes(path.split("/")[0] as string));
}

function metadata(w: World, slug: string): Record<string, unknown> {
  const db = new DatabaseSync(w.dbPath, { readOnly: true });
  try {
    const row = db
      .prepare("SELECT metadata FROM identity WHERE layer = 'journey' AND key = ?")
      .get(slug);
    return JSON.parse(String(row?.metadata)) as Record<string, unknown>;
  } finally {
    db.close();
  }
}

// --- create -------------------------------------------------------------------

test("`journey create <slug> --description` creates a root journey named from its slug, and says the next step", () => {
  const w = world();

  const created = w.run("journey", "create", "kobana-mcp", "--description", DESCRIPTION);

  assert.equal(created.stderr, "");
  assert.equal(created.status, 0);
  assert.equal(
    created.stdout,
    "Created journey 'kobana-mcp', named 'Kobana Mcp', at the root.\n" +
      "To give it a project folder, run: mirror journey set-path kobana-mcp /path/to/project\n",
  );
  assert.deepEqual(paths(w, "kobana-mcp"), ["kobana-mcp"]);
  assert.equal(metadata(w, "kobana-mcp").display_name, "Kobana Mcp");
  // The journey is the one `mirror journeys` lists and `mirror journey` reads.
  assert.match(w.run("journeys").stdout, /\*\*kobana-mcp\*\* \(active\)/u);
  assert.match(w.run("journey", "kobana-mcp").stdout, /^=== journey: kobana-mcp ===\n/u);
});

test("a journey created under a name that already carried records says what it took (CR250)", () => {
  const w = world();
  for (const [table, id] of [
    ["memories", "m-1"],
    ["memories", "m-2"],
    ["tasks", "t-1"],
  ] as const) {
    sql(
      w,
      table === "tasks"
        ? "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES (?, 'billing-api', 'x', ?, ?)"
        : "INSERT INTO memories (id, journey, title, memory_type, content, created_at) VALUES (?, 'billing-api', 'x', 'note', ?, ?)",
      id,
      NOW,
      NOW,
    );
  }
  sql(
    w,
    "INSERT INTO _ext_bindings (extension_id, capability_id, target_kind, target_id, created_at) VALUES ('probe', 'context', 'journey', 'billing-api', ?)",
    NOW,
  );

  const created = w.run("journey", "create", "billing-api", "--description", DESCRIPTION);

  assert.equal(created.stderr, "");
  assert.equal(created.status, 0);
  assert.equal(
    created.stdout,
    "Created journey 'billing-api', named 'Billing Api', at the root.\n" +
      "It took what was already filed under that name: 1 extension binding, 2 memories, and 1 task.\n" +
      "To give it a project folder, run: mirror journey set-path billing-api /path/to/project\n",
  );
});

test("a journey created again after a deletion took nothing: a closed session's mode is history (CR250)", () => {
  const w = world();
  add(w, "billing");
  sql(
    w,
    `INSERT INTO runtime_sessions (session_id, active, started_at, updated_at, metadata) VALUES ('s-1', 0, ?, ?, '{"operating_mode": {"mode": "Builder Mode", "active_journey": "billing"}}')`,
    NOW,
    NOW,
  );
  const command = /mirror journey delete billing --confirm \S+/u.exec(
    w.bare("journey", "delete", "billing").stdout,
  )?.[0];
  assert.equal(w.paste(command as string).status, 0);

  const created = w.run("journey", "create", "billing", "--description", DESCRIPTION);

  assert.equal(created.status, 0, created.stderr);
  assert.ok(!created.stdout.includes("It took"), created.stdout);
});

test("`--name`, `--parent` and `--path` are taken as given, and a journey with a folder is told how to load it", () => {
  const w = world();
  add(w, "kobana");
  add(w, "kobana-sales", "kobana");
  const project = join(w.root, "billing-repo");
  mkdirSync(project);

  const created = w.run(
    "journey",
    "create",
    "billing",
    "--name",
    "Billing & Invoices",
    "--description",
    DESCRIPTION,
    "--parent",
    "kobana",
    "--path",
    project,
  );

  assert.equal(created.stderr, "");
  assert.equal(created.status, 0);
  assert.equal(
    created.stdout,
    `Created journey 'billing', named 'Billing & Invoices', under 'kobana', with the project folder ${realpathSync(project)}.\n` +
      "To start working in it, run: mirror build load billing\n",
  );
  // Last among its new siblings.
  assert.deepEqual(paths(w, "kobana"), ["kobana", "kobana/kobana-sales", "kobana/billing"]);
  assert.equal(metadata(w, "billing").project_path, realpathSync(project));
});

test("a journey that cannot be created is refused in one line, and nothing is written", () => {
  const w = world();
  add(w, "kobana");
  const notADirectory = join(w.homePath, "memory.db");
  const link = join(w.root, "link");
  symlinkSync(w.root, link);
  const before = state(w);
  const create = (slug: string, ...options: string[]) =>
    w.run("journey", "create", slug, "--description", DESCRIPTION, ...options);

  refuses(
    w,
    create("My Trip"),
    "Error: no journey was created: 'My Trip' is not a journey slug. Use lowercase letters, " +
      "digits, and single hyphens, up to 80 characters, for example 'my-trip'.",
    before,
  );
  refuses(
    w,
    create("kobana"),
    "Error: no journey was created: 'kobana' is already a journey. " +
      "Choose another slug, or see it with `mirror journey kobana`.",
    before,
  );
  refuses(
    w,
    create("ab"),
    "Error: no journey was created: 'ab' is already a journey, or is not a slug a journey can take. " +
      "A slug has 3 to 80 characters: lowercase letters, digits, and single hyphens.",
    before,
  );
  refuses(
    w,
    create("billing", "--parent", "nowhere"),
    "Error: no journey was created: there is no journey 'nowhere' to put it under. " +
      "Run `mirror journeys` to list this home's.",
    before,
  );
  refuses(
    w,
    w.run("journey", "create", "billing", "--description", "Too short."),
    "Error: no journey was created: a description has at least 20 characters, and at most 4000.",
    before,
  );
  refuses(
    w,
    create("billing", "--name", "   "),
    "Error: no journey was created: a name has at least 1 character, and at most 160.",
    before,
  );
  for (const path of [notADirectory, join(w.root, "absent"), link]) {
    refuses(
      w,
      create("billing", "--path", path),
      "Error: no journey was created: the path has to be an existing directory, and not a symbolic link.",
      before,
    );
  }
});

test("a `create` that is missing its slug or its description is a usage error", () => {
  const w = world();
  const before = state(w);
  const usage =
    "usage: journey create <slug> --description TEXT [--name NAME] [--parent SLUG] [--path DIR] [--mirror-home PATH]\n";

  for (const [args, error] of [
    [["--description", DESCRIPTION], "the following arguments are required: slug"],
    [["billing"], "the following arguments are required: --description"],
    [["billing", "extra", "--description", DESCRIPTION], "unrecognized arguments: extra"],
    [
      ["billing", "--description", DESCRIPTION, "--position", "0"],
      "unrecognized arguments: --position",
    ],
  ] as const) {
    const result = w.bare("journey", "create", ...args);
    assert.equal(result.stderr, `${usage}journey create: error: ${error}\n`, args.join(" "));
    assert.equal(result.status, 2);
    assert.equal(result.stdout, "");
  }
  assert.deepEqual(state(w), before);
});

// --- move ---------------------------------------------------------------------

/** `kia` with two children and records, `kobana` with one child, and `kadu` alone. */
function tree(w: World): void {
  add(w, "kia");
  add(w, "kia-backend", "kia");
  add(w, "kia-desktop", "kia");
  add(w, "kobana");
  add(w, "kobana-sales", "kobana");
  add(w, "kadu");
  for (const [id, journey] of [
    ["1", "kia"],
    ["2", "kia-backend"],
  ] as const) {
    sql(
      w,
      "INSERT INTO conversations (id, started_at, interface, journey) VALUES (?, ?, 'test', ?)",
      `c-${id}`,
      NOW,
      journey,
    );
    sql(
      w,
      "INSERT INTO memories (id, memory_type, title, content, journey, created_at) VALUES (?, 'note', 'x', 'x', ?, ?)",
      `m-${id}`,
      journey,
      NOW,
    );
    sql(
      w,
      "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES (?, ?, 'x', ?, ?)",
      `t-${id}`,
      journey,
      NOW,
      NOW,
    );
    sql(
      w,
      "INSERT INTO attachments (id, journey_id, name, content, created_at, updated_at) VALUES (?, ?, 'x.md', 'x', ?, ?)",
      `a-${id}`,
      journey,
      NOW,
      NOW,
    );
  }
}

/** Every record and the journey it is filed under: what a move must not change. */
function records(w: World): string[] {
  const db = new DatabaseSync(w.dbPath, { readOnly: true });
  try {
    return db
      .prepare(
        `SELECT 'conversation ' || id || ' in ' || journey AS filed FROM conversations
         UNION ALL SELECT 'memory ' || id || ' in ' || journey FROM memories
         UNION ALL SELECT 'task ' || id || ' in ' || journey FROM tasks
         UNION ALL SELECT 'attachment ' || id || ' in ' || journey_id FROM attachments
         ORDER BY 1`,
      )
      .all()
      .map((row) => String(row.filed));
  } finally {
    db.close();
  }
}

test("`journey move <slug> --parent` puts a journey last under another, with its children and its records", () => {
  const w = world();
  tree(w);
  const filed = records(w);
  assert.equal(filed.length, 8);

  const moved = w.run("journey", "move", "kia", "--parent", "kobana");

  assert.equal(moved.stderr, "");
  assert.equal(moved.status, 0);
  assert.equal(moved.stdout, "Moved journey 'kia' under 'kobana'.\n");
  assert.deepEqual(paths(w, "kobana", "kia"), [
    "kobana",
    "kobana/kobana-sales",
    "kobana/kia",
    "kobana/kia/kia-backend",
    "kobana/kia/kia-desktop",
  ]);
  assert.deepEqual(records(w), filed);
});

test("`--root` moves a journey back to the root, last among the roots", () => {
  const w = world();
  tree(w);
  assert.equal(w.run("journey", "move", "kia", "--parent", "kobana").status, 0);

  const moved = w.run("journey", "move", "kia", "--root");

  assert.equal(moved.stderr, "");
  assert.equal(moved.status, 0);
  assert.equal(moved.stdout, "Moved journey 'kia' to the root.\n");
  assert.deepEqual(paths(w, "kia"), ["kia", "kia/kia-backend", "kia/kia-desktop"]);
  assert.equal(
    journeyPaths(w)
      .filter((path) => !path.includes("/"))
      .at(-1),
    "kia",
  );
});

test("a move to where the journey already is says so, exits 0, and writes nothing", () => {
  const w = world();
  tree(w);
  const before = state(w);

  const under = w.run("journey", "move", "kia-backend", "--parent", "kia");
  assert.equal(under.stdout, "Journey 'kia-backend' is already under 'kia'. Nothing changed.\n");
  assert.equal(under.stderr, "");
  assert.equal(under.status, 0);

  const root = w.run("journey", "move", "kadu", "--root");
  assert.equal(root.stdout, "Journey 'kadu' is already at the root. Nothing changed.\n");
  assert.equal(root.stderr, "");
  assert.equal(root.status, 0);

  assert.deepEqual(state(w), before);
});

test("a move that would make a cycle, or names a journey that is not there, is refused in one line", () => {
  const w = world();
  tree(w);
  assert.equal(w.run("journey", "move", "kia", "--parent", "kobana").status, 0);
  const before = state(w);
  const cycle = (parent: string) =>
    `Error: no journey was moved: 'kobana' cannot go under '${parent}'. ` +
    "A journey cannot be under itself or under one of its descendants.";

  refuses(w, w.run("journey", "move", "kobana", "--parent", "kobana"), cycle("kobana"), before);
  refuses(w, w.run("journey", "move", "kobana", "--parent", "kia"), cycle("kia"), before);
  refuses(
    w,
    w.run("journey", "move", "kobana", "--parent", "kia-desktop"),
    cycle("kia-desktop"),
    before,
  );
  refuses(
    w,
    w.run("journey", "move", "nowhere", "--root"),
    "Error: no journey was moved: there is no journey 'nowhere'. " +
      "Run `mirror journeys` to list this home's.",
    before,
  );
  refuses(
    w,
    w.run("journey", "move", "kadu", "--parent", "nowhere"),
    "Error: no journey was moved: there is no journey 'nowhere' to put it under. " +
      "Run `mirror journeys` to list this home's.",
    before,
  );
});

test("a `move` names exactly one destination, or it is a usage error", () => {
  const w = world();
  tree(w);
  const before = state(w);
  const usage = "usage: journey move <slug> (--parent SLUG | --root) [--mirror-home PATH]\n";

  for (const [args, error] of [
    [["--root"], "the following arguments are required: slug"],
    [["kia"], "one of the arguments --parent --root is required"],
    [
      ["kia", "--parent", "kobana", "--root"],
      "argument --root: not allowed with argument --parent",
    ],
    [["kia", "kobana"], "unrecognized arguments: kobana"],
    [["kia", "--root", "--position", "0"], "unrecognized arguments: --position"],
  ] as const) {
    const result = w.bare("journey", "move", ...args);
    assert.equal(result.stderr, `${usage}journey move: error: ${error}\n`, args.join(" "));
    assert.equal(result.status, 2);
    assert.equal(result.stdout, "");
  }
  assert.deepEqual(state(w), before);
});

test("`journey status create` and `journey status move` still read journeys with those slugs", () => {
  const w = world();
  add(w, "create");
  add(w, "move");

  for (const slug of ["create", "move"]) {
    const status = w.run("journey", "status", slug);
    assert.equal(status.status, 0, status.stderr);
    assert.match(status.stdout, new RegExp(`^=== journey: ${slug} ===\\n`, "u"));
  }
});
