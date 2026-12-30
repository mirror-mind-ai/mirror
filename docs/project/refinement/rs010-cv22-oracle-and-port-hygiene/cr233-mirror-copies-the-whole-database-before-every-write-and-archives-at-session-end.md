[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR233 · Mirror copies the whole database before every write, a logged prompt included, and archives a home when a session ends, not once a day

## Problem

Mirror keeps two kinds of copy of a home's database, and each is taken at the wrong
moment.

### The copy before every write

`openLiveWriteDatabase` (`ts/src/frontDoor/liveBackup.ts`) is the route by which the
front door opens a live database for writing. Before each write it:

1. copies the whole database with `VACUUM INTO` into a staging file in
   `<mirror home>/backups/`;
2. reads that file whole to hash it, and `openDatabaseForWrite` reads it whole again to
   check the hash (`requireBackup`, `ts/src/db/backupGate.ts`);
3. renames it to `frontdoor-pre-write-backup.db`, in place of the previous write's.

The gate came with the TypeScript port
([CV22.DS4](../../roadmap/cv22-typescript-core-port/cv22-ds4-deterministic-writes/index.md)),
for "the front door's allowlisted deterministic write commands"
(`ts/src/db/database.ts`): a person ran one command, and the file held the state just
before it. The conversation logger now takes the same route. `cli.ts` calls it "the
product's primary write path", and each prompt and each reply it logs is a routed write,
so each copies the database first.

What the copy protects is narrow:

- It is not what keeps a crash from corrupting the database. SQLite's transactions and
  write-ahead log do that.
- It holds the state before the most recent routed write and nothing older. In
  `liveBackup.ts`'s own words: "If a write corrupts data and another routed write runs
  before anyone notices, the corrupted state becomes the backed-up state." In a session,
  the next routed write is the next logged prompt or reply.
- Nothing in Mirror restores from it. `restoreFromBackup` has no caller, and the route
  is a `cp` in the troubleshooting guide.

Two writers already go without it, each by its own decision and for this cost: the MCP
server's one write, and the handle Mirror Desktop's turns write through
([decisions](../../decisions.md#a-hosts-conversation-writes-are-narrowed-not-snapshotted)).
A terminal's turns still pay it.

### The archive at session end

`mirror backup` writes a dated archive, `memory_<stamp>.zip`, and removes those older
than 30 days. Mirror runs it when a session ends: Pi's extension on shutdown, and the
plugin's session-end hook. The runtime-interface spec says "Backup runs at session end
immediately after the session-end command." Nothing limits how often it runs, and
nothing runs it when no session ends. So:

- a day has as many archives as it had sessions that ended;
- a session that stays open archives nothing, however long it runs;
- a runtime whose session end does not reach Mirror archives nothing. Antigravity's
  hooks name no session end, and under `codex exec` the plugin's SessionEnd hook never
  reaches Mirror
  ([CR152](cr152-under-codex-exec-the-plugin-s-stop-and-session-end-hooks-never-reach-mirror.md)).

A repair, an update, and a removal of imported conversations each take an archive of
their own before they act. Those are not in question here.

## Expected Behavior

- A write that only adds rows, a logged prompt or reply among them, does not copy the
  whole database first.
- A write that can replace or delete what the home holds still has a copy taken just
  before it, as today.
- A home in use is archived about once a day, whatever the runtime and however long a
  session stays open: when Mirror is about to write and the newest archive is more than
  20 hours old, it makes the archive first. The measure is elapsed time, not the
  calendar day, so a change of time zone neither skips an archive nor doubles one.
- The archive at session end goes away. `mirror backup` by hand, and the archive a
  repair, an update, or a removal takes before it acts, are unchanged.
- An archive that cannot be written does not stop the write, and `runtime diagnose` says
  how old the newest archive is.
- REFERENCE's Data at rest, the troubleshooting guide's restore, and the
  runtime-interface spec's Backup row say what Mirror then does.
- For the plan: which commands only add; whether the line is drawn per command or by the
  handle a command is given, as the two narrowed writers draw it; and which calls check
  the archive's age, a host's among them.

## Impact

- **Every routed write waits for the copy.** The decision that narrowed Mirror Desktop's
  writes measured it at about 0.9 s on a 108 MB home. The Navigator's production copy is
  105 MB. A terminal turn logs a prompt and a reply, so it pays at least twice.
- **A day's writes copy the database hundreds of times.** On 2026-12-07 the production
  home logged 182 `conversation-logger` calls, each through this route: about 19 GB
  written in a day. In a home whose `backups/` leads into a synced folder, as both of
  the Navigator's do, each copy is also handed to the sync service
  ([CR227](cr227-full-copies-of-the-database-land-wherever-backups-leads.md)).
- **It buys an undo that almost nothing can use:** the state before the last write,
  replaced by the next one, and restored only by hand.
- **Archives follow sessions, not days.** A busy day leaves eleven, each a whole copy of
  the home, 35 MB here. A home used through one long session, or only through
  Antigravity, is archived only by hand or before a repair or an update.

## Plan Or Decision

Captured, unassigned, 2026-12-08, at the Navigator's direction, while
[CR227](cr227-full-copies-of-the-database-land-wherever-backups-leads.md)'s plan was
before him: he asked why Mirror copies the whole database on every write before deciding
where those copies should go. Current Focus unchanged.

**Decided by the Navigator at capture, 2026-12-08:** the archive's trigger. Four were
offered: the first write after the newest archive is 20 hours old; that, with the
session end replacing the day's archive; the operating system's scheduler; and the
session end alone, as today. He chose the first, and accepted with it that a day's work
is not archived until the next day's first write.

**Proposed at capture, not decided:** that a copy is taken before a write that can
replace or delete and not before one that only adds; that a failed archive does not stop
the write; and what `runtime diagnose` reports.

CR227's decision 2, where Mirror's own copies go, is held until this CR is planned: what
is decided here changes which copies are left to place.

Selected as Current Focus on 2026-12-08, at the Navigator's direction, the day it was
captured. Plan written the same day, reviewed through six lenses, and amended as the
review asked (Review, below). Approved by the Navigator on 2026-12-08, with the
recommended answer to each decision (Decisions Taken At Approval). Driver
`@viniciusteles`, Delivery `main`, named by the Navigator. Started the same day.

### Decisions required at approval

The plan is written for the recommended answer to each. Under each, what the alternative
would change.

1. **How the line is drawn.** Recommended: by the handle. A turn's commands open the
   database through a third narrowed writer, which can form the statements a turn needs
   and none that replaces or deletes what a person wrote. The MCP server's write and
   Mirror Desktop's turns already go without the copy this way, and that decision said a
   further narrowed writer is a new decision: this is it.
   *Alternative:* by a list of commands that open the database without the copy. It is
   less code and refuses nothing at run time. Nothing then stops a listed command from
   gaining a statement that deletes, except a reviewer.
   The check matches a whole statement, never its beginning (Review, below). SQLite's
   own authorizer would decide by table and column with no patterns to keep, and it
   exists from Node 24.10.0. The package supports Node 24.0 and up, so this plan matches
   text, and the authorizer waits for the day the supported Node rises.
2. **How far the first cut goes.** Recommended: the commands a turn runs, which are the
   bulk of a day's writes: the logged prompt and reply, and the doorman. A session's
   start and end, `mirror load`, and `mirror log` keep the copy for now. They write more
   kinds of row (extraction's memories and tasks, imports, titles), and they run a few
   times a day, not hundreds.
   *Alternative:* a session's start and end go without the copy too. Fewer copies, a
   wider set of statements to allow, and more that can be refused by mistake.
3. **Where the archive is made.** Recommended: in the process that is about to write,
   before it writes. The day's first write waits for it: 3 to 4 s on the Navigator's
   production home, read from its last seven archives. Its line in `front-door.log`
   names the archive and the seconds.
   *Alternative:* a background process the write starts and does not wait for. No wait,
   and the time stops mattering as a home grows. It adds a process that outlives its
   command, on every runtime and on Windows, and a failure nobody is waiting to see.
4. **A host's writes.** Recommended, since the review: a host's calls make no archive
   in this cut. The check lives in the front door, which a host does not pass through.
   The core makes no archive for a host today, so nothing is lost, and a pause of
   seconds inside another product's call is that product's to choose. Mirror Desktop
   still stops paying for the copy `deliverMirrorContext` takes today. Its maintainers
   are told before release, and whether a host gets an archive of its own is theirs to
   raise.
   *Alternative:* the same rule for a host, as this plan first recommended. Mirror
   Desktop's first write of the day makes the archive and waits those seconds once, and
   a home used only through it is archived without anyone asking.

### The rules

**A turn's writes take no copy, because they cannot destroy.** The turn writer may form:

- a read;
- an `INSERT` into `conversations`, `messages`, `runtime_sessions`, `llm_calls`, or
  `memory_access_log`;
- one upsert, the session row's, on `session_id`, with the columns it sets today;
- an `UPDATE` of a conversation's own bookkeeping, of a session's row, of a message's
  conversation or metadata, and of a memory's `last_accessed_at` and `use_count`;
- transaction control.

It refuses everything else before the driver sees it: any `DELETE`; any write to
`identity`, `tasks`, `attachments`, `consolidations`, or a builder's, an explorer's, or
an extension's table; an `UPDATE` of a message's content or of a memory's text; any
other `ON CONFLICT … DO UPDATE`; DDL; `INSERT OR REPLACE`; and text with a second
statement. A statement is matched whole, to its last word, so nothing can ride behind an
accepted beginning. The list above is the planning scan's. The exact set is recorded
from the turn commands' own suites and then frozen in one place. Every other write
command opens the database as today, behind its copy.

**What the rule does not claim.** It governs statements, not rows and not triggers.
`runtime_sessions` holds sessions and also named state: the default journey, the
operating mode, a journey's Builder cursor and method adoption, and an Explorer story's
session. The row's id travels apart from the statement, so the turn writer can change
those rows too. An update to a memory still rewrites its row in the search index, by
trigger, as today. And the handle guards against a mistake in Mirror's own code, not
against code that opens a connection of its own. So the claim is this: through the turn
writer, nothing can delete a row, and nothing can change identity, a memory's text, a
task, an attachment, or a message's words.

**The home is archived when Mirror is about to write and its newest archive is more than
20 hours old.** The front door checks before a command that writes, a turn's included,
and so do the Antigravity hooks, which write on their own. A host's calls make none
(decision 4). The age is read from the newest archive's modification time, an instant, and
not from the local time in its name, so a change of time zone does not move it. An
archive dated after the present is ignored. A home with no archive is due. A command
that only reads never makes one.

**Never at the cost of the write.** An archive that cannot be written is recorded in
`front-door.log` once a day, not as an error line, and the write goes ahead. Two writers
at the same moment may each make an archive. That is accepted: nothing marks one of them
as the maker, because a mark left behind by a killed process would stop every archive
after it without a sound.

**A session's end makes no archive.**

### Scope

1. **The turn writer,** in `ts/src/db/database.ts` beside the two narrowed writers, with
   a statement-level check that matches whole statements. Its set comes from a recording
   run of the turn commands' suites and is then frozen. The recorder stays as a test
   utility, so the set can be made again and compared.
   *Changed on 2026-12-09 by the Navigator's decision: no recorder is kept. A test holds
   each statement of the set to the code that forms it (Decisions taken during
   implementation, 13).*
2. **Mirror Desktop's writer is held to the same match.** Its `INSERT` rule accepts any
   text after `VALUES (` today, so an upsert that rewrites a message's content passes
   it. It is matched whole, with the session row's upsert as the one it names. This was
   found in review, and the Navigator chose to mend it here and not in a Change Request
   of its own.
3. **A turn's commands use the turn writer:** `conversation-logger user-prompt`, `stop`, `log-user`,
   and `log-assistant`; `mirror doorman`; the host calls `deliverMirrorContext` and
   `forgetMirrorContext`; and the Antigravity hooks' own session writes
   (`agySessionStart`, `agyStop`). The logger's route opens the database before it reads
   its subcommand today, so it chooses the handle by subcommand.
4. **The archive check,** in `ts/src/backup/`: whether one is due, the archive as
   `mirror backup --silent` makes it, and the log line. The front door runs it as a step
   of its own before a command that writes, beside the step that readies the database,
   and the Antigravity hooks run it before theirs. No function that opens a database
   runs it.
5. **A session's end.** The `backup --silent` call leaves Pi's extension and
   `claudeSessionEnd`. `mirror backup` stays as it is.
6. **`runtime diagnose`** gains `archive_overdue` (attention): the database was written
   after its newest archive, and that archive is more than 48 hours old, or there is
   none. It recommends `mirror backup`, and quotes the last failure the log holds.
7. **Docs and the decision.** REFERENCE's Data at rest says which writes take the copy,
   when the archive is made, and what the turn writer does and does not guard. The
   troubleshooting guide says what the copy then holds, the state before the last write
   that took one, and gains the commands for what REFERENCE says in one sentence: how to
   restore a dated archive. The
   runtime-interface spec loses its Backup row, so a runtime no longer owes Mirror that
   command. `docs/product/architecture.md` and `docs/reference/configuration.md` follow.
   A decision entry records the third narrowed writer and the archive's trigger.

### Sequence

Three commits, in an order that never leaves a home unarchived: the archive check; then
the session end's removal; then the turn writer, with Mirror Desktop's writer mended in
the same commit.

### Affected files

- `ts/src/db/database.ts`, a new file in `ts/src/backup/`, `ts/src/frontDoor/liveBackup.ts`,
  `ts/src/frontDoor/cli.ts`, `ts/src/frontDoor/conversationLoggerRoute.ts`,
  `ts/src/mirror/deliverContext.ts`, `ts/src/hooks/agy.ts`, `ts/src/hooks/claude.ts`,
  `.pi/extensions/mirror-logger.ts`, `ts/src/runtime/diagnose.ts`, and
  `.github/workflows/tests.yml`.
- The tests of each, among them `ts/test/db/conversationWriteHandle.test.ts`,
  `ts/test/frontDoor/liveBackup.test.ts`,
  `ts/test/frontDoor/liveWriteConcurrency.test.ts`, `ts/test/mirror/deliverContext.test.ts`,
  `ts/test/frontDoor/mirrorModeCli.test.ts`, `ts/test/pi/mirrorLoggerExtension.test.ts`,
  and `ts/test/runtime/diagnose.test.ts`.
- `REFERENCE.md`, `docs/process/troubleshooting.md`,
  `docs/product/specs/runtime-interface/index.md`, `docs/product/architecture.md`,
  `docs/reference/configuration.md`, `docs/project/decisions.md`.

### Acceptance

1. A logged prompt, a logged reply, a doorman delivery, and an Antigravity session write
   each leave `frontdoor-pre-write-backup.db` as it was, and write the rows they write
   today: their suites pass with what they assert about data unchanged.
2. The turn writer refuses each class the rule names, with a test for each: any
   `DELETE`, a session row's included; a write to `identity`, `tasks`, `attachments`, or
   `consolidations`; an `UPDATE` of a message's content or a memory's text; an upsert on
   `messages` or `conversations`; an accepted statement with more text behind it; DDL;
   `INSERT OR REPLACE`; and a second statement. It accepts the session row's upsert.
3. Its set is in one place. The turn commands' suites run through it, so a statement
   outside the set fails a test before it can fail a turn.
4. Every other write command takes its copy as today: `identity set`, `journey delete`,
   `seed`, `consolidate apply`, and a session's start and end.
5. A command that writes finds the newest archive 21 hours old and makes one first, a
   turn's command and one that takes the copy alike. At 19 hours it makes none. With no
   archive it makes one. A read makes none, and so does a host's call. An archive dated
   tomorrow changes none of this. No test sleeps: each sets the file's time or the clock.
6. Two writers at the same moment both write. They leave one whole archive or two, and
   nothing half-written.
7. With `backups/` unwritable, or a link whose folder is gone, the write succeeds, the log
   gains one line that day and none on the next write, the line is not an error line, so
   `front_door_errors` does not count it, and nothing is left in the temp directory.
8. A session's end on Pi and through the plugin's hook makes no archive. `mirror backup`
   by hand, and the archive a repair, an update, or a removal takes, are as today.
9. `runtime diagnose` reports `archive_overdue` for a home written after an archive three
   days old, and nothing for a home whose archive is as old and that was not written
   since.
10. The write that made an archive says so in `front-door.log`: the archive's name and
    the seconds it took.
11. Mirror Desktop's writer refuses an upsert on `messages` or `conversations` and an
    `INSERT` with more text behind it, accepts the session row's upsert, and the host
    calls' suite passes through it unchanged.
12. A statement the turn writer refuses is recorded as an error line in `front-door.log`
    with its `refused:` text, on the prompt's path too, where a failed log is dropped
    without a line today. `runtime diagnose` then counts it.
13. A dated archive can be restored by the steps the troubleshooting guide gives, and the
    route does it once.
14. Typecheck, lint, `checkDocLinks`, the full suite with nothing left behind, the npm
    package smoke, and CI are clean. The Windows job runs the archive check's tests,
    with a failure it can make there, since `chmod` cannot close a folder on Windows.
15. Before release, not before merge: at least a day of the Navigator's ordinary use on
    the development home, on Pi and on Claude Code, leaves no `refused:` line in its
    `front-door.log`.
    *Changed on 2026-12-09 by the Navigator's decision: a prerelease may carry it before
    the soak ends (Decisions taken during implementation, 16). A stable release may not.
    Closed on 2026-12-30 by his decision, without a day on Claude Code (The soak, closed on
    2026-12-30).*

### Validation

Automated, written first. Against today's code, the first case fails for the reason this
CR names: a logged prompt replaces the copy.

By the Navigator, before `validated`, on a scratch home, with nothing touching a real
home and no paid call. The Driver writes these steps as a script, runs it first, and
hands it over:

1. A scratch home, initialized and seeded, with no key. `backups/` then holds the
   archive the first write made and the copy `seed` took. The copy's hash is noted.
2. A prompt and a reply, logged twice through the plugin's hooks as Claude Code runs
   them. The copy's hash has not changed, and there is no second archive.
3. `mirror identity set` on one layer. The copy's hash has changed.
4. The archive's modification time is set 21 hours back. The next logged prompt makes a
   second archive, and its `front-door.log` line names it with its seconds. Set 19 hours
   back, the next prompt makes none.
5. The second archive is checked with `mirror runtime backup --verify` and restored into
   another scratch home by the guide's steps. The turns of step 2 and the change of step
   3 are there, and the prompt that made the archive is not.
6. The session-end hook runs. No archive is made.
7. The newest archive is set three days back and `backups/` made read-only. The next
   prompt is still logged, the log gains one line that is not an error, and
   `mirror runtime diagnose` reports `archive_overdue`.
8. The scratch is removed.

Pass: each step shows what it names. Fail: a logged turn changes the copy, an archive is
made at 19 hours or at session end, the restored home lacks a turn, or a turn is lost when
the archive cannot be written.

Before release, the soak of acceptance 15.

### Exclusions

- A session's start and end, `mirror load`, and `mirror log` keep the copy in this cut.
  Revisit when the cut is measured: how many copies a day still makes.
- Where the copies that remain are written is
  [CR227](cr227-full-copies-of-the-database-land-wherever-backups-leads.md)'s decision 2.
- The MCP server's writer is not changed, and no narrowed writer is merged with another.
  *Changed on 2026-12-09 by the Navigator's decision: that writer is mended here
  (Decisions taken during implementation, 11). No writer is merged with another.*
- A host's calls and the MCP server's ledger row make no archive. Whether a host gets one
  of its own is Mirror Desktop's to raise.
- SQLite's authorizer, until the supported Node reaches 24.10.
- No guard on the named rows of `runtime_sessions`. Revisit if a turn's bug touches one,
  or when what they hold can no longer be rebuilt.
- The archive itself is unchanged: its contents, its name, its 30 days, and its folder.
- No scheduler, no background process, no new command, flag, or environment variable.
  Revisit the background process when a logged archive passes 10 seconds: a hook killed
  during the archive also loses its write.
- [CR199](cr199-deliver-mirror-context-takes-three-to-seven-seconds-before-every-desktop-turn.md)
  stays open. This removes one cost from its path and times none of the others.
- One archive is restored, in the route. The archives a home already holds are not opened.

### Authority boundaries

The turn writer fails closed, as the two before it do: a statement outside its set is
refused, never run behind a copy instead. A refused statement loses that turn's log.
Today a failed prompt log is dropped without a line, since `conversation-logger
user-prompt` exits 0 whatever the outcome. So this plan makes a refusal visible
(acceptance 12) and runs the suites through the handle (acceptance 3). REFERENCE states
the copy before every write as the home's posture, so this changes a documented
guarantee, and the release note says so. Plan approval moves
this CR to `planned` and grants nothing more: the Navigator names Driver and Delivery
before `in_progress`, and commit, push, and release are separate gates. Mirror Desktop's
maintainers are told at handoff that `deliverMirrorContext` takes no copy, that their
writer now refuses an upsert it accepted, and that a host's calls make no archive.

### Review, 2026-12-08

Reviewed through six lenses: database architect, security engineer, engineer, devops
engineer, quality assurance, and quartermaster, who sorted the others' findings into
gates and improvements. The Navigator asked for the gates to be folded in. What each
changed:

1. **Database architect.** A turn deletes nothing: the scan's one `DELETE` is reached
   only from a session's start, which keeps its copy (the rules, acceptance 2). An
   upsert is an update, so the turn writer names its one (the rules). `runtime_sessions`
   holds named state beside sessions, and triggers run outside the check: the rule now
   says what it does not claim.
2. **Security engineer.** The pattern Mirror Desktop's writer uses accepts
   `INSERT INTO messages … ON CONFLICT(id) DO UPDATE SET content = …`: run against the
   pattern, it passed. Statements are matched whole (the rules), and Desktop's writer is
   mended here (scope 2, acceptance 11). The handle guards against mistakes, not against
   hostile code, and the docs say so (scope 7).
3. **Engineer.** The archive check moves out of the functions that open a database and
   into the front door (scope 4), which is also what decision 4's new recommendation
   needs. The recorder stays as a test utility (scope 1). The commits have an order
   (Sequence). SQLite's authorizer would replace the patterns. It exists from Node
   24.10.0, above the package's floor, so it waits (decision 1, Exclusions).
4. **Devops engineer.** The troubleshooting guide has no steps for restoring a dated
   archive, which this plan makes the main way back: the guide gains them, and the route
   restores one (scope 7, acceptance 13). The review first said no doc described it.
   REFERENCE's Backup section does, in one sentence, and the search had missed it. A failed archive is not an error line, so one problem is not reported
   twice (the rules, acceptance 7). Making the archive inside the write has a ceiling,
   and the background process has its revisit trigger (Exclusions). An older Mirror
   sharing the home keeps archiving at session end, and the check then finds a fresh
   archive: nothing to migrate.
5. **Quality assurance.** The suites prove only the paths they run, so a soak precedes
   release (acceptance 15). The Windows job ran none of this, and gains the archive
   check's tests (acceptance 14). No test sleeps (acceptance 5).
6. **Quartermaster.** Cut the rule that one writer makes the archive: the mark it needs
   can outlive a killed process and stop archives silently, to save one duplicate a day
   (the rules, acceptance 6). Flip decision 4: a host's calls make no archive in this
   cut. Left for later, each with its trigger: the authorizer, a guard on the named
   rows, and the background process (Exclusions). Too early: a session's start and end
   without the copy.

Found while folding the review in: a failed prompt log is dropped without a line today,
so a refusal would have been silent. Acceptance 12 makes it visible.

### Decisions Taken At Approval

1. **Navigator.** The plan is approved as the review amended it, 2026-12-08.
2. **Navigator.** The recommended answer to each decision: the line is drawn by the
   handle; the first cut is the commands a turn runs; the archive is made in the process
   that is about to write; and a host's calls make no archive in this cut.
3. **Navigator.** Mirror Desktop's writer is mended in this CR, not in a Change Request
   of its own.
4. **Navigator.** Driver `@viniciusteles`, Delivery `main`.

### Decisions taken during implementation

1. **Driver, 2026-12-08, confirmed by the Navigator the same day: where the archive
   step runs.**
   Scope 4 had each route run the step beside the one that readies the database. Built
   that way, a refused `journey create` made an archive: the journey call checks its
   request after the route has handed it over, and this project holds that a refusal
   writes nothing (`assertRefused`, and the decision that a refusal costs no pre-write
   snapshot). So the step runs where a live write is opened. `openLiveWriteDatabase` runs
   the step its process named, and only the CLI and the hook entry name one, for as long
   as a command runs (`withArchiveStep`). What scope 4 was for holds: a read makes none, a
   host's call makes none, and no route can forget the step. What it said in so many
   words does not: the front door's own opener now runs the step, when its process asked.
2. **Driver.** A failed archive is tried again at the next write. Only its log line is
   once a day. The folder is tried before the database is copied, so a `backups/` that
   cannot be written, or a link whose folder is gone, costs a system call each time and
   not a snapshot.
3. **Driver.** An archive dated up to a minute past the clock's reading still counts. A
   file written a moment ago can carry a time a fraction past it.
4. **Driver.** `archive_overdue` measures a home with no archive from its database's
   birth, so a home just made is not reported for an archive it has not had time to
   need. Where the filesystem keeps no birth time, nothing is claimed.
5. **Driver.** `repair-encoding --apply --no-backup` skips the repair's own archive, as
   before. The home's dated archive follows its own rule, so that command can still make
   one when one is due.
6. **Driver: the turn writer's set is narrower than the rule's list.** That list was the
   planning scan's, and the recording corrected it. A turn's functions never update a
   memory's `last_accessed_at` or `use_count` and never write `memory_access_log`: the
   doorman searches with `logAccess: false`. They never move a message to another
   conversation, and they delete nothing. So the turn writer refuses all of those too.
7. **Driver: a turn's functions narrow whatever handle they are given.**
   `handleUserPromptHook`, `handleStopHook`, `logUserMessage`, `logAssistantMessage`,
   `runDoorman`, and `forgetDoormanDelivery` each begin with `narrowToTurnWrites`. The
   front door's opener alone would have left the unit suites, which hand these functions
   a whole handle, outside the set. This is how acceptance 3 is met for every suite.
8. **Driver: two session upserts are named, not one.** `getOrCreateSessionConversation`
   binds a session to its conversation, and `upsertRuntimeSession` writes back a row it
   read. Both narrowed writers accept exactly those two texts.
9. **Driver: how a refusal is recorded.** `logFrontDoor` gains `failure`: an error line
   for a command that exits 0 by contract. `user-prompt` and `stop` hand the refusal to
   their route, which writes it. A refusal that is thrown, as the doorman's and
   `log-user`'s are, reaches the log through `errorDetail`. Antigravity's own writes
   record theirs in `hooks.log`, where their other failures go.
10. **Driver: only a refusal is recorded.** A prompt whose log fails for another reason,
    a locked database for one, still leaves no line, as before. It is the same gap,
    wider than this CR, and it is not closed here.
11. **Navigator, 2026-12-09: the MCP server's writer is mended in this CR,** as Mirror
    Desktop's was, and not in a Change Request of its own. The Driver found the fault
    while writing the turn writer's docs and reported it with the third commit. The
    exclusion that left that writer unchanged is amended where it stands.
12. **Driver: that writer's append is matched whole, and a `WITH` is refused.** The fault
    reported was one rule, `WITH` taken for a read. Mending it showed the other rule read
    a beginning too: anything could follow `INSERT INTO llm_calls (`. The server forms one
    statement through that handle, `logLlmCall`'s append, so the handle now names it by
    its text, the same constant the turn writer accepts, and takes one `SELECT` for a
    read. `logLlmCall` swallows every failure, a refusal among them, so a test writes the
    row through `logLlmCall` itself: a change to one text and not the other fails that
    test, where it would otherwise stop the server's ledger without a sound.
13. **Navigator, 2026-12-09: no recorder, and a test that holds each statement to its
    source.** Scope 1 says the recorder stays as a test utility, so the set can be made
    again and compared. The review's engineer asked for it, and it was folded in as a
    gate. It was not built, and the third commit's notes did not say that this departs
    from scope 1. They say only that the instrument is not in the tree. The Driver
    reported it with the fifth commit, as open, with three choices. The Navigator chose
    the third.
    - *What was done.* The recording was made by a temporary instrument inside
      `writableHandle`, switched on by an environment variable. Kept as it was, it would
      have been a new environment variable in the product, which the exclusions rule
      out. It was taken out before the commit, and no test utility was built in its
      place. The files it wrote were temporary and are gone. The table in the third
      commit's notes is what remains of the recording.
    - *What stood in its place.* A turn's functions narrow every handle they are given
      (decision 7), so the whole suite runs through the set on every run, and a
      statement outside it fails a test. That is the comparison in one direction.
    - *What was missing.* The other direction: a statement in the set that nothing forms
      any more stays accepted, and nothing reports it. And the set cannot be made again
      from a recording.
    - *The choices.* (a) Build the recorder as the plan says, outside the product: a
      module preloaded into the suite's processes that records what the SQLite driver
      prepares under a turn's functions, and a comparison with the set. About 150 lines,
      a full run of the suite to prove it, and a list of function names to keep true.
      (b) Strike it from scope 1, with the above as the reason. (c) A test that holds
      the other direction on every run: each statement in the set is one its named
      source forms. Seven of the ten are written out in their sources, and the three
      updates of a session's row are built at run time by one function a test can call.
      About 60 lines of test, and the set exported for it.
    - *Recommended by the Driver, and chosen:* (c). It runs with the suite, where a
      recorder runs only when someone thinks to run it. Built in the sixth commit.
    - *What it holds, and what it does not.* The Driver's recommendation said it closes
      what the recorder was for. That was too much. It holds that the code which forms
      each statement of the set is in its source. It does not hold that a turn still
      reaches that code, which a recorder would have shown. And the set still cannot be
      made again from a recording: it is changed by hand, when a refused statement or
      this test says so.
14. **Driver: the route is corrected in two places.** As first handed over it ran the
    tree's wrappers under `.claude/hooks/`, and it restored by unzipping the archive's
    database into a bare folder and counting its rows. Validation step 2 says the
    plugin's hooks, and step 5 says another scratch home, by the guide's steps. It now
    runs the plugin's own scripts, with `MIRROR_BIN`, their override, naming this
    checkout's entry. And it copies the scratch home, runs the guide's commands in the
    copy, and reads the result through Mirror: `mirror journeys`, and
    `mirror identity get` for the change of step 3. Two smaller things with them: it
    reads its version from `package.json`, so no `mirror` command runs before the
    scratch home is the one it would open; and its last step checks what its header
    says, that no real home's `front-door.log` gained a line from it.
15. **Driver: the docs say what restoring the copy that remains now costs.** A logged
    prompt no longer replaces the copy, so it holds an older state for longer, and
    restoring it takes back the turns logged since with the write being undone. Until
    this CR it never reached back further than one write. The third commit's docs said
    what the copy holds and not what restoring it loses. REFERENCE, the troubleshooting
    guide, the runtime-interface spec's note on `identity set`, and the decision entry
    now say it, and the guide's steps first copy aside the database they replace.
16. **Navigator, 2026-12-09: v0.45.0-next.1 ships CR233 as a prerelease, before the soak
    ends.** Alisson Vale cut that prerelease for CR234 from `main` while it held CR233's
    six commits, and its note says CR233 is there unclosed. Three paths were offered: let
    it ship, hold publishing until the soak ends, or ask its maintainer. The Driver
    recommended holding. The Navigator chose to let it ship, so anyone on the `next`
    channel joins the soak. Acceptance 15 now holds for a stable release only. What to
    watch for in a home: a `refused:` line in `front-door.log`, and `archive_overdue` in
    `mirror runtime diagnose`.

### Release note draft

> **Mirror no longer copies your whole database on every turn, and archives your home
> about once a day** (CR233). Logging a prompt or a reply, and delivering Mirror's
> context, each copied the database first: about a second, and a full copy, every time
> on a 100 MB home. Those writes now go through a connection that can add a turn's rows
> and keep its bookkeeping, and cannot delete a row or change your identity, a memory's
> text, a task, or a message's words. So they take no copy. Commands that change or
> delete, such as `identity set` and `journey delete`, still take one. That copy now
> reaches further back: a prompt no longer replaces it, so restoring it also takes back
> the turns logged since it was taken. The dated archive
> is now made before the first write after the newest archive is 20 hours old, on every
> runtime, and no longer when a session ends. That write waits a few seconds for it.
> Mirror Desktop makes none. `mirror backup` still makes one whenever you ask, and the
> troubleshooting guide now says how to restore one.

## Evidence

Read on 2026-12-08, at `a584feec` (Mirror 0.44.2). Nothing was reproduced in a test, and
no copy was timed on this machine. The homes' folders and logs were read by name, size,
and count only.

### The copy before every write

- `ts/src/frontDoor/liveBackup.ts`, `openLiveWriteDatabase`: the snapshot, the hash, the
  gate, and the rename. Its header: "The backup is a last-write undo, not an archive".
  `restoreFromBackup` is exported there, and no file in `ts/src` calls it.
- `ts/src/db/backupGate.ts`: "Backup gate for destructive write-parity runs".
- `ts/src/frontDoor/cli.ts`: `runConversationLoggerWrite` runs every
  `conversation-logger` call through `withMirrorWriteDb`, which calls
  `openLiveWriteDatabase` before the command runs.
- `docs/project/decisions.md`, "A host's Conversation writes are narrowed, not
  snapshotted" (2026-10-28): the snapshot "measured 920, 900 and 913 ms" on a 108 MB
  home, and "each snapshot would overwrite the front door's last-write undo with a chat
  message".
  [The MCP server's decision](../../decisions.md#the-mcp-servers-one-write-is-narrowed-instead-of-backup-gated):
  399 ms and a snapshot of about 50 MB for each client launch.
- The production home's `front-door.log`, `conversation-logger` lines per UTC day: 333 on
  2026-12-02, 138 on 12-03, 76 on 12-04, 37 on 12-05, 58 on 12-06, and 182 on 12-07. Its
  `frontdoor-pre-write-backup.db` was 104,882,176 bytes at 14:37 on 2026-12-08.
- `docs/process/troubleshooting.md`, "Recovery — restore the pre-write snapshot": the
  restore by `cp`.

### The archive at session end

- `.pi/extensions/mirror-logger.ts`: the shutdown handler runs `backup --silent` after it
  closes the session. `ts/src/hooks/claude.ts`, `claudeSessionEnd`: the same, after
  `conversation-logger session-end`. `ts/src/hooks/agy.ts` names no session end and no
  backup.
- `docs/product/specs/runtime-interface/index.md`: the Backup row, and "Backup runs at
  session end immediately after the session-end command."
- `ts/src/backup/zipBackup.ts`: `RETENTION_DAYS = 30`, and nothing reads the newest
  archive's age before another is written.
- The production home's archives, by the local date in their names: 3 on 2026-11-27, 7 on
  11-29, 5 on 11-30, 11 on 12-01, 6 on 12-02, 8 on 12-03, 1 on 12-04, 2 on 12-05, 1 on
  12-06, and 7 on 12-07, three of those at 22:28, 22:30, and 22:43. The newest is
  35,264,899 bytes.
- The development home's newest archive is `memory_20261203_114501.zip`. A Pi session
  open since 2026-12-03 wrote to the home later that day and on 2026-12-08, and no
  archive holds either.

### Not measured, not read

- The copy's time on this machine.
- How long `backup --silent` takes on a home this size, and so whether it finishes
  inside the bound a runtime puts on its session-end hook. `claudeSessionEnd`'s comment
  gives Codex 1 s and Grok 1.5 s.
- Which of the commands that open the database through `openLiveWriteDatabase` only add
  rows.
- Whether Mirror Desktop archives a home at all.
- Whether this copy is part of the two to five seconds
  [CR199](cr199-deliver-mirror-context-takes-three-to-seven-seconds-before-every-desktop-turn.md)
  could not account for.

### Planning reads, 2026-12-08

Read at `a584feec`. Two of the items above are now answered.

- **An archive takes 3 to 4 s on the production home.** Its seven archives of 2026-12-07,
  from the second in the name, read just before the snapshot, to the file's modification
  time, when the zip was written: 3, 3, 4, 4, 3, 3, and 3 s, for 35.1 to 35.3 MB. That is
  longer than the bounds `claudeSessionEnd`'s comment gives for Codex and Grok. What a
  runtime does to a hook that outlasts its bound was not observed.
- **The copy is on CR199's path.** `ts/src/mirror/deliverContext.ts`: `deliverMirrorContext`
  calls `openLiveWriteDatabase` when its decision is `full` or `delta`, and
  `forgetMirrorContext` calls it too. How much of CR199's seconds it explains is not
  measured.
- **What a turn's modules write,** by a scan of their statements, not a recording:
  - `conversation/logger.ts`: `INSERT` into `conversations` and `messages`, an upsert of
    `runtime_sessions`, `UPDATE conversations` (title and metadata, `ended_at`), and
    `UPDATE messages` (its conversation, its metadata).
  - `conversation/sessionComposites.ts`: `UPDATE runtime_sessions`, and
    `DELETE FROM runtime_sessions WHERE session_id = ?` for the default session's row.
  - `mirror/runtimeSession.ts`: `INSERT` and `UPDATE` of `runtime_sessions`.
  - `observability/llmCalls.ts`: `INSERT INTO llm_calls`.
  - `memory/reinforcement.ts`: `INSERT INTO memory_access_log`, and `UPDATE memories` for
    `last_accessed_at` and `use_count`.
- **Who opens a live database for writing.** `openLiveWriteDatabase` from six places in
  `ts/src/frontDoor/cli.ts`, the journey and persona calls, `learnFromConversations.ts`,
  `deliverContext.ts`, and `ts/src/hooks/agy.ts` (`agySessionStart`, `agyStop`);
  `openDatabaseForConversationWrites` from `conversation/hostCalls.ts`; and
  `openDatabaseForLedgerAppend` from the MCP server.
- **What the hooks send each turn.** `conversation-logger user-prompt` and `stop`.
  `log-user` and `log-assistant` log the same by arguments.
- **The production home's calls on 2026-12-07, by family:** `conversation-logger` 182,
  `mirror` 136, `welcome` 90, `ext` 62, `build` 49, `identity` 12, `backup` 7, `journey` 6.
  The log records the family, not the subcommand.
- **A background process has one precedent,** in `.pi/extensions/mirror-logger.ts`, which
  starts one detached child. The core starts none.
- **Who states today's behavior.** `REFERENCE.md`, `docs/process/troubleshooting.md`,
  `docs/product/specs/runtime-interface/index.md`, `docs/product/architecture.md`, and
  `docs/reference/configuration.md`. `ts/test/pi/mirrorLoggerExtension.test.ts` names the
  session-end `backup --silent`, and `ts/test/mirror/deliverContext.test.ts` and
  `ts/test/frontDoor/mirrorModeCli.test.ts` name the copy on a turn's path.

### Review reads, 2026-12-08

Read at `a584feec`, for the review.

- **The authorizer.** Node's documentation for 24.x: `database.setAuthorizer(callback)`,
  "Added in: v24.10.0". `package.json`: `"node": ">=24"`. The workflows set up Node 24.
- **The upsert.** `CONVERSATION_INSERT` in `ts/src/db/database.ts` is anchored at its
  start and not at its end. Run against it,
  `INSERT INTO messages (id, content) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET content = excluded.content`
  was accepted, and `INSERT OR REPLACE` and `INSERT … SELECT` were refused.
- **The session row's upsert,** in `conversation/logger.ts`: `INSERT INTO runtime_sessions`
  … `ON CONFLICT(session_id) DO UPDATE SET` `conversation_id`, `interface`, `persona`,
  `journey`, `active`, `closed_at`, and `updated_at`.
- **The scan's `DELETE`.** `resetSessionOrientation` is called from `sessionStartFast` and
  from the session start beside it in `conversation/sessionComposites.ts`, and from
  nowhere else.
- **A failed prompt log.** `handleUserPromptHook` catches every error and answers
  `failed`, and the `user-prompt` command drops the answer: "The hook is silent and
  always exits 0, whatever the outcome."
- **What `diagnose` counts.** `front_door_errors` counts the lines of `front-door.log`
  whose level is `ERROR`.
- **Restoring an archive.** REFERENCE's Backup section documents
  `mirror runtime backup --verify` and says recovery is manual, in one sentence: stop the
  sessions, move the database files aside, extract the backup, rerun `runtime status`.
  The troubleshooting guide has commands for the pre-write copy and none for an archive.
  This was first recorded as found in no doc: the search had missed REFERENCE's sentence.
- **Hook limits the plugin declares.** `plugins/mirror-mind/hooks/hooks.json`:
  `SessionStart` 300 s and `UserPromptSubmit` 30 s. `plugins/mirror-mind/hooks.json`:
  60, 15, and 30 s.
- **The Windows job** runs `installKind.test.ts`, `packageStrategy.test.ts`, and
  `mirrorNodeRule.test.ts`.
- **Tests that run through a narrowed writer.** `ts/test/db/conversationWriteHandle.test.ts`
  and `ts/test/db/ledgerOpen.test.ts`.

### Implementation, 2026-12-08: the archive check (the first of three commits)

Built on `main`. The session end's archive and the copy before a turn's write are as
they were: they are the second and third commits.

- **The rule,** `ts/src/backup/archiveDue.ts`: `archiveIsDue`, `newestArchiveInstant`,
  and `archiveIfDue`, which makes the archive as `mirror backup --silent` does and
  answers `not_due`, `made`, or `failed`.
- **The step,** `ts/src/frontDoor/archiveStep.ts`: `archiveBeforeWrite` runs the rule and
  writes the log line, and `withArchiveStep` names it for as long as a command runs.
  `ts/src/frontDoor/liveBackup.ts` runs the named step where a live write opens.
  `main` in `ts/src/frontDoor/cli.ts` and `runAsEntry` in `ts/src/hooks/main.ts` name it.
- **The finding,** `archiveOverdueFindings` in `ts/src/runtime/diagnose.ts`.
- **Tests,** written before the rule and the finding, and with the step:
  `ts/test/backup/archiveDue.test.ts` (11), `ts/test/frontDoor/archiveStep.test.ts` (10),
  `ts/test/frontDoor/archiveStepCli.test.ts` (8, through the real front door, two writers
  at once among them), five in `ts/test/runtime/diagnose.test.ts`, and one in
  `ts/test/hooks/agy.test.ts`: an Antigravity Stop makes the archive and keeps stdout to
  its contract.
- **What the step changed elsewhere.** Three tests counted the lines of `front-door.log`
  or the files of `backups/` on a home never archived. They now start from a home
  archived a moment ago (`ts/test/helpers/recentArchive.ts`). A fourth, "a journey that
  cannot be created is refused in one line, and nothing is written", failed under scope
  4's first placement and is the reason for decision 1 above. It passes unchanged.
- **The Windows job** runs the rule's and the step's tests. It has not run yet.
- **Docs.** REFERENCE (Data at rest, Backup, the finding's code) and the troubleshooting
  guide's new restore, whose commands were run once on a scratch home: the archive
  verified, and the restored home read as it had before the archive.

Checks, on the Driver's machine, Node 26.13.1:

- `npm run typecheck`, clean. `npm run lint`, one warning, in
  `ts/test/scripts/testTempHomes.test.ts`, which this work does not touch.
- `npm test`: 4,043 tests, 4,040 passed, 3 skipped, none failed.
- `checkPackContents`, `checkDocLinks`, `checkSkillCommandParity`,
  `buildClaudePlugin --check`, and `checkRetiredSurfaces`, clean. The last reads the git
  index, where the new files are not yet.
- The migration and bootstrap parity proofs, and the four end-to-end smokes, passed.
  `smoke_mirror_mcp.sh` passed.

Two gates were not green, and neither was this work's:

- **`smoke_npm_package.sh` failed five checks, on `main` too.** Its host probes filed a
  Conversation under `smoke-journey` and `j`, which no journey had, and since `31333343`
  (CV9.DS11.US2, 2026-12-02) the host calls refuse that: `unknown_journey`. CI's `smoke`
  job had failed at this step since the push of `a584feec` on 2026-12-03 (run
  47088663437). The Navigator had it mended first, in `2a725bbc`: the probes make their
  journeys with `addJourney`. With this work the smoke passes, 112 checks.
- **`smoke_claude_plugin.sh` fails its missing-hook step on this machine,** which has a
  global `mirror-hook`:
  [CR172](cr172-the-claude-plugin-smoke-fails-beside-a-global-mirror-hook.md). It was not
  run on a tree without this work.

One thing the suite did to a real home. `npm test` writes a row into the developer's
real home
([CR182](cr182-the-consult-replay-test-writes-a-row-into-the-developer-s-real-home.md)).
That write now runs the archive step, and the development home's newest archive was
five days old: the first run made `memory_20261208_215543.zip` there, in 3.8 s, as its
`front-door.log` records. It is a whole, valid archive, and it was left where it is.
Until CR182 is mended, a suite run archives the developer's home whenever one is due.

### Implementation, 2026-12-08: a session's end (the second of three commits)

Built on `main`, after the archive check was pushed in `5756aa8a`.

- **The change.** `claudeSessionEnd` in `ts/src/hooks/claude.ts` and the shutdown handler
  in `.pi/extensions/mirror-logger.ts` close the session and no longer run
  `backup --silent`. `mirror backup` is as it was.
- **Tests.** `ts/test/hooks/hooks.test.ts`, "the session-end hook closes the session and
  makes no archive", written first. Against the hook as it was, it failed for the reason
  this CR names: a home archived an hour before gained a second archive at the session's
  end. `ts/test/pi/mirrorLoggerExtension.test.ts` now holds that the close is the last
  command a shutdown runs.
- **Docs.** The runtime-interface spec's event table has four rows and says no runtime
  owes Mirror a backup. Its four per-runtime tables say "Session end". Two sentences
  that had the backup follow the close say what the hook does now, and Grok's
  measurement keeps its record that the backup was written then.
  `docs/reference/configuration.md` names the dated archive among what `backups/` holds.
- **Checks.** `npm run typecheck` clean, `npm run lint` with the same one warning,
  `npm test` 4,046 tests with 4,043 passed and 3 skipped, the four repository checks
  clean, and the conversation lifecycle, MCP, and npm package smokes passed.

The push of the first commit, on CI (run 48177497070, `5756aa8a`): all four jobs
succeeded. `smoke` is green on `main` again, and `windows-install-kind` ran the archive
check's two test files. The push of this one (run 48183331230, `8dc7f8c9`): all four
jobs succeeded.

### Implementation, 2026-12-08: the turn writer (the third of three commits)

Built on `main`, after the session end's change was pushed in `8dc7f8c9`.

**The recording.** For one run of the whole suite, every statement a writable handle
prepared or executed was written to a file with its call stack, when the stack held one
of the turn's functions: the four logger functions, `runDoorman` and the two it hands
to, `forgetDoormanDelivery`, the two Antigravity handlers, and the two host calls. The
instrument was temporary and is not in the tree. It recorded 3,884 statements: 27
distinct reads, none beginning with `WITH`, two transaction statements, and nine
writes.

| Statement | From |
|---|---|
| `INSERT INTO conversations (…) VALUES (…)` | `getOrCreateSessionConversation` |
| `INSERT INTO messages (…) VALUES (…)` | `addMessage` |
| `INSERT INTO llm_calls (…) VALUES (…)` | `logLlmCall`, for the doorman |
| `INSERT INTO runtime_sessions … ON CONFLICT(session_id) DO UPDATE SET …`, seven columns | `getOrCreateSessionConversation` |
| `INSERT INTO runtime_sessions … ON CONFLICT(session_id) DO UPDATE SET …`, nine columns | `upsertRuntimeSession` |
| `UPDATE conversations SET title = ?, metadata = ? WHERE id = ?` | `setProvisionalTitle` |
| `UPDATE messages SET metadata = ? WHERE rowid = ?` | `claimQueuedPrompt` |
| `UPDATE runtime_sessions SET metadata = ?, updated_at = ? WHERE session_id = ?` | `updateRuntimeSessionColumns` |
| `UPDATE runtime_sessions SET persona = ?, updated_at = ? WHERE session_id = ?` | `updateRuntimeSessionColumns` |

The set holds these and one more, unrecorded: the update of both columns at once, which
`updateRuntimeSessionColumns` forms when given both.

**What was built.**

- **The turn writer,** `ts/src/db/database.ts`: `TURN_WRITES` and `SESSION_UPSERTS`, each
  statement matched whole after normalizing; `narrowToTurnWrites`, a view of any writable
  handle; `openDatabaseForTurnWrites`; and `StatementRefusedError`.
- **Mirror Desktop's writer,** same file: `CONVERSATION_INSERT` is anchored at its end,
  and the two session upserts are accepted by their whole text.
- **The opener,** `openLiveTurnDatabase` in `ts/src/frontDoor/liveBackup.ts`: the step the
  process named, then the turn writer, and no snapshot.
- **Who uses it.** `withTurnWriteDb` in `ts/src/frontDoor/cli.ts`, for
  `conversation-logger user-prompt`, `stop`, `log-user`, and `log-assistant`
  (`isTurnLoggerCommand`) and for `mirror doorman`; `deliverMirrorContext` and
  `forgetMirrorContext` in `ts/src/mirror/deliverContext.ts`; and the two Antigravity
  handlers in `ts/src/hooks/agy.ts`.
- **The refusal's record:** `failure` and `errorDetail` in
  `ts/src/frontDoor/frontDoorLog.ts`, `refused` in the logger's result, and the line the
  logger's route writes.

**Tests.**

- `ts/test/db/turnWriteHandle.test.ts`, written first: the accepted list, nine refused
  classes with a test each, `exec`, a real write, the refusal's text, and the view.
- `ts/test/db/conversationWriteHandle.test.ts`: six statements added to its refused
  list. Against the rule as it was, the first failed for the reason scope 2 names:
  `INSERT INTO messages … ON CONFLICT(id) DO UPDATE SET content = …` was accepted.
- `ts/test/frontDoor/turnWriterCli.test.ts`, through the real front door: a prompt and
  its reply take no copy; they leave another command's copy as it was; `log-user` and
  `log-assistant` take none; a session's start and end still take it; and with a
  `backups` that is a file, two prompts are logged, with one `archive_failed` line that
  is not an error.
- `ts/test/frontDoor/turnRefusal.test.ts`: a refused prompt log exits 0 and is one error
  line in the refusal's words, holding no word of the prompt, and `front_door_errors`
  counts it; a refused reply log says so on stdout and in the log; a failure that is
  not a refusal writes no line.
- `ts/test/mirror/deliverContext.test.ts` asserted the copy after a delivery. It now
  asserts the home has no `backups/` at all. `ts/test/hooks/agy.test.ts` holds the same
  for an Antigravity delivery and Stop.
- With the turn's functions narrowed, the whole suite ran through the set: no statement
  was refused.

**Docs.** REFERENCE's Data at rest: which writes take the copy, and what the turn writer
can and cannot do. The troubleshooting guide: what the copy now holds, and a new entry
for a refused statement. `docs/product/architecture.md`. The decision entry, "A turn's
writes are narrowed, not snapshotted, and a home is archived before a write".

**Checks,** on the Driver's machine, Node 26.13.1: `npm run typecheck` clean;
`npm run lint` with the same one warning; `npm test` 4,070 tests with 4,067 passed and 3
skipped; the four repository checks clean; the two parity proofs, the four end-to-end
smokes, the MCP smoke, and the npm package smoke (112 checks) passed. One run of the
suite failed one test, "MIRROR_TEST_FRONT_DOOR_DELAY_MS delays the exec only under
MEMORY_ENV=test", which races a timer
([CR220](cr220-the-delay-knob-test-fails-ci-on-a-slow-runner.md)). It passed three times
alone and in every run after.

**The route.** [`cr233-route.sh`](cr233-route.sh) is the Validation section's eight steps
as one script on a scratch home. The Driver ran it at this tree: 19 checks, all ok. It
is the Navigator's to run before `validated`. The soak of acceptance 15 has not begun.

**Found, and not mended here.** The MCP server's writer accepts a statement that begins
with `WITH`, as a read. Run against a scratch database,
`WITH x AS (SELECT 1) DELETE FROM conversations` was accepted and deleted the row. The
plan left that writer unchanged, so it is as it was, and the Navigator decides where it
is mended. He decided the next day: here, in a fourth commit (below).

### Implementation, 2026-12-09: the MCP server's writer (a fourth commit)

Built on `main`, after the turn writer was pushed in `fbf61668`.

**What was run first,** against a scratch database, through
`openDatabaseForLedgerAppend` as it stood at `fbf61668`. Each of these was prepared and
ran:

| Statement | What it did |
|---|---|
| `WITH x AS (SELECT 1) DELETE FROM conversations` | deleted the one conversation |
| `WITH x AS (SELECT 1) UPDATE conversations SET title = 'Rewritten'` | rewrote its title |
| `WITH x AS (SELECT 1) INSERT INTO conversations (…) VALUES (…)` | added a conversation |
| `INSERT INTO llm_calls (…) VALUES (…) ON CONFLICT(id) DO UPDATE SET role = …, session_id = …` | rewrote a ledger row, and the marker the wallet guard counts by |

`INSERT INTO llm_calls (…) SELECT … FROM conversations` passed the rule as well, and
failed afterwards on a constraint of the probe's own making. `INSERT OR REPLACE`,
`REPLACE INTO`, a second statement, and a `PRAGMA` were refused.

Nothing in Mirror formed any of these. The server's only statement through the handle is
`logLlmCall`'s append; its tools read through a connection the driver itself opens
read-only. So this was a handle that did not hold what its decision says it holds, and
not a path anything took.

**What was built.** In `ts/src/db/database.ts`, `LEDGER_APPEND` is the text `logLlmCall`
forms, normalized, and `assertLedgerStatement` accepts a statement equal to it or one
`SELECT`. `TURN_WRITES` names the same constant, so that statement has one text for both
writers. Nothing else in the handle changed: it still has no `exec`.

**Tests,** written first, in `ts/test/db/ledgerOpen.test.ts`:

- A write behind a `WITH` is refused, four of them, and so is a read behind one. The
  conversation and the ledger row are as they were. Against the rule as it stood, this
  failed on the first statement: no refusal.
- The append with an upsert behind it, with `RETURNING`, as `INSERT … SELECT`, with a
  subquery for a value, with another column list, and as `DEFAULT VALUES` is refused. This
  failed first on the upsert.
- `logLlmCall` writes its row through the handle. It passed before and passes after: it
  is there for the day the two texts differ (decision 12).

The MCP suites and the observability suite pass as before, 178 tests with 2 skipped, and
so does the MCP smoke.

**Docs.** The decision that made this writer is amended in
[its own entry](../../decisions.md#the-mcp-servers-one-write-is-narrowed-instead-of-backup-gated),
and CR233's entry says the same in its third point.

**Checks,** on the Driver's machine, Node 26.13.1, on a tree with this commit alone:
`npm run typecheck` clean, and `npm test` 4,073 tests with 4,069 passed, 3 skipped, and 1
failed. The failure was `repair-encoding --apply: zip backup first, one transaction, then
nothing left to repair`, which has depended on the clock since the first commit. It is
not this commit's, and it is mended in the commit after this one.

The push of the third commit, on CI (run 48266457323, `fbf61668`): all four jobs
succeeded.

### Implementation, 2026-12-09: the delivery, read against the plan (a fifth commit)

After the third commit was pushed, the Driver read the plan's scope, acceptance, and
validation against what was delivered. Five things were short of it. Four are closed
here, and the fifth is the Navigator's to decide (decision 13).

**Acceptance 1 and 4 had less evidence than they name.**

- *Acceptance 1, a doorman delivery.* The suite held it for a host's call and for
  Antigravity's hook, and not for `mirror doorman` by command or through Claude Code's
  hook. `ts/test/frontDoor/mirrorModeCli.test.ts` and `ts/test/hooks/claudeInject.test.ts`
  now assert that a delivery leaves no copy. Run against the tree before the third
  commit (`8dc7f8c9`), both fail for the reason this CR names: the delivery had written
  `frontdoor-pre-write-backup.db`.
- *Acceptance 4, the commands that keep the copy.* The suite held it for `identity set`
  and for a session's start and end. It now holds it for the other three by name:
  `seed` (`seedCli.test.ts`), `consolidate apply` (`cultivationCli.test.ts`), and
  `journey delete` (`journeyDeleteCli.test.ts`), each one assertion in a test that
  already ran the command. They pass as written: nothing in those commands changed.

**The route** (decision 14). Run at this tree, under macOS's bash 3.2: 24 checks, all
ok. The development home's `front-door.log` held 10,593 lines before the run and after.

**Two tests depended on the clock, since the first commit.** `repair-encoding --apply`
and `conversation-logger repair-journeys --apply` take a dated archive of their own
before they repair. On a home never archived, the front door now makes the home's
archive first, and the repair makes its own a moment later. Both are named to the
second. Within one second the second file replaces the first, and two tests in
`ts/test/frontDoor/dbSafetyToolsCli.test.ts` took the one file they found for the
repair's. Across a second's boundary there are two files, and both tests fail. One did,
once, in a full run on 2026-12-09. The Driver's earlier full runs and the three CI runs
since the first commit had passed it. Made certain with a 120 MB database, where the
two archives were three seconds apart, both failed: the repair printed one archive's
name and the test read the other's. They now start from a home archived a minute
before, as the first commit's other tests of this kind do, and they pass with that
database too.

**Seen there, and left as it is.** A command that takes a dated archive of its own
makes two when the home's is due: the home's, then its own, of the same state. With
the 120 MB database the home's took 2.4 s and the repair's came three seconds after
it. Acceptance 8 holds those commands' archives as they were, so nothing is changed.
Whether a command's own archive should count as the home's is the Navigator's to say.

**The copy that remains** (decision 15). Run on a scratch home before the guide was
changed: an identity edit, then a prompt and its reply, then the guide's steps. Before
the restore the home held the edit and two messages. After it, neither. The copy made
aside held both.

**Acceptance, and where each is held.**

| | Held by |
|---|---|
| 1 | `turnWriterCli` (a prompt, a reply, the older forms), `mirrorModeCli` (the doorman by command), `claudeInject` (through Claude Code's hook), `agy` (Antigravity's delivery and Stop), `deliverContext` (a host's call) |
| 2 | `turnWriteHandle`, a test for each class |
| 3 | `TURN_WRITES` and `SESSION_UPSERTS` in `ts/src/db/database.ts`; decision 7; the suite passes with no statement refused; `turnWriteSources`, since the sixth commit, for the other direction |
| 4 | `identityWriteCli` and `turnWriterCli` (`identity set`, a session's start and end), `journeyDeleteCli`, `seedCli`, `cultivationCli` |
| 5 | `archiveDue` (19 and 21 hours, no archive, an archive dated ahead), `archiveStepCli` (a read, a turn's command, a host's call) |
| 6 | `archiveStepCli`, two writers at once; `archiveDue`, two archives in one second |
| 7 | `archiveDue` (a folder that cannot be written, a link whose folder is gone, nothing left behind), `archiveStep` (one line a day, not an error line), `turnWriterCli` (`front_door_errors` does not count it) |
| 8 | `hooks` (the session-end hook), `mirrorLoggerExtension` (Pi's shutdown). These held it only for a home whose archive was not due. Since the debt paid on 2026-12-23: `hooks` and `archiveStepCli`, with an archive due, for the hooks' form and Pi's |
| 9 | `diagnose`, five tests |
| 10 | `archiveStep` and `archiveStepCli` |
| 11 | `conversationWriteHandle`; the host calls' suite, unchanged |
| 12 | `turnRefusal` |
| 13 | the troubleshooting guide's steps, run by the route's step 5 |
| 14 | the checks below, and CI |
| 15 | not begun: the Navigator's, before release |

Not held by a test: a refusal thrown by `mirror doorman` reaching `front-door.log`
through the front door's own catch. `errorDetail`, which gives that line its words, is
tested alone. No statement of a turn is refused today, so the front door itself cannot
be made to refuse one without a seam built for the test.

**What reached a real home.** One line, by the Driver: `mirror --version`, run from the
shell to see which install the PATH names, is a line in the development home's
`front-door.log`. And the suite, as before this CR: each full run leaves six lines
there, through the repository's `.env`, whether or not the shell names a home. Two are
`consult`'s, whose row
[CR182](cr182-the-consult-replay-test-writes-a-row-into-the-developer-s-real-home.md)
records. The others are `init`, a run with no command, `week`, and `build`, and the
first three are error lines, which `runtime diagnose` counts as `front_door_errors`. A
soak on that home will show them. None is a refusal.

**Checks,** on the Driver's machine, Node 26.13.1, on the tree with both commits:
`npm run typecheck` clean; `npm run lint` with the same one warning; `npm test` 4,073
tests with 4,070 passed and 3 skipped, and no `mirror-*` folder left in the temp
directory that was not there before; the four repository checks clean; the two parity
proofs, the four end-to-end smokes, the MCP smoke, and the npm package smoke (112
checks) passed.

### Implementation, 2026-12-09: each statement held to its source (a sixth commit)

Built on `main`, after the fourth and fifth commits were pushed in `1ef84c67`. It is
decision 13's third choice.

- **The test,** `ts/test/db/turnWriteSources.test.ts`, three tests.
  - Each statement in the set is one of the strings its sources write out whole, or one
    of the three that `updateRuntimeSessionColumns` builds. The test calls that function
    with each choice of its columns, through a handle that notes what is prepared.
  - A set with two statements more, one that nothing forms and one that is the
    beginning of a longer statement in a source, is answered with exactly those two.
  - The three built at run time are in the set, and are written out nowhere.
- **Whole strings, read by the parser.** The estimate said seven statements would be
  looked for as text in their sources. Looked for that way, one of the set's statements
  is found inside another: `compareAndSwapRuntimeSessionMetadata`'s statement begins,
  word for word, with the update of a session's metadata. That is the fault this CR
  mends in two writers, and the test would have made it a third time. So the test reads
  each source through the TypeScript parser, and takes its string literals and its
  templates with nothing substituted. A piece of a longer statement is not one, and
  neither is a statement quoted in a comment. `typescript` was already a development
  dependency, and this is its first use by a test.
- **The export,** `turnWriterStatements` in `ts/src/db/database.ts`: a copy of the set,
  each statement as it is matched.
- **Seen to fail for its reason,** twice, on trees since put back. With an eleventh
  statement added to the set, and with `claimQueuedPrompt`'s statement changed in its
  source, the test failed and named the statement.

**Checks,** on the Driver's machine, Node 26.13.1: `npm run typecheck` clean;
`npm run lint` with the same one warning; `scripts/test_leaves_nothing.sh`, the suite as
CI runs it, 4,076 tests with 4,073 passed and 3 skipped, and nothing left behind; the
five repository checks and `checkTestTempHomes` clean; the two parity proofs, the four
end-to-end smokes, the MCP smoke, and the npm package smoke (112 checks) passed.

The push of the fourth and fifth commits, on CI (run 48279338654, `1ef84c67`): all four
jobs succeeded.

The push of this commit, on CI (run 48283975154, `a4dd8874`): all four jobs succeeded.

### Validation, 2026-12-09

**Accepted by the Navigator on 2026-12-09.** He ran [`cr233-route.sh`](cr233-route.sh) on
his machine at `a4dd8874` (Mirror 0.44.2, Node 26.13.1), at 17:56 CET: 24 checks, all ok,
across the Validation section's eight steps. Among them:

- a logged prompt and reply left the copy as it was;
- at 21 hours a prompt made an archive, and at 19 hours none;
- that archive, restored into a second home by the troubleshooting guide's steps, held
  the turns and the identity change written before it, and not the prompt that made it;
- a session's end made no archive;
- with `backups/` unwritable, two prompts were logged, the failure was one INFO line,
  and `runtime diagnose` reported `archive_overdue`;
- no real home's `front-door.log` gained a line.

**The soak (acceptance 15) has begun.** A minute after the route, at 17:58 CET, the
development home made its first archive under the new rule, `memory_20261209_175810.zip`,
in 1.7 s, before a `mirror` command wrote. Its `front-door.log` held no `refused:` line.

**Before `done`:** the soak, at least a day of ordinary use on Pi and on Claude Code with
no `refused:` line; the debt review; and the note to Mirror Desktop's maintainers.

### The soak, read on 2026-12-21: it has not run yet

The Navigator counted the development home's `refused:` lines on 2026-12-21: none. Read
with it, by counts and names only:

- **The development home,** which runs this checkout, logged on two days since
  2026-12-09: 61 lines on the 9th, most of them this CR's own working session, and 4 on
  the 21st. No conversation was started there after the 9th. Its two archives under the
  new rule were made on the 9th (1.7 s) and the 21st (1.8 s).
- **The production home** is where the ordinary use went: 54 conversations on Pi and 1
  on Claude Code since the 9th, and 1,819 `front-door.log` lines. It runs the global
  install, 0.44.2, which holds no CR233 code: none of those lines is an archive line,
  and its 39 archives since the 9th are the old session-end ones.

So "no `refused:` line" is true and shows nothing yet. Acceptance 15's day of ordinary
use on this code has not happened. v0.45.0-next.1, on npm's `next` since 2026-12-09,
carries all six of CR233's code commits, and no schema change from 0.44.2.

**Navigator, 2026-12-23: the soak runs on the development home,** as acceptance 15 is
written. Two ways were offered: the production home on the prerelease for a day or two,
which the Driver recommended because the ordinary use is there, or a day on the
development home. Read that day, the development home had made two more archives under
the rule, on the 21st and the 23rd, 1.8 s each, each before a `mirror` command wrote,
and still held no `refused:` line and no error line since the 9th.

### Debt review, 2026-12-21

1. **A session's end makes the archive when one is due.** The rule says a session's end
   makes no archive, and acceptance 8 says so for Pi and the plugin's hook. The tests and
   the route held it only for a home whose archive was not due. The archive step runs
   where a live write opens, and a session's end opens one, so when it is the first write
   after the archive falls due, it makes the archive first. Reproduced on a scratch home
   of 121 MB through `claude:session-end`, the hook Codex and Grok run: the archive took
   2.3 s and the hook 3.1 s. Codex runs that hook under 1 s and Grok caps it at 1.5 s.
   Killed at 2.2 s, the session was not closed, and nothing was left on disk: the
   snapshot's folder lived from 0.17 to 0.45 s, and the zip is compressed in memory and
   written at the end. The next write makes the archive, and session maintenance closes
   a conversation it finds orphaned, so nothing is lost for good; a close arrives late.
   It happens when a session's end is the first write after the archive falls due: on
   Codex, a daemon reaping an idle thread thirty minutes after the last prompt.
   Recommendation: **pay now.** A session's end, `session-end` and `session-end-pi`,
   opens without the archive step, and the next write makes it. The logger's route
   already chooses a handle by subcommand. Tests first: with an archive 21 hours old, a
   session's end through the CLI and through the hook makes none, and the next prompt
   makes one. About twenty lines.
2. **A turn whose log fails for any reason but a refusal still leaves no line**
   (decision 10). A prompt lost to a locked database, for one, is an INFO line with
   `exit=0`, like a logged one. It is older than this CR and wider than it, and the fix
   changes what `runtime diagnose` counts for everyone. Recommendation: **capture** as
   CR235 in RS010. Revisit trigger: a turn missing from `mirror conversations` with no
   line saying why, or the next pull of RS010.
3. **The suite writes into the developer's real home, and now archives it.** Each
   `npm test` run leaves lines in the development home's `front-door.log`, three of them
   error lines that `runtime diagnose` counts as `front_door_errors`. On 2026-12-09 there
   were nine. One test identified: `initCli.test.ts` runs `init` with no home (`exit=2`).
   And since the first commit, a run makes that home's archive when one is due, as
   `memory_20261208_215543.zip` was. Recommendation: **defer to
   [CR182](cr182-the-consult-replay-test-writes-a-row-into-the-developer-s-real-home.md),
   widened** to these lines and the archive. Revisit trigger: CR182's planning.
4. **The pre-write copy that remains reaches further back, and nothing restores it.**
   Restoring it now takes back the turns logged since, as the docs say (decision 15).
   `restoreFromBackup` in `ts/src/frontDoor/liveBackup.ts` has no caller, and the guide's
   steps, which now copy the database aside first, are no longer its operator form.
   Recommendation: **defer to
   [CR227](cr227-full-copies-of-the-database-land-wherever-backups-leads.md),** which
   decides where Mirror's copies go, and can decide whether this one still earns its
   cost. Revisit trigger: CR227's planning.
5. **A command that takes an archive of its own makes two when the home's is due**:
   `repair-encoding --apply` and `conversation-logger repair-journeys --apply` make the
   home's, then their own, of the same state. Recommendation: **no action.** The commands
   are rare, the second archive costs seconds, acceptance 8 kept those archives as they
   were, and counting one command's archive as the home's would tie two paths together
   to save one file.
6. **Three narrowed writers, each keeping its statements as text by hand.**
   Proportionality: the turn writer is a set of ten statements, a view, and a test that
   holds each to its source; a turn's statement that changes fails a test either way.
   SQLite's authorizer would replace all three with rules by table and column.
   Recommendation: **no action**: the exclusion already holds it, with its trigger, the
   supported Node reaching 24.10.
7. **The cut cannot be measured from the log.** The exclusion says to revisit a
   session's start and end keeping the copy "when the cut is measured", and a
   `conversation-logger` line carries no subcommand, so a session's start and a prompt
   read the same. Estimated instead from the production home: two copies a session, a
   start and an end, at 55 conversations in twelve days, is about nine a day, against
   the 182 logger writes, each with its copy, measured on 2026-12-07. Recommendation:
   **no action.** The estimate answers the trigger, and a precise count is not worth a
   field in every line.

Checked, and nothing found: the two comments left unedited during the third commit
(`mirrorModeRoute.ts`, the Pi extension) still say what the code does.

**Navigator decision, 2026-12-23:** every recommendation accepted. Finding 1 is paid now.
Finding 2 is captured as
[CR235](cr235-a-turn-whose-log-fails-leaves-no-line-saying-so.md). Finding 3 is deferred
to [CR182](cr182-the-consult-replay-test-writes-a-row-into-the-developer-s-real-home.md),
widened to the log's lines and the archive. Finding 4 is deferred to
[CR227](cr227-full-copies-of-the-database-land-wherever-backups-leads.md), which records
it. No action on findings 5, 6, and 7.

### The debt paid, 2026-12-23: a session's end makes no archive when one is due

Finding 1. Built on `main` at `96496287`.

- **The change.** `withoutArchiveStep` in `ts/src/frontDoor/archiveStep.ts`: for as long
  as its work runs, no live write makes the archive, whoever named the step, and the
  step is put back after. `runConversationLoggerWrite` in `ts/src/frontDoor/cli.ts` runs
  a session's end inside it, by subcommand (`isSessionEndCommand`: `session-end` and
  `session-end-pi`). A session's end still opens behind the pre-write copy. The archive
  stays due, and the next write makes it.
- **Tests, written first.**
  - `ts/test/frontDoor/archiveStepCli.test.ts`, for the hooks' form and for Pi's: a
    prompt, the archive set 21 hours back, then the session's end. The session is
    closed, no archive is made, and the next prompt makes it. Against the code as it
    was, both forms failed: the end had made the archive.
  - `ts/test/hooks/hooks.test.ts`: the session-end hook's test now runs twice, an hour
    after the last archive and when one is due. The second failed first, on a second
    archive in `backups/`.
  - `ts/test/frontDoor/archiveStep.test.ts`: work set apart inside a command makes no
    archive, and the command's step is back for its next write, after a throw too.
- **Measured,** on a scratch home of 121 MB, through `claude:session-end`, with an
  archive due. Before: the hook took 3.1 s, 2.3 s of it the archive. After, three runs:
  741, 689, and 668 ms, no archive, the session closed. The next prompt then took 2.6 s
  and made the archive in 2.2 s. A prompt with nothing due took 0.34 s, and start-up
  alone 0.33 s.
- **The route** holds it in step 6: the archives are set 21 hours back, the session-end
  hook runs, the session is closed, no archive is made, and the next prompt makes it.
  26 checks, all ok, under bash 3.2. Run on the tree before the change, step 6 says
  `NOT OK` and the route exits 1.
- **Docs.** REFERENCE's Data at rest, the decision entry's tenth point, and the
  runtime-interface spec's account of a session's end say it. The hook's comment and
  the Pi extension's say it where the close is run.

**Seen while measuring, and not acted on.** A session's end still takes the pre-write
copy before it closes anything, and that copy has to fit the same bound. On the 121 MB
scratch home the whole hook took about 0.7 s, inside Codex's 1 s. On the Navigator's
production home the copy alone measured 0.9 s (the decision that narrowed a host's
writes records it), which with start-up is past 1 s. Not reproduced there: that home
is used on Pi, and Pi's bound on a shutdown was not measured. When it is cut, nothing is
lost: session maintenance closes the conversation as an orphan later. It bears on the
exclusion that keeps a session's start and end behind the copy.

Captured the same day, at the Navigator's direction, as
[CR246](cr246-a-sessions-end-copies-the-whole-database-before-it-closes-anything.md),
which measures it on larger scratch homes and with the hook cut at 1 s.

### Note to Mirror Desktop's maintainers, drafted 2026-12-21

**Sent on 2026-12-28,** at the Navigator's word, as
[a comment on PR #88](https://github.com/mirror-mind-ai/mirror/pull/88#issuecomment-8156313633):
shortened, and together with CR226 and CR227's two new counts. The draft stays below as it
was written. What is left before `done` is the soak.

The plan's authority boundaries name three facts to tell them. Checked against the
library, the second is smaller than the plan said: the Conversation writer is internal
to `conversation/hostCalls.ts`, and `lib/desktop.js` exports no handle, so a host cannot
form a statement through it.

> **Mirror Core: what CR233 changes for a host.** Shipped in v0.45.0-next.1, the preview
> cut for CR234.
>
> 1. **`deliverMirrorContext` and `forgetMirrorContext` no longer copy the database
>    before they write.** They write through a connection that can add a turn's rows and
>    keep a session's row, and cannot delete, or change identity, a memory, a task, an
>    attachment, or a message's words. Each delivery saves that copy: about 0.9 s on a
>    108 MB home. CR199, a delivery taking 3 to 7 s, stays open: this removes one of its
>    costs and measures none of the others.
> 2. **Calls through `mirror-mind/desktop` make no dated archive.** Mirror's own
>    processes, the `mirror` CLI and `mirror-hook`, now archive a home before a write once
>    its newest archive is 20 hours old, and no longer when a session ends. A home written
>    only through the library is never archived by Mirror, and `mirror runtime diagnose`
>    reports `archive_overdue` once it has been written after an archive more than two
>    days old. If Nautilus for Mirror wants an archive of its own, that is yours to raise.
> 3. **The connection your Conversation calls write through matches each statement
>    whole.** An INSERT with an upsert or `RETURNING` behind it is now refused. No library
>    call forms one, and the host calls' suite passed unchanged, so a caller sees no
>    change.
> 4. **What to watch for.** None of a turn's statements should ever be refused. If
>    `deliverMirrorContext` or `forgetMirrorContext` throws an error named
>    `StatementRefusedError`, that turn's delivery failed, and it is a defect in Mirror.
>    Its message holds `refused:` and the head of the SQL, never a value from it: please
>    send it to us. For a person on the CLI, the same signals are a `refused:` line in
>    `front-door.log` and `archive_overdue` in `mirror runtime diagnose`. The preview's
>    release note does not name them yet.
>
> Unchanged: every other library call that writes behind the front door's copy keeps
> it, `deleteConversation`'s named backup among them, and `DESKTOP_API_VERSION` stays 1.

### The soak, closed on 2026-12-30

**Navigator, 2026-12-30: the soak is enough as it ran.** He does not run a day on Claude
Code, which acceptance 15 asked for beside the one on Pi. Read that day in the development
home, by counts and names only, since the route on 2026-12-09:

- on Pi, 29 prompts and 28 replies, in 4 conversations on 7 days;
- on Claude Code, 1 prompt and 1 reply, on the 28th;
- in `front-door.log`, 193 lines, none of them a `refused:` line, and 7 archives made
  before a write, none failed.

So for Claude Code the evidence is that one turn, and the route, which logs its turns
through the hook scripts Claude Code runs.

Checked the same day on `main` at `f168fb69`, because RS012 to RS017 had changed the path
this CR narrowed, and Mirror Desktop's maintainer
[asked](https://github.com/mirror-mind-ai/mirror/pull/88#issuecomment-8181124907) whether
they get in its way:

- [`cr233-route.sh`](cr233-route.sh), 26 checks, all ok;
- on a scratch home, through `mirror-mind/desktop`, nine turns: a Conversation held to a
  persona, another persona named for one of its turns and for a Journey's, the folder
  delivered again after `forgetMirrorContext`, and a turn after a Journey's rename and
  after a persona's. No statement was refused, and no turn touched the pre-write copy;
- a Journey's rename and a persona's each took that copy first, as before this CR.

What to watch for, once a stable release carries it, is what decision 16 names.

## Outcome

Done on 2026-12-30. It has been in the previews since v0.45.0-next.1, and its last change
since v0.45.0-next.2. Not in a stable release.
