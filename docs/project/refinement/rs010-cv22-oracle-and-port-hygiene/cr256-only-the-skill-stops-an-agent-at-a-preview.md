[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR256 · Only the `mm-journey` skill stops an agent at a deletion's preview: the preview itself tells it to go on

## Problem

A journey's deletion is confirmed in two runs. What keeps an agent from running both in one
turn is prose in the `mm-journey` skill: present the preview, end the turn, and run the printed
command only when the person confirms. The preview says the opposite. It ends:

```text
To delete exactly this, run:
  mirror journey delete billing --confirm b17bb639…
```

An agent that has not loaded the skill reads that and nothing else. The Mirror Guide, which
every new home has since v0.45.0-next.4, is one that might not. It acts once the person has
named the exact target, which "delete the journey billing" does, and its text does not mention
a preview.

`mirror journey refile` has the same shape: the skill stops between showing and filing, and the
output ends with "To file them, run:".

## Expected Behavior

- The output itself tells an agent to stop, show it to the person, and wait.
- A person at a terminal still reads what to run next.

## Impact

Unknown in frequency. When it happens, a journey is deleted before the person has seen what
the deletion takes. The snapshot is the way back.

## Plan Or Decision

Captured, unassigned, 2026-12-30, at the Navigator's direction, from the review of CV9.DS11 he
asked for before v0.45.0. Batched with
[CR253](cr253-a-journeys-deletion-is-confirmed-by-counts.md), CR254, CR255 and CR257, in
[CR253's plan](cr253-a-journeys-deletion-is-confirmed-by-counts.md#plan-or-decision).

## Evidence

Read on 2026-12-30 at `70961d72`. Not measured with a model:

- `ts/src/frontDoor/render/journeyDeletion.ts` and `render/journeyRefile.ts`: the closing lines.
- `templates/identity/personas/mirror-guide.yaml`, Acting on the Mirror: "I ask for the person's
  word naming the exact target … and I run `mirror backup` first."
- `ts/test/scripts/journeySkillContract.test.ts` holds the stop in the skill's three copies.
  Nothing holds it in the output.

## Outcome

Open.
