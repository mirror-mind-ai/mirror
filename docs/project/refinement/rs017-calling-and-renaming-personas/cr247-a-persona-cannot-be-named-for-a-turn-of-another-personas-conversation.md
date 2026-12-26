[< RS017](index.md) · [Canonical status](../index.md#change-requests)

# CR247 · A persona cannot be named for a turn of another persona's Conversation

## Problem

`deliverMirrorContext` (`mirror/deliverContext.ts`) refuses `namedPersona` whenever
`personaId` is present (`invalid_request`), written for CR244 so that a held turn routes
nothing. And `runDelta` (`mirror/doorman.ts`) puts `heldPersona` before `namedPersona`, so
even a call let through would be answered by the held persona. In a persona's Conversation
the person cannot say `@other-persona` for one message.

## Expected Behavior

- `namedPersona` is accepted beside `personaId`, which must still be the persona the
  Conversation is held to (`persona_mismatch`); `namedPersona` must be a persona the home
  keeps (`unknown_persona`, refused before any write). A `namedPersona` equal to
  `personaId` is an ordinary held turn.
- On the turn the named persona answers and no routing call is made; its section is
  delivered when the Conversation does not hold it yet or holds an older text. The held
  persona's briefing and the panorama are not delivered on that turn.
- The Conversation stays held to `personaId`: `conversations.persona`, the held marker in its
  metadata and the learning pass (CR241) do not change.
- The routing ledger gets no row for the turn; the session's persona is the named one.
- The turn after, with `personaId` alone, is the held persona's again: the line names it,
  and its section, briefing and panorama are delivered only if the Conversation does not
  hold them or holds older text.
- A request without `namedPersona` is answered exactly as today.

## Impact

The app cannot honour the person's choice of who answers one message in a persona's
Conversation.

## Plan Or Decision

Captured 2026-12-26 at the Navigator's word, from the app's request C12 (CV-015, RS045 Turn
4). Delivery: `rs017-calling-and-renaming-personas`, cut from `main`.

Two points differ from the request, decided by the Navigator the same day. The turn after a
named one does not repeat the held persona's section, briefing or panorama when the
Conversation already holds them: the doorman's rule of not repeating text the transcript
holds (CR203, CR206, CR238, CR240) stands, and the line it delivers names who answers. And
the source `named` is recorded nowhere, as CR244 decided; what is checked is the absent
routing row and the session's persona.

### Acceptance

A named turn of a held Conversation (delta and full load): the named persona answers, no
routing call, neither the briefing nor the panorama; the turn after is the held persona's;
an unknown persona is `unknown_persona` with nothing written; a Conversation not held to
`personaId` is `persona_mismatch`; `namedPersona` equal to `personaId` is a held turn; the
learning pass files the turn's memories under the held persona; the ledger has no routing
row; a request without `namedPersona` is today's.

## Evidence

Read on 2026-12-26 against `main` at `d23919cc`: `mirror/deliverContext.ts`,
`mirror/doorman.ts` (`runFull`, `runDelta`), `mirror/orchestration.ts` (`holding`,
`bindConversationContext`), `mirror/defaultResolution.ts`, `conversation/hostCalls.ts`,
`conversation/learnFromConversations.ts`.

## Outcome

Implemented on `rs017-calling-and-renaming-personas`. Closed: merged into `main`, not released.

- **The call.** `deliverMirrorContext` accepts `namedPersona` beside `personaId`: a
  non-string or empty value is still `invalid_request`; one equal to `personaId` is read
  as no name, so the turn is an ordinary held turn; `persona_mismatch` and
  `unknown_persona` are checked on the read-only handle, in that order, before anything is
  written.
- **The doorman.** `runDelta` puts a named persona (other than the held one) before the
  held one, with source `named` and no routing call. Briefing and panorama stay tied to
  `persona === heldPersona`, so a named turn carries neither; a full load already did the
  same through `resolveMirrorDefaults`.
- **Not repeated.** The turn after a named one carries the held persona's section,
  briefing and panorama only if the Conversation does not hold them or holds older text.
- **Held.** `conversations.persona`, the held marker and the learning pass are untouched;
  a test learns a Conversation that had a named turn and files the memory under the held
  persona.
- **Tests.** `ts/test/mirror/namedPersonaInHeldConversation.test.ts` (9) and one case in
  `learnHeldPersona.test.ts`. `namedPersonaDeliverContext.test.ts` no longer expects
  `invalid_request` for `namedPersona` beside `personaId`: that refusal was CR244's and
  this CR lifts it on purpose. Checked by mutation: restoring the held-first order in
  `runDelta` fails a test.
- **Gates.** Clean environment, Node 24.6.0: typecheck clean, lint one existing warning,
  `npm test` 4,164 tests, 4,160 pass, 3 skipped, 1 fail: `ts/test/runtime/diagnose.test.ts:320`,
  the standing failure.
- Closed on the Navigator's word, 2026-12-26: merged into `main` with `--no-ff` as `26f81314`; the suites ran on the merged result (4,176 tests, 4,172 pass, 3 skipped, 1 fail: `diagnose.test.ts:320`, the standing failure). Not pushed, not released.
