// Every command and every host call that takes a journey, and what each does with
// one that does not exist (CR254).
//
// A record names its journey by slug, with no key behind it, so a writer that does
// not ask files under a journey nobody has. CV9.DS11.US2 gave the question to the
// writers it knew of. `journey update`, `explore story` and Mirror Desktop's
// context went on without it, because each writer asks for itself and nothing said
// which ones there are. This is the list, and it is closed: a command line that
// names a journey, a Builder subcommand, or a name of `lib/desktop.js` fails here
// until it has an entry, and each entry is run with a journey nobody has.
//
// What a MODEL names is no argument, so it cannot be listed from the commands. Four
// places file under it, and each is held beside its own tests: reception
// (`defaultResolution.test.ts`), extraction (`extraction.test.ts`), the learning
// pass (`learnFromConversations.test.ts`), and a week's plan (`weekPlan.test.ts`).
// An extension's binding is `extensions/`'s to hold (CR149).

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { COMMAND_SPECS } from "#frontDoor/buildArgSpecs.ts";
import { main } from "#frontDoor/cli.ts";
import { COMMAND_SYNOPSES } from "#frontDoor/commandHelp.ts";
import { helpFamilies } from "#frontDoor/routing.ts";
import { addJourneyTo, homeEnv, journeyCliWorld } from "#helpers/journeyCli.ts";
import { namedIn } from "#helpers/journeyResidue.ts";

const w = journeyCliWorld("mirror-journey-takers-");
Object.assign(process.env, homeEnv(w.root, w.homePath), {
  // Set, so that a refusal is the journey's and not the key's, and useless: a command
  // that got past its question would have to reach the network to go on.
  OPENROUTER_API_KEY: "sk-or-no-network",
  EDITOR: "false",
});
globalThis.fetch = () => Promise.reject(new Error("a command reached for the network"));

/** A journey of the home, for the commands that take two. */
const REAL = "zq-real-journey";
addJourneyTo(w, REAL);

/** Stands for a slug no journey has. Each run gets one of its own. */
const GHOST = "{ghost}";
let ghosts = 0;
function ghost(): string {
  ghosts += 1;
  return `zq-ghost-${ghosts}`;
}

type Does =
  /** Exit 1, one \`Error:\` line that names the journey, and nothing written. */
  | "refuses"
  /** Whatever it answers, nothing is filed under the slug. */
  | "leaves nothing";

interface Entry {
  does: Does;
  runs: readonly (readonly string[])[];
}

const refuses = (...runs: string[][]): Entry => ({ does: "refuses", runs });
const leavesNothing = (...runs: string[][]): Entry => ({ does: "leaves nothing", runs });

/** Commands that are not run here, each with the reason nothing can be filed. */
const NOT_RUN: Readonly<Record<string, string>> = {
  consult: "reads the journey into the question; the call it logs names none",
  "consolidate scan": "filters the memories a model is shown by the journey; writes proposals",
};

/** By the command line that names a journey, as `COMMAND_SYNOPSES` keys it. */
const COMMANDS: Readonly<Record<string, Entry>> = {
  journal: refuses(["journal", "An entry", "--journey", GHOST]),
  memories: leavesNothing(["memories", "--journey", GHOST]),
  conversations: leavesNothing(["conversations", "--journey", GHOST]),
  "mirror load": refuses(
    ["mirror", "load", "--journey", GHOST],
    ["mirror", "load", "--journey", GHOST, "--context-only", "--session-id", "s-load"],
    ["mirror", "load", "--journey", GHOST, "--query", "a question"],
  ),
  "mode activate": refuses(["mode", "activate", "Mirror Mode", "--journey", GHOST]),
  "explore load": refuses(["explore", "load", GHOST]),
  "explore story update": refuses(["explore", "story", "update", GHOST, "--story", "s"]),
  "explore story open": refuses(["explore", "story", "open", GHOST, "--story", "s"]),
  "explore story thicken": refuses(["explore", "story", "thicken", GHOST, "--story", "s"]),
  "explore story archive": refuses(["explore", "story", "archive", GHOST]),
  "explore story clear": refuses(["explore", "story", "clear", GHOST]),
  "explore story promote": refuses(["explore", "story", "promote", GHOST]),
  "explore story attractors": refuses([
    "explore",
    "story",
    "attractors",
    GHOST,
    "--attractor",
    "a",
  ]),
  "explore story experiment": refuses(["explore", "story", "experiment", GHOST, "--title", "t"]),
  "explore story handoff": refuses(["explore", "story", "handoff", GHOST, "--title", "t"]),
  "soul load": refuses(["soul", "load", GHOST]),
  "soul harvest": leavesNothing(
    ["soul", "harvest", "set", "A fruit", "--journey", GHOST, "--session-id", "s-soul"],
    ["soul", "harvest", "save", "--journey", GHOST, "--session-id", "s-soul"],
  ),
  "tasks add": refuses(["tasks", "add", "A task", "--journey", GHOST]),
  "tasks import": leavesNothing(["tasks", "import", GHOST]),
  "tasks sync": leavesNothing(["tasks", "sync", GHOST]),
  "tasks sync-config": refuses(["tasks", "sync-config", GHOST, "/tmp/tasks.md"]),
  journey: leavesNothing(["journey", GHOST], ["journey", "status", GHOST]),
  "journey set-path": refuses(["journey", "set-path", GHOST, w.root]),
  "journey update": refuses(["journey", "update", GHOST, "**Current stage:** first"]),
  "journey create": refuses([
    "journey",
    "create",
    "zq-child",
    "--description",
    "A journey under one that is not there.",
    "--parent",
    GHOST,
  ]),
  "journey move": refuses(
    ["journey", "move", GHOST, "--root"],
    ["journey", "move", REAL, "--parent", GHOST],
  ),
  "journey delete": refuses(
    ["journey", "delete", GHOST],
    ["journey", "delete", GHOST, "--confirm", "0".repeat(64)],
  ),
  "journey rename": refuses(
    ["journey", "rename", GHOST, "zq-renamed"],
    ["journey", "rename", GHOST, "zq-renamed", "--dry-run"],
  ),
  "journey refile": refuses(["journey", "refile", GHOST, "--to", REAL, "--apply"]),
};

/** Commands that take a journey as a key or by another line, which no synopsis says. */
const BESIDES: Readonly<Record<string, Entry>> = {
  "build load": refuses(["build", "load", GHOST]),
  "identity set journey_path": refuses([
    "identity",
    "set",
    "journey_path",
    GHOST,
    "--content",
    "**Current stage:** first",
  ]),
  "identity edit journey_path": refuses(["identity", "edit", "journey_path", GHOST]),
  "explore story, the reads": leavesNothing(
    ["explore", "story", "show", GHOST],
    ["explore", "story", "list", GHOST],
    ["explore", "story", "snapshot", GHOST],
  ),
  "tasks list": leavesNothing(["tasks", "list", "--journey", GHOST]),
  "descriptor generate": leavesNothing([
    "descriptor",
    "generate",
    "--layer",
    "journey",
    "--key",
    GHOST,
  ]),
};

/** A Builder subcommand's shortest valid line, read from the spec its parser enforces. */
function builderLine(subcommand: string): string[] {
  const spec = COMMAND_SPECS[subcommand];
  assert.ok(spec, subcommand);
  const argv = ["build", subcommand, "--journey", GHOST];
  for (const option of spec.required ?? []) {
    const given: Readonly<Record<string, string>> = {
      "--method": "ariad",
      "--item-level": "user_story",
      "--profile": "stepwise",
    };
    argv.push(option, given[option] ?? spec.choices?.[option]?.[0] ?? "x");
  }
  return argv;
}

interface Answer {
  exitCode: number;
  stderr: string;
}

/** Run a front-door command in this process, and keep what it answered. */
async function run(argv: readonly string[]): Promise<Answer> {
  const streams = [process.stdout, process.stderr] as const;
  const originals = streams.map((stream) => stream.write);
  let stderr = "";
  const keep =
    (error: boolean) =>
    (chunk: string | Uint8Array, ...rest: unknown[]): boolean => {
      if (error) stderr += typeof chunk === "string" ? chunk : Buffer.from(chunk).toString("utf8");
      const done = rest.find((argument) => typeof argument === "function");
      if (done) (done as () => void)();
      return true;
    };
  process.stdout.write = keep(false) as typeof process.stdout.write;
  process.stderr.write = keep(true) as typeof process.stderr.write;
  try {
    return { exitCode: await main([...argv]), stderr };
  } finally {
    streams.forEach((stream, index) => {
      stream.write = originals[index] as typeof stream.write;
    });
  }
}

async function check(label: string, entry: Entry): Promise<void> {
  for (const line of entry.runs) {
    const slug = ghost();
    const argv = line.map((word) => (word === GHOST ? slug : word));
    const said = `mirror ${argv.join(" ")}`;
    const { exitCode, stderr } = await run(argv);
    if (entry.does === "refuses") {
      assert.equal(exitCode, 1, `${label}: ${said}\n${stderr}`);
      assert.match(stderr, /^Error: [^\n]+\n$/, `${label}: one line`);
      assert.ok(stderr.includes(slug), `${label}: the line names the journey: ${stderr}`);
    }
    assert.deepEqual(namedIn(w.dbPath, slug), [], `${label}: ${said} left rows under the slug`);
  }
}

const NAMES_A_JOURNEY = /--journey\b|<journey>|<slug>|\bSLUG\b/;

test("every command line that names a journey is in the list, and the list holds no other", () => {
  const naming = [...COMMAND_SYNOPSES]
    .filter(([, line]) => NAMES_A_JOURNEY.test(line))
    .map(([command]) => command);
  assert.ok(naming.length > 25, `read ${naming.length} command lines that name a journey`);
  assert.deepEqual(naming.sort(), [...Object.keys(COMMANDS), ...Object.keys(NOT_RUN)].sort());
});

for (const [command, entry] of [...Object.entries(COMMANDS), ...Object.entries(BESIDES)]) {
  test(`${command} ${entry.does}, given a journey that does not exist`, () =>
    check(command, entry));
}

test("no Builder subcommand files anything under a journey that does not exist", async () => {
  const subcommands = helpFamilies().get("build") ?? [];
  assert.deepEqual([...subcommands].sort(), ["load", ...Object.keys(COMMAND_SPECS)].sort());
  for (const subcommand of Object.keys(COMMAND_SPECS)) {
    await check(`build ${subcommand}`, leavesNothing(builderLine(subcommand)));
  }
});

test("a journey is made only by the command that says so", async () => {
  const slug = ghost();
  assert.equal((await run(["identity", "set", "journey", slug, "--content", "# J"])).exitCode, 0);
  assert.deepEqual(namedIn(w.dbPath, slug), ["identity.key"]);
});

// --- Mirror Desktop ---

const LIBRARY = new URL("../../../lib/desktop.js", import.meta.url);
type HostCall = (dbPath: string, request: unknown, options?: unknown) => unknown;

/** Names of the library that take no journey, and answer or file under none a caller names. */
const TAKES_NO_JOURNEY: ReadonlySet<string> = new Set([
  "ConversationCallRejectedError",
  "CreateHomeRejectedError",
  "DESKTOP_API_VERSION",
  "DatabaseNotCurrentError",
  "JourneyCallRejectedError",
  "LearningRejectedError",
  "MigrateHomeRejectedError",
  "MirrorContextRejectedError",
  "PersonaCallRejectedError",
  "createHome",
  "createPersona",
  "deletePersona",
  "forgetMirrorContext",
  "inspectConversation",
  "inspectMigrationState",
  "learnFromConversations",
  "listPersonas",
  "migrateHome",
  "previewPersonaDeletion",
  "previewPersonaRename",
  "readJourneyTree",
  "readPersona",
  "readPersonaBriefing",
  "renamePersona",
  "setPersonaDesk",
  "updatePersona",
  "writePersonaBriefing",
]);

const CONVERSATION = "conv-takers-1";

/** The request each call takes, with a journey nobody has where the journey goes. */
const HOST_REQUESTS: Readonly<Record<string, (slug: string) => unknown>> = {
  ensureConversation: (journeyId) => ({
    sessionId: "s-ghost",
    journeyId,
    title: "t",
    interface: "desktop",
  }),
  appendConversationMessages: (journeyId) => ({
    schemaVersion: "1.0.0",
    conversationId: CONVERSATION,
    journeyId,
    sourceInterface: "desktop",
    messages: [
      { messageId: "m-1", role: "user", content: "hello", createdAt: "2026-12-30T00:00:00Z" },
    ],
  }),
  renameConversation: (journeyId) => ({ conversationId: CONVERSATION, journeyId, title: "t" }),
  rebindConversationJourney: (journeyId) => ({ conversationId: CONVERSATION, journeyId }),
  deleteConversation: (journeyId) => ({ conversationId: CONVERSATION, journeyId }),
  listJourneyConversations: (journeyId) => ({ journeyId, limit: 5 }),
  deliverMirrorContext: (journeyId) => ({
    sessionId: "s-takers",
    prompt: "what does my mirror say about this",
    journeyId,
  }),
  readJourney: (journeyId) => ({ journeyId }),
  addJourney: (parentId) => ({
    slug: "zq-host-child",
    name: "n",
    description: "A journey under one that is not there.",
    parentId,
  }),
  updateJourney: (journeyId) => ({ journeyId, expectedUpdatedAt: "x", name: "n" }),
  setJourneyProjectPath: (journeyId) => ({ journeyId, projectPath: null }),
  moveJourney: (journeyId) => ({ journeyId, parentId: null, position: 0 }),
  deleteJourney: (journeyId) => ({ journeyId }),
  previewJourneyDeletion: (journeyId) => ({ journeyId }),
  readJourneyDeletionCopies: (journeyId) => ({ journeyId }),
  deleteJourneyWithRecords: (journeyId) => ({ journeyId, expectedDigest: "0".repeat(64) }),
  previewJourneyRename: (journeyId) => ({ journeyId, newJourneyId: "zq-host-renamed" }),
  renameJourney: (journeyId) => ({ journeyId, newJourneyId: "zq-host-renamed" }),
};

/** Calls that answer instead of throwing: a read with nothing to show, a receipt that says no. */
const ANSWERS: ReadonlySet<string> = new Set([
  "appendConversationMessages",
  "listJourneyConversations",
]);

test("every name of the library either takes no journey or is in the list", () => {
  const names = [
    ...readFileSync(fileURLToPath(LIBRARY), "utf8").matchAll(/^export const (\w+)/gm),
  ].map((match) => String(match[1]));
  assert.ok(names.length > 40, `read ${names.length} names`);
  assert.deepEqual(names.sort(), [...TAKES_NO_JOURNEY, ...Object.keys(HOST_REQUESTS)].sort());
});

test("no host call files anything under a journey that does not exist", async () => {
  const library = (await import(LIBRARY.href)) as Record<string, HostCall>;
  const opened = library.ensureConversation?.(w.dbPath, {
    sessionId: "s-takers",
    journeyId: REAL,
    title: "A talk",
    interface: "desktop",
  }) as { conversationId: string };
  // A turn that delivers asks a model before it writes; none may be reached here.
  const unasked = {
    providers: {
      llm: { complete: () => Promise.reject(new Error("a model was asked")) },
      embedding: { embed: () => Promise.reject(new Error("a model was asked")) },
    },
  };
  for (const [name, request] of Object.entries(HOST_REQUESTS)) {
    const slug = ghost();
    const asked = JSON.parse(
      JSON.stringify(request(slug)).replaceAll(CONVERSATION, opened.conversationId),
    );
    let refused: unknown = null;
    try {
      await library[name]?.(w.dbPath, asked, unasked);
    } catch (error) {
      refused = (error as { reason?: unknown }).reason ?? String(error);
    }
    if (ANSWERS.has(name)) assert.equal(refused, null, name);
    else assert.match(String(refused), /^unknown_(journey|parent)$/, name);
    assert.deepEqual(namedIn(w.dbPath, slug), [], `${name} left rows under the slug`);
  }
});
