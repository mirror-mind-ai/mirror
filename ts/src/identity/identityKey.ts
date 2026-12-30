// CR104 — the identity keys agents put into commands.
//
// A journey slug and a persona id are identity keys, and they do not stay in the
// database: `--journey <slug>` goes into every Builder command, and the id that
// `detect-persona` prints goes into `mirror load --persona <id>`. Agents write
// those commands. A key that holds shell syntax is therefore two steps from a
// command on the user's machine: a crafted key, then a command that carries it.
// Persona ids can arrive from a stranger, in a persona bundle made to be shared
// and seeded.
//
// So a NEW key in these layers must be a kebab-case slug (`isKebabSlug`), checked
// where every creation passes: `upsertIdentity`'s INSERT branch. `identity set`
// and `identity edit` ask the same question earlier, before the write seam takes
// its snapshot and before an editor opens. A key that already exists predates
// the rule and stays writable; `runtime diagnose` reports it instead
// (`identityKeyBreaksGrammar`).
//
// Nothing here normalizes a key. A key stored differently from how it was typed
// would miss the next command that uses the typed one, so the answer is a refusal
// that names a key that would work.

import { pyRepr } from "#util/pythonText.ts";
import { isKebabSlug, kebabSlug } from "#util/slug.ts";

/** What each guarded layer calls its key, in the refusal. */
const KEY_NAMES: ReadonlyMap<string, string> = new Map([
  ["journey", "journey slug"],
  ["persona", "persona id"],
]);

/** The layers whose keys agents put into commands, and so must be kebab-case slugs. */
export const SLUG_KEYED_LAYERS: readonly string[] = [...KEY_NAMES.keys()];

/** Whether `key` breaks the grammar its layer requires. Always false for other layers. */
export function identityKeyBreaksGrammar(layer: string, key: string): boolean {
  return KEY_NAMES.has(layer) && !isKebabSlug(key);
}

/**
 * Why a NEW row in `layer` cannot take `key`, or null when it can. The sentence
 * leads with the consequence, because the reader is often an agent deciding its
 * next move, then gives the rule and a key that would work. The key is printed
 * escaped, so a newline or a terminal escape inside it cannot forge output.
 */
export function newIdentityKeyProblem(layer: string, key: string): string | null {
  const keyName = KEY_NAMES.get(layer);
  if (keyName === undefined) return null;
  return keyProblem(layer, keyName, key);
}

/**
 * Why `init` cannot take `user`, or null when it can (CR141). A user name is
 * a key of the same kind: it becomes `~/.mirror-minds/<user>` and the value of
 * `MIRROR_USER` in every wiring command `init` prints. `init ../escaped` once
 * created `~/escaped`, outside the directory the product owns.
 */
export function newUserNameProblem(user: string): string | null {
  return keyProblem("user home", "user name", user);
}

/** The one sentence every key refusal is, or null when `key` is a kebab-case slug. */
function keyProblem(created: string, keyName: string, key: string): string | null {
  if (isKebabSlug(key)) return null;
  const suggestion = kebabSlug(key);
  const example = suggestion ? `, for example ${pyRepr(suggestion)}` : "";
  return (
    `no ${created} was created: ${pyRepr(key)} is not a ${keyName}. ` +
    `Use lowercase letters, digits, and single hyphens, up to 80 characters${example}.`
  );
}

/**
 * Thrown when a new identity row's key breaks its layer's grammar. Nothing was written.
 * A route that did not ask first lets it through, and the front door answers it as
 * one `Error:` line (`#frontDoor/namedRefusal.ts`).
 */
export class InvalidIdentityKeyError extends Error {
  readonly layer: string;
  readonly key: string;

  constructor(layer: string, key: string, problem: string) {
    super(problem);
    this.name = "InvalidIdentityKeyError";
    this.layer = layer;
    this.key = key;
  }
}

/** CR238: a persona's briefing is the row of this layer keyed by the persona's id. */
export const PERSONA_BRIEFING_LAYER = "persona_briefing";

/** Where a journey stands is the row of this layer keyed by the journey's slug: what `journey update` writes. */
export const JOURNEY_PATH_LAYER = "journey_path";

/**
 * The layers whose row belongs to another row under the same key: a persona's
 * briefing (CR238) and a journey's path (CR254). A new one needs its owner.
 * Without it the row is shown by nothing and waits for whoever takes the key
 * next, and a rename back to that key is refused because of it.
 */
const OWNERS: ReadonlyMap<string, { layer: string; rule: string }> = new Map([
  [
    PERSONA_BRIEFING_LAYER,
    {
      layer: "persona",
      rule: "A briefing belongs to a persona; use the id of one this home keeps.",
    },
  ],
  [
    JOURNEY_PATH_LAYER,
    {
      layer: "journey",
      rule: "A journey path belongs to a journey; use the slug of one this home has.",
    },
  ],
]);

/** The layer whose row a row of `layer` belongs to, or null when it stands on its own. */
export function ownerLayerOf(layer: string): string | null {
  return OWNERS.get(layer)?.layer ?? null;
}

/** Why a new row in `layer` cannot take `key`: its owner is not there. The key is printed escaped. */
export function ownerlessProblem(layer: string, key: string): string {
  const owner = OWNERS.get(layer);
  return `no ${layer} was created: ${pyRepr(key)} names no ${owner?.layer}. ${owner?.rule}`;
}

/** Throw `InvalidIdentityKeyError` when a new row in `layer` cannot take `key`. */
export function assertNewIdentityKey(layer: string, key: string): void {
  const problem = newIdentityKeyProblem(layer, key);
  if (problem !== null) throw new InvalidIdentityKeyError(layer, key, problem);
}
