[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR260 · A deletion's receipt counts messages its preview did not, and neither says why

## Problem

A conversation may go on between a deletion's preview and its confirmation, and it goes with what was said
in it since ([CR253](cr253-a-journeys-deletion-is-confirmed-by-counts.md#decisions-taken-at-approval)). So when a journey is deleted from its own
session, the receipt counts at least two messages more than the preview: the reply that showed it, and the
person's yes. `REFERENCE.md` says so. Neither output does.

The person has just confirmed an exact list, for something only the snapshot can undo, and reads another
number.

## Expected Behavior

- The preview says that a conversation still going on goes too, with what is said in it until the deletion.
- Whoever compares the two outputs has no number left to explain.

## Impact

Low. Nothing goes that the person did not ask for. It is met whenever a journey is deleted from its own
session, and the agent has to guess.

## Plan Or Decision

Captured, unassigned, 2026-12-30, at the Navigator's direction, from his validation of CR253.

A sentence beside the counts may be enough. It would need no new field in the preview a host reads, and
nothing new under the digest.

Not planned.

## Evidence

- **The Navigator's validation of CR253,** 2026-12-30, in Pi with `claude-opus-5-6`. The preview counted 5
  messages and the receipt 7. His agent told him: "The preview said 5 messages, not 7. The two extra are
  probably from our exchange after the preview, but I haven't checked."
- `ts/src/frontDoor/render/journeyDeletion.ts`: the preview and the receipt print one list, from the same
  function, and neither speaks of what was said in between.
- `REFERENCE.md`, Deleting a journey: "it goes with what was said in it since, which the receipt counts."

## Outcome

Open.
