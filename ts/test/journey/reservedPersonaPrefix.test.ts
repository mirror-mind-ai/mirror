// CR245: a Journey slug never begins with `persona--`.
//
// Nautilus for Mirror keys a persona subject as `persona--<id>` in its own files,
// and relies on the Core never taking that key as a Journey, so a seam that forgets
// to branch cannot land on one. The refusal is the grammar's (a double hyphen is
// not a kebab-case slug); these tests hold it on every path that creates or renames
// a Journey. Seed's path is held in `seed.test.ts`, beside CR104's.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addJourneyTo as add,
  DESCRIPTION,
  journeyCliWorld,
  homeState as state,
} from "#helpers/journeyCli.ts";
import { addJourney, JourneyCallRejectedError } from "#journey/journeyCalls.ts";
import { renameJourney } from "#journey/journeyRename.ts";

const RESERVED = "persona--estrategista";

function world() {
  return journeyCliWorld("mirror-reserved-persona-prefix-");
}

function refusedBy(call: () => unknown): void {
  assert.throws(call, (error: unknown) => error instanceof JourneyCallRejectedError);
}

/** A refusal on the terminal: a failing exit, a reason on stderr, nothing written. */
function refusedOnTheTerminal(
  result: { status: number | null; stdout: string; stderr: string },
  before: unknown,
  after: unknown,
): void {
  assert.notEqual(result.status, 0);
  assert.notEqual(result.stderr, "");
  assert.deepEqual(after, before);
}

test("the host's addJourney refuses a slug with the reserved persona prefix, and writes nothing", () => {
  const w = world();
  const before = state(w);
  refusedBy(() =>
    addJourney(w.dbPath, { slug: RESERVED, name: "Estrategista", description: DESCRIPTION }),
  );
  assert.deepEqual(state(w), before);
});

test("the host's renameJourney refuses the reserved persona prefix as the new slug, and writes nothing", () => {
  const w = world();
  add(w, "kobana-billing");
  const before = state(w);
  refusedBy(() => renameJourney(w.dbPath, { journeyId: "kobana-billing", newJourneyId: RESERVED }));
  assert.deepEqual(state(w), before);
});

test("`journey create` refuses the reserved persona prefix, and writes nothing", () => {
  const w = world();
  const before = state(w);
  const result = w.run("journey", "create", RESERVED, "--description", DESCRIPTION);
  refusedOnTheTerminal(result, before, state(w));
});

test("`journey rename` refuses the reserved persona prefix as the new slug, and writes nothing", () => {
  const w = world();
  add(w, "kobana-billing");
  const before = state(w);
  const result = w.run("journey", "rename", "kobana-billing", RESERVED);
  refusedOnTheTerminal(result, before, state(w));
});

test("`identity set journey` refuses the reserved persona prefix, and writes nothing", () => {
  const w = world();
  const before = state(w);
  const result = w.run("identity", "set", "journey", RESERVED, "--content", "# Estrategista");
  refusedOnTheTerminal(result, before, state(w));
  assert.match(result.stderr, /is not a journey slug/u);
});
