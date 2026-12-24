[< RS015](index.md) · [Canonical status](../index.md#change-requests)

# CR243 · A host cannot read which persona holds a Conversation

## Problem

`inspectConversation` (`conversation/hostReads.ts`) answers `conversationId`,
`journeyId`, `title`, `startedAt`, `endedAt` and `messageCount`. A host cannot confirm that
a Conversation it was given is held to the persona it expects, so the app refuses every
persona conversation with "Mirror does not hold this conversation to the persona", and no
specific conversation of a persona can be created.

## Expected Behavior

- `inspectConversation` answers `personaId` beside its fields: the held persona from the
  Conversation's metadata, or `null` for any Conversation that holds none, a Journey's
  included.
- Nothing else changes in its request or answer.

## Impact

The app can neither confirm a persona's specific conversation nor carry one into a Journey.

## Plan Or Decision

Captured 2026-12-22 at the Navigator's word (CV-015.DS-005, TS-1, C10b). Driver:
@alissonvale. Delivery: `rs015-specific-conversations`. Held means what CR236 made it and
CR242 and CR241 read: no Journey and a `held_persona` that names an id.

### Acceptance

- The request's case: a Conversation held to `strategist`, a Journey's Conversation and an
  older one with no subject answer `strategist`, `null` and `null`, every other field as
  today.

## Evidence

Read on 2026-12-22 against `main` (`61d44307`): `conversation/hostReads.ts`,
`conversation/personaSubject.ts`.

## Outcome

Implemented on `rs015-specific-conversations`. Closed: merged into `main`, not released.

- **The answer.** `inspectConversation` reads `metadata` beside its columns and answers
  `personaId`: `heldPersona(metadata)` when the Conversation has no Journey, else `null`.
  Unreadable metadata, or a `held_persona` that is empty or not a string, is `null`. The
  request, the refusals and every other field are as before.
- **Tests.** `ts/test/conversation/personaConversationInspection.test.ts` (2): a held
  Conversation, a Journey's and an older one with unreadable metadata answer
  `strategist`, `null` and `null`, every other field compared with the row as the call
  read it before; a hand-made Journey Conversation whose metadata names a persona answers
  `null`. The one exact-shape assertion in `hostReads.test.ts` gains `personaId: null`.
  Checked by mutation: dropping the no-Journey guard fails a test.
- **Gates.** In a clean environment (`env -i`, throwaway `HOME`), Node 24.6.0 (the `node`
  on the clean `PATH`): `npm run typecheck` clean, `npm run lint` one existing warning
  (`ts/test/scripts/testTempHomes.test.ts`), `git diff --check` clean, `npm test` 4,143
  tests, 4,139 pass, 3 skipped, 1 fail: `ts/test/runtime/diagnose.test.ts:320`, the
  standing failure recorded in CR234, still the only one.
- Closed on the Navigator's word, 2026-12-24: merged into `main` with `--no-ff` as `5578b332`; the suites ran on the merged result (4,150 tests, 4,146 pass, 3 skipped, 1 fail: `diagnose.test.ts:320`, the standing failure). Not pushed, not released.
