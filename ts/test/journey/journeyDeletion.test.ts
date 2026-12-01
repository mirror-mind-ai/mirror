// Delete a Journey with its records, for a host that shows what will go first.
//
// Mirror Desktop's RS028 asked for it: `deleteJourney` takes only an empty leaf,
// so a Journey no longer needed had to be emptied by hand. The Navigator decided
// what each record does (2026-11-05/06), and these tests hold the four rules:
//
//   1. a record that is the Journey's own is deleted;
//   2. what belongs to a deleted conversation or memory goes with it;
//   3. another Journey's record that only points at something deleted is kept,
//      its link cleared;
//   4. an extension row that names the Journey in a `journey_id` or `journey`
//      column is deleted, and the preview names the extension that owns it.
//
// CV9.DS11.US1 added what a later Journey with the same slug would otherwise
// inherit: the Journey's extension bindings (CR202) and its routing descriptor
// are deleted, and the live choices that name it are cleared, their rows kept:
// the default journey, the operating mode's journey, and an open session's
// own mode. Three tests hold that nothing else is left: the closed-world
// inventory, the residue scan, and CR202's reproduction.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { setDeliveryCursor } from "#builder/deliveryCursor.ts";
import { setAdoptedMethod } from "#builder/methodAdoption.ts";
import { DatabaseNotCurrentError } from "#conversation/hostCalls.ts";
import { readJourneyTree } from "#conversation/hostReads.ts";
import type { WritableDatabase } from "#db/database.ts";
import { SCHEMA_INVENTORY_SNAPSHOT } from "#db/schemaInventorySnapshot.ts";
import { updateExplorerStory } from "#explorer/story.ts";
import { runBind } from "#extensions/bindings.ts";
import { collectExtensionContext } from "#extensions/contextRuntime.ts";
import { openLiveWriteDatabase } from "#frontDoor/liveBackup.ts";
import { regressTo016 } from "#helpers/legacyDb.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { upsertDescriptor } from "#identity/descriptorGenerate.ts";
import { createHome } from "#init/createHome.ts";
import {
  addJourney,
  deleteJourney,
  JourneyCallRejectedError,
  type JourneyCallRejection,
} from "#journey/journeyCalls.ts";
import {
  deleteJourneyWithRecords,
  JOURNEY_DELETION_INVENTORY,
  type JourneyPlaceDeletion,
  previewJourneyDeletion,
  verifiedJourneyDeletionBackup,
} from "#journey/journeyDeletion.ts";
import type { JourneyTreeNode } from "#journey/journeyTree.ts";
import { persistStickyDefaults } from "#mirror/orchestration.ts";
import {
  GLOBAL_OPERATING_MODE_SESSION_ID,
  GLOBAL_STICKY_DEFAULTS_SESSION_ID,
  upsertRuntimeSession,
} from "#mirror/runtimeSession.ts";
import { activateOperatingMode } from "#mode/operatingMode.ts";

const NOW = "2026-11-06T12:00:00.000000Z";
const DESCRIPTION = "A place for the work this test needs.";

function home(): string {
  const homePath = join(tempDir("mirror-journey-deletion-"), "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  return join(homePath, "memory.db");
}

function add(dbPath: string, slug: string, parentId: string | null = null): void {
  addJourney(dbPath, { slug, name: slug, description: DESCRIPTION, parentId });
}

/** A raw connection with foreign keys on, as the core's own connections run. */
function raw(dbPath: string): DatabaseSync {
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON");
  return db;
}

function scalar(dbPath: string, sql: string, ...params: (string | null)[]): unknown {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const row = db.prepare(sql).get(...params) as Record<string, unknown> | undefined;
    return row === undefined ? undefined : Object.values(row)[0];
  } finally {
    db.close();
  }
}

function count(dbPath: string, sql: string, ...params: (string | null)[]): number {
  return Number(scalar(dbPath, sql, ...params));
}

/**
 * `doomed` holds one of every record kind; `keeper` holds records that point
 * into `doomed`'s, which must survive with their links cleared.
 */
function seed(dbPath: string): void {
  add(dbPath, "doomed");
  add(dbPath, "keeper");
  const db = raw(dbPath);
  try {
    const run = (sql: string, ...params: (string | number | null)[]) =>
      db.prepare(sql).run(...params);
    // Rule 1: the Journey's own records.
    run(
      "INSERT INTO conversations (id, started_at, interface, journey) VALUES ('c-d', ?, 'test', 'doomed')",
      NOW,
    );
    run(
      "INSERT INTO conversations (id, started_at, interface, journey) VALUES ('c-k', ?, 'test', 'keeper')",
      NOW,
    );
    run(
      "INSERT INTO memories (id, memory_type, title, content, journey, conversation_id, created_at) VALUES ('m-d', 'note', 'Doomed', 'x', 'doomed', 'c-d', ?)",
      NOW,
    );
    run(
      "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES ('t-d', 'doomed', 'x', ?, ?)",
      NOW,
      NOW,
    );
    run(
      "INSERT INTO attachments (id, journey_id, name, content, created_at, updated_at) VALUES ('a-d', 'doomed', 'x.md', 'x', ?, ?)",
      NOW,
      NOW,
    );
    run(
      "INSERT INTO runtime_sessions (session_id, conversation_id, journey, started_at, updated_at) VALUES ('s-d', 'c-d', 'doomed', ?, ?)",
      NOW,
      NOW,
    );
    run(
      "INSERT INTO exploratory_stories (id, journey, created_at, updated_at) VALUES ('e-d', 'doomed', ?, ?)",
      NOW,
      NOW,
    );
    run(
      "INSERT INTO builder_refinement_stories (id, journey, display_code, title, created_at, updated_at) VALUES ('rs-d', 'doomed', 'RS001', 'x', ?, ?)",
      NOW,
      NOW,
    );
    run(
      "INSERT INTO builder_change_requests (id, journey, display_code, title, body, refinement_story_id, created_at, updated_at) VALUES ('cr-d', 'doomed', 'CR001', 'x', 'x', 'rs-d', ?, ?)",
      NOW,
      NOW,
    );
    run(
      "INSERT INTO builder_refinement_cursors (journey, active_refinement_story_id, updated_at) VALUES ('doomed', 'rs-d', ?)",
      NOW,
    );
    run(
      "INSERT INTO identity (id, layer, key, content, created_at, updated_at) VALUES ('jp-d', 'journey_path', 'doomed', '# Path', ?, ?)",
      NOW,
      NOW,
    );
    run(
      "INSERT INTO identity (id, layer, key, content, created_at, updated_at) VALUES ('so-d', 'scene_orientation', 'journey:doomed', '# Scene', ?, ?)",
      NOW,
      NOW,
    );
    run(
      "INSERT INTO identity_integrations (id, layer, key, content, source, created_at) VALUES ('ii-d', 'journey', 'doomed', 'x', 'soul_mode', ?)",
      NOW,
    );
    // Rule 2: what belongs to the deleted conversation and memory.
    run(
      "INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES ('msg-1', 'c-d', 'user', 'x', ?)",
      NOW,
    );
    run(
      "INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES ('msg-2', 'c-d', 'assistant', 'x', ?)",
      NOW,
    );
    run(
      "INSERT INTO conversation_embeddings (conversation_id, summary_embedding) VALUES ('c-d', NULL)",
    );
    run(
      "INSERT INTO llm_calls (id, role, model, prompt, response, conversation_id, called_at) VALUES ('l-d', 'extraction', 'm', 'the Journey said this', 'x', 'c-d', ?)",
      NOW,
    );
    run("INSERT INTO memory_access_log (memory_id, accessed_at) VALUES ('m-d', ?)", NOW);
    // Rule 3: other Journeys' records that point into the deleted ones.
    run(
      "INSERT INTO memories (id, memory_type, title, content, journey, conversation_id, created_at) VALUES ('m-k', 'note', 'Keeper', 'x', 'keeper', 'c-d', ?)",
      NOW,
    );
    run(
      "INSERT INTO memories (id, memory_type, title, content, journey, conversation_id, created_at) VALUES ('m-none', 'note', 'No Journey', 'x', NULL, 'c-d', ?)",
      NOW,
    );
    run(
      "INSERT INTO runtime_sessions (session_id, conversation_id, journey, started_at, updated_at) VALUES ('s-k', 'c-d', 'keeper', ?, ?)",
      NOW,
      NOW,
    );
    run(
      "INSERT INTO identity_integrations (id, layer, key, content, source, conversation_id, journal_id, created_at) VALUES ('ii-k', 'persona', 'writer', 'x', 'soul_mode', 'c-d', 'm-d', ?)",
      NOW,
    );
    run(
      "INSERT INTO builder_change_requests (id, journey, display_code, title, body, refinement_story_id, created_at, updated_at) VALUES ('cr-k', 'keeper', 'CR002', 'x', 'x', 'rs-d', ?, ?)",
      NOW,
      NOW,
    );
    run(
      "INSERT INTO builder_refinement_cursors (journey, active_change_request_id, updated_at) VALUES ('keeper', 'cr-d', ?)",
      NOW,
    );
    // Rule 4: extension rows, owned by two installed extensions and one unknown.
    run("CREATE TABLE ext_maestro_overlays (id TEXT PRIMARY KEY, journey_id TEXT, value TEXT)");
    run("INSERT INTO ext_maestro_overlays VALUES ('o-d', 'doomed', 'x'), ('o-k', 'keeper', 'x')");
    run("CREATE TABLE ext_long_name_state (journey TEXT, value TEXT)");
    run("INSERT INTO ext_long_name_state VALUES ('doomed', 'x'), ('doomed', 'y')");
    run("CREATE TABLE ext_stray_rows (journey_id TEXT)");
    run("INSERT INTO ext_stray_rows VALUES ('doomed')");
    run("CREATE TABLE ext_maestro_settings (value TEXT)");
    run("INSERT INTO ext_maestro_settings VALUES ('doomed')");
    for (const extension of ["maestro", "long-name"]) {
      run(
        "INSERT INTO _ext_migrations (extension_id, filename, checksum, applied_at) VALUES (?, '001.sql', 'x', ?)",
        extension,
        NOW,
      );
    }
    // Machinery a later Journey with the same slug would inherit: the routing
    // descriptor and the extension bindings. Those of anything else must stay.
    for (const [layer, key] of [
      ["journey", "doomed"],
      ["journey", "keeper"],
      ["persona", "doomed"],
    ]) {
      run(
        "INSERT INTO identity_descriptors (layer, key, descriptor, generated_at) VALUES (?, ?, 'x', ?)",
        layer,
        key,
        NOW,
      );
    }
    for (const [extension, capability, kind, target] of [
      ["maestro", "context", "journey", "doomed"],
      ["long-name", "briefing", "journey", "doomed"],
      ["maestro", "context", "journey", "keeper"],
      ["maestro", "context", "persona", "doomed"],
      ["maestro", "context", "global", null],
    ]) {
      run(
        "INSERT INTO _ext_bindings (extension_id, capability_id, target_kind, target_id, created_at) VALUES (?, ?, ?, ?, ?)",
        extension,
        capability,
        kind,
        target,
        NOW,
      );
    }
  } finally {
    db.close();
  }
}

function rejects(call: () => unknown, reason: JourneyCallRejection, populated?: string[]): void {
  assert.throws(call, (error: unknown) => {
    assert.ok(error instanceof JourneyCallRejectedError, String(error));
    assert.equal(error.reason, reason);
    if (populated) assert.deepEqual(error.populated, populated);
    return true;
  });
}

function backups(dbPath: string): string[] {
  const dir = join(dirname(dbPath), "backups");
  return existsSync(dir)
    ? readdirSync(dir).filter((name) => name.startsWith("pre-journey-deletion-"))
    : [];
}

function keys(nodes: readonly JourneyTreeNode[] | undefined): string[] {
  return (nodes ?? []).flatMap((node) => [node.id, ...keys(node.children)]);
}

/** Every row of every table, so a refusal can be shown to write nothing. */
function everything(dbPath: string): string {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'memories_fts%' ORDER BY name",
      )
      .all()
      .map((row) => String(row.name));
    return JSON.stringify(
      tables.map((table) => [table, db.prepare(`SELECT * FROM "${table}" ORDER BY rowid`).all()]),
      (_key, value) => (typeof value === "bigint" ? Number(value) : value),
    );
  } finally {
    db.close();
  }
}

test("the preview counts every record the deletion affects, by rule, and writes nothing", () => {
  const dbPath = home();
  seed(dbPath);
  const before = everything(dbPath);

  const preview = previewJourneyDeletion(dbPath, { journeyId: "doomed" });

  assert.equal(preview.journeyId, "doomed");
  assert.deepEqual(preview.children, []);
  assert.deepEqual(preview.records, {
    journey_paths: 1,
    scene_orientations: 1,
    identity_integrations: 1,
    conversations: 1,
    memories: 1,
    tasks: 1,
    attachments: 1,
    runtime_sessions: 1,
    explorer_stories: 1,
    refinement_stories: 1,
    change_requests: 1,
    refinement_cursors: 1,
    descriptors: 1,
  });
  assert.deepEqual(preview.contents, {
    messages: 2,
    conversation_embeddings: 1,
    llm_calls: 1,
    memory_access_log: 1,
  });
  assert.deepEqual(preview.detached, {
    memories: 2,
    runtime_sessions: 1,
    identity_integrations: 1,
    change_requests: 1,
    refinement_cursors: 1,
  });
  assert.deepEqual(preview.extensions, [
    { extension: "long-name", table: "ext_long_name_state", rows: 2 },
    { extension: "maestro", table: "ext_maestro_overlays", rows: 1 },
    { extension: null, table: "ext_stray_rows", rows: 1 },
  ]);
  assert.deepEqual(preview.bindings, [
    { extension: "long-name", capability: "briefing" },
    { extension: "maestro", capability: "context" },
  ]);
  assert.deepEqual(preview.cleared, {
    default_journey: false,
    operating_mode: false,
    session_modes: 0,
  });
  assert.match(preview.digest, /^[0-9a-f]{64}$/);
  assert.equal(everything(dbPath), before);
});

test("the preview names the child Journeys, which the deletion will refuse", () => {
  const dbPath = home();
  add(dbPath, "parent");
  add(dbPath, "child-b", "parent");
  add(dbPath, "child-a", "parent");
  assert.deepEqual(previewJourneyDeletion(dbPath, { journeyId: "parent" }).children, [
    "child-a",
    "child-b",
  ]);
});

test("deleting removes the Journey and its records, keeps other Journeys' records unlinked, and leaves no dangling key", () => {
  const dbPath = home();
  seed(dbPath);
  const preview = previewJourneyDeletion(dbPath, { journeyId: "doomed" });

  const receipt = deleteJourneyWithRecords(dbPath, {
    journeyId: "doomed",
    expectedDigest: preview.digest,
  });

  assert.equal(receipt.journeyId, "doomed");
  assert.deepEqual(receipt.deleted, preview);
  assert.ok(!keys(receipt.tree.roots).includes("doomed"));
  assert.ok(keys(receipt.tree.roots).includes("keeper"));
  assert.deepEqual(readJourneyTree(dbPath), receipt.tree);

  // Rules 1 and 2: nothing of the Journey's own is left.
  for (const [sql, ...params] of [
    ["SELECT COUNT(*) FROM identity WHERE layer IN ('journey', 'journey_path') AND key = 'doomed'"],
    ["SELECT COUNT(*) FROM identity WHERE layer = 'scene_orientation' AND key = 'journey:doomed'"],
    ["SELECT COUNT(*) FROM identity_integrations WHERE id = 'ii-d'"],
    ["SELECT COUNT(*) FROM conversations WHERE journey = 'doomed'"],
    ["SELECT COUNT(*) FROM memories WHERE journey = 'doomed'"],
    ["SELECT COUNT(*) FROM tasks WHERE journey = 'doomed'"],
    ["SELECT COUNT(*) FROM attachments WHERE journey_id = 'doomed'"],
    ["SELECT COUNT(*) FROM runtime_sessions WHERE journey = 'doomed'"],
    ["SELECT COUNT(*) FROM exploratory_stories WHERE journey = 'doomed'"],
    ["SELECT COUNT(*) FROM builder_refinement_stories WHERE journey = 'doomed'"],
    ["SELECT COUNT(*) FROM builder_change_requests WHERE journey = 'doomed'"],
    ["SELECT COUNT(*) FROM builder_refinement_cursors WHERE journey = 'doomed'"],
    ["SELECT COUNT(*) FROM messages WHERE conversation_id = 'c-d'"],
    ["SELECT COUNT(*) FROM conversation_embeddings WHERE conversation_id = 'c-d'"],
    // Unlike discarding one conversation, deleting a Journey takes its provider calls: their
    // prompts are the Journey's own words.
    ["SELECT COUNT(*) FROM llm_calls WHERE id = 'l-d'"],
    ["SELECT COUNT(*) FROM memory_access_log WHERE memory_id = 'm-d'"],
    ["SELECT COUNT(*) FROM identity_descriptors WHERE layer = 'journey' AND key = 'doomed'"],
    ["SELECT COUNT(*) FROM _ext_bindings WHERE target_kind = 'journey' AND target_id = 'doomed'"],
  ] as [string][]) {
    assert.equal(count(dbPath, sql, ...params), 0, sql);
  }

  // Rule 3: other Journeys' records stay, each with only its link into the deleted ones cleared.
  assert.equal(scalar(dbPath, "SELECT journey FROM memories WHERE id = 'm-k'"), "keeper");
  assert.equal(scalar(dbPath, "SELECT conversation_id FROM memories WHERE id = 'm-k'"), null);
  assert.equal(scalar(dbPath, "SELECT conversation_id FROM memories WHERE id = 'm-none'"), null);
  assert.equal(
    scalar(dbPath, "SELECT conversation_id FROM runtime_sessions WHERE session_id = 's-k'"),
    null,
  );
  assert.equal(
    scalar(dbPath, "SELECT conversation_id FROM identity_integrations WHERE id = 'ii-k'"),
    null,
  );
  assert.equal(
    scalar(dbPath, "SELECT journal_id FROM identity_integrations WHERE id = 'ii-k'"),
    null,
  );
  assert.equal(
    scalar(dbPath, "SELECT refinement_story_id FROM builder_change_requests WHERE id = 'cr-k'"),
    null,
  );
  assert.equal(
    scalar(
      dbPath,
      "SELECT active_change_request_id FROM builder_refinement_cursors WHERE journey = 'keeper'",
    ),
    null,
  );
  assert.equal(count(dbPath, "SELECT COUNT(*) FROM conversations WHERE id = 'c-k'"), 1);

  // Rule 4: the extension rows that named the Journey are gone, and only those.
  assert.equal(
    count(dbPath, "SELECT COUNT(*) FROM ext_maestro_overlays WHERE journey_id = 'doomed'"),
    0,
  );
  assert.equal(
    count(dbPath, "SELECT COUNT(*) FROM ext_maestro_overlays WHERE journey_id = 'keeper'"),
    1,
  );
  assert.equal(count(dbPath, "SELECT COUNT(*) FROM ext_long_name_state"), 0);
  assert.equal(count(dbPath, "SELECT COUNT(*) FROM ext_stray_rows"), 0);
  // A table with no Journey column is not searched for the name.
  assert.equal(count(dbPath, "SELECT COUNT(*) FROM ext_maestro_settings"), 1);

  // The machinery of another Journey, of a persona with the same id, and of everything, stays.
  assert.equal(count(dbPath, "SELECT COUNT(*) FROM identity_descriptors WHERE key = 'keeper'"), 1);
  assert.equal(
    count(dbPath, "SELECT COUNT(*) FROM identity_descriptors WHERE layer = 'persona'"),
    1,
  );
  assert.deepEqual(
    [
      count(dbPath, "SELECT COUNT(*) FROM _ext_bindings WHERE target_id = 'keeper'"),
      count(dbPath, "SELECT COUNT(*) FROM _ext_bindings WHERE target_kind = 'persona'"),
      count(dbPath, "SELECT COUNT(*) FROM _ext_bindings WHERE target_kind = 'global'"),
    ],
    [1, 1, 1],
  );

  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
  } finally {
    db.close();
  }
});

test("the deletion is taken behind a retained backup that holds exactly what the preview showed", () => {
  const dbPath = home();
  seed(dbPath);
  const preview = previewJourneyDeletion(dbPath, { journeyId: "doomed" });

  const receipt = deleteJourneyWithRecords(dbPath, {
    journeyId: "doomed",
    expectedDigest: preview.digest,
  });

  // One file, and only one: this test's own reads below leave sidecars beside it.
  assert.deepEqual(backups(dbPath), [receipt.backup.path.split("/").pop()]);
  assert.equal(dirname(receipt.backup.path), join(dirname(dbPath), "backups"));
  assert.match(receipt.backup.path, /pre-journey-deletion-doomed-\d{8}T\d{6}Z-[0-9a-f]{12}\.db$/);
  assert.equal(statSync(receipt.backup.path).mode & 0o777, 0o600);
  assert.equal(
    receipt.backup.sha256,
    createHash("sha256").update(readFileSync(receipt.backup.path)).digest("hex"),
  );
  assert.equal(receipt.backup.sizeBytes, statSync(receipt.backup.path).size);
  // The backup reads as the home before the deletion: the same preview, digest included.
  assert.equal(
    count(
      receipt.backup.path,
      "SELECT COUNT(*) FROM identity WHERE layer = 'journey' AND key = 'doomed'",
    ),
    1,
  );
  assert.equal(
    count(receipt.backup.path, "SELECT COUNT(*) FROM messages WHERE conversation_id = 'c-d'"),
    2,
  );
});

test("a backup that does not read as the preview is refused and removed", () => {
  const dbPath = home();
  seed(dbPath);
  const preview = previewJourneyDeletion(dbPath, { journeyId: "doomed" });

  rejects(
    () => verifiedJourneyDeletionBackup(dbPath, { ...preview, digest: "0".repeat(64) }),
    "backup_failed",
  );
  assert.deepEqual(
    readdirSync(join(dirname(dbPath), "backups")).filter((name) =>
      name.includes("journey-deletion"),
    ),
    [],
  );

  const backup = verifiedJourneyDeletionBackup(dbPath, preview);
  assert.ok(existsSync(backup.path));
});

test("a deletion asked for with a preview that no longer holds is refused, and writes nothing", () => {
  const dbPath = home();
  seed(dbPath);
  const preview = previewJourneyDeletion(dbPath, { journeyId: "doomed" });
  const db = raw(dbPath);
  db.prepare(
    "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES ('t-late', 'doomed', 'x', ?, ?)",
  ).run(NOW, NOW);
  db.close();
  const before = everything(dbPath);

  rejects(
    () => deleteJourneyWithRecords(dbPath, { journeyId: "doomed", expectedDigest: preview.digest }),
    "journey_changed",
  );

  assert.equal(everything(dbPath), before);
  assert.deepEqual(backups(dbPath), []);
});

test("a Journey with child Journeys is refused, naming them, and nothing is written", () => {
  const dbPath = home();
  add(dbPath, "parent");
  add(dbPath, "child", "parent");
  const preview = previewJourneyDeletion(dbPath, { journeyId: "parent" });
  const before = everything(dbPath);

  rejects(
    () => deleteJourneyWithRecords(dbPath, { journeyId: "parent", expectedDigest: preview.digest }),
    "journey_has_children",
    ["child"],
  );

  assert.equal(everything(dbPath), before);
  assert.deepEqual(backups(dbPath), []);
});

test("an extension row another row still holds refuses the whole deletion, naming its table", () => {
  const dbPath = home();
  seed(dbPath);
  const db = raw(dbPath);
  db.exec("CREATE TABLE ext_maestro_notes (overlay_id TEXT REFERENCES ext_maestro_overlays(id))");
  db.exec("INSERT INTO ext_maestro_notes VALUES ('o-d')");
  db.close();
  const preview = previewJourneyDeletion(dbPath, { journeyId: "doomed" });
  const before = everything(dbPath);

  rejects(
    () => deleteJourneyWithRecords(dbPath, { journeyId: "doomed", expectedDigest: preview.digest }),
    "extension_rows_held",
    ["ext_maestro_overlays"],
  );

  assert.equal(everything(dbPath), before);
  assert.deepEqual(backups(dbPath), []);
});

test("an unknown Journey and a malformed request are refused", () => {
  const dbPath = home();
  rejects(() => previewJourneyDeletion(dbPath, { journeyId: "missing" }), "unknown_journey");
  rejects(
    () =>
      deleteJourneyWithRecords(dbPath, { journeyId: "missing", expectedDigest: "0".repeat(64) }),
    "unknown_journey",
  );
  rejects(() => previewJourneyDeletion(dbPath, { journeyId: "" }), "invalid_request");
  rejects(
    () =>
      deleteJourneyWithRecords(dbPath, { journeyId: "personal-growth" } as unknown as {
        journeyId: string;
        expectedDigest: string;
      }),
    "invalid_request",
  );
  assert.deepEqual(backups(dbPath), []);
});

test("a database that is not current is refused by both calls", () => {
  const dbPath = home();
  regressTo016(dbPath);
  assert.throws(
    () => previewJourneyDeletion(dbPath, { journeyId: "personal-growth" }),
    DatabaseNotCurrentError,
  );
  assert.throws(
    () =>
      deleteJourneyWithRecords(dbPath, {
        journeyId: "personal-growth",
        expectedDigest: "0".repeat(64),
      }),
    DatabaseNotCurrentError,
  );
});

/**
 * The closed-world inventory. Every table of the schema has an entry: the
 * places it names a Journey, or a sentence saying why it names none. A new
 * table fails here until someone decides, whatever its shape. Before this, a
 * table whose name starts with `_`, or one that names a Journey through a kind
 * and key pair, passed unseen: `_ext_bindings` (CR202) and
 * `identity_descriptors`.
 */
test("every table of the schema has a decision about the Journeys it names", () => {
  const schema = Object.keys(SCHEMA_INVENTORY_SNAPSHOT.tables).sort();
  const decided = Object.keys(JOURNEY_DELETION_INVENTORY.tables).sort();
  assert.deepEqual(
    schema.filter((table) => !decided.includes(table)),
    [],
    "tables of the schema with no decision",
  );
  assert.deepEqual(
    decided.filter((table) => !schema.includes(table)),
    [],
    "decisions for tables the schema does not have",
  );
});

/** Column pairs where the first says what kind of thing the second is the key of. */
const KIND_AND_KEY = [
  ["layer", "key"],
  ["target_kind", "target_id"],
] as const;

/**
 * The second check: each decision is still true of its table's columns. A
 * column whose name says Journey, or a kind and key pair, that its table's
 * entry does not list fails; so does a listed column the table no longer has.
 */
test("each decision is true of its table's columns", () => {
  const problems: string[] = [];
  for (const [table, decision] of Object.entries(JOURNEY_DELETION_INVENTORY.tables)) {
    const columns = (SCHEMA_INVENTORY_SNAPSHOT.tables[table]?.columns ?? []).map(
      (column) => column.name,
    );
    const places = typeof decision === "string" ? [] : decision;
    for (const place of places) {
      for (const name of place.columns) {
        if (!columns.includes(name)) problems.push(`${table}.${name} is listed and is no column`);
      }
    }
    for (const name of columns.filter((candidate) => /journey/.test(candidate))) {
      if (!places.some((place) => place.kind === "column" && place.columns[0] === name)) {
        problems.push(`${table}.${name} names a Journey and has no decision`);
      }
    }
    for (const [kind, key] of KIND_AND_KEY) {
      if (!columns.includes(kind) || !columns.includes(key)) continue;
      const listed = places.some(
        (place) => place.kind === "pair" && place.columns[0] === kind && place.columns[1] === key,
      );
      if (!listed) problems.push(`${table}.${kind} with ${key} can name a Journey: no decision`);
    }
  }
  assert.deepEqual(problems, []);
});

/**
 * A reference to a row the deletion removes needs a decision too: without one,
 * a new table would make every Journey undeletable (a foreign key).
 */
test("every reference to a row the deletion removes has a decision", () => {
  const dbPath = home();
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'ext\\_%' ESCAPE '\\' ORDER BY name",
      )
      .all()
      .map((row) => String(row.name));
    const deletedTables: readonly string[] = JOURNEY_DELETION_INVENTORY.deletedTables;
    const deletedReferences: readonly string[] = JOURNEY_DELETION_INVENTORY.references.deleted;
    const unlinkedReferences: readonly string[] = JOURNEY_DELETION_INVENTORY.references.unlinked;
    for (const table of tables) {
      for (const fk of db.prepare(`PRAGMA foreign_key_list("${table}")`).all()) {
        const target = String(fk.table);
        if (!deletedTables.includes(target)) continue;
        const reference = `${table}.${String(fk.from)}`;
        assert.ok(
          deletedReferences.includes(reference) || unlinkedReferences.includes(reference),
          `${reference} references ${target} and has no decision`,
        );
      }
    }
  } finally {
    db.close();
  }
});

// --- The residue scan -----------------------------------------------------

/** A slug no prose contains, so a hit is a reference and never a word. */
const RESIDUE = "zq-residue-7f3a";

function write<T>(dbPath: string, fn: (db: WritableDatabase) => T): T {
  const db = openLiveWriteDatabase(dbPath);
  try {
    return fn(db);
  } finally {
    db.close();
  }
}

/**
 * Every place the slug is stored as text, as `table.column`. Every column of
 * every table is read, and only the values SQLite stores as text are searched:
 * that covers a column of TEXT affinity, a JSON column and an untyped one, and
 * skips a BLOB. The FTS shadow tables are the index's own pages, and skipped.
 */
function namedIn(dbPath: string, slug: string): string[] {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const hits: string[] = [];
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'memories_fts\\_%' ESCAPE '\\' ORDER BY name",
      )
      .all()
      .map((row) => String(row.name));
    for (const table of tables) {
      const columns = db
        .prepare(`PRAGMA table_info("${table}")`)
        .all()
        .map((row) => String(row.name));
      for (const column of columns) {
        const found = db
          .prepare(
            `SELECT COUNT(*) AS n FROM "${table}" WHERE typeof("${column}") = 'text' AND instr("${column}", ?) > 0`,
          )
          .get(slug);
        if (Number(found?.n) > 0) hits.push(`${table}.${column}`);
      }
    }
    return hits.sort();
  } finally {
    db.close();
  }
}

/** The inventory's places with one of `deletions`, as `table.column`: the column that holds the key. */
function places(...deletions: JourneyPlaceDeletion[]): string[] {
  const named = Object.entries(JOURNEY_DELETION_INVENTORY.tables).flatMap(([table, decision]) =>
    typeof decision === "string"
      ? []
      : decision
          .filter((place) => deletions.includes(place.deletion))
          .map((place) => `${table}.${place.columns.at(-1)}`),
  );
  return [...new Set(named)].sort();
}

/**
 * A home where every writer has written for one Journey, through the writers
 * themselves where the core has one, and `keeper`, whose records only mention
 * it: the history the inventory keeps.
 */
function seedResidue(dbPath: string): void {
  addJourney(dbPath, { slug: RESIDUE, name: "Residue", description: DESCRIPTION });
  add(dbPath, "keeper");
  write(dbPath, (db) => {
    const now = () => NOW;
    const run = (sql: string, ...params: (string | null)[]) => db.prepare(sql).run(...params);
    // The Journey's own records and what they own.
    run(
      "INSERT INTO identity (id, layer, key, content, created_at, updated_at) VALUES ('jp-r', 'journey_path', ?, '# Path', ?, ?)",
      RESIDUE,
      NOW,
      NOW,
    );
    run(
      "INSERT INTO identity (id, layer, key, content, created_at, updated_at) VALUES ('so-r', 'scene_orientation', 'journey:' || ?, '# Scene', ?, ?)",
      RESIDUE,
      NOW,
      NOW,
    );
    run(
      "INSERT INTO identity_integrations (id, layer, key, content, source, created_at) VALUES ('ii-r', 'journey', ?, 'x', 'soul_mode', ?)",
      RESIDUE,
      NOW,
    );
    run(
      "INSERT INTO conversations (id, started_at, interface, journey) VALUES ('c-r', ?, 'test', ?)",
      NOW,
      RESIDUE,
    );
    run(
      "INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES ('msg-r', 'c-r', 'user', 'x', ?)",
      NOW,
    );
    run(
      "INSERT INTO llm_calls (id, role, model, prompt, response, conversation_id, called_at) VALUES ('l-r', 'extraction', 'm', 'x', 'x', 'c-r', ?)",
      NOW,
    );
    run(
      "INSERT INTO memories (id, memory_type, title, content, journey, conversation_id, created_at) VALUES ('m-r', 'note', 'x', 'x', ?, 'c-r', ?)",
      RESIDUE,
      NOW,
    );
    run(
      "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES ('t-r', ?, 'x', ?, ?)",
      RESIDUE,
      NOW,
      NOW,
    );
    run(
      "INSERT INTO attachments (id, journey_id, name, content, created_at, updated_at) VALUES ('a-r', ?, 'x.md', 'x', ?, ?)",
      RESIDUE,
      NOW,
      NOW,
    );
    run(
      "INSERT INTO builder_refinement_stories (id, journey, display_code, title, created_at, updated_at) VALUES ('rs-r', ?, 'RS001', 'x', ?, ?)",
      RESIDUE,
      NOW,
      NOW,
    );
    run(
      "INSERT INTO builder_change_requests (id, journey, display_code, title, body, refinement_story_id, created_at, updated_at) VALUES ('cr-r', ?, 'CR001', 'x', 'x', 'rs-r', ?, ?)",
      RESIDUE,
      NOW,
      NOW,
    );
    run(
      "INSERT INTO builder_refinement_cursors (journey, active_refinement_story_id, updated_at) VALUES (?, 'rs-r', ?)",
      RESIDUE,
      NOW,
    );
    // Its sessions: one of its own, and the three pseudo-sessions that carry its slug in their id.
    upsertRuntimeSession(db, "s-own", { interface: "pi", journey: RESIDUE }, NOW);
    setAdoptedMethod(db, RESIDUE, "ariad", now);
    setDeliveryCursor(
      db,
      { journey: RESIDUE, method: "ariad", activeItem: "CV1.DS1.US1" },
      { nowIso: now },
    );
    updateExplorerStory(
      db,
      RESIDUE,
      { now, uuid: () => "e-r" },
      { currentExploratoryStory: "What if it were smaller?" },
    );
    // Its machinery: the routing descriptor, an extension binding, an extension row.
    upsertDescriptor(db, "journey", RESIDUE, "Work that leaves no residue.", NOW);
    run(
      "INSERT INTO _ext_bindings (extension_id, capability_id, target_kind, target_id, created_at) VALUES ('probe', 'context', 'journey', ?, ?)",
      RESIDUE,
      NOW,
    );
    run("CREATE TABLE ext_probe_notes (journey TEXT, note TEXT)");
    run("INSERT INTO ext_probe_notes VALUES (?, 'x')", RESIDUE);
    run(
      "INSERT INTO _ext_migrations (extension_id, filename, checksum, applied_at) VALUES ('probe', '001.sql', 'x', ?)",
      NOW,
    );
    // The live choices that name it: the default journey, the operating mode, an open session's mode.
    persistStickyDefaults(db, "engineer", RESIDUE, NOW);
    activateOperatingMode(db, { mode: "Builder Mode", journey: RESIDUE }, NOW);
    activateOperatingMode(
      db,
      { mode: "Builder Mode", journey: RESIDUE, sessionId: "s-open", named: true },
      NOW,
    );
    // History, which stays: a closed session's mode, the audit of the tree, and
    // words that mention the slug in another Journey's conversation, a logged
    // prompt and a run's parameters.
    activateOperatingMode(
      db,
      { mode: "Builder Mode", journey: RESIDUE, sessionId: "s-closed" },
      NOW,
    );
    upsertRuntimeSession(db, "s-closed", { active: false, closedAt: NOW }, NOW);
    run(
      "INSERT INTO journey_mutation_receipts (request_id, request_digest, source_version, result_version, operation, journey_id, created_at) VALUES ('r-1', 'x', '1', '2', 'create', ?, ?)",
      RESIDUE,
      NOW,
    );
    run(
      "INSERT INTO conversations (id, title, summary, started_at, interface, journey) VALUES ('c-k', ?, ?, ?, 'test', 'keeper')",
      `Comparing with ${RESIDUE}`,
      `We compared this work with ${RESIDUE}.`,
      NOW,
    );
    run(
      "INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES ('msg-k', 'c-k', 'user', ?, ?)",
      `How does this differ from ${RESIDUE}?`,
      NOW,
    );
    run(
      "INSERT INTO llm_calls (id, role, model, prompt, response, called_at) VALUES ('l-k', 'reception', 'm', ?, 'x', ?)",
      `Journeys: keeper, ${RESIDUE}`,
      NOW,
    );
    run(
      "INSERT INTO operation_runs (id, operation_id, status, parameters_json, started_at, created_at) VALUES ('o-k', 'consolidate', 'completed', ?, ?, ?)",
      JSON.stringify({ journey: RESIDUE }),
      NOW,
      NOW,
    );
  });
}

test("a deleted Journey's slug is left nowhere but in the history the inventory names", () => {
  const dbPath = home();
  seedResidue(dbPath);

  // The home is complete: every place the inventory lists holds the slug. A child
  // Journey is the one exception, because it refuses the deletion (tested above).
  const before = namedIn(dbPath, RESIDUE);
  assert.deepEqual(
    [...places("deleted", "cleared", "kept"), "ext_probe_notes.journey"].filter(
      (place) => !before.includes(place),
    ),
    [],
    "places the inventory lists and this home does not write",
  );

  const preview = previewJourneyDeletion(dbPath, { journeyId: RESIDUE });
  deleteJourneyWithRecords(dbPath, { journeyId: RESIDUE, expectedDigest: preview.digest });

  // Exactly the history: a place left behind fails, and so does a history the deletion took.
  assert.deepEqual(namedIn(dbPath, RESIDUE), places("kept"));
  // A session's mode is history only once the session is closed.
  assert.equal(
    count(
      dbPath,
      "SELECT COUNT(*) FROM runtime_sessions WHERE active = 1 AND instr(COALESCE(metadata, ''), ?) > 0",
      RESIDUE,
    ),
    0,
  );
  assert.equal(
    scalar(dbPath, "SELECT active FROM runtime_sessions WHERE session_id = 's-closed'"),
    0,
  );
});

// --- What a later Journey with the same slug would inherit ------------------

test("the preview lists the bindings, counts the descriptor, and names the live choices; each changes the digest", () => {
  const dbPath = home();
  add(dbPath, "doomed");
  const digest = () => previewJourneyDeletion(dbPath, { journeyId: "doomed" }).digest;
  const seen = new Set([digest()]);
  const changes = (label: string, change: (db: WritableDatabase) => void): void => {
    write(dbPath, change);
    const next = digest();
    assert.ok(!seen.has(next), `${label} did not change the digest`);
    seen.add(next);
  };

  changes("a binding", (db) => {
    db.prepare(
      "INSERT INTO _ext_bindings (extension_id, capability_id, target_kind, target_id, created_at) VALUES ('probe', 'context', 'journey', 'doomed', ?)",
    ).run(NOW);
  });
  changes("a descriptor", (db) => upsertDescriptor(db, "journey", "doomed", "Doomed work.", NOW));
  changes("the default journey", (db) => persistStickyDefaults(db, "engineer", "doomed", NOW));
  changes("the operating mode", (db) => {
    activateOperatingMode(db, { mode: "Builder Mode", journey: "doomed" }, NOW);
  });
  changes("an open session's mode", (db) => {
    activateOperatingMode(
      db,
      { mode: "Builder Mode", journey: "doomed", sessionId: "s-open" },
      NOW,
    );
  });

  const preview = previewJourneyDeletion(dbPath, { journeyId: "doomed" });
  assert.deepEqual(preview.bindings, [{ extension: "probe", capability: "context" }]);
  assert.equal(preview.records.descriptors, 1);
  assert.deepEqual(preview.cleared, {
    default_journey: true,
    operating_mode: true,
    session_modes: 1,
  });
  // The default journey's row is cleared, not deleted, so it is not counted among the sessions.
  assert.equal(preview.records.runtime_sessions, 0);
});

/**
 * This also holds the order inside the deletion: the default journey's row
 * names the Journey in its `journey` column, so it is cleared before the
 * Journey's sessions are deleted, or the default persona would go with them.
 */
test("the live choices that name the Journey are cleared, and what else their rows hold is kept", () => {
  const dbPath = home();
  add(dbPath, "doomed");
  add(dbPath, "keeper");
  write(dbPath, (db) => {
    persistStickyDefaults(db, "engineer", "doomed", NOW);
    activateOperatingMode(db, { mode: "Builder Mode", journey: "doomed" }, NOW);
    activateOperatingMode(
      db,
      { mode: "Builder Mode", journey: "doomed", sessionId: "s-open", named: true },
      NOW,
    );
    activateOperatingMode(db, { mode: "Explorer Mode", journey: "keeper", sessionId: "s-k" }, NOW);
    activateOperatingMode(
      db,
      { mode: "Builder Mode", journey: "doomed", sessionId: "s-closed" },
      NOW,
    );
    upsertRuntimeSession(db, "s-closed", { active: false, closedAt: NOW }, NOW);
  });
  const metadata = (sessionId: string) =>
    scalar(dbPath, "SELECT metadata FROM runtime_sessions WHERE session_id = ?", sessionId);
  const keeperMode = metadata("s-k");
  const closedMode = metadata("s-closed");
  const preview = previewJourneyDeletion(dbPath, { journeyId: "doomed" });

  deleteJourneyWithRecords(dbPath, { journeyId: "doomed", expectedDigest: preview.digest });

  // The default journey is cleared and the default persona is kept.
  assert.equal(
    scalar(
      dbPath,
      "SELECT persona FROM runtime_sessions WHERE session_id = ?",
      GLOBAL_STICKY_DEFAULTS_SESSION_ID,
    ),
    "engineer",
  );
  assert.equal(
    scalar(
      dbPath,
      "SELECT journey FROM runtime_sessions WHERE session_id = ?",
      GLOBAL_STICKY_DEFAULTS_SESSION_ID,
    ),
    null,
  );
  // The mode stays and names no journey, in the bytes the mode's own writer uses.
  assert.equal(
    metadata(GLOBAL_OPERATING_MODE_SESSION_ID),
    '{"active_mode": "Builder Mode", "active_journey": null}',
  );
  assert.equal(
    metadata("s-open"),
    '{"operating_mode": {"active_mode": "Builder Mode", "active_journey": null, "named_session": true}}',
  );
  // The deletion is not activity in the open session: a command with no session named falls
  // back to the session updated last, and that must not become this one.
  assert.equal(
    scalar(dbPath, "SELECT updated_at FROM runtime_sessions WHERE session_id = 's-open'"),
    NOW,
  );
  // Another Journey's mode is untouched, and a closed session's mode is history.
  assert.equal(metadata("s-k"), keeperMode);
  assert.equal(metadata("s-closed"), closedMode);
});

test("a deleted Journey's project folder is untouched", () => {
  const dbPath = home();
  const project = join(tempDir("mirror-journey-project-"), "work");
  mkdirSync(project);
  writeFileSync(join(project, "notes.md"), "kept\n");
  addJourney(dbPath, {
    slug: "doomed",
    name: "Doomed",
    description: DESCRIPTION,
    projectPath: project,
  });
  const preview = previewJourneyDeletion(dbPath, { journeyId: "doomed" });

  deleteJourneyWithRecords(dbPath, { journeyId: "doomed", expectedDigest: preview.digest });

  assert.deepEqual(readdirSync(project), ["notes.md"]);
  assert.equal(readFileSync(join(project, "notes.md"), "utf8"), "kept\n");
});

// --- CR202 ----------------------------------------------------------------

/** An installed extension whose one context capability answers with a marker line. */
function installProbe(mirrorHome: string): void {
  const extension = join(mirrorHome, "extensions", "probe");
  mkdirSync(extension, { recursive: true });
  writeFileSync(
    join(extension, "skill.yaml"),
    "id: probe\nname: probe\ncategory: extension\nkind: command-skill\nsummary: fixture\n" +
      "entrypoint:\n  module: extension\nruntimes:\n  pi:\n    command_name: ext-probe\n" +
      "mirror_context_providers:\n  - id: context\n    description: fixture\n" +
      "    provider_runtime:\n      protocol: mirror-context-v1\n      command: [node, provider.mjs]\n",
  );
  writeFileSync(join(extension, "extension.py"), "def register(api):\n    pass\n");
  writeFileSync(
    join(extension, "provider.mjs"),
    'process.stdout.write(JSON.stringify({ protocol: "mirror-context-v1", text: "PROBE-MARKER" }));\n',
  );
}

function extensionSections(dbPath: string, journeyId: string): string[] {
  return write(dbPath, (db) =>
    collectExtensionContext(db, {
      mirrorHome: dirname(dbPath),
      databasePath: dbPath,
      journeyId,
      user: "ana-souza",
    }).sections.map((section) => section.text),
  );
}

/**
 * CR202's reproduction, as its plan asks: create a Journey, bind a capability
 * to it, delete it, create it again, and load the extension context a Mirror
 * load collects for it. Before the fix the old binding woke for the new
 * Journey, and an extension's context can be a mailbox or a drive.
 */
test("CR202: a Journey created again under a deleted Journey's slug takes none of its bindings", () => {
  const dbPath = home();
  installProbe(dirname(dbPath));
  add(dbPath, "bound");
  const bound = write(dbPath, (db) =>
    runBind(
      db,
      dirname(dbPath),
      "probe",
      "context",
      { kind: "journey", id: "bound" },
      {
        nowIso: () => NOW,
      },
    ),
  );
  assert.equal(bound.exitCode, 0, bound.stdout);
  // The probe works: the binding puts its section into the Journey's context.
  assert.deepEqual(extensionSections(dbPath, "bound"), ["PROBE-MARKER"]);

  const preview = previewJourneyDeletion(dbPath, { journeyId: "bound" });
  deleteJourneyWithRecords(dbPath, { journeyId: "bound", expectedDigest: preview.digest });
  add(dbPath, "bound");

  assert.deepEqual(extensionSections(dbPath, "bound"), []);
  assert.equal(count(dbPath, "SELECT COUNT(*) FROM _ext_bindings"), 0);
  // And the person was shown the binding before confirming.
  assert.deepEqual(preview.bindings, [{ extension: "probe", capability: "context" }]);
});

/**
 * The same leak on the other deletion path: `deleteJourney` takes an empty
 * leaf, and a Journey with a binding and no records is one.
 */
test("CR202: an empty leaf deleted with `deleteJourney` takes its bindings too", () => {
  const dbPath = home();
  installProbe(dirname(dbPath));
  add(dbPath, "bound");
  write(dbPath, (db) =>
    runBind(
      db,
      dirname(dbPath),
      "probe",
      "context",
      { kind: "journey", id: "bound" },
      { nowIso: () => NOW },
    ),
  );
  assert.deepEqual(extensionSections(dbPath, "bound"), ["PROBE-MARKER"]);

  deleteJourney(dbPath, { journeyId: "bound" });
  add(dbPath, "bound");

  assert.deepEqual(extensionSections(dbPath, "bound"), []);
  assert.equal(count(dbPath, "SELECT COUNT(*) FROM _ext_bindings"), 0);
});
