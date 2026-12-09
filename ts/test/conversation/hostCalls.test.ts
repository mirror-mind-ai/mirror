// CV24.DS2 — Conversations as calls, for a host that embeds the core.
//
// Four calls replace what Mirror Desktop did through Python and the CLI:
// ensure a Conversation for a runtime session, append a batch, rename, and
// rebind its Journey. A fifth deletes one (CR234), behind a named backup. Each takes an explicit database path, opens only a
// `current` database, never migrates, writes through the narrowed handle (no
// snapshot), and ignores MIRROR_HOME. Append keeps the CLI's contract to the
// byte.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { canonicalJson } from "#conversation/append.ts";
import {
  appendConversationMessages,
  ConversationCallRejectedError,
  DatabaseNotCurrentError,
  deleteConversation,
  ensureConversation,
  rebindConversationJourney,
  renameConversation,
  verifiedConversationDeletionBackup,
} from "#conversation/hostCalls.ts";
import { listJourneyConversations } from "#conversation/hostReads.ts";
import { bootstrapDatabase } from "#db/bootstrap.ts";
import { openDatabaseForBootstrap, openDatabaseReadOnly } from "#db/database.ts";
import { spawnFrontDoor } from "#helpers/frontDoor.ts";
import { regressTo016 } from "#helpers/legacyDb.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { resolveRuntimeSessionId } from "#mirror/runtimeSession.ts";

const CONVERSATION = "conv-desktop-0001";
/** A second Conversation of `journey-one`, the one the custody tests delete. */
const DELETED = "conv-desktop-0002";

function home(prefix = "mirror-host-calls-"): string {
  const dbPath = join(tempDir(prefix), "memory.db");
  const db = bootstrapDatabase(dbPath);
  db.prepare(
    "INSERT INTO conversations (id, title, started_at, interface, journey, summary) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(
    CONVERSATION,
    "First title",
    "2026-10-28T00:00:00Z",
    "desktop",
    "journey-one",
    "kept summary",
  );
  db.prepare(
    "INSERT INTO conversations (id, title, started_at, interface, journey) VALUES (?, ?, ?, ?, ?)",
  ).run(DELETED, "Second title", "2026-10-28T00:00:00Z", "desktop", "journey-one");
  // A conversation is filed under a journey only when the journey exists (CV9.DS11.US2).
  for (const journey of ["journey-one", "journey-two", "j"]) {
    db.prepare(
      "INSERT INTO identity (id, layer, key, content, created_at, updated_at) VALUES (?, 'journey', ?, ?, ?, ?)",
    ).run(
      `journey-${journey}`,
      journey,
      `# ${journey}`,
      "2026-10-28T00:00:00Z",
      "2026-10-28T00:00:00Z",
    );
  }
  db.close();
  return dbPath;
}

function row(
  dbPath: string,
  sql: string,
  ...params: string[]
): Record<string, unknown> | undefined {
  const db = openDatabaseReadOnly(dbPath);
  try {
    const found = db.prepare(sql).get(...params);
    return found ? { ...found } : undefined;
  } finally {
    db.close();
  }
}

function conversation(dbPath: string, id = CONVERSATION) {
  return row(dbPath, "SELECT * FROM conversations WHERE id = ?", id);
}

function rejection(fn: () => unknown): string {
  try {
    fn();
  } catch (error) {
    if (error instanceof ConversationCallRejectedError) return error.reason;
    throw error;
  }
  throw new Error("expected a rejection");
}

function payload(overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: "1.0.0",
    conversationId: CONVERSATION,
    journeyId: "journey-one",
    sourceInterface: "desktop",
    messages: [
      { id: "msg-desktop-1", role: "user", content: "olá", createdAt: "2026-10-28T12:00:00Z" },
      { id: "msg-desktop-2", role: "assistant", content: "oi", createdAt: "2026-10-28T12:00:01Z" },
    ],
    ...overrides,
  };
}

// --- ensure ---

test("ensureConversation creates, binds and is idempotent for a live session", () => {
  const dbPath = home();
  const request = {
    sessionId: "pi-session-1",
    journeyId: "journey-two",
    title: "Planning",
    interface: "desktop",
  };
  const first = ensureConversation(dbPath, request);
  assert.equal(first.journeyId, "journey-two");
  assert.deepEqual(
    (({ title, journey, interface: i, ended_at }) => ({ title, journey, i, ended_at }))(
      conversation(dbPath, first.conversationId) as Record<string, unknown>,
    ),
    { title: "Planning", journey: "journey-two", i: "desktop", ended_at: null },
  );
  const session = row(
    dbPath,
    "SELECT * FROM runtime_sessions WHERE session_id = ?",
    "pi-session-1",
  );
  assert.equal(session?.conversation_id, first.conversationId);
  assert.equal(session?.active, 1);
  assert.equal(session?.journey, "journey-two");

  assert.equal(ensureConversation(dbPath, request).conversationId, first.conversationId);
});

test("ensureConversation sets title, Journey and interface on the bound Conversation, as the Python script did", () => {
  const dbPath = home();
  const first = ensureConversation(dbPath, {
    sessionId: "s-1",
    journeyId: "journey-one",
    title: "A",
    interface: "desktop",
  });
  const again = ensureConversation(dbPath, {
    sessionId: "s-1",
    journeyId: "journey-two",
    title: "B",
    interface: "desktop",
  });
  assert.equal(again.conversationId, first.conversationId);
  const after = conversation(dbPath, first.conversationId);
  assert.equal(after?.title, "B");
  assert.equal(after?.journey, "journey-two");
});

test("ensureConversation marks the Journey as the host's, keeping the metadata already there (CR216)", () => {
  const dbPath = home();
  const first = ensureConversation(dbPath, {
    sessionId: "s-1",
    journeyId: "journey-one",
    title: "A",
    interface: "desktop",
  });
  assert.deepEqual(JSON.parse(String(conversation(dbPath, first.conversationId)?.metadata)), {
    journey_authority: "host",
  });

  // A Conversation ensured before CR216 gets the mark the next time it is ensured.
  const db = openDatabaseForBootstrap(dbPath);
  db.prepare("UPDATE conversations SET metadata = ? WHERE id = ?").run(
    '{"learned_through": {"id": "m1"}}',
    first.conversationId,
  );
  db.close();
  ensureConversation(dbPath, {
    sessionId: "s-1",
    journeyId: "journey-one",
    title: "A",
    interface: "desktop",
  });
  assert.deepEqual(JSON.parse(String(conversation(dbPath, first.conversationId)?.metadata)), {
    learned_through: { id: "m1" },
    journey_authority: "host",
  });
});

test("ensureConversation starts a new Conversation once the bound one has ended", () => {
  const dbPath = home();
  const first = ensureConversation(dbPath, {
    sessionId: "s-1",
    journeyId: "journey-one",
    title: "A",
    interface: "desktop",
  });
  const db = openDatabaseForBootstrap(dbPath);
  db.prepare("UPDATE conversations SET ended_at = ? WHERE id = ?").run(
    "2026-10-28T13:00:00Z",
    first.conversationId,
  );
  db.close();
  const second = ensureConversation(dbPath, {
    sessionId: "s-1",
    journeyId: "journey-one",
    title: "A",
    interface: "desktop",
  });
  assert.notEqual(second.conversationId, first.conversationId);
});

test("ensureConversation refuses an incomplete request", () => {
  const dbPath = home();
  for (const bad of [
    { sessionId: "", journeyId: "j", title: "t", interface: "desktop" },
    { sessionId: "s", journeyId: "", title: "t", interface: "desktop" },
    { sessionId: "s", journeyId: "j", title: "t", interface: "" },
    { sessionId: "s", journeyId: "j", title: 3, interface: "desktop" },
  ]) {
    assert.equal(
      rejection(() => ensureConversation(dbPath, bad as never)),
      "invalid_request",
      JSON.stringify(bad),
    );
  }
});

// --- append ---

test("appendConversationMessages answers exactly what the CLI answers, byte for byte", () => {
  const viaLibrary = home("mirror-host-append-lib-");
  const viaCli = home("mirror-host-append-cli-");
  const cases: unknown[] = [
    payload(),
    payload(),
    payload({ conversationId: "conv-missing-0001" }),
    payload({ journeyId: "journey-two" }),
    payload({
      messages: [
        {
          id: "msg-desktop-1",
          role: "user",
          content: "changed",
          createdAt: "2026-10-28T12:00:00Z",
        },
      ],
    }),
    { schemaVersion: "9.9.9" },
    { nonsense: true },
  ];
  for (const item of cases) {
    const cli = spawnFrontDoor(
      ["conversations", "append", "--db-path", viaCli],
      {},
      JSON.stringify(item),
    );
    const library = canonicalJson(appendConversationMessages(viaLibrary, item));
    assert.equal(library, cli.stdout.trim(), JSON.stringify(item));
  }
  const count = (dbPath: string) => row(dbPath, "SELECT count(*) AS n FROM messages")?.n;
  assert.equal(count(viaLibrary), 2);
  assert.equal(count(viaCli), 2);
});

// --- rename ---

test("renameConversation sets a manual title and nothing else", () => {
  const dbPath = home();
  const before = conversation(dbPath) as Record<string, unknown>;
  const result = renameConversation(dbPath, {
    conversationId: CONVERSATION,
    journeyId: "journey-one",
    title: "  A   new\ttitle ",
  });
  assert.deepEqual(result, {
    conversationId: CONVERSATION,
    journeyId: "journey-one",
    title: "A new title",
  });
  const after = conversation(dbPath) as Record<string, unknown>;
  assert.equal(after.title, "A new title");
  const metadata = JSON.parse(String(after.metadata));
  assert.equal(metadata.title_status, "manual");
  for (const column of ["journey", "summary", "interface", "started_at", "ended_at"]) {
    assert.equal(after[column], before[column], column);
  }
});

test("renameConversation needs the exact id and its own Journey, and a usable title", () => {
  const dbPath = home();
  const call = (overrides: Record<string, unknown>) => () =>
    renameConversation(dbPath, {
      conversationId: CONVERSATION,
      journeyId: "journey-one",
      title: "T",
      ...overrides,
    } as never);
  assert.equal(rejection(call({ conversationId: "conv-desktop" })), "conversation_unavailable");
  assert.equal(rejection(call({ journeyId: "journey-two" })), "conversation_unavailable");
  assert.equal(rejection(call({ title: "   " })), "invalid_title");
  assert.equal(rejection(call({ title: "x".repeat(161) })), "invalid_title");
  assert.equal(conversation(dbPath)?.title, "First title");
});

// --- rebind ---

test("rebindConversationJourney moves the Journey and reports where it was", () => {
  const dbPath = home();
  const before = conversation(dbPath) as Record<string, unknown>;
  assert.deepEqual(
    rebindConversationJourney(dbPath, { conversationId: CONVERSATION, journeyId: "journey-two" }),
    {
      conversationId: CONVERSATION,
      journeyId: "journey-two",
      rebound: true,
      previousJourneyId: "journey-one",
    },
  );
  const after = conversation(dbPath) as Record<string, unknown>;
  assert.equal(after.journey, "journey-two");
  for (const column of ["title", "summary", "interface", "metadata"])
    assert.equal(after[column], before[column], column);
  assert.equal(
    rebindConversationJourney(dbPath, { conversationId: CONVERSATION, journeyId: "journey-two" })
      .rebound,
    false,
  );
  assert.equal(
    rejection(() =>
      rebindConversationJourney(dbPath, { conversationId: "conv-unknown-01", journeyId: "j" }),
    ),
    "conversation_unavailable",
  );
});

// --- delete (CR234) ---
//
// The deletion is `conversationDeletion.ts`'s, unchanged: the Conversation's
// messages and summary embedding go, and what outlives it stays with its link
// cleared. The call adds the host's contract around it, takes a named backup it
// never removes, and closes the session the Conversation was bound to, as
// `discard-current` does.

/** The deletion backups a home holds, by file name. */
function deletionBackups(dbPath: string): string[] {
  const dir = join(dbPath, "..", "backups");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => name.startsWith("pre-conversation-deletion-"));
}

/** Messages, an embedding and an extracted memory for `id`. */
function seedRecords(dbPath: string, id: string): void {
  const db = openDatabaseForBootstrap(dbPath);
  try {
    db.prepare(
      "INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES (?, ?, 'user', 'hi', ?)",
    ).run(`${id}-message`, id, "2026-10-28T00:00:01Z");
    db.prepare(
      "INSERT INTO conversation_embeddings (conversation_id, summary_embedding) VALUES (?, NULL)",
    ).run(id);
    db.prepare(
      "INSERT INTO memories (id, conversation_id, memory_type, title, content, journey, created_at) VALUES (?, ?, 'insight', 't', 'c', 'journey-one', ?)",
    ).run(`${id}-memory`, id, "2026-10-28T00:00:02Z");
  } finally {
    db.close();
  }
}

/** Every row a deletion could touch, to show that a refused one touched none. */
function deletionState(dbPath: string): string {
  const db = openDatabaseReadOnly(dbPath);
  try {
    return JSON.stringify(
      ["conversations", "messages", "conversation_embeddings", "memories", "runtime_sessions"].map(
        (table) => db.prepare(`SELECT * FROM ${table} ORDER BY 1`).all(),
      ),
    );
  } finally {
    db.close();
  }
}

test("deleteConversation deletes a Conversation of its Journey, and its memory stays", () => {
  const dbPath = home();
  seedRecords(dbPath, CONVERSATION);
  seedRecords(dbPath, DELETED);

  const receipt = deleteConversation(dbPath, {
    conversationId: CONVERSATION,
    journeyId: "journey-one",
  });
  assert.equal(receipt.conversationId, CONVERSATION);
  assert.equal(receipt.journeyId, "journey-one");
  assert.deepEqual(deletionBackups(dbPath), [receipt.backup.path.split("/").at(-1)]);

  assert.deepEqual(
    listJourneyConversations(dbPath, { journeyId: "journey-one", limit: 10 }).map(
      (entry) => entry.conversationId,
    ),
    [DELETED],
  );
  assert.equal(conversation(dbPath), undefined);
  assert.equal(
    row(dbPath, "SELECT COUNT(*) AS n FROM messages WHERE conversation_id = ?", CONVERSATION)?.n,
    0,
  );
  assert.equal(
    row(dbPath, "SELECT * FROM conversation_embeddings WHERE conversation_id = ?", CONVERSATION),
    undefined,
  );
  const memory = row(dbPath, "SELECT * FROM memories WHERE id = ?", `${CONVERSATION}-memory`);
  assert.ok(memory, "the extracted memory stays");
  assert.equal(memory.conversation_id, null);
  // The other Conversation keeps everything.
  assert.equal(
    row(dbPath, "SELECT COUNT(*) AS n FROM messages WHERE conversation_id = ?", DELETED)?.n,
    1,
  );
  assert.equal(
    row(dbPath, "SELECT conversation_id FROM memories WHERE id = ?", `${DELETED}-memory`)
      ?.conversation_id,
    DELETED,
  );
});

test("deleteConversation refuses another Journey's Conversation, an unknown one and a bad request, and changes nothing", () => {
  const dbPath = home();
  seedRecords(dbPath, CONVERSATION);
  const before = deletionState(dbPath);
  const call = (overrides: Record<string, unknown>) => () =>
    deleteConversation(dbPath, {
      conversationId: CONVERSATION,
      journeyId: "journey-one",
      ...overrides,
    } as never);

  assert.equal(rejection(call({ journeyId: "journey-two" })), "conversation_unavailable");
  assert.equal(rejection(call({ conversationId: "conv-unknown-01" })), "conversation_unavailable");
  // The exact id, never a prefix.
  assert.equal(rejection(call({ conversationId: "conv-desktop" })), "conversation_unavailable");
  assert.equal(rejection(call({ conversationId: undefined })), "invalid_request");
  assert.equal(rejection(call({ journeyId: "" })), "invalid_request");
  assert.equal(deletionState(dbPath), before);
  assert.deepEqual(deletionBackups(dbPath), [], "a refused deletion keeps no backup");
});

test("deleteConversation keeps a backup, owner-only, that still holds the Conversation", () => {
  const dbPath = home();
  seedRecords(dbPath, CONVERSATION);
  const before = deletionState(dbPath);
  const { backup } = deleteConversation(dbPath, {
    conversationId: CONVERSATION,
    journeyId: "journey-one",
  });

  assert.match(
    backup.path,
    /\/backups\/pre-conversation-deletion-conv-desktop-0001-\d{8}T\d{6}Z-[0-9a-f]{12}\.db$/,
  );
  assert.equal(statSync(backup.path).mode & 0o777, 0o600);
  assert.equal(statSync(backup.path).size, backup.sizeBytes);
  assert.equal(createHash("sha256").update(readFileSync(backup.path)).digest("hex"), backup.sha256);
  assert.equal(deletionState(backup.path), before, "the backup is the home as it was");
});

test("a backup that does not read as the Conversation about to go is refused and removed", () => {
  const dbPath = home();
  assert.throws(
    () => verifiedConversationDeletionBackup(dbPath, CONVERSATION, "not-the-fingerprint"),
    (error: unknown) =>
      error instanceof ConversationCallRejectedError && error.reason === "backup_failed",
  );
  assert.deepEqual(deletionBackups(dbPath), []);
});

test("deleteConversation refuses a second deletion of the same Conversation as one that does not exist", () => {
  const dbPath = home();
  const request = { conversationId: CONVERSATION, journeyId: "journey-one" };
  deleteConversation(dbPath, request);
  const after = deletionState(dbPath);
  assert.equal(
    rejection(() => deleteConversation(dbPath, request)),
    "conversation_unavailable",
  );
  assert.equal(deletionState(dbPath), after);
});

test("deleteConversation rolls everything back when a step fails part way", () => {
  const dbPath = home();
  seedRecords(dbPath, CONVERSATION);
  ensureConversation(dbPath, {
    sessionId: "desktop-session",
    journeyId: "journey-one",
    title: "Hosted",
    interface: "desktop",
  });
  // The routine deletes the Conversation's row last, after its messages,
  // embedding and links: failing there shows that every earlier step is undone.
  const raw = openDatabaseForBootstrap(dbPath);
  raw.exec(
    "CREATE TRIGGER refuse_conversation_delete BEFORE DELETE ON conversations BEGIN SELECT RAISE(ABORT, 'refused by the test'); END",
  );
  raw.close();
  const before = deletionState(dbPath);

  assert.throws(
    () => deleteConversation(dbPath, { conversationId: CONVERSATION, journeyId: "journey-one" }),
    /refused by the test/,
  );
  assert.equal(deletionState(dbPath), before);
  assert.deepEqual(deletionBackups(dbPath), [], "nothing was deleted, so no backup is kept");
});

test("deleteConversation closes the host session bound to it, and the next ensure starts anew", () => {
  const dbPath = home();
  const ensure = () =>
    ensureConversation(dbPath, {
      sessionId: "desktop-session",
      journeyId: "journey-one",
      title: "Hosted",
      interface: "desktop",
    });
  const { conversationId } = ensure();

  deleteConversation(dbPath, { conversationId, journeyId: "journey-one" });

  const session = row(
    dbPath,
    "SELECT * FROM runtime_sessions WHERE session_id = 'desktop-session'",
  );
  assert.equal(session?.conversation_id, null);
  assert.equal(session?.active, 0);
  // CR216: a load that names no session never lands on a host's session.
  const db = openDatabaseReadOnly(dbPath);
  try {
    assert.equal(resolveRuntimeSessionId(db, null, null), null);
  } finally {
    db.close();
  }

  const next = ensure();
  assert.notEqual(next.conversationId, conversationId);
  assert.equal(
    row(dbPath, "SELECT active FROM runtime_sessions WHERE session_id = 'desktop-session'")?.active,
    1,
  );
});

// --- custody ---

const EVERY_CALL: [string, (dbPath: string) => unknown][] = [
  [
    "ensure",
    (p) =>
      ensureConversation(p, {
        sessionId: "s",
        journeyId: "journey-one",
        title: "t",
        interface: "desktop",
      }),
  ],
  ["append", (p) => appendConversationMessages(p, payload())],
  [
    "rename",
    (p) =>
      renameConversation(p, { conversationId: CONVERSATION, journeyId: "journey-one", title: "t" }),
  ],
  [
    "rebind",
    (p) => rebindConversationJourney(p, { conversationId: CONVERSATION, journeyId: "journey-two" }),
  ],
  ["delete", (p) => deleteConversation(p, { conversationId: DELETED, journeyId: "journey-one" })],
];

test("every call refuses a home that is not current, and leaves it as it was", () => {
  const pending = home("mirror-host-pending-");
  regressTo016(pending);
  const hash = createHash("sha256").update(readFileSync(pending)).digest("hex");
  for (const [name, call] of EVERY_CALL) {
    assert.throws(
      () => call(pending),
      (error: unknown) => error instanceof DatabaseNotCurrentError && error.state === "pending",
      name,
    );
  }
  assert.equal(createHash("sha256").update(readFileSync(pending)).digest("hex"), hash);
  assert.ok(!existsSync(join(pending, "..", "backups")), "a backup was taken");

  const missingDir = tempDir("mirror-host-missing-");
  for (const [name, call] of EVERY_CALL) {
    assert.throws(
      () => call(join(missingDir, "memory.db")),
      (error: unknown) => error instanceof DatabaseNotCurrentError && error.state === "missing",
      name,
    );
  }
  assert.deepEqual(readdirSync(missingDir), []);
});

test("the calls write no snapshot", () => {
  const dbPath = home();
  // The deletion is the one call that copies the home first (CR234).
  for (const [name, call] of EVERY_CALL) if (name !== "delete") call(dbPath);
  assert.ok(!existsSync(join(dbPath, "..", "backups")), "a backups directory appeared");
});

test("the calls use the path they are given, never MIRROR_HOME", () => {
  const canary = home("mirror-host-canary-");
  const canaryHash = createHash("sha256").update(readFileSync(canary)).digest("hex");
  const target = home("mirror-host-target-");
  const saved = {
    home: process.env.MIRROR_HOME,
    user: process.env.MIRROR_USER,
    db: process.env.DB_PATH,
  };
  process.env.MIRROR_HOME = join(canary, "..");
  process.env.MIRROR_USER = "tmp";
  process.env.DB_PATH = canary;
  try {
    for (const [, call] of EVERY_CALL) call(target);
  } finally {
    for (const [key, value] of [
      ["MIRROR_HOME", saved.home],
      ["MIRROR_USER", saved.user],
      ["DB_PATH", saved.db],
    ] as const) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
  assert.equal(createHash("sha256").update(readFileSync(canary)).digest("hex"), canaryHash);
  assert.equal(conversation(target)?.journey, "journey-two");
});

// CV9.DS11.US2: a host files a conversation under a journey only when the journey
// exists. A Mirror Desktop window that still shows a renamed journey's old slug
// would otherwise move a conversation off the renamed journey.

/** Every row a conversation call could write. */
function conversationState(dbPath: string): string {
  const db = openDatabaseReadOnly(dbPath);
  try {
    return JSON.stringify([
      db.prepare("SELECT * FROM conversations ORDER BY id").all(),
      db.prepare("SELECT * FROM runtime_sessions ORDER BY session_id").all(),
    ]);
  } finally {
    db.close();
  }
}

test("each conversation call refuses a journey that does not exist, and writes nothing", () => {
  const dbPath = home();
  const before = conversationState(dbPath);
  const refused = (call: () => unknown) =>
    assert.throws(
      call,
      (error) =>
        error instanceof ConversationCallRejectedError && error.reason === "unknown_journey",
    );
  refused(() =>
    ensureConversation(dbPath, {
      sessionId: "desktop-session",
      journeyId: "no-such-journey",
      title: "A title",
      interface: "desktop",
    }),
  );
  refused(() =>
    renameConversation(dbPath, {
      conversationId: CONVERSATION,
      journeyId: "no-such-journey",
      title: "Renamed",
    }),
  );
  refused(() =>
    rebindConversationJourney(dbPath, {
      conversationId: CONVERSATION,
      journeyId: "no-such-journey",
    }),
  );
  refused(() =>
    deleteConversation(dbPath, { conversationId: CONVERSATION, journeyId: "no-such-journey" }),
  );
  assert.equal(conversationState(dbPath), before);
});
