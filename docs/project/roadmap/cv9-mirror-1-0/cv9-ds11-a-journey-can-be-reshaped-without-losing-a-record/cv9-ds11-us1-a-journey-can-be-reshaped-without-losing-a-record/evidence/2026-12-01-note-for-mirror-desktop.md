[< CV9.DS11.US1](../index.md)

# Note for Mirror Desktop: what CV9.DS11.US1 changed in the Journey calls, 2026-12-01

For the `mirror-desktop` Journey. Nothing here breaks Desktop 0.3: no exported name was
removed and none changed meaning, so `DESKTOP_API_VERSION` stays 1. Two calls answer
more than they did, and one does more than it did.

## `previewJourneyDeletion` answers three more things

| Field | Type | What it is |
|-------|------|------------|
| `records.descriptors` | number | The Journey's generated routing descriptor, deleted with it. |
| `bindings` | `{ extension, capability }[]` | The extension capabilities bound to the Journey, deleted with it. Ordered by extension, then capability. |
| `cleared` | `{ default_journey: boolean, operating_mode: boolean, session_modes: number }` | The live choices that name the Journey. Each is cleared and its row kept: the default persona stays, and each mode stays with no journey. |

One existing count changed: `records.runtime_sessions` no longer counts the default
journey's row. That row used to be deleted with the Journey's sessions, and the default
persona went with it. It is cleared now, and reported as `cleared.default_journey`.

The digest covers all of it. A preview taken with a core from before this story is
refused by a core from after it with `journey_changed`, which is the safe direction: ask
for the preview again.

**What Desktop 0.3 does with this.** It renders the counts it was built for. Until it
renders the new fields, a person confirms a deletion in Desktop whose preview omits the
bindings, the descriptor, and the cleared choices. The core cannot fix that. The CLI's
preview shows them (`mirror journey delete <slug>`), and its wording is in
`ts/src/frontDoor/render/journeyDeletion.ts` if Desktop wants the same words.

## `deleteJourney` takes an empty leaf's machinery with it

`deleteJourney` deleted the identity row and nothing else. It now also deletes the
leaf's routing descriptor, its extension bindings, and a scene orientation keyed
`journey:<id>`, and clears the operating mode's journey and an open session's mode when
they name the leaf. A Journey with a binding and no records is still an empty leaf, so
without this a Journey created again under the slug took the old binding's context
(CR202).

It refuses nothing new. `journey_not_empty` and its `populated` names are unchanged, and
a leaf that is the default journey is still refused with `runtime_sessions`, as before.
`deleteJourney` has no preview, so a binding goes without being shown first.

## What Desktop may want to do

- Render `bindings`, `records.descriptors`, and `cleared` in the deletion preview.
- Decide whether deleting an empty leaf that has a binding should go through the preview
  path instead, so the person sees the binding before it goes.
- Nothing is needed for `addJourney` or `moveJourney`: the CLI calls them as Desktop does.
