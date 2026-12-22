[< RS014](index.md) · [Canonical status](../index.md#change-requests)

# CR240 · A held persona sees none of the Journeys

## Problem

`loadMirrorContext` (`mirror/context.ts`) gives a held turn (CR237) the persona's prompt
and briefing (CR238) and no Journey layer; `runDelta` (`mirror/doorman.ts`) tracks
prompts and briefings by fingerprint under `doorman_personas` and
`doorman_persona_briefings`. A persona at its desk cannot tell what the person has in
motion, nor which Journey a subject belongs to.

## Expected Behavior

- On a held turn the context carries a section `panorama` right after
  `persona_briefing/<id>`, or after `persona/<id>` when there is no briefing: one opening
  line, then the Journeys in motion drawn as the Journey tree.
- In motion: a `**Status:**` of `active`, or no Status line at all. Every other status is
  left out.
- Each line: the name (as `buildJourneyTree` reads it), the id in backticks, the
  `**Stage:**` cut at 160 characters and the `## Description` cut at 120, each only when
  present. A child whose parent is not in motion is drawn as a root. The tree's order.
- A full load always carries it. A delta carries it only when its fingerprint differs
  from the one the session holds under a new metadata key `doorman_panorama`, headed as a
  revision that replaces the earlier one (CR206's form). `forgetDoormanDelivery` clears
  the key.
- Never on a Journey turn, for a persona the doorman routes, on a turn with no subject,
  or on a terminal turn. No call changes.

## Impact

A persona answers as if the person's life were only the desk's conversation.

## Plan Or Decision

Captured 2026-12-22 at the Navigator's word (CV-015.DS-003, TS-1, C7). Driver:
@alissonvale. Delivery: `rs014-the-territory`. The panorama's opening line is the app's
appendix words, settled in this CR's review.

### Acceptance

- The request's cases: a held full turn carries the active Journeys and the one with no
  Status line, as their tree, and not the paused or completed ones; a delta with no
  Journey changed carries none, and after a Stage changes carries it once, as a revision;
  a full turn after `forgetMirrorContext` carries it; a Journey turn, a turn with no
  subject and a routed persona carry none, full or delta.
- Every existing doorman and context suite passes unchanged.

## Evidence

Read on 2026-12-22 against `main` (`9c852ddc`): `mirror/context.ts`,
`mirror/doorman.ts`, `mirror/orchestration.ts`, `journey/journeyTree.ts`,
`mirror/reception.ts` (`sliceCodePoints`).
