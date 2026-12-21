/**
 * The persona a Conversation is held to (CR236), apart from the persona that
 * last answered it.
 *
 * A persona's Conversation has no Journey: `conversations.journey` is null and
 * the held persona lives in `metadata.held_persona`, beside `journey_authority`
 * (CR216). The `persona` column cannot carry the subject alone because
 * `bindConversationContext` rewrites it on every load to the persona that last
 * answered.
 */

/** The metadata key that names the persona a Conversation is held to. */
export const HELD_PERSONA_METADATA_KEY = "held_persona";

/** The held persona of a Conversation's metadata, or null when it has none. */
export function heldPersona(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (value === null || typeof value !== "object" || Array.isArray(value)) return null;
    const held = (value as Record<string, unknown>)[HELD_PERSONA_METADATA_KEY];
    return typeof held === "string" && held.length > 0 ? held : null;
  } catch {
    return null;
  }
}
