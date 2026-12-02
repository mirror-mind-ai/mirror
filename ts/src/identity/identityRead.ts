// Identity read primitives — the port of Store.get_all_identity,
// get_identity_by_layer, and get_identity (read side only; the write side
// lives in identityStore.ts / setIdentity.ts).

import type { Database } from "#db/database.ts";
import { optionalString, requireString } from "#db/rowDecode.ts";

/** The projection `identity list` needs: layer, key, and content for the preview. */
export interface IdentityListRow {
  layer: string;
  key: string;
  content: string;
}

function toListRow(row: Record<string, unknown>): IdentityListRow {
  return {
    layer: requireString(row, "layer"),
    key: requireString(row, "key"),
    content: requireString(row, "content"),
  };
}

/** Port of `get_all_identity`: every identity row, ordered by (layer, key). */
export function listAllIdentity(db: Database): IdentityListRow[] {
  return db
    .prepare("SELECT layer, key, content FROM identity ORDER BY layer, key")
    .all()
    .map(toListRow);
}

/** Port of `get_identity_by_layer`: rows for one layer, ordered by key. */
export function listIdentityByLayer(db: Database, layer: string): IdentityListRow[] {
  return db
    .prepare("SELECT layer, key, content FROM identity WHERE layer = ? ORDER BY key")
    .all(layer)
    .map(toListRow);
}

/** Port of `get_identity` (content only): null when the (layer, key) row is absent. */
export function getIdentityContent(db: Database, layer: string, key: string): string | null {
  const row = db
    .prepare("SELECT content FROM identity WHERE layer = ? AND key = ?")
    .get(layer, key);
  if (row === undefined) return null;
  return requireString(row, "content");
}

/** Raw metadata column for one (layer, key): null when the row or its metadata is absent. */
export function getIdentityMetadata(db: Database, layer: string, key: string): string | null {
  const row = db
    .prepare("SELECT metadata FROM identity WHERE layer = ? AND key = ?")
    .get(layer, key);
  if (row === undefined) return null;
  return optionalString(row, "metadata");
}

/**
 * Whether an identity row exists for (layer, key) — an existence check
 * independent of content truthiness. Needed because Python's `existing and not
 * force` checks object truthiness (an `Identity` row is always truthy, even
 * with empty content); reusing `getIdentityContent(...)` for this would
 * misread an existing-but-empty-content row as absent.
 */
export function identityRowExists(db: Database, layer: string, key: string): boolean {
  return (
    db.prepare("SELECT 1 FROM identity WHERE layer = ? AND key = ? LIMIT 1").get(layer, key) !==
    undefined
  );
}

/**
 * Whether a journey has this slug: its own `journey` row, by exact key. A
 * `journey_path` row alone is no journey, and `Mirror` is not `mirror`.
 *
 * A writer files a record under a journey only when this answers true
 * (CV9.DS11.US2). After a rename the old slug names no journey, and a command, a
 * host, or a model that still names it would detach the record from the renamed
 * journey.
 */
export function journeyExists(db: Database, slug: string): boolean {
  return identityRowExists(db, "journey", slug);
}
