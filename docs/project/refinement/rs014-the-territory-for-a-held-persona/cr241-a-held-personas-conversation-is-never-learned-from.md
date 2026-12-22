[< RS014](index.md) · [Canonical status](../index.md#change-requests)

# CR241 · A held persona's Conversation is never learned from

## Problem

`learnFromConversations` (`conversation/learnFromConversations.ts`) selects only the
host's Conversations with a Journey (`c.journey IS NOT NULL`), so a Conversation held to a
persona (CR236) yields no memory at all. `EXTRACTION_PROMPT` (`extraction/prompts.ts`)
asks for `"journey": "slug or null"` with no list of Journeys, and the host's
`learnPiece` files whatever slug the model names.

## Expected Behavior

- `learnFromConversations` selects, beside today's, the host's Conversations with no
  Journey that are held to a persona (`metadata.held_persona`), with the same idle rule,
  watermark, pieces and failure count. A Conversation with neither is never selected.
- For a held piece only, the extraction prompt gains a section listing the Journeys in
  motion (CR240's rule), flat, one line each (`- <id>: <name>. <description cut at
  120>`), with the rule that the model names the id of the one a memory concerns only
  when it clearly concerns one, else null.
- A memory is filed under the named id only when it is in that list, else under no
  Journey; its persona is always the held persona; its Conversation is the held one.
  Tasks from the same piece follow the same rule.
- A Journey Conversation's piece and the terminal's `runConversationExtraction` do not
  change, the prompt's bytes included.

## Impact

What is said at a persona's desk never returns to the Journey it concerns.

## Plan Or Decision

Captured 2026-12-22 at the Navigator's word (CV-015.DS-003, TS-1, C9). Driver:
@alissonvale. Delivery: `rs014-the-territory`. Before the extraction is touched, a test
pins the bytes of a Journey Conversation's prompts as the host's pass sends them today.
In production no Conversation is held to a persona yet, so nothing old is learned when
this ships.

### Acceptance

- The request's cases: a held Conversation idle past the rule with four messages after
  its watermark is learned (and refused `no_key` without a key, because there is work);
  a Conversation with no Journey and no held persona is not selected; of three memories
  naming a Journey in motion, a completed one and none, the first is filed under its
  Journey and the others under none, each with the held persona and Conversation; a
  Journey Conversation's prompt is byte for byte today's.
- Every existing learning and extraction suite passes unchanged.

## Finding, recorded and not fixed

For a Journey Conversation, the host's `learnPiece` files a memory, and its tasks, under
any slug the model names, unchecked, where the terminal's extraction keeps only a slug a
Journey has (`journeyToFile`, `conversation/extraction.ts`). This CR checks the held
piece's slugs against the list and leaves the Journey piece as it is, at the Navigator's
word. Whether the Journey piece should be checked too is for a Change Request of its own;
its persona-side sibling is CR230 (a memory's persona taken from the model unchecked).

## Evidence

Read on 2026-12-22 against `main` (`9c852ddc`): `conversation/learnFromConversations.ts`,
`conversation/extraction.ts`, `extraction/conversation.ts`, `extraction/prompts.ts`,
`conversation/personaSubject.ts`.
