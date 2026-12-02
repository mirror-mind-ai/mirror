// A writer files a record under a journey only when the journey exists
// (CV9.DS11.US2).
//
// After a rename the old slug names no journey. A command that still names it
// would file a record under it: detached from the renamed journey, and in the
// way of the rename back, which refuses a slug that anything names. Journal and
// the soul harvest's save are pinned here, since neither has a route test of its
// own. The other writers are pinned beside their own tests.

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { openDatabaseCopyForWrite, type WritableDatabase } from "#db/database.ts";
import { runJournalRoute } from "#frontDoor/contentTailRoute.ts";
import { runSoulRoute } from "#frontDoor/soulRoute.ts";
import { createMemoriesTable } from "#helpers/cultivationSchema.ts";
import { createIdentityTable } from "#helpers/identitySchema.ts";
import { createLlmCallsTable } from "#helpers/llmCallsSchema.ts";
import { createRuntimeTables } from "#helpers/runtimeSchema.ts";
import type { EmbeddingProvider } from "#providers/embedding.ts";
import type { LlmProvider } from "#providers/llm.ts";

const NOW = "2026-12-02T12:00:00.000000Z";

function tempDb(): { db: WritableDatabase; cleanup: () => void } {
  const dir = mkdtempSync(join(tmpdir(), "mirror-core-journey-must-exist-"));
  const tmp = join(dir, "tmp");
  mkdirSync(tmp);
  const db = openDatabaseCopyForWrite(join(tmp, "copy.db"));
  createMemoriesTable(db);
  createLlmCallsTable(db);
  createIdentityTable(db);
  createRuntimeTables(db);
  return { db, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function count(db: WritableDatabase, sql: string): number {
  return Number(db.prepare(sql).get()?.n);
}

/** Run a route and keep what it printed on stderr. */
async function stderrOf(run: () => Promise<number>): Promise<{ exitCode: number; err: string }> {
  const original = process.stderr.write.bind(process.stderr);
  let err = "";
  process.stderr.write = ((chunk: string | Uint8Array) => {
    err += typeof chunk === "string" ? chunk : Buffer.from(chunk).toString("utf8");
    return true;
  }) as typeof process.stderr.write;
  try {
    return { exitCode: await run(), err };
  } finally {
    process.stderr.write = original;
  }
}

/** Providers that must not be asked: the refusal comes before any paid call. */
function unasked(): { llm: LlmProvider; embedding: EmbeddingProvider; asked: () => number } {
  let asked = 0;
  const refuse = async (): Promise<never> => {
    asked += 1;
    throw new Error("a provider was asked");
  };
  return { llm: { complete: refuse }, embedding: { embed: refuse }, asked: () => asked };
}

test("journal refuses a journey that does not exist, before the model is asked", async () => {
  const { db, cleanup } = tempDb();
  try {
    const providers = unasked();
    const { exitCode, err } = await stderrOf(() =>
      runJournalRoute(db, ["An entry", "--journey", "no-such-journey"], providers),
    );
    assert.equal(exitCode, 1);
    assert.equal(err, "Error: journey 'no-such-journey' not found.\n");
    assert.equal(providers.asked(), 0);
    assert.equal(count(db, "SELECT COUNT(*) AS n FROM memories"), 0);
    assert.equal(count(db, "SELECT COUNT(*) AS n FROM llm_calls"), 0);
  } finally {
    cleanup();
  }
});

test("the soul harvest's save refuses a journey that does not exist, and keeps the fruit", async () => {
  const { db, cleanup } = tempDb();
  try {
    db.prepare(
      `INSERT INTO runtime_sessions (session_id, conversation_id, interface, started_at, updated_at, metadata)
       VALUES ('sess-1', NULL, 'pi', ?, ?, ?)`,
    ).run(NOW, NOW, JSON.stringify({ soul: { harvested_fruit: "A fruit." } }));
    let embedded = 0;
    const { exitCode, err } = await stderrOf(() =>
      runSoulRoute(
        db,
        ["soul", "harvest", "save", "--session-id", "sess-1", "--journey", "no-such-journey"],
        {
          readMessages: () => [],
          embed: async () => {
            embedded += 1;
            return new Uint8Array(new Float32Array([0.01]).buffer);
          },
          newId: () => "mem-1",
          nowIso: () => NOW,
        },
      ),
    );
    assert.equal(exitCode, 1);
    assert.equal(err, "Error: journey 'no-such-journey' not found.\n");
    assert.equal(embedded, 0, "the refusal comes before the embedding");
    assert.equal(count(db, "SELECT COUNT(*) AS n FROM memories"), 0);
    const metadata = db
      .prepare("SELECT metadata FROM runtime_sessions WHERE session_id = 'sess-1'")
      .get()?.metadata;
    assert.match(String(metadata), /A fruit\./, "the fruit stays harvested");
  } finally {
    cleanup();
  }
});
