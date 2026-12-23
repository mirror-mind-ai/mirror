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
