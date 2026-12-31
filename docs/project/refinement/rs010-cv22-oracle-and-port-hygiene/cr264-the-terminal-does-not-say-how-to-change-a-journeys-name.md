[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR264 · Nothing says how to change a journey's name or description from the terminal, and `journey update`, which sounds like it, writes its path

## Problem

A rename changes a journey's slug. Its output then says `Its name is still 'Billing'. Mirror Desktop changes a
journey's name.`, and `REFERENCE.md` says the same. Who works in the terminal is left there.

The terminal has a way. A journey with no display name of its own is named by the heading of its document, and
`mirror identity set journey <slug>` writes that document, the description included. No output, no page and no
skill says so for this.

`mirror journey update <slug>` looks like the command for it, and is not: it writes the journey's *path*, the
notes on where the work stands. It does that also for a journey that has no path yet. A path written by mistake
cannot be taken back, because no command removes one: `journey update` refuses an empty text.

## Expected Behavior

- After a rename, who is in the terminal is told how to change the name and the description there.
- `journey update` cannot be taken for the command that does it.
- A path that should not be there can be removed.

## Impact

Low. No record is lost. The journey keeps the wrong name, or shows the same text twice.

## Plan Or Decision

Captured on 2026-12-31, in the debt review of
[CV9.DS11](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/index.md),
from its validation. Not selected.

## Evidence

- **The Navigator's reorganization of his home,** 2026-12-31, on v0.45.1. After a rename, the agent that drove it
  had to give the journey another description. It ran `journey update <slug> --file`, which answered
  `Journey path '<slug>' updated.` and created a path where there was none. `identity set journey <slug> --file`
  was the right command, and the journey took its name from the new heading.
- **The path had to be deleted from the database directly,** one row, after a verified backup and at the
  Navigator's word.
- `ts/src/frontDoor/cli.ts`, `runJourneyUpdateWrite`: it writes the `journey_path` layer, and answers
  `Error: content is empty.` to an empty text.

## Outcome

Pending.
