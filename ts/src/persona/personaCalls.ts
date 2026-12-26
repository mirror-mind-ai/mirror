// Personas as calls — CR205, and CR207's `createPersona`.
//
// A host that embeds this core (Nautilus for Mirror) shows a persona and edits
// it through these calls:
//
//   - `listPersonas`: every persona's id, name and description;
//   - `readPersona`: one persona whole;
//   - `updatePersona`: its name, prompt, description and routing keywords;
//   - `createPersona` (CR207): a new persona with those fields, under an id no
//     persona holds. Deleting one is `personaDeletion.ts`;
//   - `personaRename.ts` (CR248): a persona's id changed, and its name with it
//     when asked, after a preview of what moves;
//   - `readPersonaBriefing` and `writePersonaBriefing` (CR238): the persona's
//     briefing, read and written whole. It is the `persona_briefing` identity
//     row keyed by the persona's id, carried only on a turn held to the persona;
//   - `setPersonaDesk` (CR239): where the persona's desk is, the metadata
//     `desk_path`, answered by `readPersona` and `listPersonas` as `deskPath`.
//     The host proposes the folder; the Core checks and records it, and never
//     touches the folder.
//
// A persona is one identity row (`layer = 'persona'`): `content` is its prompt,
// and its metadata carries the rest. The default model and the inheritance are
// read, never written: changing them changes semantics this call does not own.
// A metadata `briefing`, which some older homes hold, is not offered: nothing
// reads it, and the seed puts a YAML briefing into the prompt instead. CR238's
// briefing is a row of its own and neither reads nor migrates it. Every
// metadata key a call does not write is kept, in its place.
//
// Like the Journey calls (`journey/journeyCalls.ts`), every call takes an
// explicit database path, refuses a database that is not `current`, and
// refuses with a `PersonaCallRejectedError` that writes nothing. The reads
// open read-only; the update checks its request first, then writes behind the
// front door's verified snapshot, in one immediate transaction, only when
// something changes. A changed prompt leaves the persona's generated
// descriptor as it was, as `mirror identity set` does.

import { lstatSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, sep } from "node:path";
import { DatabaseNotCurrentError } from "#conversation/hostCalls.ts";
import { type Database, openDatabaseReadOnly, withTransaction } from "#db/database.ts";
import { inspectMigrationState } from "#db/migrationReport.ts";
import { openLiveWriteDatabase } from "#frontDoor/liveBackup.ts";
import { PERSONA_BRIEFING_LAYER } from "#identity/identityKey.ts";
import { upsertIdentity } from "#identity/identityStore.ts";
import { newId, nowIso, toMicrosecondIso } from "#util/pyGenerators.ts";
import { isKebabSlug } from "#util/slug.ts";

export type PersonaCallRejection =
  | "invalid_request"
  | "unknown_persona"
  | "persona_changed"
  | "metadata_unreadable"
  | "invalid_name"
  | "invalid_prompt"
  | "invalid_description"
  | "invalid_routing_keywords"
  // CR207.
  | "invalid_persona_id"
  | "persona_exists"
  | "persona_has_heirs"
  | "backup_failed"
  // CR248.
  | "persona_id_unchanged"
  | "persona_id_in_use"
  // CR238.
  | "invalid_briefing"
  // CR239.
  | "invalid_desk_path"
  | "desk_in_mirror_home"
  | "desk_taken";

/** A call's refusal, naming the field when one was at fault. Nothing was written. */
export class PersonaCallRejectedError extends Error {
  readonly reason: PersonaCallRejection;
  /** The personas the refusal is about: the heirs, for `persona_has_heirs`; the desk's holder, for `desk_taken`; for `persona_id_in_use` (CR248), the places that hold the id. */
  readonly personas: string[];

  constructor(reason: PersonaCallRejection, personas: string[] = []) {
    super(personas.length ? `${reason}: ${personas.join(", ")}` : reason);
    this.reason = reason;
    this.personas = personas;
  }
}

export interface PersonaSummary {
  id: string;
  name: string | null;
  description: string | null;
  /** CR239: the folder the persona's desk is, as recorded; null when none. */
  deskPath: string | null;
}

export interface Persona extends PersonaSummary {
  prompt: string;
  routingKeywords: string[];
  defaultModel: string | null;
  inheritsFrom: string | null;
  /** What `updatePersona` takes back as `expectedUpdatedAt`. */
  updatedAt: string;
}

export interface CreatePersonaRequest {
  /** The new persona's id: a kebab slug no persona holds. */
  persona: string;
  name: string;
  prompt: string;
  description?: string | null;
  routingKeywords?: string[];
}

/** A persona's briefing (CR238): empty content and a null `updatedAt` when it has none. */
export interface PersonaBriefing {
  persona: string;
  content: string;
  /** What `writePersonaBriefing` takes back as `expectedUpdatedAt`; null when none yet. */
  updatedAt: string | null;
}

export interface WritePersonaBriefingRequest {
  persona: string;
  /** The briefing whole. Empty or blank is refused. */
  content: string;
  /** The `updatedAt` the text was composed from; null for "none yet". */
  expectedUpdatedAt: string | null;
}

export interface SetPersonaDeskRequest {
  persona: string;
  /** An absolute path to an existing folder outside the Mirror home. */
  deskPath: string;
  /** The persona's `updatedAt`, as read. */
  expectedUpdatedAt: string;
}

export interface UpdatePersonaRequest {
  persona: string;
  expectedUpdatedAt: string;
  /** `null` removes the name. */
  name?: string | null;
  prompt?: string;
  /** `null` removes the description. */
  description?: string | null;
  /** An empty list removes the keywords. */
  routingKeywords?: string[];
}

/** CR204's bound for a name a host shows. */
const MAX_NAME = 80;
const MAX_DESCRIPTION = 2000;
const MAX_KEYWORD = 80;
const MAX_KEYWORDS = 200;
const WRITABLE = new Set(["name", "prompt", "description", "routingKeywords"]);
const CREATE_KEYS = new Set(["persona", ...WRITABLE]);
const REQUEST_KEYS = new Set(["persona", "expectedUpdatedAt", ...WRITABLE]);
const BRIEFING_KEYS = new Set(["persona", "content", "expectedUpdatedAt"]);
const DESK_KEYS = new Set(["persona", "deskPath", "expectedUpdatedAt"]);
/** CR239: the persona's metadata key for its desk. */
const DESK_PATH = "desk_path";

type Metadata = Record<string, unknown>;

/** C0 and C1 control characters, which a name or a keyword never holds. */
function hasControl(value: string): boolean {
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    if (code < 0x20 || (code >= 0x7f && code <= 0x9f)) return true;
  }
  return false;
}

interface PersonaRow {
  key: string;
  content: string;
  version: string;
  updated_at: string;
  metadata: string | null;
}

function reject(reason: PersonaCallRejection, personas?: string[]): never {
  throw new PersonaCallRejectedError(reason, personas);
}

export function text(value: unknown): string {
  if (typeof value !== "string" || value.length === 0) reject("invalid_request");
  return value;
}

/** The metadata object, `{}` when there is none, `null` when it cannot be read as one. */
function parseMetadata(raw: string | null): Metadata | null {
  if (raw === null || raw.length === 0) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)
      ? { ...(parsed as Metadata) }
      : null;
  } catch {
    return null;
  }
}

function optionalText(meta: Metadata, key: string): string | null {
  const value = meta[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function keywordsOf(meta: Metadata): string[] {
  const value = meta.routing_keywords;
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function summaryOf(row: PersonaRow): PersonaSummary {
  const meta = parseMetadata(row.metadata) ?? {};
  return {
    id: row.key,
    name: optionalText(meta, "name"),
    description: optionalText(meta, "description"),
    deskPath: optionalText(meta, DESK_PATH),
  };
}

function personaOf(row: PersonaRow): Persona {
  const meta = parseMetadata(row.metadata) ?? {};
  return {
    ...summaryOf(row),
    prompt: row.content,
    routingKeywords: keywordsOf(meta),
    defaultModel: optionalText(meta, "default_model"),
    inheritsFrom: optionalText(meta, "inherits_from"),
    updatedAt: row.updated_at,
  };
}

export function personaRow(db: Database, key: string): PersonaRow | undefined {
  return db
    .prepare(
      "SELECT key, content, version, updated_at, metadata FROM identity WHERE layer = 'persona' AND key = ?",
    )
    .get(key) as unknown as PersonaRow | undefined;
}

export function withRead<T>(dbPath: string, read: (db: Database) => T): T {
  const report = inspectMigrationState(dbPath);
  if (report.state !== "current") throw new DatabaseNotCurrentError(report);
  const db = openDatabaseReadOnly(dbPath);
  try {
    return read(db);
  } finally {
    db.close();
  }
}

/** Every persona the home keeps, by id. */
export function listPersonas(dbPath: string): PersonaSummary[] {
  return withRead(dbPath, (db) =>
    (
      db
        .prepare(
          "SELECT key, content, version, updated_at, metadata FROM identity WHERE layer = 'persona' ORDER BY key",
        )
        .all() as unknown as PersonaRow[]
    ).map(summaryOf),
  );
}

/** One persona whole. */
export function readPersona(dbPath: string, request: { persona: string }): Persona {
  const key = text(request?.persona);
  return withRead(dbPath, (db) => {
    const row = personaRow(db, key);
    if (!row) reject("unknown_persona");
    return personaOf(row);
  });
}

export function cleanName(value: unknown): string | null {
  if (value === null) return null;
  const name = typeof value === "string" ? value.trim() : "";
  if (name.length === 0 || [...name].length > MAX_NAME || hasControl(name)) reject("invalid_name");
  return name;
}

function cleanPrompt(value: unknown): string {
  if (typeof value !== "string" || value.trim().length === 0) reject("invalid_prompt");
  return value;
}

function cleanDescription(value: unknown): string | null {
  if (value === null) return null;
  const description = typeof value === "string" ? value.trim() : "";
  if (description.length === 0 || [...description].length > MAX_DESCRIPTION) {
    reject("invalid_description");
  }
  return description;
}

function cleanKeywords(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > MAX_KEYWORDS) reject("invalid_routing_keywords");
  return value.map((item) => {
    const keyword = typeof item === "string" ? item.trim() : "";
    if (keyword.length === 0 || [...keyword].length > MAX_KEYWORD || hasControl(keyword)) {
      reject("invalid_routing_keywords");
    }
    return keyword;
  });
}

/** Set `key` in place, or remove it for `null`. */
function assign(meta: Metadata, key: string, value: unknown): void {
  if (value === null) delete meta[key];
  else meta[key] = value;
}

/** Change a persona's name, prompt, description or routing keywords; answer it whole. */
export function updatePersona(dbPath: string, request: UpdatePersonaRequest): Persona {
  const key = text(request?.persona);
  const expected = text(request.expectedUpdatedAt);
  const given = Object.keys(request).filter(
    (field) => request[field as keyof UpdatePersonaRequest] !== undefined,
  );
  if (given.some((field) => !REQUEST_KEYS.has(field))) reject("invalid_request");
  if (!given.some((field) => WRITABLE.has(field))) reject("invalid_request");
  const has = (field: keyof UpdatePersonaRequest) => request[field] !== undefined;
  const name = has("name") ? cleanName(request.name) : undefined;
  const prompt = has("prompt") ? cleanPrompt(request.prompt) : undefined;
  const description = has("description") ? cleanDescription(request.description) : undefined;
  const keywords = has("routingKeywords") ? cleanKeywords(request.routingKeywords) : undefined;

  const report = inspectMigrationState(dbPath);
  if (report.state !== "current") throw new DatabaseNotCurrentError(report);
  const db = openLiveWriteDatabase(dbPath);
  try {
    return withTransaction(db, () => {
      const row = personaRow(db, key);
      if (!row) reject("unknown_persona");
      if (row.updated_at !== expected) reject("persona_changed");
      let metadata = row.metadata;
      if (name !== undefined || description !== undefined || keywords !== undefined) {
        const meta = parseMetadata(row.metadata);
        if (meta === null) reject("metadata_unreadable");
        const before = JSON.stringify(meta);
        if (name !== undefined) assign(meta, "name", name);
        if (description !== undefined) assign(meta, "description", description);
        if (keywords !== undefined)
          assign(meta, "routing_keywords", keywords.length ? keywords : null);
        const after = JSON.stringify(meta);
        if (after !== before) metadata = after;
      }
      const content = prompt ?? row.content;
      if (content === row.content && metadata === row.metadata) return personaOf(row);
      upsertIdentity(
        db,
        { id: key, layer: "persona", key, content, version: row.version, metadata },
        nowIso(),
      );
      const written = personaRow(db, key);
      if (!written) reject("unknown_persona");
      return personaOf(written);
    });
  } finally {
    db.close();
  }
}

/**
 * Create a persona; answer it whole. Its metadata holds what the seed writes
 * for a persona file (`persona_id`, then the fields given), and it is offered
 * to the router from the next turn by its description (`routablePersonas`).
 * The default model and the inheritance are not taken, as in `updatePersona`.
 */
export function createPersona(dbPath: string, request: CreatePersonaRequest): Persona {
  const key = text(request?.persona);
  const given = Object.keys(request).filter(
    (field) => request[field as keyof CreatePersonaRequest] !== undefined,
  );
  if (given.some((field) => !CREATE_KEYS.has(field))) reject("invalid_request");
  if (!isKebabSlug(key)) reject("invalid_persona_id");
  const name = request.name === null ? reject("invalid_name") : cleanName(request.name);
  const prompt = cleanPrompt(request.prompt);
  const meta: Metadata = { persona_id: key, name };
  // A description is optional; `null`, as `undefined`, creates the persona without one.
  const description = request.description == null ? null : cleanDescription(request.description);
  if (description !== null) meta.description = description;
  if (request.routingKeywords !== undefined) {
    const keywords = cleanKeywords(request.routingKeywords);
    if (keywords.length) meta.routing_keywords = keywords;
  }

  const report = inspectMigrationState(dbPath);
  if (report.state !== "current") throw new DatabaseNotCurrentError(report);
  const db = openLiveWriteDatabase(dbPath);
  try {
    return withTransaction(db, () => {
      if (personaRow(db, key)) reject("persona_exists");
      upsertIdentity(
        db,
        {
          id: newId(),
          layer: "persona",
          key,
          content: prompt,
          version: "1.0.0",
          metadata: JSON.stringify(meta),
        },
        nowIso(),
      );
      const written = personaRow(db, key);
      if (!written) reject("unknown_persona");
      return personaOf(written);
    });
  } finally {
    db.close();
  }
}

/**
 * A stamp strictly after `previous`. `nowIso` counts milliseconds, so two writes
 * in one millisecond would share a stamp, and a read taken between them would
 * pass for current.
 */
export function stampAfter(previous: string | null): string {
  const now = nowIso();
  if (previous === null || now > previous) return now;
  const match = /^(.+\.)(\d{6})Z$/u.exec(previous);
  if (match && match[2] !== "999999") {
    return `${match[1]}${String(Number(match[2]) + 1).padStart(6, "0")}Z`;
  }
  return toMicrosecondIso(new Date(Date.parse(previous) + 1));
}

interface BriefingRow {
  content: string;
  version: string;
  updated_at: string;
  metadata: string | null;
}

function briefingRow(db: Database, key: string): BriefingRow | undefined {
  return db
    .prepare(
      "SELECT content, version, updated_at, metadata FROM identity WHERE layer = ? AND key = ?",
    )
    .get(PERSONA_BRIEFING_LAYER, key) as unknown as BriefingRow | undefined;
}

function briefingOf(persona: string, row: BriefingRow | undefined): PersonaBriefing {
  return { persona, content: row?.content ?? "", updatedAt: row?.updated_at ?? null };
}

/** A persona's briefing whole (CR238); empty content and a null `updatedAt` when none. */
export function readPersonaBriefing(dbPath: string, request: { persona: string }): PersonaBriefing {
  const key = text(request?.persona);
  return withRead(dbPath, (db) => {
    if (!personaRow(db, key)) reject("unknown_persona");
    return briefingOf(key, briefingRow(db, key));
  });
}

/**
 * Write a persona's briefing whole (CR238), only when the briefing is still the
 * one read as `expectedUpdatedAt` (null: none yet), else `persona_changed`.
 * Answer it as `readPersonaBriefing` would. A text equal to the one kept writes
 * nothing.
 */
export function writePersonaBriefing(
  dbPath: string,
  request: WritePersonaBriefingRequest,
): PersonaBriefing {
  const key = text(request?.persona);
  if (Object.keys(request).some((field) => !BRIEFING_KEYS.has(field))) reject("invalid_request");
  const expected = request.expectedUpdatedAt;
  if (expected !== null && (typeof expected !== "string" || expected.length === 0)) {
    reject("invalid_request");
  }
  const content = request.content;
  if (typeof content !== "string" || content.trim().length === 0) reject("invalid_briefing");

  const report = inspectMigrationState(dbPath);
  if (report.state !== "current") throw new DatabaseNotCurrentError(report);
  const db = openLiveWriteDatabase(dbPath);
  try {
    return withTransaction(db, () => {
      if (!personaRow(db, key)) reject("unknown_persona");
      const row = briefingRow(db, key);
      if ((row?.updated_at ?? null) !== expected) reject("persona_changed");
      if (row && row.content === content) return briefingOf(key, row);
      upsertIdentity(
        db,
        {
          id: newId(),
          layer: PERSONA_BRIEFING_LAYER,
          key,
          content,
          version: row?.version ?? "1.0.0",
          metadata: row?.metadata ?? null,
        },
        stampAfter(row?.updated_at ?? null),
      );
      return briefingOf(key, briefingRow(db, key));
    });
  } finally {
    db.close();
  }
}

/**
 * `value` as a desk's folder: an absolute path to an existing folder, not a link,
 * answered as its real path, else `invalid_desk_path`.
 */
function deskFolder(value: unknown): string {
  if (typeof value !== "string" || value.length === 0 || !isAbsolute(value)) {
    reject("invalid_desk_path");
  }
  try {
    // `lstat` reports a link as a link, never as a folder.
    if (!lstatSync(value).isDirectory()) reject("invalid_desk_path");
    return realpathSync(value);
  } catch (error) {
    if (error instanceof PersonaCallRejectedError) throw error;
    return reject("invalid_desk_path");
  }
}

/** Whether `path` is `home` or inside it. Both are real paths. */
function within(path: string, home: string): boolean {
  return path === home || path.startsWith(home.endsWith(sep) ? home : `${home}${sep}`);
}

/**
 * Record where a persona's desk is (CR239): an absolute path to an existing
 * folder, not the Mirror home nor inside it, and not another persona's desk in
 * this home. Refused `persona_changed` when the persona is no longer the one read
 * as `expectedUpdatedAt`. Answer the persona whole. The folder is not touched.
 */
export function setPersonaDesk(dbPath: string, request: SetPersonaDeskRequest): Persona {
  const key = text(request?.persona);
  if (Object.keys(request).some((field) => !DESK_KEYS.has(field))) reject("invalid_request");
  const expected = text(request.expectedUpdatedAt);
  const desk = deskFolder(request.deskPath);

  const report = inspectMigrationState(dbPath);
  if (report.state !== "current") throw new DatabaseNotCurrentError(report);
  // The home is the database's folder, as `createHome` places it.
  if (within(desk, realpathSync(dirname(dbPath)))) reject("desk_in_mirror_home");
  const db = openLiveWriteDatabase(dbPath);
  try {
    return withTransaction(db, () => {
      const row = personaRow(db, key);
      if (!row) reject("unknown_persona");
      if (row.updated_at !== expected) reject("persona_changed");
      const holders = (
        db
          .prepare(
            "SELECT key, content, version, updated_at, metadata FROM identity WHERE layer = 'persona' AND key <> ? ORDER BY key",
          )
          .all(key) as unknown as PersonaRow[]
      )
        .filter((other) => summaryOf(other).deskPath === desk)
        .map((other) => other.key);
      if (holders.length > 0) reject("desk_taken", holders);
      const meta = parseMetadata(row.metadata);
      if (meta === null) reject("metadata_unreadable");
      if (meta[DESK_PATH] === desk) return personaOf(row);
      meta[DESK_PATH] = desk;
      upsertIdentity(
        db,
        {
          id: key,
          layer: "persona",
          key,
          content: row.content,
          version: row.version,
          metadata: JSON.stringify(meta),
        },
        stampAfter(row.updated_at),
      );
      const written = personaRow(db, key);
      if (!written) reject("unknown_persona");
      return personaOf(written);
    });
  } finally {
    db.close();
  }
}
