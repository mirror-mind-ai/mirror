[< RS012](index.md) · [Canonical status](../index.md#change-requests)

# CR237 · A host's turn cannot keep its persona, and a turn with no Journey still loads one

## Problem

`deliverMirrorContext` takes `journeyId?: string | null` and no persona. On a delta the
doorman routes the turn's persona by its subject (`routeTurnPersona`, CR203), so a
persona's Conversation may be answered by another persona. On a full turn a null
`journeyId` does not mean no Journey: `resolveMirrorDefaults` takes the Journey reception
names, falls back to the session's or the global sticky Journey (`journey ??=
stickyJourney`), and finally detects one by embedding; `runMirrorLoad` then writes the
global sticky defaults (`persistStickyDefaults`).

## Expected Behavior

- `deliverMirrorContext(dbPath, { sessionId, prompt, personaId })`. The persona must be
  the one the session's Conversation is held to (CR236), else refused `persona_mismatch`
  and nothing is written.
- Full turn: the persona is the held one; no Journey is resolved, from reception, the
  session, the sticky defaults or detection, and no Journey layer is in the context.
  Reception still runs and still decides identity and shadow; the Journey it names is
  ignored, and it cannot move the persona. The global sticky defaults are not written.
- Delta turn: no routing call is made and no routing row reaches the ledger; the persona
  is the held one.
- The answer names the persona, as today; `journey` is null.
- A turn with `journeyId`, or with neither, behaves exactly as today.

## Impact

A persona's Conversation can be signed by another persona, can carry a Journey's layer,
and moves the terminal's sticky defaults.

## Plan Or Decision

Captured 2026-12-21 at the Navigator's word (CV-015.DS-001, C3). Driver: @alissonvale.
Delivery: `rs012-persona-conversations`. Decided by the Navigator: a persona turn writes
no global defaults; reception runs, ignoring any Journey it names, and cannot move the
persona.

### Acceptance

- Held persona, ordinary turn: the answer names it, no routing call moves it, no Journey
  layer is in the context, and the sticky defaults row is unchanged.
- A mismatched persona is refused before anything is written.
- `deliverContext` and `doorman` suites pass unchanged for Journey turns.

## Evidence

Read on 2026-12-21 against `main` (`96496287`): `mirror/deliverContext.ts`,
`mirror/doorman.ts` (`runFull`, `runDelta`), `mirror/defaultResolution.ts:48-113`,
`mirror/orchestration.ts` (`runMirrorLoad`, `persistStickyDefaults`),
`mirror/personaRouter.ts` (`routeTurnPersona`).

## Outcome

Implemented on `rs012-persona-conversations` (`5fc756ac`), merged into `main` with
`--no-ff` (`18db7eb5`). Closed `done`. Not pushed and not released: it reaches users
with the next release.

- **The turn.** `deliverMirrorContext` accepts `personaId`, refuses `persona_mismatch`
  before anything is written, and on a full turn holds the persona, resolves no Journey
  from reception, the session, the sticky defaults or detection, and writes no global
  sticky defaults; reception still decides identity and shadow. A delta makes no routing
  call. A turn with `journeyId`, or with neither, behaves as before.
- **Tests.** `ts/test/mirror/personaDeliverContext.test.ts` (175 lines) covers the full
  turn's hold, the delta, the mismatch refusal and the both-subjects refusal.
- **Gates.** On the branch and again on the merged `main`, in a clean environment
  (`env -i`, throwaway `HOME`): `npm run typecheck` clean, `npm run lint` one existing
  warning, `git diff --check` clean, `npm test` 4,099 tests, 4,095 pass, 3 skipped, 1 fail
  (`ts/test/runtime/diagnose.test.ts:320`, the standing failure on Node 24.6.0 recorded
  in CR234).
