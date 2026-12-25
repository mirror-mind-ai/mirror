[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR246 · A session's end copies the whole database before it closes anything, inside a bound of about a second

## Problem

A session's end opens the database behind the front door's pre-write copy, and the copy
comes first: the whole database is written to `backups/` before the conversation gets
its `ended_at` and the session is marked inactive. Codex runs its session-end hook under
1 s and Grok under 1.5 s. The copy grows with the home, so past a size the hook is cut
while it is still copying, and it has closed nothing.

[CR233](cr233-mirror-copies-the-whole-database-before-every-write-and-archives-at-session-end.md)
took the copy away from a turn's writes and kept it for a session's start and end
(its decision 2, and the exclusion that says to revisit it). Its debt review took the
dated archive out of a session's end for this same bound. The copy is what is left in
that hook that grows with the home.

A hook cut during the copy also leaves the part it had written, as a staging file in
`backups/`. That file is removed where a copy is next taken, once it is ten minutes old.
A logged prompt takes no copy since CR233, so it is no longer swept by the next prompt:
it waits for the next session's start, or another command that copies.

## Expected Behavior

- A session's end closes the conversation and marks the session inactive inside the
  runtime's bound, whatever the home's size. The close does not wait for a copy of the
  database.
- A hook cut short leaves no part of a copy in `backups/`, or the next write of any kind
  removes it.
- Decided when this is planned, among: the close through a narrowed writer, with no
  copy, as a turn's writes go (the alternative CR233's decision 2 left for later); the
  close first and the copy after it, for the work that can replace or delete; or no
  copy for a close that runs no extraction.

## Impact

Medium-low. Nothing is lost: session maintenance closes a conversation it finds
orphaned, at a later session's start, and finishes its tail then. What it costs, on
Codex and Grok, on a home of roughly 100 MB and up:

- a conversation stays open, and its session active, until that later maintenance;
- each cut leaves a partial copy of the database in `backups/`, up to the size of the
  database, until it is swept. In the Navigator's homes `backups/` is a synced folder.

The Navigator's production home is about that size and is used on Pi. Pi's own bound on
a shutdown was not measured.

## Plan Or Decision

Captured, unassigned, 2026-12-23, at the Navigator's direction, from what was measured
while CR233's debt was paid. Current Focus unchanged.

Captured first as CR236, and renumbered CR246 on 2026-12-25 before its first commit:
RS012's CR236, "A host cannot hold a Conversation to a persona", had reached `main`
first, on 2026-12-21. CR246 was the next number unused on every branch.

Not planned.

Revisit trigger: CR233's exclusion is revisited, a session's start and end without the
copy; or a report of conversations left open after Codex or Grok sessions on a large
home.

## Evidence

Measured on 2026-12-23, on the Driver's machine, Node 26.13.1, at `1777c076`, on scratch
homes, through `claude:session-end`, the hook Codex and Grok run. No archive was due in
any run. The database was grown with a table of random bytes.

| Database | A session's end, three runs | Start-up alone, at that moment |
|---|---|---|
| 121 MB | 668, 689, 741 ms | 329 ms |
| 1 MB | 534, 592, 653 ms | 611 ms |
| 129 MB | 983, 1,004, 1,079 ms | 611 ms |
| 321 MB | 1,790, 1,976, 2,014 ms | 611 ms |

The first row was measured about an hour before the other three, and start-up alone
took half as long then: the machine's load moves every number here. Within one run, the
home's size is what moves them: between 0.4 and 0.6 s for each 125 MB.

The 321 MB home, with the hook killed at 1.0 s, three times:

- the session was not closed, each time;
- the copy was being written when the kill came, from 302 ms in the first run;
- each cut left a staging file in `backups/`: three after three cuts.

One cut followed further, on a 301 MB home: the staging file it left was 301 MB. With
the file's time set eleven minutes back, a logged prompt and its reply left it where it
was. The next session's start removed it.

Recorded elsewhere:

- The Navigator's 108 MB production home: the pre-write copy alone measured 920, 900,
  and 913 ms (the decision "A host's Conversation writes are narrowed, not
  snapshotted").
- Codex runs the session-end hook under 1 s and Grok under 1.5 s
  (`docs/product/specs/runtime-interface/index.md`, Session end).

Read at the same tree:

- `ts/src/frontDoor/cli.ts`: `runConversationLoggerWrite` opens a session's end through
  `withMirrorWriteDb`, which calls `openLiveWriteDatabase` before the route runs.
- `ts/src/frontDoor/liveBackup.ts`, `openLiveWriteDatabase`: the snapshot is written to
  a staging file and promoted before the handle is returned. `sweepAbandoned` runs
  there, and nowhere on a turn's path. `ABANDONED_AFTER_MS` is ten minutes
  (`ts/src/backup/staging.ts`).
- `.pi/extensions/mirror-logger.ts`: Pi's shutdown awaits
  `conversation-logger session-end-pi` with a 30 s limit of its own. What Pi itself
  gives a shutdown handler was not read.

Not measured: a real Codex or Grok session on a large home, and Pi's bound.

## Outcome

Open.
