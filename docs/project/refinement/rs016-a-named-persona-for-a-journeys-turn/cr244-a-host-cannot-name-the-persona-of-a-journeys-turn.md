[< RS016](index.md) · [Canonical status](../index.md#change-requests)

# CR244 · A host cannot name the persona of a Journey's turn

## Problem

`deliverMirrorContext` (`mirror/deliverContext.ts`) takes `sessionId`, `prompt`,
`journeyId` and `personaId`, and refuses `journeyId` with `personaId`. In a Journey's
Conversation the doorman's delta (`runDelta`, `mirror/doorman.ts`) has only the router
(`routeTurnPersona`, CR203) or the held persona (CR237); the full load honours a named
`persona` (`resolveMirrorDefaults`), which the host call never passes. A persona the person
chose for a turn has no way in.

## Expected Behavior

- `deliverMirrorContext` accepts an optional `namedPersona` beside `journeyId`, never
  beside `personaId`: together they are `invalid_request`, as is a `namedPersona` that is
  not a non-empty string.
- The persona must exist (`identity` layer `persona`); an unknown id is
  `unknown_persona`, refused before the database is opened for writing.
- On a delta, the turn's persona is the named one and no routing call is made; its section
  is delivered when the Conversation does not hold it yet or holds an older text, as today.
- On a full load it is passed as `persona`, so `resolveMirrorDefaults` takes it and routes
  nothing.
- The Journey layer, the sticky defaults and the session's record of the turn's persona
  work as for a routed turn. The persona briefing and the panorama are not delivered.
- The routing ledger gets no row for the turn; the turn's persona carries the source
  `named`.
- A request without `namedPersona` is answered exactly as today.

## Impact

The app cannot honour the person's choice of who answers in a Journey's Conversation.

## Plan Or Decision

Captured 2026-12-23 at the Navigator's word (CV-015.DS-007, TS-1, C11). Driver:
@alissonvale. Delivery: `rs016-named-persona`, cut from `rs015-specific-conversations`
at `34716907` because RS015 is not merged.

The Core records no source of a turn's persona anywhere today: `TurnPersona.source`
(`router`, `journey`, `held`) lives only inside the turn. It gains `named`; nothing new is
written. The request's "whatever the Core records" is that field and the absent routing
row.

A `namedPersona` without `journeyId` is accepted: `journeyId` is optional today, and the
delta reads the session's Journey either way.

### Acceptance

The request's seven scenarios: an ordinary turn (the delta line says `persona:
strategist`, its section delivered, no routing call, the Conversation's Journey); the first
turn (the folder carries the strategist and the Journey, no routing call); a section
already held (not delivered again); an unknown persona (`unknown_persona`, nothing
written); `namedPersona` with `personaId` (`invalid_request`); no `namedPersona` (the
answer and writes are today's, routing included); and the ledger (no `persona_routing` row
for a named turn).

## Evidence

Read on 2026-12-23 against `rs015-specific-conversations` (`34716907`):
`mirror/deliverContext.ts`, `mirror/doorman.ts` (`runFull`, `runDelta`),
`mirror/personaRouter.ts` (`TurnPersona`, `routeTurnPersona`, `personaRoutingLedger`),
`mirror/defaultResolution.ts` (`resolveMirrorDefaults`), `mirror/orchestration.ts`.

## Outcome

Implemented on `rs016-named-persona`. Closed: merged into `main`, not released.

- **The call.** `deliverMirrorContext` reads `namedPersona`: not a non-empty string, or
  beside `personaId`, is `invalid_request`; a persona the home does not keep is
  `unknown_persona`, checked on the read-only handle before the turn's decision, so a
  command turn that would deliver nothing is refused too and nothing is ever opened for
  writing. `MirrorContextRejection` gains `unknown_persona`.
- **The doorman.** `RunDoormanInput.namedPersona`: `runFull` passes it to
  `runMirrorLoad` as `persona`, which `resolveMirrorDefaults` takes before routing;
  `runDelta` takes it as the turn's persona with source `named` and calls no router. The
  section, the session's persona, the sticky defaults and the Journey follow the routed
  path unchanged; the briefing and the panorama still need `heldPersona`.
- **The source.** `TurnPersona.source` gains `named`. The Core writes no source to the
  database, today or now; a named turn's trace is the absent `persona_routing` row.
- **Tests.** `ts/test/mirror/namedPersonaDeliverContext.test.ts` (7), one per scenario of
  the request, plus the sticky defaults on the full load and the session's persona on the
  delta. Checked by mutation: dropping the existence check, accepting `namedPersona` beside
  `personaId`, not passing it to the doorman, a full load or a delta that ignores it, each
  fails a test. Every existing doorman and delivery test passes unchanged.
- **Gates.** In a clean environment (`env -i`, throwaway `HOME`), Node 24.6.0 (the `node`
  on the clean `PATH`): `npm run typecheck` clean, `npm run lint` one existing warning
  (`ts/test/scripts/testTempHomes.test.ts`), `git diff --check` clean, `npm test` 4,150
  tests, 4,146 pass, 3 skipped, 1 fail: `ts/test/runtime/diagnose.test.ts:320`, the
  standing failure recorded in CR234, still the only one.
- Closed on the Navigator's word, 2026-12-24: merged into `main` with `--no-ff` as `2523f71c`; the suites ran on the merged result (4,150 tests, 4,146 pass, 3 skipped, 1 fail: `diagnose.test.ts:320`, the standing failure). Not pushed, not released.
