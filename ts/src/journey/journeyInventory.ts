// Every place a Journey is named, with what a deletion, a rename and a refile each
// do there (CV9.DS11.US1, CV9.DS11.US2, CR250).
//
// One list, read by the three operations, so no place is handled by one and
// forgotten by another. `tables` is closed-world: `journeyDeletion.test.ts` fails for a
// table of the schema that has no entry, whatever its shape, and checks each
// entry against the columns of a freshly created database. An entry is the list
// of the table's places, or a sentence saying why the table names no Journey.
//
// A place's `id` is stable and unique. The statement that moves a place is
// registered under its id (`journeyPlaces.ts`), and a test holds that the
// registered ids are exactly the places that follow a rename.
//
// Two kinds of place no schema scan can see, so the residue tests are their only
// guard: a Journey named inside a JSON column, and one named inside a session's
// id. Prose is not searched: a slug in the words of any row is a word, and both
// operations keep words as they were written. The `text` places are the ones
// the residue tests write and expect back.
//
// A deleted memory's id is named out of a schema scan's sight too, and
// `references.unseen` lists where (CR226). A residue run follows it the same way.

import type { Database } from "#db/database.ts";

/** How one place names a Journey. */
export type JourneyPlaceKind =
  /** A column holds the Journey's key. */
  | "column"
  /** A key column, in the rows whose kind column says the key is a Journey's. */
  | "pair"
  /** `runtime_sessions.session_id` carries the key after a prefix. */
  | "session_id"
  /** A JSON column holds the key at a path. No schema scan can see it. */
  | "json"
  /** The key inside words a person, a model or a program wrote. */
  | "text";

/** What a deletion does with what a place holds for the deleted Journey. */
export type JourneyPlaceDeletion =
  /** The row goes. */
  | "deleted"
  /** The row stays and stops naming the Journey. */
  | "cleared"
  /** History: the row stays as it was written. */
  | "kept"
  /** While a row names the Journey here, the deletion refuses. */
  | "refused";

/** What a rename does with what a place holds for the renamed Journey. */
export type JourneyPlaceRename =
  /** The place names the new slug: the Journey is the same, under a new key. */
  | "follows"
  /** The place stays as it was written, the old slug included. */
  | "kept";

/**
 * What a refile does with what a place holds under a name no Journey has
 * (CR250). It files the name's records under a Journey the person names, or
 * under none.
 */
export type JourneyPlaceRefile =
  /** It goes where the records go. */
  | "moves"
  /** Only a Journey can have it: refused under none, and where the Journey has its own. */
  | "journey_only"
  /** While the name holds something here, the refile refuses. */
  | "refused"
  /** The place stays as it was written. */
  | "kept";

export interface JourneyPlace {
  /** Stable and unique: the place's statement is registered under it. */
  id: string;
  kind: JourneyPlaceKind;
  /** The column that holds the key. For a pair, the kind column first. */
  columns: readonly string[];
  /** Which rows, in words. */
  rows: string;
  deletion: JourneyPlaceDeletion;
  rename: JourneyPlaceRename;
  refile: JourneyPlaceRefile;
}

/** The operations' decisions for a place, given together so that none is left out. */
interface Decisions {
  deletion: JourneyPlaceDeletion;
  rename: JourneyPlaceRename;
  refile: JourneyPlaceRefile;
}

/** The Journey's own: deleted with it, and following its rename. A refile moves it. */
const OWN: Decisions = { deletion: "deleted", rename: "follows", refile: "moves" };
/** The Journey's own, of a kind that cannot be under none. */
const ONLY_A_JOURNEYS: Decisions = {
  deletion: "deleted",
  rename: "follows",
  refile: "journey_only",
};
/**
 * What makes the Journey work: its own row, its descriptor, its bindings. A
 * refile refuses a name that holds one. A name with its own row is a Journey, a
 * descriptor describes what is gone, and a binding would put an extension's
 * context, which can be a mailbox, into the Journey the records go to.
 */
const MACHINERY: Decisions = { deletion: "deleted", rename: "follows", refile: "refused" };
/** A live choice: a deletion clears it, and it follows a rename. */
const LIVE: Decisions = { deletion: "cleared", rename: "follows", refile: "moves" };
/** History, which every operation keeps as it was written. */
const HISTORY: Decisions = { deletion: "kept", rename: "kept", refile: "kept" };
/** A child Journey's parent: a deletion refuses while one names it, and it follows a rename. */
const PARENT: Decisions = { deletion: "refused", rename: "follows", refile: "refused" };

const OWN_ROWS = "every row that names the Journey";

function column(id: string, name: string, decisions: Decisions, rows = OWN_ROWS): JourneyPlace {
  return { id, kind: "column", columns: [name], rows, ...decisions };
}

function pair(
  id: string,
  kind: string,
  key: string,
  rows: string,
  decisions: Decisions,
): JourneyPlace {
  return { id, kind: "pair", columns: [kind, key], rows, ...decisions };
}

function json(id: string, name: string, rows: string, decisions: Decisions): JourneyPlace {
  return { id, kind: "json", columns: [name], rows, ...decisions };
}

/** History: the slug inside words. */
function words(id: string, name: string, rows: string): JourneyPlace {
  return { id, kind: "text", columns: [name], rows, ...HISTORY };
}

/**
 * Every place a Journey is named, each with the deletion's decision, the
 * rename's and the refile's. `satisfies`, not a cast: a place without one of
 * them, or without an id, does not compile, an inline one beside the helpers'
 * included.
 */
export const JOURNEY_INVENTORY = {
  tables: {
    _ext_bindings: [
      pair("bindings", "target_kind", "target_id", "target_kind = 'journey'", MACHINERY),
    ],
    _ext_migrations: "an extension's applied migrations",
    attachments: [column("attachments", "journey_id", ONLY_A_JOURNEYS)],
    builder_change_requests: [column("change_requests", "journey", ONLY_A_JOURNEYS)],
    builder_refinement_cursors: [column("refinement_cursors", "journey", ONLY_A_JOURNEYS)],
    builder_refinement_stories: [column("refinement_stories", "journey", ONLY_A_JOURNEYS)],
    consolidations:
      "target_layer and target_key are an identity layer and key, and apply accepts only ego and self",
    conversation_embeddings: "keyed by its conversation",
    conversations: [
      column("conversations", "journey", OWN),
      words("conversation_titles", "title", "a conversation's title"),
      words("conversation_summaries", "summary", "a conversation's summary"),
      words("conversation_tags", "tags", "a conversation's themes, which a model chose"),
    ],
    exploratory_stories: [
      column("explorer_stories", "journey", ONLY_A_JOURNEYS),
      words("explorer_story_text", "current_story", "an explorer story's own words"),
      words("explorer_story_titles", "title", "an explorer story's title, taken from its words"),
    ],
    identity: [
      pair("journey", "layer", "key", "layer = 'journey': the Journey's own row", MACHINERY),
      pair("journey_paths", "layer", "key", "layer = 'journey_path'", ONLY_A_JOURNEYS),
      pair(
        "scene_orientations",
        "layer",
        "key",
        "layer = 'scene_orientation', key = 'journey:<id>'",
        ONLY_A_JOURNEYS,
      ),
      json("children", "metadata", "$.parent_journey of a child Journey", PARENT),
      column(
        "children_column",
        "parent_journey",
        PARENT,
        "a child Journey: the projection of its metadata's parent_journey",
      ),
    ],
    identity_descriptors: [pair("descriptors", "layer", "key", "layer = 'journey'", MACHINERY)],
    identity_integrations: [
      pair("identity_integrations", "layer", "key", "layer = 'journey'", ONLY_A_JOURNEYS),
    ],
    // The administration's audit of what was done to the tree, a deletion included.
    journey_mutation_receipts: [column("mutation_receipts", "journey_id", HISTORY)],
    llm_calls: [words("logged_prompts", "prompt", "a provider call's prompt")],
    memories: [
      column("memories", "journey", OWN),
      words("memory_tags", "tags", "a memory's themes, which a model chose"),
    ],
    memories_fts: "the search index over the memories' own text",
    memory_access_log: "keyed by its memory",
    messages: [words("messages", "content", "a message")],
    operation_run_events: "keyed by its run",
    operation_runs: [
      words("run_parameters", "parameters_json", "what a maintenance run was asked to do"),
      words("run_results", "result_json", "what a maintenance run found"),
    ],
    runtime_sessions: [
      column(
        "runtime_sessions",
        "journey",
        OWN,
        "the Journey's sessions, its delivery cursor, method adoption and explorer story among them",
      ),
      {
        id: "session_ids",
        kind: "session_id",
        columns: ["session_id"],
        rows: "__builder_delivery_cursor__:<id>, __builder_method_adoption__:<id> and __explorer_story__:<id>, each with the Journey in its journey column",
        ...ONLY_A_JOURNEYS,
      },
      column("default_journey", "journey", LIVE, "__global_sticky_defaults__: the default journey"),
      json("operating_mode", "metadata", "$.active_journey of __global_operating_mode__", LIVE),
      json(
        "open_session_modes",
        "metadata",
        "$.operating_mode.active_journey of an open session",
        LIVE,
      ),
      json(
        "closed_session_modes",
        "metadata",
        "$.operating_mode.active_journey of a closed session",
        {
          deletion: "kept",
          rename: "follows",
          refile: "moves",
        },
      ),
      json(
        "plan_preauthorization",
        "metadata",
        "$.plan_preauthorization.journey of the Journey's delivery cursor: a receipt whose fingerprint hashes the slug",
        { deletion: "deleted", rename: "kept", refile: "kept" },
      ),
      words(
        "explorer_session_text",
        "metadata",
        "an explorer story's words, which its session holds beside the story's row",
      ),
    ],
    tasks: [column("tasks", "journey", OWN)],
  } satisfies Record<string, readonly JourneyPlace[] | string>,
  /**
   * `ext_*` tables are not in the schema: an extension's migrations create them.
   * Their places are the columns named exactly journey_id or journey, which a
   * deletion deletes, and a rename and a refile move. Nothing else in them is
   * searched.
   */
  extensionTables:
    "a column named exactly journey_id or journey: deleted, or follows a rename or a refile",
  /** Tables whose rows the deletion removes, so references into them need a decision. */
  deletedTables: [
    "conversations",
    "memories",
    "builder_refinement_stories",
    "builder_change_requests",
    "identity",
    "identity_integrations",
  ],
  references: {
    /** Deleted with the row they reference (rule 2). */
    deleted: [
      "messages.conversation_id",
      "conversation_embeddings.conversation_id",
      "llm_calls.conversation_id",
      "memory_access_log.memory_id",
    ],
    /** Kept, the reference cleared, when the row is another Journey's (rule 3). */
    unlinked: [
      "memories.conversation_id",
      "runtime_sessions.conversation_id",
      "identity_integrations.conversation_id",
      "identity_integrations.journal_id",
      "builder_change_requests.refinement_story_id",
      "builder_refinement_cursors.active_refinement_story_id",
      "builder_refinement_cursors.active_change_request_id",
    ],
    /** Where a memory's id is named and no foreign key says so (CR226). */
    unseen: {
      /** A consolidation's sources, a JSON array: the row goes with the memory. */
      deleted: ["consolidations.source_memory_ids"],
      /**
       * Inside words, which stay as they were written: a merged memory's
       * "Merged from: …", the search index over it, and a shadow scan's prompt,
       * where the ledger is set to keep prompts.
       */
      kept: ["memories.context", "memories_fts.context", "llm_calls.prompt"],
    },
  },
} as const;

/** Every place of the inventory's tables, in table order. */
export function journeyPlaces(): JourneyPlace[] {
  return Object.values(JOURNEY_INVENTORY.tables).flatMap((decision) =>
    typeof decision === "string" ? [] : [...decision],
  );
}

const EXTENSION_JOURNEY_COLUMNS = ["journey_id", "journey"] as const;

/** One `ext_*` table that names Journeys, with its owning extension when one is installed. */
export interface ExtensionJourneyTable {
  table: string;
  /** Its columns named exactly journey_id or journey. */
  columns: string[];
  /** The installed extension whose `ext_<id>_` prefix the table carries, or null when none does. */
  extension: string | null;
}

/** The `ext_*` tables of this home with a Journey column: the places the extension rule covers. */
export function extensionJourneyTables(db: Database): ExtensionJourneyTable[] {
  const installed = db
    .prepare("SELECT DISTINCT extension_id AS id FROM _ext_migrations")
    .all()
    .map((row) => String(row.id));
  const owners = installed
    .map((id) => ({ id, prefix: `ext_${id.replaceAll("-", "_")}_` }))
    .sort((a, b) => b.prefix.length - a.prefix.length);
  return db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'ext\\_%' ESCAPE '\\' ORDER BY name",
    )
    .all()
    .map((row) => String(row.name))
    .map((table) => {
      const present = new Set(
        db
          .prepare(`PRAGMA table_info("${table.replaceAll('"', '""')}")`)
          .all()
          .map((row) => String(row.name)),
      );
      return {
        table,
        columns: EXTENSION_JOURNEY_COLUMNS.filter((name) => present.has(name)),
        extension: owners.find((owner) => table.startsWith(owner.prefix))?.id ?? null,
      };
    })
    .filter((entry) => entry.columns.length > 0);
}
