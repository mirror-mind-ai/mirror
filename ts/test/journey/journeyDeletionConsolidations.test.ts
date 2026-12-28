// CR226: deleting a Journey takes the consolidations drawn from its memories.
//
// A consolidation is a proposal a model wrote from a cluster of memories. Its row
// names them in a JSON array, which no foreign key sees, so a deletion used to
// leave it: the Journey's words stayed in it, and some could still be applied.
// The rule, approved on 2026-12-25 (CR227's plan, decision 1):
//
//   - every consolidation that cites a deleted memory goes, whatever its status
//     and its action;
//   - what an accepted one wrote stays where it outlives the Journey. The preview
//     counts those apart, and no others: a merge filed under the Journey is the
//     Journey's own memory, and goes with it.
//
// The accepted ones are accepted here by Mirror's own code, so what they are
// said to have written is what it writes.

import assert from "node:assert/strict";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import {
  applyIdentityUpdate,
  applyMerge,
  applyShadowApply,
  applyShadowCandidate,
  rejectConsolidation,
} from "#cultivation/applyActions.ts";
import {
  type ConsolidationRow,
  createConsolidation,
  getConsolidation,
} from "#cultivation/consolidationStore.ts";
import type { WritableDatabase } from "#db/database.ts";
import { openLiveWriteDatabase } from "#frontDoor/liveBackup.ts";
import { write } from "#helpers/journeyResidue.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";
import { addJourney } from "#journey/journeyCalls.ts";
import { deleteJourneyWithRecords, previewJourneyDeletion } from "#journey/journeyDeletion.ts";
import { ReplayEmbeddingProvider } from "#providers/embedding.ts";

const NOW = "2026-12-25T12:00:00.000000Z";

/** `doomed` with two memories, `keeper` with one, and one memory of no Journey. */
function home(): string {
  const homePath = join(tempDir("mirror-deletion-consolidations-"), "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  const dbPath = join(homePath, "memory.db");
  for (const slug of ["doomed", "keeper"]) {
    addJourney(dbPath, { slug, name: slug, description: "A place for the work this test needs." });
  }
  write(dbPath, (db) => {
    for (const [id, journey] of [
      ["m-d1", "doomed"],
      ["m-d2", "doomed"],
      ["m-k1", "keeper"],
      ["m-n1", null],
    ] as const) {
      db.prepare(
        "INSERT INTO memories (id, memory_type, title, content, journey, created_at) VALUES (?, 'insight', ?, 'x', ?, ?)",
      ).run(id, id, journey, NOW);
    }
  });
  return dbPath;
}

/** A pending proposal over `sources`, as a scan writes one. A string is stored as it is given. */
function propose(
  db: WritableDatabase,
  id: string,
  sources: readonly string[] | string,
  fields: Partial<ConsolidationRow> = {},
): ConsolidationRow {
  return createConsolidation(db, {
    id,
    action: "merge",
    proposal: `What ${id} proposes.`,
    result: null,
    source_memory_ids: typeof sources === "string" ? sources : JSON.stringify(sources),
    target_layer: null,
    target_key: null,
    rationale: null,
    status: "pending",
    created_at: NOW,
    reviewed_at: null,
    ...fields,
  });
}

function rows(dbPath: string, sql: string): Record<string, unknown>[] {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    return db.prepare(sql).all() as Record<string, unknown>[];
  } finally {
    db.close();
  }
}

function consolidationIds(dbPath: string): string[] {
  return rows(dbPath, "SELECT id FROM consolidations ORDER BY id").map((row) => String(row.id));
}

function identityText(dbPath: string, layer: string): string {
  return rows(dbPath, "SELECT layer, content FROM identity")
    .filter((row) => row.layer === layer)
    .map((row) => String(row.content))
    .join("\n");
}

function preview(dbPath: string, journeyId = "doomed") {
  return previewJourneyDeletion(dbPath, { journeyId });
}

function deleteDoomed(dbPath: string): void {
  deleteJourneyWithRecords(dbPath, {
    journeyId: "doomed",
    expectedDigest: preview(dbPath).digest,
  });
}

test("every consolidation that cites a deleted memory goes, whatever its status and action, and no other", () => {
  const dbPath = home();
  const cited: string[] = [];
  const kept: string[] = [];
  write(dbPath, (db) => {
    for (const action of ["merge", "identity_update", "shadow_candidate", "shadow_observation"]) {
      for (const status of ["pending", "accepted", "rejected"]) {
        cited.push(propose(db, `${action}-${status}`, ["m-d1", "m-d2"], { action, status }).id);
      }
    }
    // One deleted memory among others is enough, wherever it stands in the list.
    cited.push(propose(db, "spans-journeys", ["m-k1", "m-n1", "m-d2"]).id);

    kept.push(propose(db, "of-the-keeper", ["m-k1"]).id);
    // An id is compared whole: this one only contains a deleted memory's.
    kept.push(propose(db, "a-longer-id", ["m-d1-copy"]).id);
    kept.push(propose(db, "cites-nothing", []).id);
    // Sources that are not JSON name no memory the deletion can see.
    kept.push(propose(db, "not-json", "m-d1, m-d2").id);
    kept.push(propose(db, "cut-short", '["m-d1"').id);
  });

  assert.equal(preview(dbPath).contents.consolidations, cited.length);
  deleteDoomed(dbPath);

  assert.deepEqual(consolidationIds(dbPath), kept.sort());
});

test("a consolidation whose sources are not JSON fails no Journey's preview", () => {
  const dbPath = home();
  write(dbPath, (db) => {
    propose(db, "cut-short", '["m-d1"', { status: "accepted" });
  });

  for (const journeyId of ["doomed", "keeper"]) {
    const { contents, kept } = preview(dbPath, journeyId);
    assert.equal(contents.consolidations, 0);
    assert.equal(kept.consolidation_changes, 0);
  }
});

test("the preview counts apart the accepted ones whose change stays, and the deletion keeps what it counted", async () => {
  const dbPath = home();
  const db = openLiveWriteDatabase(dbPath);
  const merge = (id: string, sources: string[]) =>
    applyMerge(db, propose(db, id, sources), `What ${id} distilled.`, {
      embeddingProvider: new ReplayEmbeddingProvider({
        kind: "embedding",
        response: { embedding: Array(1536).fill(0.2) },
      }),
      id: `memory-of-${id}`,
      nowIso: NOW,
    });
  try {
    // Four whose change outlives the Journey: two in the identity, and two merges
    // filed where their first source is, under the keeper and under no Journey.
    const identity = propose(db, "to-the-identity", ["m-d1"], {
      action: "identity_update",
      target_layer: "ego",
      target_key: "behavior",
    });
    applyIdentityUpdate(db, identity, "I pause before I answer.", { id: "i-ego", nowIso: NOW });
    const shadow = propose(db, "to-the-shadow", ["m-d1"], { action: "shadow_observation" });
    applyShadowApply(db, shadow, "The rush is a way not to look.", { id: "i-sh", nowIso: NOW });
    await merge("to-the-keeper", ["m-k1", "m-d1"]);
    await merge("to-no-journey", ["m-n1", "m-d1"]);
    // One whose change goes: the merged memory is filed under the Journey itself.
    await merge("to-the-journey", ["m-d1", "m-k1"]);
    // One that wrote no text, and two that were never applied.
    const candidate = propose(db, "a-candidate", ["m-d2", "m-k1"], { action: "shadow_candidate" });
    applyShadowCandidate(db, candidate, "x", NOW);
    propose(db, "still-pending", ["m-d1"], { action: "identity_update", target_layer: "ego" });
    propose(db, "turned-down", ["m-d1"], { action: "shadow_observation" });
    rejectConsolidation(db, "turned-down", NOW);
  } finally {
    db.close();
  }

  const shown = preview(dbPath);
  assert.equal(shown.contents.consolidations, 8);
  assert.deepEqual(shown.kept, { consolidation_changes: 4 });

  deleteDoomed(dbPath);

  assert.deepEqual(consolidationIds(dbPath), []);
  assert.match(identityText(dbPath, "ego"), /I pause before I answer\./u);
  assert.match(identityText(dbPath, "shadow"), /The rush is a way not to look\./u);
  assert.deepEqual(
    rows(dbPath, "SELECT id, journey FROM memories WHERE id LIKE 'memory-of-%' ORDER BY id").map(
      (row) => [row.id, row.journey],
    ),
    [
      ["memory-of-to-no-journey", null],
      ["memory-of-to-the-keeper", "keeper"],
    ],
  );
});

test("each of the two counts changes the digest, so a deletion acts only on what was shown", () => {
  const dbPath = home();
  const empty = preview(dbPath);

  write(dbPath, (db) => {
    propose(db, "an-update", ["m-d1"], {
      action: "identity_update",
      target_layer: "ego",
      target_key: "behavior",
    });
  });
  const proposed = preview(dbPath);
  assert.notEqual(proposed.digest, empty.digest);

  write(dbPath, (db) => {
    const row = getConsolidation(db, "an-update");
    assert.ok(row);
    applyIdentityUpdate(db, row, "I pause before I answer.", { id: "i-ego", nowIso: NOW });
  });
  const accepted = preview(dbPath);
  assert.equal(accepted.contents.consolidations, proposed.contents.consolidations);
  assert.notEqual(accepted.digest, proposed.digest);
});
