[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR220 · CI fails intermittently on two tests: one races a 40 ms timer against the runner, and a hook test fails for a reason not yet known

## Problem

Two tests fail the Tests workflow now and then, and a rerun passes them.

**The delay test.** `ts/test/pi/mirrorLoggerExtension.test.ts`, "MIRROR_TEST_FRONT_DOOR_DELAY_MS
delays the exec only under MEMORY_ENV=test", sets the knob to 40 ms and fires a prompt. It
awaits one `tick()` and asserts that the front door has not been spawned yet. Then it waits
60 ms of real time and asserts that it has.

Both assertions race the runner's clock. When the event loop is slow, the 40 ms timer has
fired before `tick()` returns, and the first assertion fails. The second has a 20 ms
margin. On 2026-11-13 the test failed after 48.9 ms and 50.4 ms, less than its 60 ms wait,
so it failed before the wait ended.

[CR058](cr058-wait-for-completion-in-the-runtime-diagnose-web-test.md) is the same kind of
defect in another test: a wall-clock budget where the test should wait for completion.

**The hook test.** `ts/test/hooks/hooks.test.ts`, "the plugin's bin and agy forms refuse the
same way, and agy's stdout stays the entry's", in the suite "CR192: a wrapper uses MIRROR_NODE
only as an absolute path to an executable file". It runs the plugin's `log-user-prompt.sh` and
the agy form's `session-start.sh` with a relative `MIRROR_NODE`. It asserts that both exit 0,
that agy's stdout is the stand-in `node`'s answer, that `hooks.log` holds the two refusal
lines, and that the project's `bin/node` never ran. It failed twice, both times in the
interpreter shadow step. Why is not known: the log of that step names a failing test but not
its assertion, and the file passed locally three times out of three.

The Tests workflow runs the suite twice in each `ts` job, as the normal step and again in the
interpreter shadow step, so each of these tests has two chances to fail each run. One failure
cancels the other operating system's job (`fail-fast`).

## Expected Behavior

- The delay test fails only when the knob misbehaves: when the exec is not delayed under
  `MEMORY_ENV=test`, or is delayed outside it. A slow or loaded runner passes it. The knob is
  unchanged: the defect is the test's clock, not the product's.
- The hook test's failures are explained by their cause before anything changes. Afterwards
  it fails only when a wrapper misbehaves. If the cause is in a wrapper and not in the test,
  the fix is the wrapper's.

## Impact

- A green `main` costs reruns, and a red one stays red when nobody reruns it. Between
  2026-11-03 and 2026-11-13 these two tests failed six attempts on `main`: the delay test
  four, the hook test two. `b4ed3a17` and `a0e0bcfe` were left red, and `75364c14` and
  `e6dca9e7` each needed two reruns.
- Each rerun repeats both `ts` jobs, about 8 minutes on ubuntu and 11 on macOS.
- Rerunning until green becomes the habit, and a real failure that looks like these gets
  rerun too.

## Plan Or Decision

Captured, unassigned, 2026-11-30, at the Navigator's direction. It was first noted in
[CR215](../rs009-cv22-front-door-routing-correctness/cr215-a-help-flag-after-a-subcommand-runs-the-subcommand.md)'s
Debt Review. The capture recorded the hook test as evidence only; the same day, the Navigator
widened this CR to cover fixing it too.

Not planned.

## Evidence

Collected on 2026-11-30 with `gh`. It covers the last 40 Tests runs that ended in failure,
and every attempt of every run among the last 100 that needed a rerun.

| Run | Commit | Date (UTC) | Attempt | Step | Failed | Result |
|-----|--------|------------|---------|------|--------|--------|
| 41711892424 | `b4ed3a17`, PR #54's merge | 2026-11-03 | 1 of 1 | not named in the log `gh` returns | delay test | not rerun |
| 43327434649 | `75364c14`, CR213 | 2026-11-12 | 1 of 3 | Interpreter shadow | hook test | rerun |
| 43327434649 | `75364c14`, CR213 | 2026-11-12 | 2 of 3 | Run tests (node:test) | delay test | attempt 3 passed |
| 43471140819 | `a0e0bcfe`, PR #60's merge | 2026-11-13 | 1 of 1 | Interpreter shadow | hook test | not rerun |
| 43476340341 | `e6dca9e7`, CR215 | 2026-11-13 | 1 and 2 of 3 | Interpreter shadow | delay test | attempt 3 passed |

The eight Tests runs after 2026-11-13 needed no rerun.

```bash
gh run view 43476340341 --attempt 1 --log-failed | grep '✖'
gh run view 43471140819 --log-failed | grep '✖'
```

What is known about the hook test:

- The log names it twice, as the test and as its suite, because node:test marks a suite
  failed with its test. It is one failing test, not two.
- The shadow step writes the suite's output to a temporary file and prints only the lines
  that name a failing test, so the failed assertion is not in the log.
- The test sets the environment of the wrappers it runs, `PATH` included
  (`stand-ins:/usr/bin:/bin`), so the shadow step's `PATH` does not reach them.
- Run locally under a shadowed `PATH` on 2026-11-13, `ts/test/hooks/hooks.test.ts` passed
  three times out of three.

## Outcome

Pending: captured, not planned.
