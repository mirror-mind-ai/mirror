// TS identity-table writes — the port of storage/identity.py upsert_identity and
// update_identity_metadata. These are the deterministic write primitives behind
// journey and identity management. `id` and `now` are injected so parity runs
// match the Python oracle (Python generates a random UUID id and a microsecond
// now).

import type { WritableDatabase } from "#db/database.ts";
import {
  assertNewIdentityKey,
  InvalidIdentityKeyError,
  ownerlessBriefingProblem,
  PERSONA_BRIEFING_LAYER,
} from "./identityKey.ts";

/** The writable columns of an identity row (version is TEXT, e.g. "1.0.0"). */
export interface IdentityRow {
  id: string;
  layer: string;
  key: string;
  content: string;
  version: string;
  metadata: string | null;
}

/**
 * INSERT the identity when (layer, key) is absent, else UPDATE it — mirroring
 * upsert_identity. On INSERT, created_at and updated_at are both the injected
 * now; on UPDATE only updated_at changes and the existing id and created_at are
 * preserved (the WHERE is on the unique (layer, key), so the injected id is
 * ignored for an update, exactly as Python reuses existing.id).
 *
 * This is the only INSERT into `identity`, so it is where a new journey slug or
 * persona id is held to its grammar (CR104): an INSERT whose key breaks it throws
 * `InvalidIdentityKeyError` and writes nothing. An UPDATE never checks, because a
 * key that already exists predates the grammar and must stay writable.
 *
 * A persona's briefing (CR238) is held here too: an INSERT into its layer whose
 * key no persona holds throws the same error, whichever route wrote it.
 */
export function upsertIdentity(db: WritableDatabase, identity: IdentityRow, nowIso: string): void {
  const existing = db
    .prepare("SELECT id FROM identity WHERE layer = ? AND key = ?")
    .get(identity.layer, identity.key);
  if (existing !== undefined) {
    db.prepare(
      "UPDATE identity SET content = ?, version = ?, updated_at = ?, metadata = ? " +
        "WHERE layer = ? AND key = ?",
    ).run(
      identity.content,
      identity.version,
      nowIso,
      identity.metadata,
      identity.layer,
      identity.key,
    );
  } else {
    assertNewIdentityKey(identity.layer, identity.key);
    if (
      identity.layer === PERSONA_BRIEFING_LAYER &&
      db.prepare("SELECT 1 FROM identity WHERE layer = 'persona' AND key = ?").get(identity.key) ===
        undefined
    ) {
      throw new InvalidIdentityKeyError(
        identity.layer,
        identity.key,
        ownerlessBriefingProblem(identity.key),
      );
    }
    db.prepare(
      "INSERT INTO identity (id, layer, key, content, version, created_at, updated_at, metadata) " +
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    ).run(
      identity.id,
      identity.layer,
      identity.key,
      identity.content,
      identity.version,
      nowIso,
      nowIso,
      identity.metadata,
    );
  }
}

/** UPDATE only metadata and updated_at — mirrors update_identity_metadata. */
export function updateIdentityMetadata(
  db: WritableDatabase,
  layer: string,
  key: string,
  metadata: string,
  nowIso: string,
): void {
  db.prepare("UPDATE identity SET metadata = ?, updated_at = ? WHERE layer = ? AND key = ?").run(
    metadata,
    nowIso,
    layer,
    key,
  );
}
