// CV22.DS7.TS3 plateau 3b — `runtime diagnose`, graded against the Python
// oracle over the same fixture mirror homes the golden was generated from.
//
// Finding ORDER is part of the render, so every scenario compares the whole
// rendered diagnosis rather than a set of codes.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  closeSync,
  mkdirSync,
  openSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { KNOWN_MIGRATION_IDS } from "#db/schemaState.ts";
import { checksum } from "#extensions/migrations.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";
import {
  archiveOverdueFindings,
  backupsLocationNotes,
  type DriftFinding,
  deferredCloseTailFindings,
  diagnoseRuntime,
  extractionReasoningFindings,
  frontDoorErrorFindings,
  identityKeyFindings,
  loosePermissionFindings,
  openRouterKeyFindings,
  orphanedJourneyReferenceFindings,
  probeModelPins,
  ReplayModelCatalogProvider,
  renderRuntimeDiagnosis,
  rootStateFindings,
  unknownJourneyNotes,
} from "#runtime/diagnose.ts";
import { buildRuntimeStatus, type RuntimeStatusReport } from "#runtime/status.ts";

const GOLDEN_PATH = new URL("../goldens/runtime-diagnose.golden.json", import.meta.url);

interface Scenario {
  findings: DriftFinding[];
  render: string;
  exit_code: number;
}

interface Golden {
  meta: { fixture_version: string; python_migration_ids: string[] };
  scenarios: Record<string, Scenario>;
}

const golden: Golden = JSON.parse(readFileSync(GOLDEN_PATH, "utf8"));
const PYTHON_IDS = golden.meta.python_migration_ids;
// A CURRENT database since CV22.DS10.TS5 (F19): every migration this core
// knows, not the oracle's sixteen. The frozen golden was hand-edited to match
// -- see test/goldens/README.md.
const CURRENT_IDS = [...KNOWN_MIGRATION_IDS];
const MIGRATION_SQL =
  "CREATE TABLE IF NOT EXISTS ext_demo_widget_notes (id INTEGER PRIMARY KEY);\n";
const ENV = { MEMORY_ENV: undefined } as NodeJS.ProcessEnv;

const GIT_ENV = {
  ...process.env,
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

function git(cwd: string, ...args: string[]): void {
  execFileSync("git", args, { cwd, env: GIT_ENV, encoding: "utf8" });
}

function createDatabase(path: string, migrationIds: string[]): void {
  const db = new DatabaseSync(path);
  db.exec("CREATE TABLE _migrations (id TEXT PRIMARY KEY, applied_at TEXT)");
  const insert = db.prepare("INSERT INTO _migrations (id, applied_at) VALUES (?, ?)");
  for (const id of migrationIds) insert.run(id, "2026-09-01T12:00:00+00:00");
  db.close();
}

const FTS_ROW_COUNT = 200;
const PAGE_SIZE = 4096;

function addHealthyFts(path: string): void {
  const db = new DatabaseSync(path);
  db.exec("CREATE TABLE memories (id INTEGER PRIMARY KEY, content TEXT)");
  const insert = db.prepare("INSERT INTO memories VALUES (?, ?)");
  for (let i = 1; i < FTS_ROW_COUNT; i += 1) insert.run(i, `word${i} hello world mirror`);
  db.exec(
    "CREATE VIRTUAL TABLE memories_fts USING fts5(content, content='memories', content_rowid='id')",
  );
  db.exec("INSERT INTO memories_fts(memories_fts) VALUES('rebuild')");
  db.close();
}

/**
 * The generator's recipe: zero every page after the first, with plain file
 * I/O. Not SQL -- node:sqlite refuses to write FTS5 shadow tables at all
 * (`table memories_fts_data may not be modified`), so the obvious corruption
 * recipe is one this test could never rebuild. Bytes are something both cores
 * can write identically, which is what makes the scenario gradeable.
 */
function corruptFts(path: string): void {
  const size = statSync(path).size;
  const handle = openSync(path, "r+");
  try {
    writeSync(handle, Buffer.alloc(size - PAGE_SIZE), 0, size - PAGE_SIZE, PAGE_SIZE);
  } finally {
    closeSync(handle);
  }
}

function addDecoyFtsTable(path: string): void {
  const db = new DatabaseSync(path);
  db.exec("CREATE TABLE memories_fts (rowid INTEGER, content TEXT)");
  db.close();
}

/** The generator's log recipe: 1h and 2h old ERRORs count; 30h old does not. */
function writeFrontDoorLog(path: string, now: Date): void {
  const stamp = (hours: number): string =>
    new Date(now.getTime() - hours * 3_600_000).toISOString();
  const lines = [
    `${stamp(1)}\tERROR\twelcome\tts\texit=1\tbackup_failed`,
    `${stamp(2)}\tERROR\tsearch\tpython\texit=2\tschema_guard`,
    `${stamp(30)}\tERROR\tsearch\tts\texit=1\told_and_outside_the_window`,
    `${stamp(0.5)}\tINFO\twelcome\tts\texit=0\t`,
    "not a log line at all",
    "garbage-timestamp\tERROR\tsearch\tts\texit=1\tunparseable",
  ];
  writeFileSync(path, `${lines.join("\n")}\n`);
}

function buildCommandSkill(root: string, id: string): string {
  const directory = join(root, id);
  mkdirSync(directory, { recursive: true });
  writeFileSync(
    join(directory, "skill.yaml"),
    `id: ${id}\nname: ${id}\ncategory: extension\nkind: command-skill\n` +
      `summary: a fixture extension\nentrypoint:\n  module: handler\n` +
      `runtimes:\n  pi:\n    command_name: ext-${id}\n`,
  );
  writeFileSync(join(directory, "handler.py"), "# fixture\n");
  return directory;
}

interface Fixture {
  root: string;
  repo: string;
  homes: Map<string, string>;
  homesRoot: string;
  cleanup: () => void;
}

function fixture(now: Date): Fixture {
  const root = tempDir("runtime-diagnose-");
  const homes = new Map<string, string>();

  const repo = join(root, "repo");
  mkdirSync(repo, { recursive: true });
  git(repo, "init", "--initial-branch=stable");
  writeFileSync(join(repo, "README.md"), "fixture\n");
  git(repo, "add", ".");
  git(repo, "commit", "-m", "fixture");

  // The oracle's fixture homes are owner-only; without the same posture every
  // scenario would grow a `loose_permissions` finding the golden does not have.
  const home = (name: string, migrations?: string[]): string => {
    const path = join(root, name);
    mkdirSync(path, { recursive: true });
    chmodSync(path, 0o700);
    if (migrations !== undefined) {
      createDatabase(join(path, "memory.db"), migrations);
      chmodSync(join(path, "memory.db"), 0o600);
    }
    return path;
  };

  homes.set("clean", home("home-clean", CURRENT_IDS));

  const loose = home("home-loose-perms", CURRENT_IDS);
  chmodSync(loose, 0o755);
  chmodSync(join(loose, "memory.db"), 0o644);
  homes.set("loose_permissions", loose);

  const errors = home("home-front-door-errors", CURRENT_IDS);
  writeFrontDoorLog(join(errors, "front-door.log"), now);
  homes.set("front_door_errors", errors);

  const healthy = home("home-fts-healthy", CURRENT_IDS);
  addHealthyFts(join(healthy, "memory.db"));
  homes.set("fts_healthy", healthy);

  const decoy = home("home-fts-decoy", CURRENT_IDS);
  addDecoyFtsTable(join(decoy, "memory.db"));
  homes.set("fts_decoy_table", decoy);

  const corrupt = home("home-page-corruption", CURRENT_IDS);
  addHealthyFts(join(corrupt, "memory.db"));
  corruptFts(join(corrupt, "memory.db"));
  homes.set("database_page_corruption", corrupt);

  homes.set("database_missing", home("home-db-missing"));
  homes.set("git_dirty", home("home-git-dirty", CURRENT_IDS));
  homes.set("core_migrations_pending", home("home-core-pending", PYTHON_IDS.slice(0, 14)));
  homes.set(
    "core_migrations_unknown",
    home("home-core-unknown", [...CURRENT_IDS, "999_from_the_future"]),
  );

  const ext = home("home-ext", CURRENT_IDS);
  const broken = join(ext, "extensions", "demo-broken");
  mkdirSync(broken, { recursive: true });
  writeFileSync(
    join(broken, "skill.yaml"),
    "id: demo-broken\nname: demo\ncategory: extension\nkind: command-skill\n",
  );
  const widget = buildCommandSkill(join(ext, "extensions"), "demo-widget");
  mkdirSync(join(widget, "migrations"), { recursive: true });
  writeFileSync(
    join(widget, "migrations", "001_init.sql"),
    MIGRATION_SQL.replace("notes", "renamed"),
  );
  writeFileSync(join(widget, "migrations", "002_pending.sql"), MIGRATION_SQL);
  const extDb = new DatabaseSync(join(ext, "memory.db"));
  extDb.exec(
    "CREATE TABLE _ext_migrations (extension_id TEXT, filename TEXT, checksum TEXT, applied_at TEXT)",
  );
  const insertExt = extDb.prepare("INSERT INTO _ext_migrations VALUES (?, ?, ?, ?)");
  for (const filename of ["001_init.sql", "003_vanished.sql"]) {
    insertExt.run("demo-widget", filename, checksum(MIGRATION_SQL), "2026-09-01T12:00:00+00:00");
  }
  extDb.close();
  homes.set("extension_findings", ext);

  homes.set("root_state", home("home-root-state", CURRENT_IDS));
  const homesRoot = join(root, "homes-root");
  mkdirSync(homesRoot, { recursive: true });
  writeFileSync(join(homesRoot, "stray-notes.md"), "legacy\n");
  mkdirSync(join(homesRoot, "backups"), { recursive: true });
  mkdirSync(join(homesRoot, "some-user"), { recursive: true });
  writeFileSync(join(homesRoot, ".DS_Store"), "noise\n");

  return {
    root,
    repo,
    homes,
    homesRoot,
    cleanup: () => rmSync(root, { recursive: true, force: true }),
  };
}

function reportFor(f: Fixture, home: string | null): RuntimeStatusReport {
  return buildRuntimeStatus({
    start: f.repo,
    mirrorHome: home,
    env: home === null ? { MIRROR_HOME: undefined, MIRROR_USER: undefined } : ENV,
    version: golden.meta.fixture_version,
    nodeVersion: "<node-version>",
    install: { kind: "clone", repository: f.repo },
    // CR185: the not-configured sentence names what is found under the OS home,
    // so the unconfigured scenario reads an empty one, never the developer's.
    osHome: join(f.root, "os-home"),
  });
}

/** The CLI's composition: diagnose + root state + the model-pin probe. */
async function diagnoseScenario(
  f: Fixture,
  label: string,
  now: Date,
): Promise<{ render: string; findings: DriftFinding[] }> {
  const home = label === "mirror_home_missing" ? null : (f.homes.get(label) as string);
  const report = reportFor(f, home);
  const entries =
    label === "git_dirty"
      ? [
          { status: " M", path: "src/memory/cli/runtime.py" },
          { status: "??", path: "scratch.txt" },
          { status: "??", path: "pi-session-2026-09-08.html" },
        ]
      : [];
  let findings = diagnoseRuntime(report, entries, { now, configFile: null });
  if (label === "root_state") findings = [...findings, ...rootStateFindings(f.homesRoot)];
  // No provider: inconclusive, matching the oracle without a key.
  findings = [...findings, ...(await probeModelPins(null, "google/gemini-2.5-flash-lite"))];
  return { render: renderRuntimeDiagnosis(findings).replaceAll(f.root, "<root>"), findings };
}

test("every diagnose scenario renders exactly as the oracle renders it", async () => {
  const now = new Date();
  const f = fixture(now);
  try {
    for (const [label, scenario] of Object.entries(golden.scenarios)) {
      const actual = await diagnoseScenario(f, label, now);
      assert.equal(actual.render, scenario.render, `render mismatch in scenario ${label}`);
      assert.equal(
        actual.findings.length === 0 ? 0 : 1,
        scenario.exit_code,
        `exit code mismatch in scenario ${label}`,
      );
    }
  } finally {
    f.cleanup();
  }
});

test("the two cores describe a broken index with the same driver text", async () => {
  // This was expected to be a third recorded divergence: the finding embeds
  // the DRIVER's message and the cores link different SQLite builds. For every
  // corruption both cores can construct, they agree exactly -- so both FTS
  // scenarios are graded byte for byte by the scenario sweep above, and this
  // test pins the two messages that agreement rests on.
  const now = new Date();
  const f = fixture(now);
  try {
    const decoy = await diagnoseScenario(f, "fts_decoy_table", now);
    assert.equal(
      (decoy.findings[0] as DriftFinding).detail,
      "FTS query failed (no such column: memories_fts); the index may be corrupt or desynced",
    );

    const corrupt = await diagnoseScenario(f, "database_page_corruption", now);
    assert.equal(
      (corrupt.findings[0] as DriftFinding).detail,
      "FTS query failed (vtable constructor failed: memories_fts); " +
        "the index may be corrupt or desynced",
    );

    // The residual difference lives only where node:sqlite REFUSES to go:
    // writing an FTS5 shadow table, which is how the divergent messages
    // ("database disk image is malformed" vs "fts5: corruption found reading
    // blob N...") are produced. That refusal is a safety property, and it is
    // asserted here so a future driver change that loosens it is noticed.
    const db = new DatabaseSync(join(f.homes.get("fts_healthy") as string, "memory.db"));
    try {
      assert.throws(
        () => db.exec("DELETE FROM memories_fts_data WHERE id > 1"),
        /memories_fts_data may not be modified/,
      );
    } finally {
      db.close();
    }
  } finally {
    f.cleanup();
  }
});

test("the front-door window counts only errors inside the last 24h", () => {
  const now = new Date("2026-09-08T12:00:00.000Z");
  const f = fixture(now);
  try {
    const report = reportFor(f, f.homes.get("front_door_errors") as string);
    assert.equal(frontDoorErrorFindings(report, now).length, 1);
    assert.match(
      (frontDoorErrorFindings(report, now)[0] as DriftFinding).detail,
      /^2 front-door error\(s\) in the last 24h \(/,
    );

    // Roll the clock forward past the 2h-old error: the count drops to one.
    const later = new Date(now.getTime() + 23 * 3_600_000);
    assert.match(
      (frontDoorErrorFindings(report, later)[0] as DriftFinding).detail,
      /^1 front-door error\(s\)/,
    );
    // Past all of them: the finding disappears rather than reporting zero.
    const muchLater = new Date(now.getTime() + 48 * 3_600_000);
    assert.deepEqual(frontDoorErrorFindings(report, muchLater), []);
  } finally {
    f.cleanup();
  }
});

test("the model-pin probe warns only on a confirmed-missing pin", async () => {
  // No provider and a failing provider are both INCONCLUSIVE: diagnose stays
  // green offline, which is the whole reason the oracle swallows every error.
  assert.deepEqual(await probeModelPins(null, "google/gemini-2.5-flash-lite"), []);
  const failing = {
    listAvailableModels: () => Promise.reject(new Error("offline")),
  };
  assert.deepEqual(await probeModelPins(failing, "google/gemini-2.5-flash-lite"), []);

  // A catalog that HAS the pin is silent...
  const present = new ReplayModelCatalogProvider(["google/gemini-2.5-flash-lite", "other/model"]);
  assert.deepEqual(await probeModelPins(present, "google/gemini-2.5-flash-lite"), []);

  // ...and only a catalog that answers WITHOUT it warns.
  const absent = new ReplayModelCatalogProvider(["other/model"]);
  const findings = await probeModelPins(absent, "google/gemini-2.5-flash-lite");
  assert.equal(findings.length, 1);
  assert.equal((findings[0] as DriftFinding).code, "model_pin_unresolved");
  assert.equal(
    (findings[0] as DriftFinding).detail,
    "google/gemini-2.5-flash-lite is not available on OpenRouter",
  );
});

test("the homes root tolerates user homes and dotfiles, and only those", () => {
  const now = new Date();
  const f = fixture(now);
  try {
    const findings = rootStateFindings(f.homesRoot);
    assert.deepEqual(
      findings.map((finding) => finding.detail.replaceAll(f.root, "<root>")),
      ["<root>/homes-root/backups", "<root>/homes-root/stray-notes.md"],
    );
  } finally {
    f.cleanup();
  }
});

// --- CR104: keys that predate the grammar are reported, never rewritten -----------

function homeWithIdentity(rows: readonly (readonly [string, string])[]): {
  dbPath: string;
  cleanup: () => void;
} {
  const root = tempDir("diagnose-identity-keys-");
  const dbPath = join(root, "memory.db");
  const db = new DatabaseSync(dbPath);
  db.exec("CREATE TABLE identity (layer TEXT NOT NULL, key TEXT NOT NULL, UNIQUE(layer, key))");
  const insert = db.prepare("INSERT INTO identity (layer, key) VALUES (?, ?)");
  for (const [layer, key] of rows) insert.run(layer, key);
  db.close();
  return { dbPath, cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

test("CR104: each journey or persona key outside the grammar is one finding", () => {
  const home = homeWithIdentity([
    ["journey", "mirror-ts-core"],
    ["journey", "x;touch PWNED"],
    ["persona", "Mixed_Case"],
    ["persona", "engineer"],
    ["journey", "a\n\u001b[31mb"],
    ["journey", "a\u202eb"],
    ["ego", "Anything Goes"],
  ]);
  try {
    const findings = identityKeyFindings({ db_path: home.dbPath, db_exists: true });
    assert.deepEqual(
      findings.map((finding) => [finding.subject, finding.detail]),
      [
        ["journey", "'a\\n\\x1b[31mb'"],
        ["journey", "'a\\u202eb'"],
        ["journey", "'x;touch PWNED'"],
        ["persona", "'Mixed_Case'"],
      ],
    );
    for (const finding of findings) {
      assert.equal(finding.code, "identity_key_outside_grammar");
      assert.equal(finding.severity, "attention");
      assert.equal(finding.repair_route, "manual review");
      assert.match(finding.recommendation, /shell command/u);
    }
    const render = renderRuntimeDiagnosis(findings);
    assert.ok(
      render.includes(
        "[attention] identity_key_outside_grammar: 'x;touch PWNED'\nSubject: journey\n",
      ),
      render,
    );
  } finally {
    home.cleanup();
  }
});

test("CR104: a database without such a key, or without an identity table, reports nothing", () => {
  const clean = homeWithIdentity([
    ["journey", "mirror-ts-core"],
    ["persona", "engineer"],
  ]);
  try {
    assert.deepEqual(identityKeyFindings({ db_path: clean.dbPath, db_exists: true }), []);
    assert.deepEqual(identityKeyFindings({ db_path: null, db_exists: false }), []);
    const bare = join(clean.dbPath, "..", "bare.db");
    new DatabaseSync(bare).close();
    assert.deepEqual(identityKeyFindings({ db_path: bare, db_exists: true }), []);
  } finally {
    clean.cleanup();
  }
});

// --- CV9.DS11.US1: what a deleted Journey left behind is reported, never removed ---

function homeWithJourneyMachinery(
  journeys: readonly string[],
  bindings: readonly (readonly [string, string, string, string | null])[],
  descriptors: readonly (readonly [string, string])[],
): { dbPath: string; cleanup: () => void } {
  const home = homeWithIdentity(journeys.map((key) => ["journey", key] as const));
  const db = new DatabaseSync(home.dbPath);
  db.exec(
    "CREATE TABLE _ext_bindings (extension_id TEXT NOT NULL, capability_id TEXT NOT NULL, " +
      "target_kind TEXT NOT NULL, target_id TEXT, created_at TEXT NOT NULL)",
  );
  db.exec(
    "CREATE TABLE identity_descriptors (layer TEXT NOT NULL, key TEXT NOT NULL, " +
      "descriptor TEXT NOT NULL, generated_at TEXT NOT NULL)",
  );
  const bind = db.prepare("INSERT INTO _ext_bindings VALUES (?, ?, ?, ?, 't')");
  for (const binding of bindings) bind.run(...binding);
  const describe = db.prepare("INSERT INTO identity_descriptors VALUES (?, ?, 'x', 't')");
  for (const descriptor of descriptors) describe.run(...descriptor);
  db.close();
  return home;
}

test("a binding or a descriptor whose journey has no identity row is one finding each", () => {
  const home = homeWithJourneyMachinery(
    ["kept"],
    [
      ["mailbox", "inbox", "journey", "gone"],
      ["mailbox", "inbox", "journey", "kept"],
      ["drive", "files", "journey", "x;touch PWNED"],
      // A persona's binding and a global one are not a Journey's.
      ["mailbox", "inbox", "persona", "gone"],
      ["mailbox", "inbox", "global", null],
    ],
    [
      ["journey", "gone"],
      ["journey", "kept"],
      ["persona", "gone"],
    ],
  );
  try {
    const findings = orphanedJourneyReferenceFindings({ db_path: home.dbPath, db_exists: true });
    assert.deepEqual(
      findings.map((finding) => [finding.subject, finding.detail]),
      [
        ["extension binding", "'drive/files' is bound to journey 'x;touch PWNED'"],
        ["extension binding", "'mailbox/inbox' is bound to journey 'gone'"],
        ["routing descriptor", "generated for journey 'gone'"],
      ],
    );
    for (const finding of findings) {
      assert.equal(finding.code, "orphaned_journey_reference");
      assert.equal(finding.severity, "attention");
      assert.equal(finding.repair_route, "manual review");
      assert.match(finding.recommendation, /no journey has this key/u);
    }
    assert.match((findings[0] as DriftFinding).recommendation, /ext <extension> unbind/u);
    assert.ok(
      renderRuntimeDiagnosis(findings).includes(
        "[attention] orphaned_journey_reference: 'mailbox/inbox' is bound to journey 'gone'\n" +
          "Subject: extension binding\n",
      ),
    );
  } finally {
    home.cleanup();
  }
});

test("a home with no such reference, or without those tables, reports nothing", () => {
  const clean = homeWithJourneyMachinery(
    ["kept"],
    [["mailbox", "inbox", "journey", "kept"]],
    [["journey", "kept"]],
  );
  try {
    const none: DriftFinding[] = [];
    assert.deepEqual(
      orphanedJourneyReferenceFindings({ db_path: clean.dbPath, db_exists: true }),
      none,
    );
    assert.deepEqual(orphanedJourneyReferenceFindings({ db_path: null, db_exists: false }), none);
    const bare = join(clean.dbPath, "..", "bare.db");
    new DatabaseSync(bare).close();
    assert.deepEqual(orphanedJourneyReferenceFindings({ db_path: bare, db_exists: true }), none);
  } finally {
    clean.cleanup();
  }
});

test("US3 D3: a group-readable config file is a loose_permissions finding, an owner-only one is not", () => {
  const root = tempDir("runtime-diagnose-config-");
  try {
    const config = join(root, "env");
    writeFileSync(config, "OPENROUTER_API_KEY=x\n");
    chmodSync(config, 0o644);
    const report = {
      mirror_home: null,
      mirror_home_error: "unset",
      db_path: null,
      db_exists: false,
    };
    const loose = loosePermissionFindings(report as unknown as RuntimeStatusReport, config);
    assert.equal(loose.length, 1);
    assert.equal(loose[0]?.subject, "config file");
    assert.equal(loose[0]?.repair_route, `chmod 600 ${config}`);
    chmodSync(config, 0o600);
    assert.deepEqual(loosePermissionFindings(report as unknown as RuntimeStatusReport, config), []);
    assert.deepEqual(loosePermissionFindings(report as unknown as RuntimeStatusReport, null), []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// --- CV21.DS4.TS2: a deferred close tail nobody started a session to finish --------

function homeWithConversations(rows: readonly (readonly [string, string, string | null])[]): {
  dbPath: string;
  cleanup: () => void;
} {
  const root = tempDir("diagnose-deferred-tails-");
  const dbPath = join(root, "memory.db");
  const db = new DatabaseSync(dbPath);
  db.exec("CREATE TABLE conversations (id TEXT PRIMARY KEY, ended_at TEXT, metadata TEXT)");
  const insert = db.prepare("INSERT INTO conversations (id, ended_at, metadata) VALUES (?, ?, ?)");
  for (const [id, endedAt, metadata] of rows) insert.run(id, endedAt, metadata);
  db.close();
  return { dbPath, cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

test("a deferred close tail older than a day is one finding naming the count and the oldest", () => {
  const now = new Date("2026-10-18T12:00:00Z");
  const home = homeWithConversations([
    ["fresh", "2026-10-18T11:00:00Z", '{"close_tail_pending": true}'],
    ["stale", "2026-10-15T09:00:00Z", '{"close_tail_pending": true}'],
    ["staler", "2026-10-14T09:00:00Z", '{"close_tail_pending": true}'],
    ["finished", "2026-10-10T09:00:00Z", '{"extracted": true}'],
  ]);
  try {
    const findings = deferredCloseTailFindings({ db_path: home.dbPath, db_exists: true }, now);
    assert.equal(findings.length, 1);
    const finding = findings[0] as DriftFinding;
    assert.equal(finding.code, "deferred_close_tails_waiting");
    assert.equal(finding.severity, "attention");
    assert.equal(finding.subject, "conversations");
    assert.equal(
      finding.detail,
      "3 conversation(s) closed by a runtime that defers the close tail are waiting for a " +
        "session start to finish it; the oldest ended 2026-10-14T09:00:00Z",
    );
    assert.match(finding.recommendation, /start a session/u);
  } finally {
    home.cleanup();
  }
});

test("deferred close tails younger than a day, or none, are not a finding", () => {
  const now = new Date("2026-10-18T12:00:00Z");
  const home = homeWithConversations([
    ["fresh", "2026-10-18T11:00:00Z", '{"close_tail_pending": true}'],
    ["finished", "2026-10-10T09:00:00Z", "{}"],
  ]);
  try {
    assert.deepEqual(deferredCloseTailFindings({ db_path: home.dbPath, db_exists: true }, now), []);
    assert.deepEqual(deferredCloseTailFindings({ db_path: null, db_exists: false }, now), []);
  } finally {
    home.cleanup();
  }
});

test("CV9.DS9.TS1: an invalid MEMORY_EXTRACTION_REASONING is reported, a valid or absent one is not", () => {
  assert.deepEqual(extractionReasoningFindings({} as NodeJS.ProcessEnv), []);
  assert.deepEqual(
    extractionReasoningFindings({ MEMORY_EXTRACTION_REASONING: "none" } as NodeJS.ProcessEnv),
    [],
  );
  const findings = extractionReasoningFindings({
    MEMORY_EXTRACTION_REASONING: "off",
  } as NodeJS.ProcessEnv);
  assert.equal(findings.length, 1);
  assert.equal(findings[0]?.code, "extraction_reasoning_invalid");
  assert.equal(findings[0]?.severity, "attention");
  assert.equal(findings[0]?.subject, "MEMORY_EXTRACTION_REASONING");
  assert.match(findings[0]?.detail ?? "", /"off" is not a reasoning effort/);
  // US3: on the pin the calls send the model's default, and the finding says so.
  assert.match(findings[0]?.detail ?? "", /anthropic\/claude-haiku-5\.5's own default, none/);
  const rollback = extractionReasoningFindings({
    MEMORY_EXTRACTION_MODEL: "google/gemini-2.5-flash-lite",
    MEMORY_EXTRACTION_REASONING: "off",
  } as NodeJS.ProcessEnv);
  assert.match(rollback[0]?.detail ?? "", /no reasoning setting/);
  assert.match(
    findings[0]?.recommendation ?? "",
    /none, minimal, low, medium, high, xhigh, or max/,
  );
  assert.match(findings[0]?.recommendation ?? "", /~\/\.config\/mirror\/env/);
});

// --- CR187: a missing OpenRouter key is a finding, named by where the key goes ---

test("CR187: no key is an attention finding that names the file the key goes in", () => {
  const home = tempDir("diagnose-openrouter-key-");
  const config = join(home, ".config", "mirror", "env");
  for (const env of [{}, { OPENROUTER_API_KEY: "" }, { OPENROUTER_API_KEY: "   " }]) {
    assert.deepEqual(openRouterKeyFindings(env as NodeJS.ProcessEnv, home), [
      {
        code: "openrouter_key_missing",
        severity: "attention",
        subject: "OPENROUTER_API_KEY",
        detail: "not set, so embeddings, memory extraction, and consult are off",
        recommendation:
          `add OPENROUTER_API_KEY=<your key> to ${config} ` +
          `(a new file; make it readable only by you: chmod 600 ${config})`,
        repair_route: "configuration",
      },
    ]);
  }
});

test("CR187: a configured key is no finding, and its value is printed nowhere", () => {
  const env = { OPENROUTER_API_KEY: "sk-or-canary-7f3a" } as NodeJS.ProcessEnv;
  assert.deepEqual(openRouterKeyFindings(env), []);
});

// --- CR233: a home whose dated archive is not being made --------------------------

const ARCHIVE_HOUR = 3_600_000;

/** A home with a database written just now, and an archive `hours` old, or none. */
function homeWithArchive(hours: number | null): { dbPath: string; root: string } {
  const root = tempDir("diagnose-archive-overdue-");
  const dbPath = join(root, "memory.db");
  const db = new DatabaseSync(dbPath);
  db.exec("CREATE TABLE notes (id INTEGER PRIMARY KEY)");
  db.close();
  if (hours !== null) {
    mkdirSync(join(root, "backups"));
    const archive = join(root, "backups", "memory_20261201_090000.zip");
    writeFileSync(archive, "only its name and time are read");
    const made = new Date(Date.now() - hours * ARCHIVE_HOUR);
    utimesSync(archive, made, made);
  }
  return { dbPath, root };
}

test("CR233: a home written after an archive three days old is one finding", () => {
  const { dbPath } = homeWithArchive(72);

  const findings = archiveOverdueFindings({ db_path: dbPath, db_exists: true });

  assert.equal(findings.length, 1);
  const finding = findings[0] as DriftFinding;
  assert.equal(finding.code, "archive_overdue");
  assert.equal(finding.severity, "attention");
  assert.equal(finding.subject, "archive");
  assert.equal(
    finding.detail,
    "the newest archive of this home is 3 days old, and the database was written after it",
  );
  assert.match(finding.recommendation, /`mirror backup`/u);
  assert.equal(finding.repair_route, "mirror backup");
});

test("CR233: an archive as old, with nothing written since, is no finding", () => {
  const { dbPath } = homeWithArchive(72);
  const before = new Date(Date.now() - 80 * ARCHIVE_HOUR);
  utimesSync(dbPath, before, before);

  assert.deepEqual(archiveOverdueFindings({ db_path: dbPath, db_exists: true }), []);
});

test("CR233: an archive under two days old is no finding, and neither is a home just made", () => {
  assert.deepEqual(
    archiveOverdueFindings({ db_path: homeWithArchive(47).dbPath, db_exists: true }),
    [],
  );
  assert.deepEqual(
    archiveOverdueFindings({ db_path: homeWithArchive(null).dbPath, db_exists: true }),
    [],
  );
  assert.deepEqual(archiveOverdueFindings({ db_path: null, db_exists: false }), []);
  assert.deepEqual(
    archiveOverdueFindings({
      db_path: join(tempDir("diagnose-archive-overdue-"), "memory.db"),
      db_exists: false,
    }),
    [],
  );
});

// Where the filesystem keeps no birth time, the home's age is unknown and nothing is claimed.
const NO_BIRTH_TIME = statSync(import.meta.filename).birthtimeMs <= 0;

test("CR233: a home three days old, written, with no archive at all is a finding", {
  skip: NO_BIRTH_TIME,
}, () => {
  const { dbPath } = homeWithArchive(null);
  const written = new Date(Date.now() + ARCHIVE_HOUR);
  utimesSync(dbPath, written, written);
  // An hour past three days: the database was born in this same millisecond.
  const threeDaysOn = new Date(Date.now() + 73 * ARCHIVE_HOUR);

  const findings = archiveOverdueFindings({ db_path: dbPath, db_exists: true }, threeDaysOn);

  assert.equal(findings.length, 1);
  assert.equal(
    (findings[0] as DriftFinding).detail,
    "this home has no archive, and its database is 3 days old",
  );
});

test("CR233: the finding quotes the last failed archive the log holds", () => {
  const { dbPath, root } = homeWithArchive(72);
  writeFileSync(
    join(root, "front-door.log"),
    [
      "2026-12-06T09:00:00.000Z\tINFO\tmirror\tts\texit=0\tarchive_failed reason=ENOENT",
      "2026-12-07T09:00:00.000Z\tINFO\tconversation-logger\tts\texit=0\tarchive_failed reason=EACCES",
      "2026-12-07T09:00:01.000Z\tINFO\tconversation-logger\tts\texit=0\t",
      "",
    ].join("\n"),
  );

  const [finding] = archiveOverdueFindings({ db_path: dbPath, db_exists: true });

  assert.equal(
    finding?.detail,
    "the newest archive of this home is 3 days old, and the database was written after it; " +
      "the last archive failed at 2026-12-07T09:00:00.000Z (reason=EACCES)",
  );
});

// --- CR227: where `backups/` leads is said, and is not a finding ------------------

test("CR227: a home whose backups/ leads outside it is a note that names the folder", () => {
  const { dbPath, root } = homeWithArchive(null);
  const synced = realpathSync(tempDir("diagnose-synced-"));
  symlinkSync(synced, join(root, "backups"));

  assert.deepEqual(backupsLocationNotes({ db_path: dbPath, db_exists: true }), [
    {
      code: "backups_outside_home",
      detail: `this home's backups/ leads to ${synced}, outside the home`,
      meaning:
        "Every copy Mirror makes of the whole database goes there: the archives, the snapshot " +
        "before a change, and the one before a deletion, which Mirror never removes.",
    },
  ]);
});

test("CR250: records under names no journey has are one note, with the counts and never a name", () => {
  const homePath = join(tempDir("diagnose-unknown-names-"), "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  const dbPath = join(homePath, "memory.db");
  const report = { db_path: dbPath, db_exists: true };
  assert.deepEqual(unknownJourneyNotes(report), []);

  const db = new DatabaseSync(dbPath);
  const file = db.prepare(
    "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES (?, ?, 'x', 't', 't')",
  );
  file.run("t-1", "a private name");
  const one = unknownJourneyNotes(report);
  file.run("t-2", "a private name");
  file.run("t-3", "another");
  file.run("t-4", null);
  db.close();

  assert.deepEqual(one, [
    {
      code: "records_under_unknown_journeys",
      detail: "1 record is filed under 1 name no journey has",
      meaning:
        "No journey shows it. `mirror journey refile` lists it, and files it where you choose.",
    },
  ]);
  assert.deepEqual(unknownJourneyNotes(report), [
    {
      code: "records_under_unknown_journeys",
      detail: "3 records are filed under 2 names no journey has",
      meaning:
        "No journey shows them. `mirror journey refile` lists them, and files them where you choose.",
    },
  ]);
});

test("CR250: a home with no database, or one that cannot be read, has no note of its names", () => {
  assert.deepEqual(unknownJourneyNotes({ db_path: null, db_exists: false }), []);
  const bare = join(tempDir("diagnose-unknown-names-"), "bare.db");
  new DatabaseSync(bare).close();
  assert.deepEqual(unknownJourneyNotes({ db_path: bare, db_exists: true }), []);
});

test("CR227: a home whose backups/ is its own folder, or that has no database, has no note", () => {
  const { dbPath, root } = homeWithArchive(1);
  assert.deepEqual(backupsLocationNotes({ db_path: dbPath, db_exists: true }), []);
  assert.deepEqual(backupsLocationNotes({ db_path: null, db_exists: false }), []);
  assert.deepEqual(
    backupsLocationNotes({ db_path: join(root, "absent", "memory.db"), db_exists: false }),
    [],
  );
});

test("CR227: a note is printed after the findings, and changes neither their count nor the status", () => {
  const note = { code: "a_note", detail: "something is so", meaning: "This is what it means." };
  const finding: DriftFinding = {
    code: "a_finding",
    severity: "attention",
    subject: "s",
    detail: "d",
    recommendation: "r",
    repair_route: "rr",
  };
  const said = "\n[note] a_note: something is so\nThis is what it means.\n";
  for (const findings of [[], [finding]]) {
    const plain = renderRuntimeDiagnosis(findings);
    const at = plain.lastIndexOf("\nStatus: ");
    assert.equal(
      renderRuntimeDiagnosis(findings, [note]),
      `${plain.slice(0, at)}${said}${plain.slice(at)}`,
    );
    assert.equal(renderRuntimeDiagnosis(findings, []), plain);
  }
});
