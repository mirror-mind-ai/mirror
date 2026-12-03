[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR224 · No test holds the `mm-journey` skill's stop after a deletion's preview

## Problem

`mirror journey delete <slug>` is confirmed by the preview's digest, in two runs
(CV9.DS11.US1). The digest stops a blind delete: nobody can delete what was not shown. It
does not stop an agent that runs the preview and then the printed command in one turn,
because the agent holds both.

The control for that is in the `mm-journey` skill: after the preview it ends the turn, and
runs the printed command only on a later turn in which the person confirms. That control
is prose, in three copies:

- `.pi/skills/mm-journey/SKILL.md`, which Codex reads through its link;
- `.claude/skills/mm-journey/SKILL.md`, a separately authored body;
- `plugins/mirror-mind/skills/mm-journey/SKILL.md`, generated from the Claude Code body.

Nothing tests it. `mirrorSkillContract.test.ts` holds the `mm-mirror` skill's contract
only. The skill command parity check compares which entry points each copy reaches, not
what the copies say. So an edit can drop the stop from one body, or reword it into
"confirm, then delete", with every check green.

## Expected Behavior

- A test fails when any copy of `mm-journey` shows the deletion without the stop: the
  preview first, the turn ended, the printed command only on the person's confirmation,
  and no digest written by the agent.
- Whether `mm-journey` should have one body instead of two, as `mm-build` does since
  CR102, is for the plan. One body would leave one place to hold.

## Impact

The deletion keeps a backup of the whole database, so a journey deleted without the
person's eyes on the preview can be restored by hand. The cost is the one thing the
two-run design exists to prevent, and it would be silent: a wrong deletion that the
transcript shows as previewed and confirmed.

## Plan Or Decision

Captured, unassigned, 2026-12-01, at the Navigator's direction, from
[CV9.DS11.US1](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us1-a-journey-can-be-reshaped-without-losing-a-record/index.md)'s
Debt Review. The story's plan review asked for the test only "if a skill contract test
covers `mm-journey`", and none does. Current Focus unchanged.

Not planned.

**2026-12-01, planned in CV9.DS11.US2.** The revisit trigger fired: that story changes the
`mm-journey` skill. The Navigator decided to pay this Change Request there
([plan](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us2-a-journey-can-be-renamed-without-losing-a-record/plan.md),
decision 8). One test over the three copies fails when the stop after a deletion's
preview is missing from any of them. One body for the skill stays out of the story.
Driver `@viniciusteles`, Delivery `main`.

**2026-12-02, built** in CV9.DS11.US2. `ts/test/scripts/journeySkillContract.test.ts`
holds, in each of the three copies, what the Expected Behavior names:

- **The preview first.** In the deletion's section, the preview command, then the stop,
  then the command that deletes, by position.
- **The turn ended, and the printed command run only on the person's confirmation.**
  The stop's three sentences, read with the prose's line breaks collapsed. A rewording
  that keeps the meaning fails the test too, so it becomes a deliberate edit to both.
- **No digest written by the agent.** "Never write a digest yourself."
- **Nowhere else.** The command that deletes appears once in the whole copy.

The two bodies are authored apart, with their own placeholders, so the commands are
matched by their shape. The test sits beside `mirrorSkillContract.test.ts`, its
precedent, and each failure names the copy.

## Evidence

Read on 2026-12-01, at `04de3b3b`:

- The three skill copies above, each with "Delete a journey" and its step 2, "Stop".
- `ts/test/scripts/mirrorSkillContract.test.ts`: its `SKILL_COPIES` are the three copies
  of `mm-mirror`.
- `ts/src/guards/piSourcedSkills.ts`: `PI_SOURCED_SKILLS` is `["mm-build"]`.
- The story's [plan review](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us1-a-journey-can-be-reshaped-without-losing-a-record/evidence/2026-11-07-plan-review.md),
  the security engineer's first finding.

Built and tested, 2026-12-02, in CV9.DS11.US2:

- `ts/test/scripts/journeySkillContract.test.ts`: two tests for each copy, six in all,
  green on the copies as committed.
- Six deliberate breaks, each restored afterwards. Each was caught, and the failure
  named the copy:
  - the stop dropped from the plugin copy;
  - the stop reworded into "confirm, then delete" in the Claude Code body;
  - in the Pi body, the command that deletes duplicated before the stop, and,
    separately, swapped with the preview;
  - the digest rule dropped from the Pi body;
  - a second command that deletes, added to the Claude Code body's rename section.

## Outcome

Done. Implemented on `main` on 2026-12-02 (`2418015c`), in CV9.DS11.US2, and validated by
the Navigator with that story on 2026-12-03. Not released yet. The rename's rules for an
agent, which no test holds either, are
[CR232](cr232-no-test-holds-the-mm-journey-skills-rules-for-a-rename.md), captured at the
story's Debt Review.
