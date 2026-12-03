[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR229 · `build set-cadence` sends a slug that names no journey to `build adopt`, which refuses it

## Problem

Before it does anything else, each Builder command checks that the journey it is given
exists, and then that the journey has adopted Ariad. Two commands check only the
adoption: `build set-cadence` and `build cancel-plan-preauthorization`
(`runSetCadence` and `runCancelPlanPreauthorization` in `ts/src/builder/commands.ts`).

For a slug that names no journey, they answer that the journey has not adopted Ariad
yet, and print the command that would adopt it:

```text
Error: journey 'ds11-gone' has not adopted Ariad yet. Run: mirror build adopt --journey ds11-gone --method ariad
```

That command then refuses, because the journey is not there:

```text
Error: journey 'ds11-gone' not found.
```

An agent follows the first line to the second. After a rename, a session that still holds
the old slug is the likely way to get there.

## Expected Behavior

- A slug that names no journey is refused as not found, before the adoption is checked,
  by every Builder command, as `build show` and `build adopt` already refuse it.
- A refusal never prints a command that will refuse the same input.

## Impact

Low. Nothing is written. The cost is a misleading line and a wasted step, for an agent
or a person.

## Plan Or Decision

Captured, unassigned, 2026-12-03, at the Navigator's direction, from
[CV9.DS11.US2](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us2-a-journey-can-be-renamed-without-losing-a-record/index.md)'s
Debt Review. The story's measurement of a stale slug found it, and the Driver left it out
of the story's fix (its plan, decision 2 during implementation). Current Focus unchanged.

Not planned.

## Evidence

- **Reproduced** by the story's `route.sh stale`, step 2: in the Driver's run on
  2026-12-01 and in the Navigator's on 2026-12-03, `build set-cadence --journey
  ds11-gone` printed the first line above and `build adopt` the second.
- **Read** on 2026-12-03, at `5a904685`: in `ts/src/builder/commands.ts`, six commands
  call `requireJourney` before `requireAdoptedMethod`. `runSetCadence` and
  `runCancelPlanPreauthorization` call only `requireAdoptedMethod`.

## Outcome

Open.
