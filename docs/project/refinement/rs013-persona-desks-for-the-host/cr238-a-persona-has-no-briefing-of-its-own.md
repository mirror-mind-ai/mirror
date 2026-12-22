[< RS013](index.md) · [Canonical status](../index.md#change-requests)

# CR238 · A persona has no briefing of its own

## Problem

A Journey has a briefing the Core keeps and delivers; a persona has only its prompt. A
host that gives a persona's Conversation a desk has nowhere to keep how that desk works.
`identity set` accepts any layer and guards only `journey` and `persona` keys
(`identity/identityKey.ts`). `loadMirrorContext` adds `persona/<id>` and `journey/<id>`
(`mirror/context.ts`); the delta tracks persona prompts under `doorman_personas`
(`mirror/doorman.ts`). Some older personas hold a metadata `briefing` nothing reads.

## Expected Behavior

- An identity layer `persona_briefing`, keyed by the persona's id.
- `readPersonaBriefing(dbPath, { persona })` answers `{ persona, content, updatedAt }`:
  empty content and a null `updatedAt` when there is none; `unknown_persona` when no
  persona has the id.
- `writePersonaBriefing(dbPath, { persona, content, expectedUpdatedAt })` writes it
  whole and answers the same shape. Refused, writing nothing: `unknown_persona`; empty or
  blank content; and a read that is no longer current (`expectedUpdatedAt` null means
  "none yet").
- `mirror identity set persona_briefing <id>` refuses an id no persona has, and nothing
  is written.
- On a turn that holds the persona (CR237), the context carries
  `persona_briefing/<id>` right after `persona/<id>` on a full load, and again on a
  delta only when new or revised, by fingerprint as the persona's prompt is. Never on a
  Journey turn, never for a persona the doorman routes, never on a turn with no subject.
- `deletePersona` deletes the row and `previewPersonaDeletion` counts it.
- The legacy metadata `briefing` is neither read nor migrated.

## Impact

The app has no place for a desk's rules that every turn at that desk would read.

## Plan Or Decision

Captured 2026-12-21 at the Navigator's word (CV-015.DS-002, TS-1, C5). Driver:
@alissonvale. Delivery: `rs013-persona-desks`. Refusals are `PersonaCallRejectedError`s,
as every persona call's are, so the host's existing mapping reads them. The write goes
through `openLiveWriteDatabase` (CR233); its driver is told.

### Acceptance

- The request's cases: no briefing read empty; two writes kept, a stale third refused;
  an unknown id refused by both calls and by `identity set`.
- A held turn carries the briefing after the persona on a full load, and on a delta only
  after a revision; a Journey turn, a turn with no subject and a routed persona carry none.
- The deletion preview counts it and the deletion removes it.
- Every existing persona, Conversation, doorman and deletion suite passes unchanged.

## Evidence

Read on 2026-12-21 against `main` (`074072bb`): `persona/personaCalls.ts`,
`persona/personaDeletion.ts`, `identity/identityKey.ts`, `identity/identityStore.ts`,
`frontDoor/cli.ts` (`refusedNewIdentityKey`), `mirror/context.ts`, `mirror/doorman.ts`,
`mirror/orchestration.ts`, `journey/journeyDeletion.ts` (the `journey_path` layer, the
precedent for a layer keyed by its owner's id).

## Outcome

Implemented on `rs013-persona-desks` (`dbe3501d`). Awaiting the Navigator's close.

- **The calls.** `readPersonaBriefing(dbPath, { persona })` and
  `writePersonaBriefing(dbPath, { persona, content, expectedUpdatedAt })`, both
  answering `{ persona, content, updatedAt }`. Refusals are `PersonaCallRejectedError`s:
  `unknown_persona`, `invalid_briefing` (empty or blank content), `persona_changed`
  (a stale read), `invalid_request` (a malformed request). A write equal to the kept
  text writes nothing. Its stamp is always after the last one, so two writes in one
  millisecond cannot make a stale read look current.
- **The store and the terminal.** `upsertIdentity` refuses a new `persona_briefing`
  row whose key no persona holds (`InvalidIdentityKeyError`), whatever route wrote it;
  `identity set` and `identity edit` ask first, before the write seam, and answer
  `Error: no persona_briefing was created: '<id>' names no persona. ...`.
- **The turn.** `persona_briefing/<id>` follows `persona/<id>` on a held full load;
  a delta carries it when new, or with the header
  `persona_briefing/<id> (revised: replaces the earlier persona_briefing/<id> in this
  conversation)` when revised, tracked under the session metadata
  `doorman_persona_briefings`, cleared by a compaction. A Journey turn, a turn with
  no subject and a routed persona carry none.
- **The deletion.** `previewPersonaDeletion` answers `deleted.persona_briefings`; the
  deletion removes the row.
- **Tests.** `ts/test/persona/personaBriefing.test.ts` (10) and
  `ts/test/mirror/personaBriefingContext.test.ts` (6). Three existing exact-shape
  assertions gain the new names: the desktop export list and two deletion previews.
  Checked by mutation: giving the briefing to the routed persona fails the two tests
  that forbid it.
- **Gates.** In a clean environment (`env -i`, throwaway `HOME`), Node 24.6.0 (the `node` on the clean `PATH`):
  `npm run typecheck` clean, `npm run lint` one existing warning
  (`ts/test/scripts/testTempHomes.test.ts`), `git diff --check` clean, `npm test`
  4,115 tests, 4,111 pass, 3 skipped, 1 fail: `ts/test/runtime/diagnose.test.ts:320`,
  the standing failure recorded in CR234, still the only one.
- **The notice to the CR233 driver.** The write goes through `openLiveWriteDatabase`,
  which CR233 reshaped. The notice about CR236 is still unsent and now covers this CR
  too; it stays with the Navigator.
- Not merged, not pushed, not released: the branch merges with `--no-ff` when the
  Navigator closes it, and goes out in the one release after C10.
