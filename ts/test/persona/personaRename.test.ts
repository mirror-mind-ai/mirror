// CR248: a host changes a persona's id, and its name when asked, in one act.
//
// Two calls, as the deletion has: `previewPersonaRename` reads, `renamePersona`
// takes the digest back, refuses `persona_changed` when the home moved, takes a
// verified backup, and moves every place that names the persona under one
// immediate transaction. Words stay; no merge; the desk's folder is the host's.

import assert from "node:assert/strict";
import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { DatabaseNotCurrentError, ensureConversation } from "#conversation/hostCalls.ts";
import { regressTo016 } from "#helpers/legacyDb.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";
import { deliverMirrorContext } from "#mirror/deliverContext.ts";
import {
  createPersona,
  listPersonas,
  PersonaCallRejectedError,
  type PersonaCallRejection,
  readPersona,
  readPersonaBriefing,
  setPersonaDesk,
  writePersonaBriefing,
} from "#persona/personaCalls.ts";
import { deletePersona, previewPersonaDeletion } from "#persona/personaDeletion.ts";
import {
  PERSONA_RENAME_INVENTORY,
  PERSONA_RENAME_STATEMENTS,
  previewPersonaRename,
  renamePersona,
} from "#persona/personaRename.ts";
import type { EmbeddingProvider, EmbeddingResult } from "#providers/embedding.ts";
import type { LlmProvider, LlmResponse } from "#providers/llm.ts";

const NOW = "2026-12-26T12:00:00.000000Z";
const PROMPT = "# Gardener\n\nYou tend gardens: soil, seasons and pruning.\n";
const OLD = "gardener";
const NEW = "grower";

function home(): string {
  const homePath = join(tempDir("mirror-persona-rename-"), "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  return join(homePath, "memory.db");
}

function raw(dbPath: string): DatabaseSync {
  return new DatabaseSync(dbPath);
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

function rows(dbPath: string, sql: string, ...params: string[]): Record<string, unknown>[] {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    return db
      .prepare(sql)
      .all(...params)
      .map((row) => ({ ...row }));
  } finally {
    db.close();
  }
}

function everything(dbPath: string): string {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all()
      .map((row) => String(row.name))
      .filter((name) => !name.startsWith("sqlite_") && !name.includes("_fts"));
    return JSON.stringify(
      tables.map((table) => [table, db.prepare(`SELECT * FROM "${table}"`).all()]),
    );
  } finally {
    db.close();
  }
}

function backups(dbPath: string): string[] {
  const dir = join(dirname(dbPath), "backups");
  return existsSync(dir)
    ? readdirSync(dir).filter((name) => name.startsWith("pre-persona-rename-"))
    : [];
}

function rejects(call: () => unknown, reason: PersonaCallRejection): void {
  assert.throws(call, (error: unknown) => {
    assert.ok(error instanceof PersonaCallRejectedError, String(error));
    assert.equal(error.reason, reason);
    return true;
  });
}

/** `gardener` named in every place a persona's id is read, with an heir, a briefing and a desk. */
function world(): { dbPath: string; desk: string } {
  const dbPath = home();
  createPersona(dbPath, {
    persona: OLD,
    name: "Gardener",
    prompt: PROMPT,
    description: "Tends gardens.",
    routingKeywords: ["soil", "pruning"],
  });
  createPersona(dbPath, { persona: "orchardist", name: "Orchardist", prompt: "# Orchardist\n" });
  const briefing = readPersonaBriefing(dbPath, { persona: OLD });
  writePersonaBriefing(dbPath, {
    persona: OLD,
    content: "# The desk\n\nNotes go in `notes/`.\n",
    expectedUpdatedAt: briefing.updatedAt,
  });
  const desk = join(tempDir("mirror-persona-rename-desk-"), "desk");
  assert.ok(existsSync(dirname(desk)));
  const db = raw(dbPath);
  try {
    const run = (sql: string, ...params: (string | null)[]) => db.prepare(sql).run(...params);
    // The heir: `inherits_from` is read-only for a person, so it is set as a seed would.
    run(
      "UPDATE identity SET metadata = json_set(metadata, '$.inherits_from', ?) WHERE layer = 'persona' AND key = 'orchardist'",
      OLD,
    );
    run(
      "INSERT INTO conversations (id, started_at, interface, persona, metadata) VALUES ('c-g', ?, 'test', ?, ?)",
      NOW,
      OLD,
      JSON.stringify({ held_persona: OLD, journey_authority: "host", keep: [1, 2] }),
    );
    run(
      "INSERT INTO conversations (id, started_at, interface, persona) VALUES ('c-j', ?, 'test', ?)",
      NOW,
      OLD,
    );
    run(
      "INSERT INTO conversations (id, started_at, interface, persona) VALUES ('c-o', ?, 'test', 'coach')",
      NOW,
    );
    run(
      "INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES ('msg-g', 'c-g', 'assistant', 'As the gardener, prune in winter.', ?)",
      NOW,
    );
    run(
      "INSERT INTO memories (id, memory_type, title, content, persona, conversation_id, created_at) VALUES ('m-g', 'note', 'Soil', 'gardener soil', ?, 'c-g', ?)",
      OLD,
      NOW,
    );
    run(
      "INSERT INTO runtime_sessions (session_id, conversation_id, persona, started_at, updated_at, metadata) VALUES ('s-g', 'c-g', ?, ?, ?, ?)",
      OLD,
      NOW,
      NOW,
      JSON.stringify({
        doorman_personas: { [OLD]: "abc" },
        doorman_persona_briefings: { [OLD]: "def" },
      }),
    );
    run(
      "INSERT INTO runtime_sessions (session_id, interface, persona, active, started_at, updated_at) VALUES ('__global_sticky_defaults__', 'global_defaults', ?, 0, ?, ?)",
      OLD,
      NOW,
      NOW,
    );
    run(
      "INSERT INTO identity_descriptors (layer, key, descriptor, generated_at) VALUES ('persona', ?, 'Gardens.', ?)",
      OLD,
      NOW,
    );
    run(
      "INSERT INTO identity_descriptors (layer, key, descriptor, generated_at) VALUES ('journey', ?, 'A Journey with the same id.', ?)",
      OLD,
      NOW,
    );
    run(
      "INSERT INTO identity_integrations (id, layer, key, content, created_at) VALUES ('ii-g', 'persona', ?, 'x', ?)",
      OLD,
      NOW,
    );
    run(
      "INSERT INTO _ext_bindings (extension_id, capability_id, target_kind, target_id, created_at) VALUES ('garden', 'beds', 'persona', ?, ?)",
      OLD,
      NOW,
    );
    run(
      "INSERT INTO _ext_bindings (extension_id, capability_id, target_kind, target_id, created_at) VALUES ('garden', 'beds', 'journey', ?, ?)",
      OLD,
      NOW,
    );
    run(
      "INSERT INTO identity (id, layer, key, content, created_at, updated_at, metadata) VALUES ('j-g', 'journey', 'allotment', 'x', ?, ?, ?)",
      NOW,
      NOW,
      JSON.stringify({ name: "Allotment", default_persona: OLD, kept: 1 }),
    );
    run(
      "INSERT INTO identity (id, layer, key, content, created_at, updated_at, metadata) VALUES ('j-o', 'journey', 'office', 'x', ?, ?, ?)",
      NOW,
      NOW,
      JSON.stringify({ name: "Office", default_persona: "coach" }),
    );
  } finally {
    db.close();
  }
  return { dbPath, desk };
}

/** Every place that names `id`, by the inventory's own count. */
function holders(dbPath: string, id: string): number {
  return (
    count(
      dbPath,
      "SELECT COUNT(*) FROM identity WHERE layer IN ('persona', 'persona_briefing') AND key = ?",
      id,
    ) +
    count(
      dbPath,
      "SELECT COUNT(*) FROM identity_descriptors WHERE layer = 'persona' AND key = ?",
      id,
    ) +
    count(
      dbPath,
      "SELECT COUNT(*) FROM identity_integrations WHERE layer = 'persona' AND key = ?",
      id,
    ) +
    count(
      dbPath,
      "SELECT COUNT(*) FROM _ext_bindings WHERE target_kind = 'persona' AND target_id = ?",
      id,
    ) +
    count(dbPath, "SELECT COUNT(*) FROM conversations WHERE persona = ?", id) +
    count(
      dbPath,
      "SELECT COUNT(*) FROM conversations WHERE json_extract(metadata, '$.held_persona') = ?",
      id,
    ) +
    count(dbPath, "SELECT COUNT(*) FROM memories WHERE persona = ?", id) +
    count(dbPath, "SELECT COUNT(*) FROM runtime_sessions WHERE persona = ?", id) +
    count(
      dbPath,
      "SELECT COUNT(*) FROM identity WHERE layer = 'journey' AND json_extract(metadata, '$.default_persona') = ?",
      id,
    ) +
    count(
      dbPath,
      "SELECT COUNT(*) FROM identity WHERE layer = 'persona' AND json_extract(metadata, '$.inherits_from') = ?",
      id,
    )
  );
}

test("the preview answers what would move, the heirs, and a digest, and writes nothing", () => {
  const { dbPath } = world();
  const before = everything(dbPath);
  const preview = previewPersonaRename(dbPath, { persona: OLD, newPersona: NEW });
  assert.equal(preview.persona, OLD);
  assert.equal(preview.newPersona, NEW);
  assert.deepEqual(preview.heirs, ["orchardist"]);
  assert.deepEqual(preview.journey_defaults, ["allotment"]);
  assert.equal(preview.sticky_default, true);
  assert.equal(preview.moved.conversations, 2);
  assert.equal(preview.moved.held_conversations, 1);
  assert.equal(preview.moved.memories, 1);
  assert.equal(preview.moved.runtime_sessions, 1);
  assert.equal(preview.moved.persona_briefing, 1);
  assert.equal(preview.moved.descriptors, 1);
  assert.equal(preview.moved.identity_integrations, 1);
  assert.equal(preview.moved.bindings, 1);
  assert.match(preview.digest, /^[0-9a-f]{64}$/);
  assert.equal(everything(dbPath), before);
  assert.deepEqual(backups(dbPath), []);
});

test("renaming moves every place, behind a verified backup, and leaves the old id nowhere", () => {
  const { dbPath } = world();
  const preview = previewPersonaRename(dbPath, { persona: OLD, newPersona: NEW });
  const placesBefore = holders(dbPath, OLD);
  const receipt = renamePersona(dbPath, {
    persona: OLD,
    newPersona: NEW,
    expectedDigest: preview.digest,
  });
  assert.equal(receipt.renamed.digest, preview.digest);
  assert.ok(existsSync(receipt.backup.path), "the backup is at the path it answers");
  assert.equal(statSync(receipt.backup.path).mode & 0o777, 0o600);
  assert.deepEqual(backups(dbPath).length, 1);
  // The backup still reads as the home before the act.
  const backup = new DatabaseSync(receipt.backup.path, { readOnly: true });
  try {
    assert.equal(
      Number(
        (
          backup
            .prepare("SELECT COUNT(*) AS n FROM identity WHERE layer = 'persona' AND key = ?")
            .get(OLD) as { n: number }
        ).n,
      ),
      1,
    );
  } finally {
    backup.close();
  }
  assert.equal(holders(dbPath, OLD), 0, "the old id is named nowhere");
  assert.equal(holders(dbPath, NEW), placesBefore, "each place now names the new id");
  assert.equal(
    scalar(
      dbPath,
      "SELECT json_extract(metadata, '$.inherits_from') FROM identity WHERE layer = 'persona' AND key = 'orchardist'",
    ),
    NEW,
  );
  assert.equal(
    scalar(
      dbPath,
      "SELECT json_extract(metadata, '$.default_persona') FROM identity WHERE layer = 'journey' AND key = 'allotment'",
    ),
    NEW,
  );
  assert.equal(
    scalar(
      dbPath,
      "SELECT persona FROM runtime_sessions WHERE session_id = '__global_sticky_defaults__'",
    ),
    NEW,
  );
  assert.equal(
    scalar(
      dbPath,
      "SELECT json_extract(metadata, '$.persona_id') FROM identity WHERE layer = 'persona' AND key = ?",
      NEW,
    ),
    NEW,
  );
  // The held marker moved and its neighbours did not.
  assert.deepEqual(
    JSON.parse(String(scalar(dbPath, "SELECT metadata FROM conversations WHERE id = 'c-g'"))),
    { held_persona: NEW, journey_authority: "host", keep: [1, 2] },
  );
  // The Journey with the same id keeps its rows; another persona's rows stay.
  assert.equal(
    count(
      dbPath,
      "SELECT COUNT(*) FROM identity_descriptors WHERE layer = 'journey' AND key = ?",
      OLD,
    ),
    1,
  );
  assert.equal(
    count(
      dbPath,
      "SELECT COUNT(*) FROM _ext_bindings WHERE target_kind = 'journey' AND target_id = ?",
      OLD,
    ),
    1,
  );
  assert.equal(scalar(dbPath, "SELECT persona FROM conversations WHERE id = 'c-o'"), "coach");
});

test("words stay, and so do the doorman's maps", () => {
  const { dbPath } = world();
  const preview = previewPersonaRename(dbPath, { persona: OLD, newPersona: NEW });
  renamePersona(dbPath, { persona: OLD, newPersona: NEW, expectedDigest: preview.digest });
  assert.equal(
    scalar(dbPath, "SELECT content FROM messages WHERE id = 'msg-g'"),
    "As the gardener, prune in winter.",
  );
  assert.equal(scalar(dbPath, "SELECT content FROM memories WHERE id = 'm-g'"), "gardener soil");
  const session = JSON.parse(
    String(scalar(dbPath, "SELECT metadata FROM runtime_sessions WHERE session_id = 's-g'")),
  );
  assert.deepEqual(session.doorman_personas, { [OLD]: "abc" });
  assert.deepEqual(session.doorman_persona_briefings, { [OLD]: "def" });
});

test("the persona is listed once under the new id, fields unchanged, desk and briefing with it", () => {
  const { dbPath, desk } = world();
  const before = readPersona(dbPath, { persona: OLD });
  const folder = tempDir("mirror-persona-rename-folder-");
  setPersonaDesk(dbPath, { persona: OLD, deskPath: folder, expectedUpdatedAt: before.updatedAt });
  const withDesk = readPersona(dbPath, { persona: OLD });
  const preview = previewPersonaRename(dbPath, { persona: OLD, newPersona: NEW });
  const receipt = renamePersona(dbPath, {
    persona: OLD,
    newPersona: NEW,
    expectedDigest: preview.digest,
  });
  assert.ok(desk.length > 0);
  const after = readPersona(dbPath, { persona: NEW });
  assert.deepEqual(receipt.persona, after);
  assert.equal(after.id, NEW);
  assert.equal(after.prompt, withDesk.prompt);
  assert.equal(after.name, withDesk.name);
  assert.equal(after.description, withDesk.description);
  assert.deepEqual(after.routingKeywords, withDesk.routingKeywords);
  assert.equal(after.deskPath, withDesk.deskPath);
  assert.ok(
    after.updatedAt > withDesk.updatedAt,
    "a read before the act no longer passes for current",
  );
  assert.equal(listPersonas(dbPath).filter((persona) => persona.id === NEW).length, 1);
  assert.equal(listPersonas(dbPath).filter((persona) => persona.id === OLD).length, 0);
  assert.match(readPersonaBriefing(dbPath, { persona: NEW }).content, /Notes go in/);
});

test("asked for a name too, the name changes in the same act", () => {
  const { dbPath } = world();
  const preview = previewPersonaRename(dbPath, { persona: OLD, newPersona: NEW, name: "Grower" });
  assert.equal(preview.name, "Grower");
  renamePersona(dbPath, {
    persona: OLD,
    newPersona: NEW,
    name: "Grower",
    expectedDigest: preview.digest,
  });
  assert.equal(readPersona(dbPath, { persona: NEW }).name, "Grower");
  // A digest from a preview without the name does not pass for one with it.
  const { dbPath: other } = world();
  const bare = previewPersonaRename(other, { persona: OLD, newPersona: NEW });
  rejects(
    () =>
      renamePersona(other, {
        persona: OLD,
        newPersona: NEW,
        name: "Grower",
        expectedDigest: bare.digest,
      }),
    "persona_changed",
  );
  rejects(
    () => previewPersonaRename(other, { persona: OLD, newPersona: NEW, name: "  " }),
    "invalid_name",
  );
});

test("each refusal has its own reason and writes nothing, the backup included", () => {
  const { dbPath } = world();
  // History alone holds `departed`: its persona was deleted, its memories stayed.
  createPersona(dbPath, { persona: "departed", name: "Departed", prompt: "# Departed\n" });
  const db = raw(dbPath);
  db.prepare(
    "INSERT INTO memories (id, memory_type, title, content, persona, created_at) VALUES ('m-d', 'note', 'Gone', 'x', 'departed', ?)",
  ).run(NOW);
  db.close();
  const gone = previewPersonaDeletion(dbPath, { persona: "departed" });
  deletePersona(dbPath, { persona: "departed", expectedDigest: gone.digest });
  const files = backups(dbPath).length;
  const before = everything(dbPath);
  const digest = "0".repeat(64);
  const ask = (persona: string, newPersona: string) => () =>
    renamePersona(dbPath, { persona, newPersona, expectedDigest: digest });
  for (const bad of ["Grower", "grow er", "a--b", "persona--grower", "-grower", ""]) {
    rejects(ask(OLD, bad), bad === "" ? "invalid_request" : "invalid_persona_id");
    rejects(
      () => previewPersonaRename(dbPath, { persona: OLD, newPersona: bad }),
      bad === "" ? "invalid_request" : "invalid_persona_id",
    );
  }
  rejects(ask(OLD, "orchardist"), "persona_exists");
  rejects(ask(OLD, "departed"), "persona_id_in_use");
  rejects(ask(OLD, OLD), "persona_id_unchanged");
  rejects(ask("nobody", NEW), "unknown_persona");
  rejects(
    () => previewPersonaRename(dbPath, { persona: OLD, newPersona: NEW, extra: 1 } as never),
    "invalid_request",
  );
  assert.equal(everything(dbPath), before);
  assert.equal(backups(dbPath).length, files, "no backup was taken");
});

test("a home that changed after the preview is persona_changed, and nothing moved", () => {
  const { dbPath } = world();
  const preview = previewPersonaRename(dbPath, { persona: OLD, newPersona: NEW });
  const db = raw(dbPath);
  db.prepare(
    "INSERT INTO memories (id, memory_type, title, content, persona, created_at) VALUES ('m-late', 'note', 'Late', 'x', ?, ?)",
  ).run(OLD, NOW);
  db.close();
  const before = everything(dbPath);
  rejects(
    () => renamePersona(dbPath, { persona: OLD, newPersona: NEW, expectedDigest: preview.digest }),
    "persona_changed",
  );
  assert.equal(everything(dbPath), before);
  assert.deepEqual(backups(dbPath), []);
});

test("a rename interrupted after the backup and before the commit leaves the old persona as it was", () => {
  const { dbPath } = world();
  const preview = previewPersonaRename(dbPath, { persona: OLD, newPersona: NEW });
  const db = raw(dbPath);
  db.exec(
    `CREATE TRIGGER interrupt AFTER UPDATE ON memories WHEN NEW.persona = '${NEW}' BEGIN SELECT RAISE(ABORT, 'interrupted'); END`,
  );
  db.close();
  const before = everything(dbPath);
  assert.throws(
    () => renamePersona(dbPath, { persona: OLD, newPersona: NEW, expectedDigest: preview.digest }),
    /interrupted/,
  );
  assert.equal(everything(dbPath), before, "no record names the new id");
  assert.equal(holders(dbPath, NEW), 0);
  assert.deepEqual(backups(dbPath), [], "a backup of an unchanged home is removed");
});

test("another Journey's own data is unchanged, except a default_persona that named the persona", () => {
  const { dbPath } = world();
  const journeys = () =>
    rows(
      dbPath,
      "SELECT id, key, content, metadata, updated_at FROM identity WHERE layer = 'journey' ORDER BY key",
    );
  const before = journeys();
  const preview = previewPersonaRename(dbPath, { persona: OLD, newPersona: NEW });
  renamePersona(dbPath, { persona: OLD, newPersona: NEW, expectedDigest: preview.digest });
  const after = journeys();
  assert.equal(after.length, before.length);
  for (const [index, row] of after.entries()) {
    const was = before[index];
    if (row.key === "allotment") {
      assert.deepEqual(JSON.parse(String(row.metadata)), {
        name: "Allotment",
        default_persona: NEW,
        kept: 1,
      });
      assert.equal(row.content, was?.content);
    } else {
      assert.deepEqual(row, was, String(row.key));
    }
  }
});

test("a held turn under the new id delivers the section again, under the new header", async () => {
  const { dbPath } = world();
  const quiet: LlmProvider = {
    async complete(): Promise<LlmResponse> {
      return { content: '{"personas": [], "journey": null}', model: "test/reception" };
    },
  };
  const embedding: EmbeddingProvider = {
    async embed(): Promise<EmbeddingResult> {
      const vector = Array(1536).fill(0);
      vector[3] = 1;
      return { vector, promptTokens: 5 };
    },
  };
  const session = "/sessions/desktop-rename-0001.jsonl";
  ensureConversation(dbPath, {
    sessionId: session,
    personaId: OLD,
    title: "Talk",
    interface: "mirror-desktop-ts",
  });
  const providers = { llm: quiet, embedding };
  const first = await deliverMirrorContext(
    dbPath,
    { sessionId: session, prompt: "One", personaId: OLD },
    { providers },
  );
  assert.ok(first.block.includes(`=== persona/${OLD} ===`));
  const preview = previewPersonaRename(dbPath, { persona: OLD, newPersona: NEW });
  renamePersona(dbPath, { persona: OLD, newPersona: NEW, expectedDigest: preview.digest });
  const after = await deliverMirrorContext(
    dbPath,
    { sessionId: session, prompt: "Two", personaId: NEW },
    { providers },
  );
  assert.equal(after.persona, NEW);
  assert.ok(after.block.includes(`=== persona/${NEW} ===`), "the section, under the new header");
  assert.ok(
    after.block.includes(`=== persona_briefing/${NEW} ===`),
    "the briefing, under the new header",
  );
});

test("a database that is not current is refused by both calls", () => {
  const dbPath = home();
  regressTo016(dbPath);
  assert.throws(
    () => previewPersonaRename(dbPath, { persona: OLD, newPersona: NEW }),
    DatabaseNotCurrentError,
  );
  assert.throws(
    () => renamePersona(dbPath, { persona: OLD, newPersona: NEW, expectedDigest: "0".repeat(64) }),
    DatabaseNotCurrentError,
  );
});

test("every core column that holds a persona's id has a decision in the rename's inventory", () => {
  const dbPath = home();
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'memories_fts%' AND name NOT LIKE 'ext\\_%' ESCAPE '\\' ORDER BY name",
      )
      .all()
      .map((row) => String(row.name));
    const holdersOf = tables.flatMap((table) =>
      db
        .prepare(`PRAGMA table_info("${table}")`)
        .all()
        .map((column) => String(column.name))
        .filter((column) => column === "persona" || column === "target_kind" || column === "layer")
        .map((column) => `${table}.${column}`),
    );
    const decided = [
      ...PERSONA_RENAME_INVENTORY.follows,
      ...PERSONA_RENAME_INVENTORY.words,
      ...PERSONA_RENAME_INVENTORY.notPersonas,
    ].map((entry) => entry.split(" ")[0]);
    assert.deepEqual(
      holdersOf.filter((holder) => !decided.includes(holder)),
      [],
      "a column that can hold a persona's id has no decision in PERSONA_RENAME_INVENTORY",
    );
  } finally {
    db.close();
  }
  // Each place that follows has one registered statement, and no other does.
  assert.deepEqual(
    PERSONA_RENAME_STATEMENTS.map((statement) => statement.place).sort(),
    [...PERSONA_RENAME_INVENTORY.places].sort(),
  );
});
