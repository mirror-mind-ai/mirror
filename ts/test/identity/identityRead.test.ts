import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { openDatabaseCopyForWrite, type WritableDatabase } from "#db/database.ts";
import { createIdentityTable, insertIdentityRow } from "#helpers/identitySchema.ts";
import {
  getIdentityContent,
  journeyExists,
  listAllIdentity,
  listIdentityByLayer,
} from "#identity/identityRead.ts";
import { upsertIdentity } from "#identity/identityStore.ts";

const NOW = "2026-06-23T12:00:00.123000Z";

function tempDb(): { db: WritableDatabase; cleanup: () => void } {
  const dir = mkdtempSync(join(tmpdir(), "mirror-core-idread-"));
  const tmp = join(dir, "tmp");
  mkdirSync(tmp);
  const db = openDatabaseCopyForWrite(join(tmp, "copy.db"));
  createIdentityTable(db);
  return { db, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function seedRow(db: WritableDatabase, layer: string, key: string, content: string): void {
  upsertIdentity(
    db,
    { id: `${layer}-${key}`, layer, key, content, version: "1.0.0", metadata: null },
    NOW,
  );
}

test("listAllIdentity orders by layer then key across mixed layers", () => {
  const { db, cleanup } = tempDb();
  try {
    seedRow(db, "persona", "writer", "# Writer");
    seedRow(db, "ego", "behavior", "# Behavior");
    seedRow(db, "ego", "identity", "# Identity");
    assert.deepEqual(
      listAllIdentity(db).map((r) => [r.layer, r.key]),
      [
        ["ego", "behavior"],
        ["ego", "identity"],
        ["persona", "writer"],
      ],
    );
  } finally {
    db.close();
    cleanup();
  }
});

test("listIdentityByLayer filters to one layer, ordered by key", () => {
  const { db, cleanup } = tempDb();
  try {
    seedRow(db, "journey", "b-journey", "# B");
    seedRow(db, "journey", "a-journey", "# A");
    seedRow(db, "persona", "writer", "# Writer");
    assert.deepEqual(
      listIdentityByLayer(db, "journey").map((r) => r.key),
      ["a-journey", "b-journey"],
    );
  } finally {
    db.close();
    cleanup();
  }
});

test("getIdentityContent returns content for an existing row and null when absent", () => {
  const { db, cleanup } = tempDb();
  try {
    seedRow(db, "self", "soul", "# Soul\n\nI am a mirror.");
    assert.equal(getIdentityContent(db, "self", "soul"), "# Soul\n\nI am a mirror.");
    assert.equal(getIdentityContent(db, "self", "missing"), null);
  } finally {
    db.close();
    cleanup();
  }
});

// CV9.DS11.US2: a writer files a record under a journey only when this answers true.
test("journeyExists answers for a journey's own row, by exact key", () => {
  const { db, cleanup } = tempDb();
  try {
    seedRow(db, "journey", "mirror", "# Mirror");
    insertIdentityRow(db, "journey_path", "path-only", "# A path with no journey");
    assert.equal(journeyExists(db, "mirror"), true);
    assert.equal(journeyExists(db, "Mirror"), false, "a key is matched exactly");
    assert.equal(journeyExists(db, "path-only"), false, "a journey_path row alone is no journey");
    assert.equal(journeyExists(db, "no-such-journey"), false);
  } finally {
    cleanup();
  }
});
