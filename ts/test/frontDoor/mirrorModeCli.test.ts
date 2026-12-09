import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { bootstrapDatabaseIfMissing } from "#db/bootstrap.ts";
import { openDatabaseCopyForWrite, openDatabaseReadOnly } from "#db/database.ts";
import { spawnFrontDoor } from "#helpers/frontDoor.ts";

function mirrorDbCopy(): { dbPath: string; cleanup: () => void } {
  const dir = mkdtempSync(join(tmpdir(), "mirror-core-modecli-"));
  const temp = join(dir, "tmp");
  mkdirSync(temp);
  const dbPath = join(temp, "copy.db");
  bootstrapDatabaseIfMissing(dbPath);
  const db = openDatabaseCopyForWrite(dbPath);
  const insert = db.prepare(
    "INSERT INTO identity (id, layer, key, content, created_at, updated_at, metadata) VALUES (?, ?, ?, ?, 't', 't', ?)",
  );
  insert.run("ego", "ego", "behavior", "Be useful", null);
  insert.run("user", "user", "identity", "User context", null);
  insert.run(
    "persona",
    "persona",
    "engineer",
    "Engineer context",
    JSON.stringify({ routing_keywords: ["debug"] }),
  );
  insert.run(
    "journey",
    "journey",
    "mirror-ts-core",
    "# Mirror TS Core\n**Status:** active\n\n## Description\nTS migration\n\n## End",
    null,
  );
  db.prepare(
    `INSERT INTO runtime_sessions
      (session_id, interface, started_at, updated_at)
     VALUES ('cli-session', 'pi', 't0', 't0')`,
  ).run();
  db.close();
  return { dbPath, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

test("front door completes the extension-free mode → load → log → deactivate flow in TS", () => {
  const ws = mirrorDbCopy();
  try {
    const statusBefore = spawnFrontDoor(["mode", "status", "--db-path", ws.dbPath]);
    assert.equal(statusBefore.status, 0);
    assert.equal(statusBefore.stdout, "Mirror Mode\n");

    const load = spawnFrontDoor([
      "mirror",
      "load",
      "--persona",
      "engineer",
      "--journey",
      "mirror-ts-core",
      "--session-id",
      "cli-session",
      "--db-path",
      ws.dbPath,
    ]);
    assert.equal(load.status, 0, load.stderr);
    assert.match(load.stdout, /◌ {2}MIRROR MODE ACTIVE/);
    assert.match(load.stdout, /=== persona\/engineer ===\nEngineer context/);
    assert.match(load.stdout, /=== journey\/mirror-ts-core ===/);
    assert.match(load.stderr, /⏺ Mirror Mode active/);

    const log = spawnFrontDoor([
      "mirror",
      "log",
      "Finished the migration slice.",
      "--session-id",
      "cli-session",
      "--db-path",
      ws.dbPath,
    ]);
    assert.equal(log.status, 0, log.stderr);
    assert.equal(log.stderr, "Response recorded.\n");

    const deactivate = spawnFrontDoor([
      "mirror",
      "deactivate",
      "--session-id",
      "cli-session",
      "--db-path",
      ws.dbPath,
    ]);
    assert.equal(deactivate.status, 0, deactivate.stderr);
    assert.equal(deactivate.stderr, "Mirror Mode deactivated.\n");

    const db = openDatabaseReadOnly(ws.dbPath);
    assert.equal(
      db
        .prepare("SELECT mirror_active FROM runtime_sessions WHERE session_id = 'cli-session'")
        .get()?.mirror_active,
      0,
    );
    assert.equal(
      db.prepare("SELECT content FROM messages WHERE role = 'assistant'").get()?.content,
      "Finished the migration slice.",
    );
    assert.equal(
      db.prepare("SELECT title FROM conversations").get()?.title,
      "Finished the migration slice",
    );
    db.close();
    const frontDoorLog = readFileSync(join(ws.dbPath, "..", "front-door.log"), "utf8");
    assert.doesNotMatch(frontDoorLog, /Finished the migration slice|Engineer context|User context/);
    assert.match(frontDoorLog, /\tmirror\tts\texit=0/);
  } finally {
    ws.cleanup();
  }
});

test("front door mirror load query uses scrubbed reception and embedding replay without payload logs", () => {
  const ws = mirrorDbCopy();
  try {
    const fixtureDir = join(ws.dbPath, "..");
    const llmPath = join(fixtureDir, "reception.json");
    const embeddingPath = join(fixtureDir, "embedding.json");
    writeFileSync(
      llmPath,
      JSON.stringify({
        kind: "llm",
        responses: {
          reception: {
            content:
              '{"personas":["engineer"],"journey":"mirror-ts-core","touches_identity":false,"touches_shadow":false}',
            model: "fixture-model",
          },
        },
      }),
    );
    writeFileSync(
      embeddingPath,
      JSON.stringify({
        kind: "embedding",
        response: {
          embedding: Array.from({ length: 1536 }, (_, index) => (index === 0 ? 1 : 0)),
        },
      }),
    );
    const result = spawnFrontDoor(
      [
        "mirror",
        "load",
        "--query",
        "private replay routing query",
        "--session-id",
        "cli-session",
        "--db-path",
        ws.dbPath,
      ],
      {
        MIRROR_TS_MIRROR_LLM_REPLAY: llmPath,
        MIRROR_TS_MIRROR_EMBEDDING_REPLAY: embeddingPath,
        // CR203: the persona is the router's, not reception's pick.
        MIRROR_TS_PERSONA_ROUTER_REPLAY: personaRouterFixture(fixtureDir, "routing", "engineer"),
        MEMORY_RECEPTION: "1",
      },
    );
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /=== persona\/engineer ===\nEngineer context/);
    const log = readFileSync(join(fixtureDir, "front-door.log"), "utf8");
    assert.doesNotMatch(log, /private replay routing query|Engineer context/);
    const db = openDatabaseReadOnly(ws.dbPath);
    const call = db
      .prepare("SELECT role,prompt,response FROM llm_calls WHERE role='reception'")
      .get();
    assert.deepEqual(call, { role: "reception", prompt: "", response: "" });
    db.close();
  } finally {
    ws.cleanup();
  }
});

test("a declared provider still renders while an unmigrated one fails soft and is reported", () => {
  const ws = mirrorDbCopy();
  try {
    const mirrorHome = join(ws.dbPath, "..");
    const extensions = join(mirrorHome, "extensions");
    const native = join(extensions, "native");
    const legacy = join(extensions, "legacy");
    const broken = join(extensions, "broken");
    mkdirSync(native, { recursive: true });
    mkdirSync(legacy, { recursive: true });
    mkdirSync(broken, { recursive: true });
    writeFileSync(
      join(native, "skill.yaml"),
      "id: native\nname: Native\ncategory: extension\nkind: command-skill\nsummary: fixture\n" +
        "entrypoint:\n  module: extension\nruntimes:\n  pi:\n    command_name: ext-native\n" +
        "mirror_context_providers:\n  - id: context\n    description: fixture\n" +
        "    provider_runtime:\n      protocol: mirror-context-v1\n      command: [node, provider.mjs]\n",
    );
    writeFileSync(join(native, "extension.py"), "def register(api):\n    pass\n");
    writeFileSync(
      join(native, "provider.mjs"),
      'process.stdout.write(JSON.stringify({protocol:"mirror-context-v1",text:"native private context"}));\n',
    );
    writeFileSync(
      join(broken, "skill.yaml"),
      "id: broken\nname: Broken\ncategory: extension\nkind: command-skill\nsummary: fixture\n" +
        "entrypoint:\n  module: extension\nruntimes:\n  pi:\n    command_name: ext-broken\n" +
        "mirror_context_providers:\n  - id: context\n    description: fixture\n" +
        "    provider_runtime:\n      protocol: mirror-context-v1\n      command: [node, provider.mjs]\n",
    );
    writeFileSync(join(broken, "extension.py"), "def register(api):\n    pass\n");
    writeFileSync(
      join(broken, "provider.mjs"),
      'process.stderr.write("private provider stderr"); process.stdout.write("not-json");\n',
    );
    writeFileSync(
      join(legacy, "skill.yaml"),
      "id: legacy\nname: Legacy\ncategory: extension\nkind: command-skill\nsummary: fixture\n" +
        "entrypoint:\n  module: extension\nruntimes:\n  pi:\n    command_name: ext-legacy\n" +
        "mirror_context_providers:\n  - id: context\n    description: fixture\n",
    );
    // No `extension.py` any more, and no `provider_runtime` either: after
    // CV22.DS10.TS2 this is simply an unmigrated capability, and the point of
    // the fixture is what it does to the OTHER providers -- nothing.
    const db = openDatabaseCopyForWrite(ws.dbPath);
    db.exec("CREATE TABLE ext_legacy_calls (value TEXT NOT NULL)");
    db.prepare(
      "INSERT INTO _ext_bindings (extension_id,capability_id,target_kind,target_id,created_at) VALUES (?, 'context', 'journey', 'mirror-ts-core', 't')",
    ).run("native");
    db.prepare(
      "INSERT INTO _ext_bindings (extension_id,capability_id,target_kind,target_id,created_at) VALUES (?, 'context', 'journey', 'mirror-ts-core', 't')",
    ).run("broken");
    db.prepare(
      "INSERT INTO _ext_bindings (extension_id,capability_id,target_kind,target_id,created_at) VALUES (?, 'context', 'journey', 'ancestor-journey', 't')",
    ).run("native");
    db.prepare(
      "INSERT INTO _ext_bindings (extension_id,capability_id,target_kind,target_id,created_at) VALUES (?, 'context', 'journey', 'mirror-ts-core', 't')",
    ).run("legacy");
    db.close();

    const load = spawnFrontDoor([
      "mirror",
      "load",
      "--journey",
      "mirror-ts-core",
      "--db-path",
      ws.dbPath,
    ]);
    // FAIL SOFT, end to end: one unmigrated provider and one broken provider,
    // and the load still exits 0 with every section that can still be built.
    assert.equal(load.status, 0, load.stderr);
    assert.match(load.stdout, /=== extension\/native\/context ===\nnative private context/);
    assert.doesNotMatch(
      load.stdout,
      /extension\/legacy\/context/,
      "an unmigrated provider contributes no section",
    );
    assert.equal([...load.stdout.matchAll(/=== extension\/native\/context ===/g)].length, 1);
    // FAIL EXPLICIT: going dark is reported, never silent.
    assert.match(load.stderr, /warning: extension context no_provider_runtime; continuing/);
    assert.match(load.stderr, /warning: extension context invalid_output; continuing/);
    assert.doesNotMatch(load.stderr, /private provider stderr/);
    const log = readFileSync(join(mirrorHome, "front-door.log"), "utf8");
    assert.match(log, /\tmirror\tts\texit=0/);
    assert.doesNotMatch(
      log,
      /legacy private|native private|private provider stderr|mirror-ts-core/,
    );
    // The row the retired host used to write on this path. An unmigrated
    // provider does not run, so it cannot write -- and proving the table is
    // still empty is how we know the capability went dark rather than
    // half-executing.
    const after = openDatabaseReadOnly(ws.dbPath);
    assert.equal(after.prepare("SELECT COUNT(*) AS count FROM ext_legacy_calls").get()?.count, 0);
    after.close();
  } finally {
    ws.cleanup();
  }
});

test("front door mode activate/status/deactivate preserves the Python surface", () => {
  const ws = mirrorDbCopy();
  try {
    const activate = spawnFrontDoor([
      "mode",
      "activate",
      "Builder Mode",
      "--journey",
      "mirror-ts-core",
      "--db-path",
      ws.dbPath,
    ]);
    assert.equal(activate.status, 0, activate.stderr);
    assert.equal(activate.stdout, "Activated Builder Mode for mirror-ts-core\n");
    const status = spawnFrontDoor(["mode", "status", "--db-path", ws.dbPath]);
    assert.equal(status.stdout, "Builder Mode · mirror-ts-core\n");
    const deactivate = spawnFrontDoor(["mode", "deactivate", "--db-path", ws.dbPath]);
    assert.equal(deactivate.stdout, "Deactivated active mode\n");
    const after = spawnFrontDoor(["mode", "status", "--db-path", ws.dbPath]);
    assert.equal(after.stdout, "Mirror Mode\n");
  } finally {
    ws.cleanup();
  }
});

// --- CV9.DS8.TS2: the one doorman as a command -------------------------------

/** CR203: the router's recorded answer for prompts naming `contains`; anything else is none. */
function personaRouterFixture(dir: string, contains: string, persona: string): string {
  const path = join(dir, "persona-router.json");
  writeFileSync(
    path,
    JSON.stringify({
      kind: "persona_router",
      answers: [
        {
          contains,
          body: { answers: { persona: { choice: persona }, fits: { noul: 0.9 } } },
        },
      ],
    }),
  );
  return path;
}

function embeddingFixture(dir: string): string {
  const path = join(dir, "embedding.json");
  writeFileSync(
    path,
    JSON.stringify({
      kind: "embedding",
      response: {
        embedding: Array.from({ length: 1536 }, (_, index) => (index === 0 ? 1 : 0)),
      },
    }),
  );
  return path;
}

test("mirror doorman: a quiet turn prints nothing and never opens the live-write path", () => {
  const ws = mirrorDbCopy();
  try {
    const fixtureDir = join(ws.dbPath, "..");
    const result = spawnFrontDoor(
      [
        "mirror",
        "doorman",
        "--prompt",
        "how do I split this module",
        "--session-id",
        "cli-session",
        "--db-path",
        ws.dbPath,
      ],
      { MIRROR_TS_MIRROR_EMBEDDING_REPLAY: embeddingFixture(fixtureDir), MEMORY_RECEPTION: "0" },
    );
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, "");
    // No snapshot: the pre-write backup directory was never created.
    assert.equal(existsSync(join(fixtureDir, "backups", "frontdoor-pre-write-backup.db")), false);
    const db = openDatabaseReadOnly(ws.dbPath);
    assert.equal(
      db
        .prepare("SELECT mirror_active FROM runtime_sessions WHERE session_id = 'cli-session'")
        .get()?.mirror_active,
      0,
    );
    db.close();
  } finally {
    ws.cleanup();
  }
});

test("mirror doorman: the explicit form delivers the folder once, then an ordinary turn delivers a delta", () => {
  const ws = mirrorDbCopy();
  try {
    const fixtureDir = join(ws.dbPath, "..");
    const env = {
      MIRROR_TS_MIRROR_EMBEDDING_REPLAY: embeddingFixture(fixtureDir),
      MIRROR_TS_PERSONA_ROUTER_REPLAY: personaRouterFixture(fixtureDir, "debug", "engineer"),
      MEMORY_RECEPTION: "0",
    };
    const full = spawnFrontDoor(
      [
        "mirror",
        "doorman",
        "--prompt",
        "/mm-mirror help me debug this",
        "--session-id",
        "cli-session",
        "--db-path",
        ws.dbPath,
      ],
      env,
    );
    assert.equal(full.status, 0, full.stderr);
    assert.match(
      full.stdout,
      /^=== mirror context delivered by the runtime for this turn: full — answer as the mirror; sign ◇ engineer ===\n/,
    );
    assert.match(full.stdout, /◌ {2}MIRROR MODE ACTIVE/);
    assert.match(full.stdout, /=== persona\/engineer ===\nEngineer context/);
    let db = openDatabaseReadOnly(ws.dbPath);
    assert.deepEqual(
      db
        .prepare(
          "SELECT mirror_active, persona FROM runtime_sessions WHERE session_id = 'cli-session'",
        )
        .get(),
      { mirror_active: 1, persona: "engineer" },
    );
    db.close();

    const delta = spawnFrontDoor(
      [
        "mirror",
        "doorman",
        "--prompt",
        "and what about the next step",
        "--session-id",
        "cli-session",
        "--db-path",
        ws.dbPath,
      ],
      env,
    );
    assert.equal(delta.status, 0, delta.stderr);
    // CR203: the next step's subject belongs to no persona, and the session's
    // engineer is not inherited: the line says none, and the session records it.
    assert.match(
      delta.stdout,
      /^=== mirror context delivered by the runtime for this turn: delta \(persona: none · journey: mirror-ts-core\) — answer as the mirror; no persona this turn: do not sign, and do not answer as an earlier persona ===\n/,
    );
    assert.doesNotMatch(delta.stdout, /MIRROR MODE ACTIVE|=== persona\/|=== user\/identity ===/);
    db = openDatabaseReadOnly(ws.dbPath);
    assert.equal(
      db.prepare("SELECT persona FROM runtime_sessions WHERE session_id = 'cli-session'").get()
        ?.persona,
      null,
    );
    assert.equal(
      db.prepare("SELECT COUNT(*) AS n FROM llm_calls WHERE role = 'embedding'").get()?.n,
      1,
    );
    db.close();
    // CR233: both deliveries wrote, through the turn writer, and neither took a
    // copy of the database first.
    assert.equal(existsSync(join(fixtureDir, "backups", "frontdoor-pre-write-backup.db")), false);
    const log = readFileSync(join(fixtureDir, "front-door.log"), "utf8");
    assert.doesNotMatch(log, /help me debug|next step|Engineer context/);
    // Both numbers per ranked memory, content-free (US5): the hybrid, and the
    // semantic the threshold reads.
    assert.match(log, /doorman memory_scores=[\d.,]* memory_semantic=[\d.,-]*\n/);
  } finally {
    ws.cleanup();
  }
});

test("mirror doorman: the environment names the session when --session-id is absent; --prompt is required", () => {
  const ws = mirrorDbCopy();
  try {
    const fixtureDir = join(ws.dbPath, "..");
    const env = {
      MIRROR_TS_MIRROR_EMBEDDING_REPLAY: embeddingFixture(fixtureDir),
      MEMORY_RECEPTION: "0",
      MIRROR_SESSION_ID: "",
      CLAUDE_CODE_SESSION_ID: "cli-session",
    };
    const full = spawnFrontDoor(
      ["mirror", "doorman", "--prompt", "/mm:mirror debug", "--db-path", ws.dbPath],
      env,
    );
    assert.equal(full.status, 0, full.stderr);
    const db = openDatabaseReadOnly(ws.dbPath);
    assert.equal(
      db
        .prepare("SELECT mirror_active FROM runtime_sessions WHERE session_id = 'cli-session'")
        .get()?.mirror_active,
      1,
    );
    db.close();

    const missing = spawnFrontDoor(["mirror", "doorman", "--db-path", ws.dbPath], env);
    assert.equal(missing.status, 2);
    assert.match(missing.stderr, /requires --prompt/);
  } finally {
    ws.cleanup();
  }
});

test("mirror load marks the session CLAUDE_CODE_SESSION_ID names when no --session-id is passed (CV9.DS8.TS2)", () => {
  const ws = mirrorDbCopy();
  try {
    const result = spawnFrontDoor(
      [
        "mirror",
        "load",
        "--persona",
        "engineer",
        "--journey",
        "mirror-ts-core",
        "--db-path",
        ws.dbPath,
      ],
      { MIRROR_SESSION_ID: "", CLAUDE_CODE_SESSION_ID: "cli-session" },
    );
    assert.equal(result.status, 0, result.stderr);
    const db = openDatabaseReadOnly(ws.dbPath);
    assert.deepEqual(
      db
        .prepare(
          "SELECT mirror_active, persona FROM runtime_sessions WHERE session_id = 'cli-session'",
        )
        .get(),
      { mirror_active: 1, persona: "engineer" },
    );
    db.close();
  } finally {
    ws.cleanup();
  }
});

// Debt paid by CV9.DS8.US5's walk: `/mm-new` runs `mirror mirror deactivate`
// with no `--session-id`, which refused with "no state change" even on a Pi
// whose session the extension had named -- so `mm-new` never ended Mirror
// Mode there. The route now reads the session the harness named, as `load`
// and the doorman do (TS2's reader); the warning stays for the unnamed case.
test("mirror deactivate ends the session the environment names when --session-id is absent", () => {
  const ws = mirrorDbCopy();
  try {
    const env = { MIRROR_SESSION_ID: "cli-session" };
    const load = spawnFrontDoor(
      [
        "mirror",
        "load",
        "--persona",
        "engineer",
        "--journey",
        "mirror-ts-core",
        "--db-path",
        ws.dbPath,
      ],
      env,
    );
    assert.equal(load.status, 0, load.stderr);
    const off = spawnFrontDoor(["mirror", "deactivate", "--db-path", ws.dbPath], env);
    assert.equal(off.status, 0, off.stderr);
    assert.equal(off.stderr, "Mirror Mode deactivated.\n");
    const db = openDatabaseReadOnly(ws.dbPath);
    assert.equal(
      db
        .prepare("SELECT mirror_active FROM runtime_sessions WHERE session_id = 'cli-session'")
        .get()?.mirror_active,
      0,
    );
    db.close();
    // Nobody named a session: the warning, and nothing written.
    const unnamed = spawnFrontDoor(["mirror", "deactivate", "--db-path", ws.dbPath], {
      MIRROR_SESSION_ID: "",
      CLAUDE_CODE_SESSION_ID: "",
      CODEX_SESSION_ID: "",
    });
    assert.equal(unnamed.status, 0);
    assert.match(unnamed.stderr, /without --session-id; no state change/);
  } finally {
    ws.cleanup();
  }
});

// Debt paid by CV9.DS8.US5: the Pi extension says the transcript was compacted
// through `mirror doorman --forget`; the next ordinary turn is full again.
test("mirror doorman --forget marks the named session so its next ordinary turn is full", () => {
  const ws = mirrorDbCopy();
  try {
    const env = { MIRROR_SESSION_ID: "cli-session" };
    const load = spawnFrontDoor(
      [
        "mirror",
        "load",
        "--persona",
        "engineer",
        "--journey",
        "mirror-ts-core",
        "--db-path",
        ws.dbPath,
      ],
      env,
    );
    assert.equal(load.status, 0, load.stderr);
    const forget = spawnFrontDoor(["mirror", "doorman", "--forget", "--db-path", ws.dbPath], env);
    assert.equal(forget.status, 0, forget.stderr);
    assert.equal(forget.stdout, "");
    let db = openDatabaseReadOnly(ws.dbPath);
    assert.match(
      String(
        db.prepare("SELECT metadata FROM runtime_sessions WHERE session_id = 'cli-session'").get()
          ?.metadata,
      ),
      /"doorman_refresh": true/,
    );
    db.close();
    const next = spawnFrontDoor(
      ["mirror", "doorman", "--prompt", "and what about the next step", "--db-path", ws.dbPath],
      env,
    );
    assert.equal(next.status, 0, next.stderr);
    assert.match(next.stdout, /^=== mirror context delivered by the runtime for this turn: full/);
    db = openDatabaseReadOnly(ws.dbPath);
    assert.doesNotMatch(
      String(
        db.prepare("SELECT metadata FROM runtime_sessions WHERE session_id = 'cli-session'").get()
          ?.metadata,
      ),
      /doorman_refresh/,
    );
    db.close();
    // Unnamed: nothing to mark, exit 0, nothing printed.
    const unnamed = spawnFrontDoor(["mirror", "doorman", "--forget", "--db-path", ws.dbPath], {
      MIRROR_SESSION_ID: "",
      CLAUDE_CODE_SESSION_ID: "",
      CODEX_SESSION_ID: "",
    });
    assert.equal(unnamed.status, 0);
  } finally {
    ws.cleanup();
  }
});

// CV9.DS11.US2: a command files under a journey only when the journey exists, as
// `build load` does. After a rename, a session still holding the old slug would
// otherwise move its conversation off the renamed journey and make the old slug
// the default journey -- measured with the story's `route.sh stale`.

/** Every row a load or a mode activation could write, to compare before and after. */
function sessionsAndConversations(dbPath: string): string {
  const db = openDatabaseReadOnly(dbPath);
  try {
    return JSON.stringify([
      db.prepare("SELECT * FROM runtime_sessions ORDER BY session_id").all(),
      db.prepare("SELECT * FROM conversations ORDER BY id").all(),
    ]);
  } finally {
    db.close();
  }
}

test("mirror load refuses a journey that does not exist, and writes nothing", () => {
  const ws = mirrorDbCopy();
  try {
    const before = sessionsAndConversations(ws.dbPath);
    const load = spawnFrontDoor([
      "mirror",
      "load",
      "--journey",
      "no-such-journey",
      "--session-id",
      "cli-session",
      "--db-path",
      ws.dbPath,
    ]);
    assert.equal(load.status, 1, load.stderr);
    assert.match(load.stderr, /^Error: journey 'no-such-journey' not found\.$/m);
    assert.equal(load.stdout, "");
    assert.equal(sessionsAndConversations(ws.dbPath), before);
  } finally {
    ws.cleanup();
  }
});

test("mode activate refuses a journey that does not exist, and writes nothing", () => {
  const ws = mirrorDbCopy();
  try {
    const before = sessionsAndConversations(ws.dbPath);
    const activate = spawnFrontDoor([
      "mode",
      "activate",
      "Builder Mode",
      "--journey",
      "no-such-journey",
      "--db-path",
      ws.dbPath,
    ]);
    assert.equal(activate.status, 1, activate.stderr);
    assert.match(activate.stderr, /^Error: journey 'no-such-journey' not found\.$/m);
    assert.equal(sessionsAndConversations(ws.dbPath), before);
  } finally {
    ws.cleanup();
  }
});
