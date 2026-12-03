[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR232 · No test holds the `mm-journey` skill's rules for a rename

## Problem

`mirror journey rename` runs in one step, with no digest, because renaming back restores
every reference. What keeps an agent from renaming a journey the person did not ask to
rename is the `mm-journey` skill. It tells the agent three things:

- run a rename only when the user gave both slugs;
- never choose the new slug;
- never retry a refused rename with another slug.

CV9.DS11.US2's plan review named the agent choosing the new slug as the thing that must
not happen (amendment 9). Like the deletion's stop before
[CR224](cr224-no-test-holds-the-mm-journey-stop-after-a-deletions-preview.md), the
control is prose in three copies of the skill, and nothing tests it.
`ts/test/scripts/journeySkillContract.test.ts` holds the deletion's stop only, so an edit
could drop or soften these rules in one copy with every check green.

## Expected Behavior

- The same test holds the rename's rules in each of the three copies, and fails when any
  copy drops one or softens it.

## Impact

Bounded: a rename can be undone by renaming back. Until it is undone, every later command
has to use a slug the person never chose, and anything filed under the old slug in
between keeps the rename back from running.

## Plan Or Decision

Captured, unassigned, 2026-12-03, at the Navigator's direction, from
[CV9.DS11.US2](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us2-a-journey-can-be-renamed-without-losing-a-record/index.md)'s
Debt Review. The Driver offered the test when CR224's was built. Current Focus unchanged.

Not planned.

## Evidence

Read on 2026-12-03, at `5a904685`:

- `.pi/skills/mm-journey/SKILL.md`, `.claude/skills/mm-journey/SKILL.md`, and
  `plugins/mirror-mind/skills/mm-journey/SKILL.md`: each says "Never choose the new slug"
  once, in its rename section.
- `ts/test/scripts/journeySkillContract.test.ts`: it names no rename.

## Outcome

Open.
