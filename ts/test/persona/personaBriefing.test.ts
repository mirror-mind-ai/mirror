// CR238: a persona's briefing, read and written whole by a host, in a home
// `createHome` made. The briefing is the `persona_briefing` identity row keyed by
// the persona's id; how a turn carries it is `personaBriefingContext.test.ts`'s.

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { DatabaseNotCurrentError } from "#conversation/hostCalls.ts";
import { openDatabaseReadOnly } from "#db/database.ts";
import { journeyCliWorld, homeState as state } from "#helpers/journeyCli.ts";
import { regressTo016 } from "#helpers/legacyDb.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";
import {
  PersonaCallRejectedError,
  type PersonaCallRejection,
  readPersonaBriefing,
  writePersonaBriefing,
} from "#persona/personaCalls.ts";
import { deletePersona, previewPersonaDeletion } from "#persona/personaDeletion.ts";

const COACH = "coach";
const BRIEFING = "# The desk\n\nNotes go in `notes/`, one file a week.\n";

function home(): string {
  const homePath = join(tempDir("mirror-persona-briefing-"), "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  return join(homePath, "memory.db");
}

function identityRows(dbPath: string): unknown[] {
  const db = openDatabaseReadOnly(dbPath);
  try {
    return db
      .prepare("SELECT layer, key, content, updated_at, metadata FROM identity ORDER BY layer, key")
      .all()
      .map((row) => ({ ...row }));
  } finally {
    db.close();
  }
}

function briefingRows(dbPath: string, key: string): number {
  const db = openDatabaseReadOnly(dbPath);
  try {
    return Number(
      db
        .prepare("SELECT COUNT(*) AS n FROM identity WHERE layer = 'persona_briefing' AND key = ?")
        .get(key)?.n,
    );
  } finally {
    db.close();
  }
}

function rejects(call: () => unknown, reason: PersonaCallRejection): void {
  assert.throws(call, (error: unknown) => {
    assert.ok(error instanceof PersonaCallRejectedError, String(error));
    assert.equal(error.reason, reason);
    return true;
  });
}

test("a persona with no briefing reads as empty content and a null updatedAt", () => {
  const dbPath = home();
  assert.deepEqual(readPersonaBriefing(dbPath, { persona: COACH }), {
    persona: COACH,
    content: "",
    updatedAt: null,
  });
});

test("two writes are kept, and a third from the first reading is refused and changes nothing", () => {
  const dbPath = home();
  const first = writePersonaBriefing(dbPath, {
    persona: COACH,
    content: BRIEFING,
    expectedUpdatedAt: null,
  });
  assert.equal(first.persona, COACH);
  assert.equal(first.content, BRIEFING);
  assert.equal(typeof first.updatedAt, "string");
  assert.deepEqual(readPersonaBriefing(dbPath, { persona: COACH }), first);

  const revised = `${BRIEFING}\nA second rule.\n`;
  const second = writePersonaBriefing(dbPath, {
    persona: COACH,
    content: revised,
    expectedUpdatedAt: first.updatedAt,
  });
  assert.equal(second.content, revised);
  assert.notEqual(second.updatedAt, first.updatedAt);
  assert.deepEqual(readPersonaBriefing(dbPath, { persona: COACH }), second);

  const before = identityRows(dbPath);
  rejects(
    () =>
      writePersonaBriefing(dbPath, {
        persona: COACH,
        content: "A stale text.",
        expectedUpdatedAt: first.updatedAt,
      }),
    "persona_changed",
  );
  rejects(
    () =>
      writePersonaBriefing(dbPath, {
        persona: COACH,
        content: "A text written as if there were none.",
        expectedUpdatedAt: null,
      }),
    "persona_changed",
  );
  assert.deepEqual(identityRows(dbPath), before);
});

test("a write that changes nothing writes nothing", () => {
  const dbPath = home();
  const first = writePersonaBriefing(dbPath, {
    persona: COACH,
    content: BRIEFING,
    expectedUpdatedAt: null,
  });
  const before = identityRows(dbPath);
  const again = writePersonaBriefing(dbPath, {
    persona: COACH,
    content: BRIEFING,
    expectedUpdatedAt: first.updatedAt,
  });
  assert.deepEqual(again, first);
  assert.deepEqual(identityRows(dbPath), before);
});

test("an unknown persona, an empty text and a malformed request are refused, and nothing is written", () => {
  const dbPath = home();
  const before = identityRows(dbPath);
  rejects(() => readPersonaBriefing(dbPath, { persona: "nobody" }), "unknown_persona");
  rejects(
    () =>
      writePersonaBriefing(dbPath, {
        persona: "nobody",
        content: BRIEFING,
        expectedUpdatedAt: null,
      }),
    "unknown_persona",
  );
  for (const content of ["", "  \n\t"]) {
    rejects(
      () => writePersonaBriefing(dbPath, { persona: COACH, content, expectedUpdatedAt: null }),
      "invalid_briefing",
    );
  }
  rejects(() => readPersonaBriefing(dbPath, { persona: "" }), "invalid_request");
  rejects(
    () =>
      writePersonaBriefing(dbPath, {
        persona: COACH,
        content: BRIEFING,
      } as unknown as Parameters<typeof writePersonaBriefing>[1]),
    "invalid_request",
  );
  assert.deepEqual(identityRows(dbPath), before);
});

test("the legacy metadata briefing is neither read nor migrated", () => {
  const dbPath = home();
  const db = new DatabaseSync(dbPath);
  db.prepare(
    "UPDATE identity SET metadata = json_set(metadata, '$.briefing', 'An old briefing.') WHERE layer = 'persona' AND key = ?",
  ).run(COACH);
  db.close();
  assert.deepEqual(readPersonaBriefing(dbPath, { persona: COACH }), {
    persona: COACH,
    content: "",
    updatedAt: null,
  });
  writePersonaBriefing(dbPath, { persona: COACH, content: BRIEFING, expectedUpdatedAt: null });
  const check = openDatabaseReadOnly(dbPath);
  try {
    const meta = String(
      check.prepare("SELECT metadata FROM identity WHERE layer = 'persona' AND key = ?").get(COACH)
        ?.metadata,
    );
    assert.equal(JSON.parse(meta).briefing, "An old briefing.");
  } finally {
    check.close();
  }
});

test("a write goes behind the front door's verified snapshot", () => {
  const dbPath = home();
  const snapshot = join(dbPath, "..", "backups", "frontdoor-pre-write-backup.db");
  assert.ok(!existsSync(snapshot));
  writePersonaBriefing(dbPath, { persona: COACH, content: BRIEFING, expectedUpdatedAt: null });
  assert.ok(existsSync(snapshot));
});

test("a database that is not current is refused before anything is opened for writing", () => {
  const dbPath = home();
  regressTo016(dbPath);
  const before = identityRows(dbPath);
  assert.throws(() => readPersonaBriefing(dbPath, { persona: COACH }), DatabaseNotCurrentError);
  assert.throws(
    () =>
      writePersonaBriefing(dbPath, { persona: COACH, content: BRIEFING, expectedUpdatedAt: null }),
    DatabaseNotCurrentError,
  );
  assert.deepEqual(identityRows(dbPath), before);
  assert.ok(!existsSync(join(dbPath, "..", "backups", "frontdoor-pre-write-backup.db")));
});

test("`identity set persona_briefing` refuses an id no persona has, and writes nothing", () => {
  const w = journeyCliWorld("mirror-persona-briefing-cli-");
  const before = state(w);
  const result = w.run("identity", "set", "persona_briefing", "nobody", "--content", BRIEFING);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /no persona/u);
  assert.deepEqual(state(w), before);
});

test("`identity set persona_briefing` writes the briefing of a persona the home keeps", () => {
  const w = journeyCliWorld("mirror-persona-briefing-cli-");
  const result = w.run("identity", "set", "persona_briefing", COACH, "--content", BRIEFING);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readPersonaBriefing(w.dbPath, { persona: COACH }).content, BRIEFING);
});

test("the deletion preview counts the briefing, and the deletion removes it", () => {
  const dbPath = home();
  assert.equal(previewPersonaDeletion(dbPath, { persona: COACH }).deleted.persona_briefings, 0);
  writePersonaBriefing(dbPath, { persona: COACH, content: BRIEFING, expectedUpdatedAt: null });
  const preview = previewPersonaDeletion(dbPath, { persona: COACH });
  assert.equal(preview.deleted.persona_briefings, 1);
  // A persona an heir inherits from refuses its deletion; this home's coach has none.
  assert.deepEqual(preview.heirs, []);
  deletePersona(dbPath, { persona: COACH, expectedDigest: preview.digest });
  assert.equal(briefingRows(dbPath, COACH), 0);
  rejects(() => readPersonaBriefing(dbPath, { persona: COACH }), "unknown_persona");
});
