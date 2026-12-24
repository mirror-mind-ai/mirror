[< RS015](index.md) · [Canonical status](../index.md#change-requests)

# CR242 · A host cannot delete a Conversation held to a persona

## Problem

`deleteConversation` (`conversation/hostCalls.ts`, CR234) takes `{ conversationId,
journeyId }`, calls `requireJourney` and refuses a Conversation whose `journey` differs. A
Conversation held to a persona (CR236) has no Journey, so a host cannot delete it at all.

## Expected Behavior

- `deleteConversation` accepts exactly one of `journeyId` and `personaId`, as
  `ensureConversation` does since CR236. Both or neither is `invalid_request`.
- With `personaId`, the Conversation must have no Journey and hold that persona
  (`metadata.held_persona`); anything else is `conversation_unavailable`, a Journey's
  Conversation and another persona's included.
- The rest is today's: the migration check, the verified backup, the records deleted in
  one transaction, the sessions closed, the backup removed if nothing was deleted.
- The receipt names the subject it was given: `personaId` instead of `journeyId`.
- A Journey's deletion answers as today.

## Impact

The app cannot delete a persona's specific conversation behind the Core's backup.

## Plan Or Decision

Captured 2026-12-22 at the Navigator's word (CV-015.DS-005, TS-1, C10a). Driver:
@alissonvale. Delivery: `rs015-specific-conversations`. A persona the home does not keep
is refused `unknown_persona`, as a missing Journey is `unknown_journey` and as
`ensureConversation` refuses it since CR236; the request requires the persona to exist and
names no reason for it.

### Acceptance

- The request's cases: a held Conversation deleted by its persona behind a verified
  backup, its sessions closed, the receipt naming `personaId`; the same Conversation
  refused `conversation_unavailable` for another persona and for a `journeyId`, with
  nothing deleted or backed up; a Journey's Conversation refused for a `personaId` and
  deleted as today for its `journeyId`; both or neither subject `invalid_request`.
- Every existing deletion test passes unchanged.

## Evidence

Read on 2026-12-22 against `main` (`61d44307`): `conversation/hostCalls.ts`
(`deleteConversation`, `ensureSubject`, `requirePersona`), `conversation/personaSubject.ts`,
and the app's `mirror_host_bridge.rs` on its DS-005 branch, which reads
`conversation_unavailable` as "already gone" and any reason it does not know as a refusal.

## Outcome

Implemented on `rs015-specific-conversations`. Closed: merged into `main`, not released.

- **The call.** `deleteConversation(dbPath, { conversationId, journeyId | personaId })`
  reads its subject with `ensureSubject`, CR236's reader, so both, neither, an empty or a
  non-string subject is `invalid_request`. With `personaId` it refuses `unknown_persona`
  for a persona the home does not keep, then `conversation_unavailable` unless the
  Conversation has no Journey and `heldPersona` of its metadata is that persona. The
  backup, the one transaction, the closed sessions and the removed backup on failure are
  CR234's, unchanged.
- **The receipt.** `{ conversationId, personaId, backup }` for a persona;
  `{ conversationId, journeyId, backup }` for a Journey, keys in today's order. Its type
  has both subjects optional, as `EnsureConversationReceipt`.
- **Tests.** `ts/test/conversation/personaConversationDeletion.test.ts` (5): the held
  deletion with its verified backup and closed session; another persona and a Journey
  refused with nothing changed and no backup; a Journey's Conversation refused for a
  persona and deleted as before; an older Conversation with no subject and a hand-made
  Journey Conversation whose metadata names a persona refused; the malformed requests and
  the unknown persona. Checked by mutation: dropping the no-Journey guard, the persona
  check or the persona's existence, and a receipt naming the wrong key each fail a test.
  Every CR234 test in `hostCalls.test.ts` passes unchanged.
- **Gates.** In a clean environment (`env -i`, throwaway `HOME`), Node 24.6.0 (the `node`
  on the clean `PATH`): `npm run typecheck` clean, `npm run lint` one existing warning
  (`ts/test/scripts/testTempHomes.test.ts`), `git diff --check` clean, `npm test` 4,141
  tests, 4,137 pass, 3 skipped, 1 fail: `ts/test/runtime/diagnose.test.ts:320`, the
  standing failure recorded in CR234, still the only one.
- Closed on the Navigator's word, 2026-12-24: merged into `main` with `--no-ff` as `5578b332`; the suites ran on the merged result (4,150 tests, 4,146 pass, 3 skipped, 1 fail: `diagnose.test.ts:320`, the standing failure). Not pushed, not released.
