[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR235 · A turn whose log fails leaves no line saying so, unless the failure is a refusal

## Problem

A hook never fails its turn: `conversation-logger user-prompt` and `stop` exit 0 whatever
happens inside them. When the write fails, the prompt or the reply is lost, and nothing
records it. The front door's line for that run is `INFO conversation-logger ts exit=0`,
the same line a logged turn leaves.

[CR233](cr233-mirror-copies-the-whole-database-before-every-write-and-archives-at-session-end.md)
made one failure visible: a statement the turn writer refuses is an error line, in the
refusal's own words. Every other failure is still silent: a database that stays locked
past its wait, a disk that cannot be written, a constraint. A person finds a
conversation with a turn missing and no line anywhere to say why, and
`mirror runtime diagnose` reports nothing.

The older forms are not silent. `log-user` and `log-assistant` let the failure out: the
command exits 1 and the front door writes an error line.

## Expected Behavior

- A prompt or a reply whose log fails is one error line in `front-door.log`, which
  `runtime diagnose` counts as `front_door_errors`. The line names the failure's kind,
  the error's name or SQLite's code, and never a word of the prompt or the reply.
- The hook still exits 0 and prints nothing. A hook never fails its turn.
- A turn that is skipped is not a failure and leaves no error line: a muted home, a
  command turn, a reply whose prompt was skipped as a command.
- Decided when this is planned: whether a failed prompt log should leave behind the
  conversation and the session row it made before it failed.

## Impact

Medium. It is rare, and when it happens it cannot be seen. The log is the only place a
lost turn could be found, and it says the turn was logged. The one incident of this
kind on record, the concurrent writes of CV22.DS10.TS5, was found because those
failures happened while the database was being opened, where they do reach the log.

## Plan Or Decision

Captured, unassigned, 2026-12-23, at the Navigator's direction, from CR233's debt review
(finding 2; CR233's decision 10 names the gap). Current Focus unchanged.

Not planned.

Revisit trigger: a turn missing from `mirror conversations` with no line saying why, or
the next pull of RS010.

## Evidence

Reproduced on 2026-12-23 on a scratch home, at `96496287` with CR233's debt payment in
the tree. A trigger on the scratch database made every `INSERT INTO messages` fail.

- **The prompt, through `claude:user-prompt`,** and through
  `conversation-logger user-prompt --payload`: exit 0, nothing printed, no message
  written. `front-door.log` gained `INFO conversation-logger ts exit=0` with no detail.
  `hooks.log` was not created.
- **The reply, through `claude:stop`:** exit 0, nothing written, the same `INFO` line.
  The reply's own write was never tried, because the prompt it belongs to was not
  there. What was noted depended on the payload:
  - with no turn id, the route answered `reply skipped: session_event`, and `hooks.log`
    was not created;
  - with a turn id, as Codex sends one, it answered `reply skipped: nothing_waiting`,
    and `claudeStop` wrote that line to `hooks.log`. So there the lost prompt shows one
    step away from its cause, as a reply with nothing waiting for it.
- **`mirror runtime diagnose`,** after the run with no turn id, reported nothing about
  either.
- **`conversation-logger log-user`,** by contrast: the failure was thrown, and the log
  gained `ERROR conversation-logger ts exit=1 Error`.
- **What the failed prompt left:** a conversation and a session row with no message. Two
  runs left two of each.

Read at the same tree:

- `ts/src/conversation/loggerCli.ts`: `user-prompt` returns `turnOutcome([], …)`, which is
  `ok` whatever the outcome's `action`, and carries `refused` only when the error holds
  `; refused: `. `stop` prints `reply failed: <error>` for a failed outcome and returns
  `ok`.
- `ts/src/frontDoor/conversationLoggerRoute.ts` writes its error line only for
  `result.refused`.
- `ts/src/hooks/claude.ts`: `claudeUserPrompt` reads nothing back from the route.
  `claudeStop` notes a line in `hooks.log` for `reply skipped: nothing_waiting` and for
  `reply failed`, and for no other outcome.
- `ts/test/frontDoor/turnRefusal.test.ts`, "a turn that fails for another reason is not
  taken for a refusal", holds today's silence: it asserts that no line is written.

Not measured: how often a turn's log fails on a real home. Nothing records it, which is
the defect.

## Outcome

Open.
