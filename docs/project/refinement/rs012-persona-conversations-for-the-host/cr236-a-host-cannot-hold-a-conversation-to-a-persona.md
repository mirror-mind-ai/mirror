[< RS012](index.md) · [Canonical status](../index.md#change-requests)

# CR236 · A host cannot hold a Conversation to a persona

## Problem

`ensureConversation` calls `requireJourney` and refuses `unknown_journey`; the append
contract (`conversations append` and the host's `appendConversationMessages`, one parser,
`parseAppendRequest`) requires `journeyId`. A host has no way to record a Conversation
whose subject is a persona.

`conversations.persona` cannot carry the subject on its own: it holds the persona that
last answered, and `bindConversationContext` (`mirror/orchestration.ts`) rewrites it on
every load. And three paths would move such a Conversation under a Journey:
`ensureConversation` with a Journey on a session whose live Conversation is the persona's
(it updates the Journey), `rebindConversationJourney` (it checks nothing about the
Conversation it moves), and a terminal load is already kept off it by CR216's mark.

## Expected Behavior

- `ensureConversation(dbPath, { sessionId, personaId, title, interface })`, exactly one of
  `journeyId` and `personaId`. With `personaId`: refused `unknown_persona` when no persona
  has it, and nothing is written; otherwise a Conversation with `journey` null, `persona`
  set, and metadata `journey_authority` (CR216) and `held_persona`. Receipt
  `{ conversationId, personaId }`. A second call for the session returns the same one.
- A session whose live Conversation holds the other subject is refused
  `subject_mismatch`, in both directions, and nothing changes.
- Append contract `schemaVersion 1.1.0`: the envelope names `personaId` in place of
  `journeyId`. Accepted only for a Conversation held to that persona; another persona is
  refused `persona_mismatch`, a Journey's Conversation too. The receipt carries
  `personaId`. `1.0.0` is unchanged byte for byte, and a `1.0.0` request on a persona's
  Conversation stays `journey_mismatch`.
- `rebindConversationJourney`, `renameConversation` and `deleteConversation` refuse a
  Conversation held to a persona with `conversation_unavailable`, and change nothing.

## Impact

The app files persona Conversations under a fixture Journey, which the person can see and
which the Core treats as any other Journey.

## Plan Or Decision

Captured 2026-12-21 at the Navigator's word (CV-015.DS-001, C1 and C2). Driver:
@alissonvale. Delivery: `rs012-persona-conversations`. Decided by the Navigator: a
`personaId` beside `journeyId`, not one subject field; the append contract versioned
`1.1.0`, `1.0.0` untouched; the CLI and the host method follow the same version because
they share the parser. `DESKTOP_API_VERSION` stays 1: names are added, none changes
meaning. Touches `ensureConversation` and `rebindConversationJourney`, so the CR233
driver is told before the code changes.

### Acceptance

- The four cases of the request: provision, idempotence, unknown persona, append with the
  same persona accepted and with another persona or any Journey refused.
- Subject mismatch in both directions; the rebind refusal.
- Every existing Conversation suite passes unchanged.

## Evidence

Read on 2026-12-21 against `main` (`96496287`): `conversation/hostCalls.ts`,
`conversation/append.ts`, `frontDoor/cli.ts:584`, `mirror/orchestration.ts`
(`bindConversationContext`), `db/schema.ts` (both columns nullable).
`conversation/learnFromConversations.ts` reads only `c.journey IS NOT NULL`: a persona's
Conversation is not learned while open, and does not fail; the close tail's extraction
already takes a null Journey.

## Outcome

Implemented on `rs012-persona-conversations` (`a1714910`), merged into `main` with
`--no-ff` (`18db7eb5`). Closed `done`. Not pushed and not released: it reaches users
with the next release.

- **The calls.** `ensureConversation` accepts exactly one of `journeyId` and `personaId`,
  refuses `unknown_persona` and `subject_mismatch`, and writes a Conversation with
  `journey` NULL, `persona` set, and metadata `journey_authority` and `held_persona`.
  The append parser (`parseAppendRequest`, shared by the host and the terminal) takes
  `1.1.0` with `personaId`, refusing `persona_mismatch`; `1.0.0` is untouched and a
  `1.0.0` envelope on a persona's Conversation stays `journey_mismatch`. The receipt
  names `personaId`. `rebindConversationJourney`, `renameConversation` and
  `deleteConversation` refuse a persona's Conversation with `conversation_unavailable`.
  `DESKTOP_API_VERSION` stays 1.
- **Tests.** `ts/test/conversation/personaConversation.test.ts` (244 lines) covers the
  request's four cases, idempotence, subject mismatch in both directions, the rebind
  refusal and the version boundary.
- **Gates.** On the branch and again on the merged `main`, in a clean environment
  (`env -i`, throwaway `HOME`): `npm run typecheck` clean, `npm run lint` one existing
  warning, `git diff --check` clean, `npm test` 4,099 tests, 4,095 pass, 3 skipped, 1 fail
  (`ts/test/runtime/diagnose.test.ts:320`, the standing failure on Node 24.6.0 recorded
  in CR234).
- **The notice to the CR233 driver.** It was not sent before the merge (the mail tool
  failed); it stays with the Navigator by another channel.
