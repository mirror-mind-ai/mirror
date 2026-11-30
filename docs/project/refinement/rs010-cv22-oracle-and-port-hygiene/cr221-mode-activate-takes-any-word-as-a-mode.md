[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR221 · `mode activate` takes any word as a mode, and the doorman reads one it does not know as not Mirror Mode

## Problem

`mode activate <mode>` stores whatever word it is given as the active mode.
`runModeWriteRoute` (`ts/src/frontDoor/mirrorModeRoute.ts`) refuses only a missing word, and
`activateOperatingMode` (`ts/src/mode/operatingMode.ts`) refuses only an empty one.
`mode activate banana` answers `Activated banana`, exit 0, and `mode status` then answers
`banana`.

Mirror has four modes, the names `MODE_ICONS` lists: `Mirror Mode`, `Builder Mode`,
`Explorer Mode`, `Soul Mode`. The readers compare against those exact names:

- The doorman counts a session as in Mirror Mode only when its mode is null or exactly
  `Mirror Mode` (`readDoormanSessionState`, `ts/src/mirror/doorman.ts`).
- Builder binds a journey from a stamp only when its mode is exactly `Builder Mode`
  (`ts/src/builder/commands.ts`).

So a near miss such as `builder` or `mirror` is stored, announced as activated, and
recognized by nothing. Without `--session-id` it is written to the global row. Every session
without a stamp of its own reads that row (`getActiveOperatingMode`).

Before [CR215](../rs009-cv22-front-door-routing-correctness/cr215-a-help-flag-after-a-subcommand-runs-the-subcommand.md),
`mode activate --help` activated a mode named `--help`. CR215 answers a help flag before the
route runs, but any other word still lands.

[CR209](cr209-a-journey-cannot-be-set-for-one-session.md) is a separate `mode activate`
defect: it moves only the status line.

## Expected Behavior

- `mode activate` refuses a word that is not one of Mirror's four modes, with exit 2 and a
  line naming them, before anything is written.
- What it stores is always one of the four names the readers compare against. Whether short
  forms such as `builder` are accepted as those names is for the plan to decide.

## Impact

- No skill calls `mode activate`. A person or an agent at the shell does. An agent that
  guesses the name in lowercase, the way the commands themselves are spelled (`build`,
  `explore`, `soul`), gets `Activated builder`, exit 0, and a mode no reader knows.
- From reading the code: a global stamp no reader knows takes every session without a stamp
  of its own out of Mirror Mode for the doorman. Mirror's context stops arriving, and nothing
  says why. This was not reproduced through a runtime.

## Plan Or Decision

Captured, unassigned, 2026-11-30, at the Navigator's direction. It was first noted in CR215's
Debt Review.

Not planned.

## Evidence

Reproduced on 2026-11-30 with `mirror` 0.44.2 from this checkout (`c89feff5`), in a scratch
home under `/tmp`. `HOME`, `XDG_CONFIG_HOME` and `MIRROR_HOME` were sandboxed, and no session
variable was set:

```text
$ mirror mode status
Mirror Mode
$ mirror mode activate banana
Activated banana                        (exit 0)
$ mirror mode status
banana
$ mirror mode activate builder --journey mirror
Activated builder for mirror            (exit 0)
$ mirror mode status
builder · mirror
$ mirror mode activate 'Builder Mode' --journey mirror
Activated Builder Mode for mirror
$ mirror mode status
Builder Mode · mirror
```

On 2026-11-13, with 0.44.0 in a copy of a real home, `mode activate --help` answered
`Activated --help`, exit 0, and wrote `memory.db`. That is CR215's evidence table.

Code:

- `ts/src/frontDoor/mirrorModeRoute.ts`, `runModeWriteRoute`: `const mode = args[1]`, refused
  only when absent.
- `ts/src/mode/operatingMode.ts`: `activateOperatingMode` trims the word and refuses only an
  empty one. `getActiveOperatingMode` falls back to the global row.
- `ts/src/mirror/doorman.ts`, `readDoormanSessionState`:
  `inMirrorMode = mode === null || mode.mode === "Mirror Mode"`.
- `ts/src/builder/commands.ts`: `state?.mode === "Builder Mode"`.

## Outcome

Pending: captured, not planned.
