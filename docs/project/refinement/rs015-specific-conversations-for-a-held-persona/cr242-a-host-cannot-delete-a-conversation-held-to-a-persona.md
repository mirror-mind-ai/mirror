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
