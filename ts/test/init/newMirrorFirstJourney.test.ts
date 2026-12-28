// CR252 -- a new Mirror starts in My Mirror, with the Mirror Guide.
//
// Nautilus for Mirror's request C14: a home created from now on holds the
// Journey My Mirror ("Meu Mirror" in Brazilian Portuguese) in place of
// Personal Growth, the persona Mirror Guide beside the twelve, and My Mirror
// names the Guide as its default persona. `createHome` takes an optional
// language that decides only My Mirror's texts. A home made before keeps its
// own copy of the templates, so neither opening it nor a later `mirror seed`
// changes what it holds.

import assert from "node:assert/strict";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { readJourney, readJourneyTree } from "#conversation/hostReads.ts";
import { openDatabaseReadOnly } from "#db/database.ts";
import { spawnFrontDoor } from "#helpers/frontDoor.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { CreateHomeRejectedError, createHome } from "#init/createHome.ts";
import { templatesIdentityRoot } from "#init/init.ts";
import { journeyDefaultPersona } from "#mirror/personaRouter.ts";
import { listPersonas, readPersona } from "#persona/personaCalls.ts";

const TWELVE = [
  "coach",
  "designer",
  "doctor",
  "engineer",
  "financial",
  "prompt-engineer",
  "researcher",
  "strategist",
  "teacher",
  "therapist",
  "thinker",
  "writer",
];

function rejection(fn: () => unknown): string {
  try {
    fn();
  } catch (error) {
    if (error instanceof CreateHomeRejectedError) return error.reason;
    throw error;
  }
  throw new Error("expected a rejection");
}

function home(language?: unknown) {
  const request: Record<string, unknown> = {
    homePath: join(tempDir("mirror-first-journey-"), "ana"),
    userName: "ana",
  };
  if (language !== undefined) request.language = language;
  return createHome(request as never);
}

function journeyIds(dbPath: string): string[] {
  return readJourneyTree(dbPath)
    .roots.map((node) => node.id)
    .sort();
}

/** Every identity row but My Mirror's, as `layer/key content metadata`. */
function rowsBesideMyMirror(dbPath: string): string[] {
  const db = openDatabaseReadOnly(dbPath);
  try {
    return (
      db
        .prepare(
          "SELECT layer, key, content, metadata FROM identity WHERE NOT (layer = 'journey' AND key = 'my-mirror') ORDER BY layer, key",
        )
        .all() as { layer: string; key: string; content: string; metadata: string | null }[]
    ).map((row) => JSON.stringify(row));
  } finally {
    db.close();
  }
}

function identitySnapshot(dbPath: string): string[] {
  const db = openDatabaseReadOnly(dbPath);
  try {
    return (
      db
        .prepare("SELECT layer, key, content, metadata, version FROM identity ORDER BY layer, key")
        .all() as Record<string, unknown>[]
    ).map((row) => JSON.stringify(row));
  } finally {
    db.close();
  }
}

test("an English home starts in My Mirror, with the Mirror Guide beside the twelve", () => {
  const created = home("en");
  assert.equal(created.language, "en");
  assert.deepEqual(journeyIds(created.dbPath), ["my-mirror"]);
  assert.equal(readJourney(created.dbPath, { journeyId: "my-mirror" }).name, "My Mirror");
  assert.deepEqual(
    listPersonas(created.dbPath)
      .map((persona) => persona.id)
      .sort(),
    [...TWELVE, "mirror-guide"].sort(),
  );
  const guide = readPersona(created.dbPath, { persona: "mirror-guide" });
  assert.equal(guide.name, "Mirror Guide");
  assert.equal(guide.inheritsFrom, "ego");
  assert.equal(guide.defaultModel, null, "the Guide names no default model");
  assert.ok(guide.description, "the Guide has a description");
  assert.ok(guide.routingKeywords.length > 0, "the Guide has routing keywords");
});

test("a Brazilian Portuguese home names My Mirror Meu Mirror, and changes nothing else", () => {
  const english = home("en");
  const portuguese = home("pt-BR");
  assert.equal(portuguese.language, "pt-BR");
  assert.deepEqual(journeyIds(portuguese.dbPath), ["my-mirror"]);
  const journey = readJourney(portuguese.dbPath, { journeyId: "my-mirror" });
  assert.equal(journey.name, "Meu Mirror");
  assert.match(journey.content, /## Description\n\n[^#]*\b(como|para)\b/u);
  assert.match(journey.content, /## Briefing\n\n[^#]*\b(como|para)\b/u);
  assert.notEqual(journey.content, readJourney(english.dbPath, { journeyId: "my-mirror" }).content);
  assert.deepEqual(rowsBesideMyMirror(portuguese.dbPath), rowsBesideMyMirror(english.dbPath));

  // The home keeps one My Mirror, in its language, so a later seed reads the same text.
  const journeys = readdirSync(join(portuguese.identityRoot, "journeys"));
  assert.deepEqual(journeys, ["my-mirror.yaml"]);
  assert.match(
    readFileSync(join(portuguese.identityRoot, "journeys", "my-mirror.yaml"), "utf8"),
    /^name: Meu Mirror$/m,
  );
  assert.ok(!existsSync(join(portuguese.identityRoot, "locales")));
});

test("no language, or one the templates do not carry, is the English home", () => {
  const english = identitySnapshot(home("en").dbPath);
  for (const language of [undefined, "fr", "", "pt-br", "pt"]) {
    const created = home(language);
    assert.equal(created.language, "en", String(language));
    assert.deepEqual(identitySnapshot(created.dbPath), english, String(language));
  }
});

test("a language that is not a string is refused before anything is written", () => {
  for (const language of [3, null, true, {}, ["pt-BR"]]) {
    const parent = tempDir("mirror-first-journey-badlang-");
    assert.equal(
      rejection(() =>
        createHome({ homePath: join(parent, "ana"), userName: "ana", language } as never),
      ),
      "invalid_language",
      JSON.stringify(language),
    );
    assert.deepEqual(readdirSync(parent), [], JSON.stringify(language));
  }
});

test("in My Mirror, with no persona named and none routed, the Mirror Guide answers", () => {
  for (const language of ["en", "pt-BR"]) {
    const created = home(language);
    const db = openDatabaseReadOnly(created.dbPath);
    try {
      assert.equal(journeyDefaultPersona(db, "my-mirror"), "mirror-guide", language);
    } finally {
      db.close();
    }
  }
});

test("a Journey template naming a persona the home lacks is refused seed_failed, and leaves nothing", () => {
  const templates = join(tempDir("mirror-first-journey-templates-"), "identity");
  cpSync(templatesIdentityRoot(), templates, { recursive: true });
  rmSync(join(templates, "personas", "mirror-guide.yaml"));
  const parent = tempDir("mirror-first-journey-orphan-");
  assert.equal(
    rejection(() =>
      createHome({ homePath: join(parent, "ana"), userName: "ana" }, { templatesRoot: templates }),
    ),
    "seed_failed",
  );
  assert.deepEqual(readdirSync(parent), []);
});

test("a home made before keeps Personal Growth, and a later seed adds neither My Mirror nor the Guide", () => {
  // The templates as they were: Personal Growth, and no Guide.
  const templates = join(tempDir("mirror-first-journey-before-"), "identity");
  cpSync(templatesIdentityRoot(), templates, { recursive: true });
  rmSync(join(templates, "personas", "mirror-guide.yaml"));
  rmSync(join(templates, "journeys", "my-mirror.yaml"));
  writeFileSync(
    join(templates, "journeys", "personal-growth.yaml"),
    "journey_id: personal-growth\nname: Personal Growth\nstatus: active\ndescription: A broad journey.\n",
  );
  const scratch = tempDir("mirror-first-journey-before-home-");
  mkdirSync(join(scratch, ".mirror-minds"));
  const homePath = join(scratch, ".mirror-minds", "ana");
  const { dbPath } = createHome({ homePath, userName: "ana" }, { templatesRoot: templates });
  const before = identitySnapshot(dbPath);
  assert.deepEqual(journeyIds(dbPath), ["personal-growth"]);

  const seed = spawnFrontDoor(["seed"], {
    HOME: scratch,
    MIRROR_HOME: homePath,
    MIRROR_USER: "ana",
    DB_PATH: dbPath,
    MEMORY_ENV: "production",
  });
  assert.equal(seed.status, 0, seed.stderr);
  assert.deepEqual(identitySnapshot(dbPath), before);
  assert.deepEqual(journeyIds(dbPath), ["personal-growth"]);
  assert.ok(!listPersonas(dbPath).some((persona) => persona.id === "mirror-guide"));
});

test("the Guide's prompt holds the person's word, the backup, the language, and names no persona the templates lack", () => {
  const created = home("en");
  const prompt = readPersona(created.dbPath, { persona: "mirror-guide" }).prompt;
  assert.match(prompt, /`mirror backup`/);
  assert.match(prompt, /\bword\b/i);
  assert.match(prompt, /exact target/i);
  assert.match(prompt, /\blanguage\b/i);
  assert.match(prompt, /github\.com\/mirror-mind-ai\/nautilus-app\/issues/);
  assert.match(prompt, /github\.com\/mirror-mind-ai\/mirror\/issues/);
  assert.match(prompt, /Start and set up/);
  assert.match(prompt, /in the app, Settings/);
  const keywords = readPersona(created.dbPath, { persona: "mirror-guide" }).routingKeywords;
  assert.ok(!keywords.includes("briefing") && !keywords.includes("backup"));
  assert.match(prompt, /Prompt Engineer/);
  for (const absent of [/software[- ]engineer/i, /analista[- ]sql/i, /sql analyst/i]) {
    assert.doesNotMatch(prompt, absent);
  }
  // Every persona id the prompt names in backticks is one the templates hold.
  const held = new Set([...TWELVE, "mirror-guide"]);
  const personaFiles = readdirSync(join(templatesIdentityRoot(), "personas")).map((file) =>
    file.replace(/\.yaml$/, ""),
  );
  assert.deepEqual(personaFiles.sort(), [...held].sort());
  for (const named of prompt.matchAll(/`persona\/([a-z0-9-]+)`/g)) {
    assert.ok(held.has(named[1] ?? ""), `names ${named[1]}`);
  }
});
