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

## Outcome

Implemented on `rs014-the-territory`. Closed: merged into `main`, not released.

- **The rule.** `journey/journeyPanorama.ts` reads the Journeys with `buildJourneyTree`
  and keeps those in motion: no Status line, or a Status whose first word is `active`
  (as `listActiveMirrorJourneys` reads it). A Journey out of motion is skipped and its
  children in motion are drawn as roots, where it would have been. The Stage is cut at
  160 code points and the Description at 120, as reception cuts its lines.
- **The section.** `=== panorama ===`, the app's opening line, a blank line, then one
  line per Journey, two spaces of indent per depth: `- <name> (`<id>`): <stage>.
  <description>`, the period added only when the Stage ends no sentence, each part only
  when present. No Journey in motion: no section.
- **Where.** `loadMirrorContext` takes `panorama: true` only beside `personaBriefing`, on
  a held turn while the held persona answers, and places it after the briefing or the
  persona's section. `runFull` records its fingerprint under the session metadata
  `doorman_panorama`; `runDelta` delivers it when the session holds none, headed
  `=== panorama (revised: replaces the earlier panorama in this conversation) ===` when
  the fingerprint changed, and nothing otherwise. `forgetDoormanDelivery` removes the key.
- **Tests.** `ts/test/mirror/personaPanorama.test.ts` (7): the tree with an active
  child, an active child under a paused parent, a completed Journey, one with no Status
  line, one with neither Stage nor Description and a cut Stage and Description; the
  delta's rhythm (a change out of motion delivers nothing); compaction; a Journey turn,
  a turn with no subject and a terminal turn. Checked by mutation: leaving out a
  Journey with no Status line, giving the panorama to any persona on a full load or on
  a delta, and delivering it on every delta each fail their tests.
- **Gates.** In a clean environment (`env -i`, throwaway `HOME`), Node 24.6.0 (the `node` on the clean `PATH`):
  `npm run typecheck` clean, `npm run lint` one existing warning
  (`ts/test/scripts/testTempHomes.test.ts`), `git diff --check` clean, `npm test` 4,130
  tests, 4,126 pass, 3 skipped, 1 fail: `ts/test/runtime/diagnose.test.ts:320`, the
  standing failure recorded in CR234, still the only one.
- Merged into `main` with `--no-ff` as `61d44307`, on the Navigator's word. Not pushed, not released.
