// Change a persona's id, and its name when asked, in one act — CR248.
//
// A persona's id is read, as text and without a foreign key, in the places
// `PERSONA_RENAME_INVENTORY` lists, the ones `personaDeletion.ts` lists for its
// own reasons. Each place that follows has one registered statement, with the
// count that finds what it holds, and `personaRename.test.ts` holds that the
// registered places are exactly the inventory's and that no column that can
// hold a persona's id lacks a decision. One count serves three uses: the
// preview, the refusal of an id that is in use, and the check before the commit.
//
// What the request and the Navigator decided, and what this module holds:
//
//   - Every place that names the persona follows: its row and its briefing, its
//     descriptor, integrations and extension bindings, the Conversations'
//     `persona` and held marker, the memories, the runtime sessions (the global
//     sticky default included), a Journey's `default_persona`, and the
//     `inherits_from` of the personas that inherit from it. Heirs follow, so a
//     rename is never refused for having them; this call and `createPersona`
//     are the only writers of `inherits_from` (CR205 keeps it read-only for the
//     person).
//   - It never merges. An id that any place that follows already holds is
//     refused, history included: a deleted persona's Conversations and memories
//     stay under its id (`personaDeletion.ts`), and folding them into another
//     persona's could not be undone. A live persona holding it is
//     `persona_exists`; history alone, or an heir or a Journey naming it,
//     is `persona_id_in_use`.
//   - Words stay: messages, titles, summaries and a memory's text keep the old
//     id. So do the doorman's per-session maps of the sections a Conversation
//     holds (`doorman_personas`, `doorman_persona_briefings`): they record what
//     the transcript holds, and it holds the old header, so the first turn under
//     the new id delivers the section again under its own header.
//   - The persona's desk is its metadata `desk_path`, which moves with the row
//     unchanged; the folder is the host's, and the Core never touches it.
//   - `ext_*` tables are not searched: as for deletion, no extension column is
//     known to hold a persona's id.
//   - A home that seeds personas from files recreates the old id at its next
//     `mirror seed`; the deletion has the same limit.
//
// Two calls, as the deletion has. `previewPersonaRename` reads and answers what
// would move, with a digest; `renamePersona` takes the digest back and refuses
// with `persona_changed` when the home no longer matches it. Under one immediate
// transaction it re-reads the preview, takes a backup with a name never reused
// (`backups/pre-persona-rename-<id>-<UTC stamp>-<random>.db`, 0600), checks that
// the backup reads as the same preview, moves every place, counts every place
// again, and commits only if the old id is nowhere and the new one holds what
// the old one held. The core never deletes the named backup once committed.

import { createHash } from "node:crypto";
import { DatabaseNotCurrentError } from "#conversation/hostCalls.ts";
import {
  type Database,
  openDatabaseReadOnly,
  type WritableDatabase,
  withTransaction,
} from "#db/database.ts";
import { inspectMigrationState } from "#db/migrationReport.ts";
import { openLiveWriteDatabase } from "#frontDoor/liveBackup.ts";
import { updateIdentityMetadata } from "#identity/identityStore.ts";
import { GLOBAL_STICKY_DEFAULTS_SESSION_ID } from "#mirror/runtimeSession.ts";
import { encodedLike } from "#util/encodedLike.ts";
import { nowIso } from "#util/pyGenerators.ts";
import { isKebabSlug } from "#util/slug.ts";
import {
  cleanName,
  type Persona,
  PersonaCallRejectedError,
  type PersonaCallRejection,
  personaRow,
  readPersona,
  stampAfter,
  text,
} from "./personaCalls.ts";
import {
  type PersonaDeletionBackup,
  removeBackup,
  takeVerifiedPersonaBackup,
} from "./personaDeletion.ts";

export type PersonaRenameBackup = PersonaDeletionBackup;

export interface PersonaRenameRequest {
  /** The persona's current id. */
  persona: string;
  /** Its new id: a kebab slug no place holds. */
  newPersona: string;
  /** Its new name, changed in the same act; absent leaves the name as it is. */
  name?: string;
}

export interface PersonaRenamePreview {
  persona: string;
  newPersona: string;
  /** The new name when the call was asked for one; null otherwise. */
  name: string | null;
  /** Personas that inherit from this one, by id; each one's `inherits_from` follows. */
  heirs: string[];
  /** Rows naming the persona at each place that follows, by place. */
  moved: Record<string, number>;
  /** Journeys whose `default_persona` names it; each follows. */
  journey_defaults: string[];
  /** The global sticky default names it; it follows. */
  sticky_default: boolean;
  /** SHA-256 over everything above, the new id and the persona's row. The rename refuses any other. */
  digest: string;
}

export interface PersonaRenameReceipt {
  /** The preview the rename acted on: the one the person confirmed. */
  renamed: PersonaRenamePreview;
  /** The persona as `readPersona` reads it under its new id. */
  persona: Persona;
  backup: PersonaRenameBackup;
}

/** One place that follows a rename: what it holds, and the statement that moves it. */
export interface PersonaRenameStatement {
  readonly place: string;
  /** How many rows at the place name `persona`. */
  readonly count: (db: Database, persona: string) => number;
  /** Move what names `from` at the place to `to`; `now` is a moved row's own `updated_at`. */
  readonly move: (db: WritableDatabase, from: string, to: string, now: string) => void;
}

/**
 * The closed inventory, read by `personaRename.test.ts` against the schema: a
 * core column that can hold a persona's id (`persona`, a `layer`, a
 * `target_kind`) without a decision here fails that test.
 */
export const PERSONA_RENAME_INVENTORY = {
  follows: [
    "identity.layer (the persona's row, key and persona_id)",
    "identity.layer (persona_briefing, the persona's briefing: CR238)",
    "identity_descriptors.layer",
    "identity_integrations.layer",
    "_ext_bindings.target_kind",
    "conversations.persona (and the held marker in its metadata)",
    "memories.persona",
    "runtime_sessions.persona (the global sticky default included)",
    "identity.layer (default_persona in a Journey's metadata)",
    "identity.layer (inherits_from in an heir's metadata)",
  ],
  words: [
    "messages.content",
    "memories.content",
    "runtime_sessions.metadata (doorman_personas, doorman_persona_briefings)",
  ],
  notPersonas: ["memories.layer (ego, self, shadow: a memory's layer, never a persona's id)"],
  /** The `place` of each registered statement, one per place that follows. */
  places: [
    "persona",
    "persona_briefing",
    "descriptors",
    "identity_integrations",
    "bindings",
    "conversations",
    "held_conversations",
    "memories",
    "runtime_sessions",
    "sticky_default",
    "journey_defaults",
    "heirs",
  ],
} as const;

type Metadata = Record<string, unknown>;

function reject(reason: PersonaCallRejection, personas?: string[]): never {
  throw new PersonaCallRejectedError(reason, personas);
}

function counted(db: Database, sql: string, ...params: string[]): number {
  const value = db.prepare(sql).get(...params)?.n;
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  throw new Error("persona rename count did not return a number");
}

function metadataOf(raw: unknown): Metadata {
  if (typeof raw !== "string" || raw.length === 0) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)
      ? { ...(parsed as Metadata) }
      : {};
  } catch {
    return {};
  }
}

const FIELD = (field: string) =>
  `CASE WHEN json_valid(metadata) THEN json_extract(metadata, '$.${field}') END`;
const STICKY = GLOBAL_STICKY_DEFAULTS_SESSION_ID;

/** A column that holds the id, in the rows `filter` picks. */
function inColumn(
  place: string,
  table: string,
  column: string,
  filter = "",
): PersonaRenameStatement {
  const where = `"${column}" = ?${filter}`;
  return {
    place,
    count: (db, id) => counted(db, `SELECT COUNT(*) AS n FROM ${table} WHERE ${where}`, id),
    move: (db, from, to) => {
      db.prepare(`UPDATE ${table} SET "${column}" = ? WHERE ${where}`).run(to, from);
    },
  };
}

/** A key column, in the rows whose kind column says the key is a persona's. */
function inPair(
  place: string,
  table: string,
  kindColumn: string,
  kind: string,
  keyColumn: string,
): PersonaRenameStatement {
  const where = `${kindColumn} = '${kind}' AND ${keyColumn} = ?`;
  return {
    place,
    count: (db, id) => counted(db, `SELECT COUNT(*) AS n FROM ${table} WHERE ${where}`, id),
    move: (db, from, to) => {
      db.prepare(`UPDATE ${table} SET ${keyColumn} = ? WHERE ${where}`).run(to, from);
    },
  };
}

/** A metadata field of identity rows in `layer` that names the persona, rewritten in the format it was written in. */
function inFieldOf(place: string, layer: string, field: string): PersonaRenameStatement {
  const where = `layer = '${layer}' AND ${FIELD(field)} = ?`;
  return {
    place,
    count: (db, id) => counted(db, `SELECT COUNT(*) AS n FROM identity WHERE ${where}`, id),
    move: (db, from, to, now) => {
      const found = db.prepare(`SELECT key, metadata FROM identity WHERE ${where}`).all(from);
      for (const row of found) {
        const metadata = metadataOf(row.metadata);
        metadata[field] = to;
        updateIdentityMetadata(
          db,
          layer,
          String(row.key),
          encodedLike(row.metadata, metadata),
          now,
        );
      }
    },
  };
}

/** Every place of the inventory that follows a rename, each with its one statement. */
export const PERSONA_RENAME_STATEMENTS: readonly PersonaRenameStatement[] = [
  // The persona's own row is moved by `renamePersona`, which owns its metadata,
  // its name and its stamp; this statement only counts it.
  {
    place: "persona",
    count: (db, id) =>
      counted(db, "SELECT COUNT(*) AS n FROM identity WHERE layer = 'persona' AND key = ?", id),
    move: () => {},
  },
  inPair("persona_briefing", "identity", "layer", "persona_briefing", "key"),
  inPair("descriptors", "identity_descriptors", "layer", "persona", "key"),
  inPair("identity_integrations", "identity_integrations", "layer", "persona", "key"),
  inPair("bindings", "_ext_bindings", "target_kind", "persona", "target_id"),
  inColumn("conversations", "conversations", "persona"),
  {
    place: "held_conversations",
    count: (db, id) =>
      counted(db, `SELECT COUNT(*) AS n FROM conversations WHERE ${FIELD("held_persona")} = ?`, id),
    move: (db, from, to) => {
      const found = db
        .prepare(`SELECT id, metadata FROM conversations WHERE ${FIELD("held_persona")} = ?`)
        .all(from);
      for (const row of found) {
        const metadata = metadataOf(row.metadata);
        metadata.held_persona = to;
        db.prepare("UPDATE conversations SET metadata = ? WHERE id = ?").run(
          encodedLike(row.metadata, metadata),
          String(row.id),
        );
      }
    },
  },
  inColumn("memories", "memories", "persona"),
  inColumn("runtime_sessions", "runtime_sessions", "persona", ` AND session_id <> '${STICKY}'`),
  inColumn("sticky_default", "runtime_sessions", "persona", ` AND session_id = '${STICKY}'`),
  inFieldOf("journey_defaults", "journey", "default_persona"),
  inFieldOf("heirs", "persona", "inherits_from"),
];

function keysWhere(db: Database, where: string, id: string): string[] {
  return db
    .prepare(`SELECT key FROM identity WHERE ${where} ORDER BY key`)
    .all(id)
    .map((row) => String(row.key));
}

function placeCounts(db: Database, id: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const statement of PERSONA_RENAME_STATEMENTS)
    counts[statement.place] = statement.count(db, id);
  return counts;
}

interface ValidRequest {
  persona: string;
  newPersona: string;
  name: string | null;
}

const REQUEST_KEYS = new Set(["persona", "newPersona", "name", "expectedDigest"]);

/** The request's own checks, before any database is opened. */
function validRequest(request: unknown): ValidRequest {
  const given = request as Record<string, unknown> | null | undefined;
  if (given === null || typeof given !== "object") reject("invalid_request");
  const keys = Object.keys(given).filter((key) => given[key] !== undefined);
  if (keys.some((key) => !REQUEST_KEYS.has(key))) reject("invalid_request");
  const persona = text(given.persona);
  const newPersona = text(given.newPersona);
  if (!isKebabSlug(newPersona)) reject("invalid_persona_id");
  return {
    persona,
    newPersona,
    name: given.name === undefined || given.name === null ? null : cleanName(given.name),
  };
}

/** Read everything the rename would change. Shared by the preview, the act and the backup check. */
function readPreview(db: Database, request: ValidRequest): PersonaRenamePreview {
  const { persona, newPersona, name } = request;
  const row = personaRow(db, persona);
  if (!row) reject("unknown_persona");
  if (newPersona === persona) reject("persona_id_unchanged");
  if (personaRow(db, newPersona)) reject("persona_exists");
  const taken = Object.entries(placeCounts(db, newPersona)).filter(([, rows]) => rows > 0);
  if (taken.length > 0)
    reject(
      "persona_id_in_use",
      taken.map(([place]) => place),
    );
  const moved = placeCounts(db, persona);
  const heirs = keysWhere(db, `layer = 'persona' AND ${FIELD("inherits_from")} = ?`, persona);
  const journey_defaults = keysWhere(
    db,
    `layer = 'journey' AND ${FIELD("default_persona")} = ?`,
    persona,
  );
  const sticky_default = (moved.sticky_default ?? 0) > 0;
  const body = {
    persona,
    newPersona,
    name,
    updatedAt: row.updated_at,
    heirs,
    moved,
    journey_defaults,
    sticky_default,
  };
  const digest = createHash("sha256").update(JSON.stringify(body)).digest("hex");
  return { persona, newPersona, name, heirs, moved, journey_defaults, sticky_default, digest };
}

function requireCurrent(dbPath: string): void {
  const report = inspectMigrationState(dbPath);
  if (report.state !== "current") throw new DatabaseNotCurrentError(report);
}

/** What changing a persona's id would move, without changing anything. */
export function previewPersonaRename(
  dbPath: string,
  request: PersonaRenameRequest,
): PersonaRenamePreview {
  const valid = validRequest(request);
  requireCurrent(dbPath);
  const db = openDatabaseReadOnly(dbPath);
  try {
    return readPreview(db, valid);
  } finally {
    db.close();
  }
}

/** Whether `raw` is no metadata, or a JSON object. */
function readable(raw: string | null): boolean {
  if (raw === null || raw.length === 0) return true;
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed);
  } catch {
    return false;
  }
}

/** The persona's row under its new key, its `persona_id` and name moved, in the format it was written in. */
function moveRow(db: WritableDatabase, preview: PersonaRenamePreview): void {
  const { persona, newPersona, name } = preview;
  const row = personaRow(db, persona);
  if (!row) reject("unknown_persona");
  let metadata = row.metadata;
  const parsed = metadataOf(row.metadata);
  let changed = false;
  if (parsed.persona_id === persona) {
    parsed.persona_id = newPersona;
    changed = true;
  }
  if (name !== null) {
    if (!readable(row.metadata)) reject("metadata_unreadable");
    parsed.name = name;
    changed = true;
  }
  if (changed) metadata = encodedLike(row.metadata, parsed);
  db.prepare(
    "UPDATE identity SET key = ?, metadata = ?, updated_at = ? WHERE layer = 'persona' AND key = ?",
  ).run(newPersona, metadata, stampAfter(row.updated_at), persona);
}

/**
 * Change `persona`'s id as `previewPersonaRename` showed it, behind a named
 * backup. Answers the persona under its new id.
 */
export function renamePersona(
  dbPath: string,
  request: PersonaRenameRequest & { expectedDigest: string },
): PersonaRenameReceipt {
  const valid = validRequest(request);
  const expectedDigest = text(request.expectedDigest);
  requireCurrent(dbPath);
  const db = openLiveWriteDatabase(dbPath);
  let backup: PersonaRenameBackup | undefined;
  let committed = false;
  try {
    const renamed = withTransaction(db, () => {
      const preview = readPreview(db, valid);
      if (preview.digest !== expectedDigest) reject("persona_changed");
      backup = takeVerifiedPersonaBackup(
        dbPath,
        "rename",
        preview.persona,
        (image) => readPreview(image, valid).digest === preview.digest,
      );
      const now = nowIso();
      moveRow(db, preview);
      for (const statement of PERSONA_RENAME_STATEMENTS) {
        statement.move(db, preview.persona, preview.newPersona, now);
      }
      // Every place counted again: the old id is nowhere, and the new one holds what the old held.
      const after = placeCounts(db, preview.newPersona);
      const left = placeCounts(db, preview.persona);
      for (const [place, held] of Object.entries(preview.moved)) {
        if (left[place] !== 0 || after[place] !== held) {
          throw new Error(`persona rename left ${place} inconsistent`);
        }
      }
      return preview;
    });
    committed = true;
    if (!backup) throw new Error("persona rename committed without a backup");
    const kept = backup;
    return { renamed, persona: readPersona(dbPath, { persona: renamed.newPersona }), backup: kept };
  } catch (error) {
    // Nothing moved: a backup of an unchanged home is only a large file. Once the
    // rename has committed, the backup is the only way back, whatever fails after it.
    if (backup && !committed) removeBackup(backup.path);
    throw error;
  } finally {
    db.close();
  }
}
