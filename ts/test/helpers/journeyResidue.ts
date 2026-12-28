// A home where every writer has written for one Journey, and the scan that finds
// where its slug is left afterwards: how the Journey tests show that an operation
// leaves the slug only where the inventory says it may. CV9.DS11.US1 built it for
// the deletion; CV9.DS11.US2 shares it with the rename.
//
// The slug is one no prose contains, so a hit is a reference and never a word. No
// id the seed writes contains the slug, and each carries the seed's `tag`, so two
// Journeys can be seeded in one home, as the rename's neighbor test does.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { getDeliveryCursor, setDeliveryCursor, setTo } from "#builder/deliveryCursor.ts";
import { setAdoptedMethod } from "#builder/methodAdoption.ts";
import { createPlanPreauthorizationReceipt } from "#builder/planPreauthorization.ts";
import type { WritableDatabase } from "#db/database.ts";
import { updateExplorerStory } from "#explorer/story.ts";
import { collectExtensionContext } from "#extensions/contextRuntime.ts";
import { openLiveWriteDatabase } from "#frontDoor/liveBackup.ts";
import { upsertDescriptor } from "#identity/descriptorGenerate.ts";
import { addJourney } from "#journey/journeyCalls.ts";
import { JOURNEY_INVENTORY, type JourneyPlace } from "#journey/journeyInventory.ts";
import { persistStickyDefaults } from "#mirror/orchestration.ts";
import { upsertRuntimeSession } from "#mirror/runtimeSession.ts";
import { activateOperatingMode } from "#mode/operatingMode.ts";

/** A slug no prose contains. */
export const RESIDUE = "zq-residue-7f3a";

/** The id of the seeded Journey's memory: one no other text contains, so a hit is a reference. */
export function residueMemory(tag = "r"): string {
  return `zq-memory-4c1e-${tag}`;
}

const NOW = "2026-11-06T12:00:00.000000Z";
const DESCRIPTION = "A place for the work this test needs.";

/** Run `fn` on the live-write connection the core's own calls use. */
export function write<T>(dbPath: string, fn: (db: WritableDatabase) => T): T {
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
export function namedIn(dbPath: string, slug: string): string[] {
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

/** The inventory's places that `select` picks, as `table.column`: the column that holds the key. */
export function inventoryColumns(select: (place: JourneyPlace) => boolean): string[] {
  const named = Object.entries(JOURNEY_INVENTORY.tables).flatMap(([table, decision]) =>
    typeof decision === "string"
      ? []
      : decision.filter(select).map((place) => `${table}.${place.columns.at(-1)}`),
  );
  return [...new Set(named)].sort();
}

export interface ResidueOptions {
  /** The Journey to seed. */
  slug?: string;
  /** Another Journey whose records only mention it: the history both operations keep. */
  keeper?: string;
  /** Carried by every id the seed writes, so that two seeds can share a home. */
  tag?: string;
  /** A child Journey under it. A deletion refuses one; a rename moves its parent. */
  child?: boolean;
  /** A pending Plan preauthorization on its delivery cursor, which names it and hashes it. */
  pendingPreauthorization?: boolean;
}

/**
 * A home where every writer has written for one Journey, through the writers
 * themselves where the core has one, and `keeper`, whose records only mention
 * it: the history the inventory keeps. Answers the child's slug, if any.
 */
export function seedResidue(dbPath: string, options: ResidueOptions = {}): string | null {
  const slug = options.slug ?? RESIDUE;
  const keeper = options.keeper ?? "keeper";
  const tag = options.tag ?? "r";
  const memory = residueMemory(tag);
  const child = options.child ? `child-${tag}` : null;
  addJourney(dbPath, { slug, name: "Residue", description: DESCRIPTION });
  addJourney(dbPath, { slug: keeper, name: keeper, description: DESCRIPTION });
  if (child)
    addJourney(dbPath, { slug: child, name: child, description: DESCRIPTION, parentId: slug });
  write(dbPath, (db) => {
    const now = () => NOW;
    const run = (sql: string, ...params: (string | null)[]) => db.prepare(sql).run(...params);
    // The Journey's own records and what they own.
    run(
      "INSERT INTO identity (id, layer, key, content, created_at, updated_at) VALUES (?, 'journey_path', ?, '# Path', ?, ?)",
      `jp-${tag}`,
      slug,
      NOW,
      NOW,
    );
    run(
      "INSERT INTO identity (id, layer, key, content, created_at, updated_at) VALUES (?, 'scene_orientation', 'journey:' || ?, '# Scene', ?, ?)",
      `so-${tag}`,
      slug,
      NOW,
      NOW,
    );
    run(
      "INSERT INTO identity_integrations (id, layer, key, content, source, created_at) VALUES (?, 'journey', ?, 'x', 'soul_mode', ?)",
      `ii-${tag}`,
      slug,
      NOW,
    );
    run(
      "INSERT INTO conversations (id, started_at, interface, journey) VALUES (?, ?, 'test', ?)",
      `c-${tag}`,
      NOW,
      slug,
    );
    run(
      "INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES (?, ?, 'user', 'x', ?)",
      `msg-${tag}`,
      `c-${tag}`,
      NOW,
    );
    run(
      "INSERT INTO llm_calls (id, role, model, prompt, response, conversation_id, called_at) VALUES (?, 'extraction', 'm', 'x', 'x', ?, ?)",
      `l-${tag}`,
      `c-${tag}`,
      NOW,
    );
    run(
      "INSERT INTO memories (id, memory_type, title, content, journey, conversation_id, created_at) VALUES (?, 'note', 'x', 'x', ?, ?, ?)",
      memory,
      slug,
      `c-${tag}`,
      NOW,
    );
    run(
      "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES (?, ?, 'x', ?, ?)",
      `t-${tag}`,
      slug,
      NOW,
      NOW,
    );
    run(
      "INSERT INTO attachments (id, journey_id, name, content, created_at, updated_at) VALUES (?, ?, 'x.md', 'x', ?, ?)",
      `a-${tag}`,
      slug,
      NOW,
      NOW,
    );
    run(
      "INSERT INTO builder_refinement_stories (id, journey, display_code, title, created_at, updated_at) VALUES (?, ?, 'RS001', 'x', ?, ?)",
      `rs-${tag}`,
      slug,
      NOW,
      NOW,
    );
    run(
      "INSERT INTO builder_change_requests (id, journey, display_code, title, body, refinement_story_id, created_at, updated_at) VALUES (?, ?, 'CR001', 'x', 'x', ?, ?, ?)",
      `cr-${tag}`,
      slug,
      `rs-${tag}`,
      NOW,
      NOW,
    );
    run(
      "INSERT INTO builder_refinement_cursors (journey, active_refinement_story_id, updated_at) VALUES (?, ?, ?)",
      slug,
      `rs-${tag}`,
      NOW,
    );
    // Its sessions: one of its own, and the three pseudo-sessions that carry its slug in their id.
    upsertRuntimeSession(db, `s-own-${tag}`, { interface: "pi", journey: slug }, NOW);
    setAdoptedMethod(db, slug, "ariad", now);
    setDeliveryCursor(
      db,
      {
        journey: slug,
        method: "ariad",
        activeItem: "CV1.DS1.US1",
        activeItemLevel: "user_story",
        navigatorFlowUnit: "story_by_story",
      },
      { nowIso: now },
    );
    if (options.pendingPreauthorization) {
      const cursor = getDeliveryCursor(db, slug);
      if (!cursor) throw new Error("the residue's delivery cursor was not written");
      const receipt = createPlanPreauthorizationReceipt(cursor, {
        method: "ariad",
        planContractVersion: "story-plan-v1",
      });
      setDeliveryCursor(
        db,
        {
          journey: slug,
          method: "ariad",
          activeItem: cursor.activeItem,
          activeItemLevel: cursor.activeItemLevel,
          navigatorFlowUnit: cursor.navigatorFlowUnit,
          cursorGeneration: cursor.cursorGeneration,
          planPreauthorization: setTo(receipt),
        },
        { nowIso: now },
      );
    }
    // Its explorer story, whose words name it: the story's row and its session.
    updateExplorerStory(
      db,
      slug,
      { now, uuid: () => `e-${tag}` },
      { currentExploratoryStory: `What if ${slug} were smaller?` },
    );
    // Its machinery: the routing descriptor, an extension binding, an extension row.
    upsertDescriptor(db, "journey", slug, "Work that leaves no residue.", NOW);
    run(
      "INSERT INTO _ext_bindings (extension_id, capability_id, target_kind, target_id, created_at) VALUES ('probe', 'context', 'journey', ?, ?)",
      slug,
      NOW,
    );
    run("CREATE TABLE IF NOT EXISTS ext_probe_notes (journey TEXT, note TEXT)");
    run("INSERT INTO ext_probe_notes VALUES (?, 'x')", slug);
    run(
      "INSERT OR IGNORE INTO _ext_migrations (extension_id, filename, checksum, applied_at) VALUES ('probe', '001.sql', 'x', ?)",
      NOW,
    );
    // The live choices that name it: the default journey, the operating mode, an open session's mode.
    persistStickyDefaults(db, "engineer", slug, NOW);
    activateOperatingMode(db, { mode: "Builder Mode", journey: slug }, NOW);
    activateOperatingMode(
      db,
      { mode: "Builder Mode", journey: slug, sessionId: `s-open-${tag}`, named: true },
      NOW,
    );
    // History, which stays: a closed session's mode for a deletion (a rename moves
    // it), the audit of the tree, and words that mention the slug in another
    // Journey's records: a conversation's title, summary and themes, a message, a
    // memory's themes, an explorer story, a logged prompt, and a run's parameters
    // and results.
    activateOperatingMode(
      db,
      { mode: "Builder Mode", journey: slug, sessionId: `s-closed-${tag}` },
      NOW,
    );
    upsertRuntimeSession(db, `s-closed-${tag}`, { active: false, closedAt: NOW }, NOW);
    run(
      "INSERT INTO journey_mutation_receipts (request_id, request_digest, source_version, result_version, operation, journey_id, created_at) VALUES (?, 'x', '1', '2', 'create', ?, ?)",
      `r-${tag}`,
      slug,
      NOW,
    );
    run(
      "INSERT INTO conversations (id, title, summary, tags, started_at, interface, journey) VALUES (?, ?, ?, ?, ?, 'test', ?)",
      `c-k-${tag}`,
      `Comparing with ${slug}`,
      `We compared this work with ${slug}.`,
      JSON.stringify([slug, "comparison"]),
      NOW,
      keeper,
    );
    run(
      "INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES (?, ?, 'user', ?, ?)",
      `msg-k-${tag}`,
      `c-k-${tag}`,
      `How does this differ from ${slug}?`,
      NOW,
    );
    run(
      "INSERT INTO memories (id, memory_type, title, content, tags, journey, created_at) VALUES (?, 'note', 'x', 'x', ?, ?, ?)",
      `m-k-${tag}`,
      JSON.stringify([slug]),
      keeper,
      NOW,
    );
    updateExplorerStory(
      db,
      keeper,
      { now, uuid: () => `e-k-${tag}` },
      { currentExploratoryStory: `How does this differ from ${slug}?` },
    );
    run(
      "INSERT INTO llm_calls (id, role, model, prompt, response, called_at) VALUES (?, 'reception', 'm', ?, 'x', ?)",
      `l-k-${tag}`,
      `Journeys: ${keeper}, ${slug}`,
      NOW,
    );
    run(
      "INSERT INTO operation_runs (id, operation_id, status, parameters_json, result_json, started_at, created_at) VALUES (?, 'consolidate', 'completed', ?, ?, ?, ?)",
      `o-k-${tag}`,
      JSON.stringify({ journey: slug }),
      JSON.stringify({ candidates: [{ journey: slug }] }),
      NOW,
      NOW,
    );
    // What names its memory by id (CR226). Two foreign keys: a logged access, and an
    // integration of a persona's that came from it. And three places no schema scan
    // can see: a proposal over it and the keeper's, the memory another such proposal
    // left with the keeper, and a prompt, in a home whose ledger keeps prompts.
    run("INSERT INTO memory_access_log (memory_id, accessed_at) VALUES (?, ?)", memory, NOW);
    run(
      "INSERT INTO identity_integrations (id, layer, key, content, source, journal_id, created_at) VALUES (?, 'persona', 'writer', 'x', 'soul_mode', ?, ?)",
      `ii-k-${tag}`,
      memory,
      NOW,
    );
    run(
      "INSERT INTO consolidations (id, action, proposal, source_memory_ids, status, created_at) VALUES (?, 'merge', 'x', ?, 'pending', ?)",
      `co-k-${tag}`,
      JSON.stringify([`m-k-${tag}`, memory]),
      NOW,
    );
    run(
      "INSERT INTO memories (id, memory_type, title, content, context, journey, created_at) VALUES (?, 'note', 'x', 'x', ?, ?, ?)",
      `m-merged-${tag}`,
      `Merged from: m-k-${tag}, ${memory}`,
      keeper,
      NOW,
    );
    run(
      "INSERT INTO llm_calls (id, role, model, prompt, response, called_at) VALUES (?, 'shadow_scan', 'm', ?, 'x', ?)",
      `l-scan-${tag}`,
      `### [${memory}] x`,
      NOW,
    );
  });
  return child;
}

/** An installed extension whose one context capability answers with a marker line. */
export function installProbe(mirrorHome: string): void {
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

/** The extension sections a Mirror load collects for a Journey. */
export function extensionSections(dbPath: string, journeyId: string, user: string): string[] {
  return write(dbPath, (db) =>
    collectExtensionContext(db, {
      mirrorHome: dirname(dbPath),
      databasePath: dbPath,
      journeyId,
      user,
    }).sections.map((section) => section.text),
  );
}
