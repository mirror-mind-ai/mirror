[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR220 · The `MIRROR_TEST_FRONT_DOOR_DELAY_MS` test races a 40 ms timer against the runner, and fails CI when the runner is slow

## Problem

`ts/test/pi/mirrorLoggerExtension.test.ts`, "MIRROR_TEST_FRONT_DOOR_DELAY_MS delays the exec
only under MEMORY_ENV=test", sets the knob to 40 ms and fires a prompt. It awaits one
`tick()` and asserts that the front door has not been spawned yet. Then it waits 60 ms of
real time and asserts that it has.

Both assertions race the runner's clock. When the event loop is slow, the 40 ms timer has
fired before `tick()` returns, and the first assertion fails. The second has a 20 ms
margin. On 2026-11-13 the test failed after 48.9 ms and 50.4 ms, less than its 60 ms wait,
so it failed before the wait ended.

The Tests workflow runs the suite twice in each `ts` job, as the normal step and again in
the interpreter shadow step, so this test has two chances to fail each run. One failure
cancels the other operating system's job (`fail-fast`).

[CR058](cr058-wait-for-completion-in-the-runtime-diagnose-web-test.md) is the same kind of
defect in another test: a wall-clock budget where the test should wait for completion.

## Expected Behavior

- The test fails only when the knob misbehaves: when the exec is not delayed under
  `MEMORY_ENV=test`, or is delayed outside it. A slow or loaded runner passes it.
- The knob is unchanged. The defect is the test's clock, not the product's.

## Impact

- A green `main` costs reruns. `e6dca9e7` (CR215) and `75364c14` (CR213) each needed two
  reruns before the Tests workflow passed; this test failed in three of those four attempts.
- Each rerun repeats both `ts` jobs, about 8 minutes on ubuntu and 11 on macOS.
- Rerunning until green becomes the habit, and a real failure that looks like this one gets
  rerun too.

## Plan Or Decision

Captured, unassigned, 2026-11-30, at the Navigator's direction. It was first noted in
[CR215](../rs009-cv22-front-door-routing-correctness/cr215-a-help-flag-after-a-subcommand-runs-the-subcommand.md)'s
Debt Review.

Not planned.

## Evidence

Collected on 2026-11-30 with `gh`. It covers the last 40 Tests runs that ended in failure,
and every attempt of every run among the last 100 that needed a rerun.

| Run | Commit | Date (UTC) | Attempt | Step | Result |
|-----|--------|------------|---------|------|--------|
| 41711892424 | `b4ed3a17`, PR #54's merge | 2026-11-03 | 1 of 1 | not named in the log `gh` returns | failed; not rerun |
| 43327434649 | `75364c14`, CR213 | 2026-11-12 | 2 of 3 | Run tests (node:test) | failed; attempt 3 passed |
| 43476340341 | `e6dca9e7`, CR215 | 2026-11-13 | 1 and 2 of 3 | Interpreter shadow | failed twice; attempt 3 passed |

The eight Tests runs after 2026-11-13 needed no rerun.

```bash
gh run view 43476340341 --attempt 1 --log-failed | grep '✖'
```

The same jobs failed twice on another pair of tests, both times in the shadow step. The pair
is in `ts/test/hooks/hooks.test.ts`: "CR192: a wrapper uses MIRROR_NODE only as an absolute
path to an executable file" and "the plugin's bin and agy forms refuse the same way, and
agy's stdout stays the entry's". They failed in run 43327434649's first attempt (`75364c14`)
and in run 43471140819 (`a0e0bcfe`, PR #60's merge, not rerun). Neither test waits on a
clock. Run locally under a shadowed PATH on 2026-11-13, the file passed three times out of
three. That pair's cause was not investigated, and it is not this CR.

## Outcome

Pending: captured, not planned.
