[< Process](../index.md#process)

# Troubleshooting

Operational issues that have been diagnosed in the wild, with their root causes
and the fixes that addressed them. The goal is twofold: help future users (and
future us) recognize symptoms quickly, and preserve the reasoning behind each
fix so we don't re-debug the same class of problem.

Entries written before CV22.DS10.TS5 name the Python core's code as it was at
the time; the behavior each fix established is kept by the TypeScript core,
and every command below is written for it (`mirror` is the front door — see
[Running a command](../../REFERENCE.md#running-a-command)).

When you resolve a non-trivial bug, add an entry here. Keep entries scoped to
the smallest reproducible cause. Open problems that have a known workaround
but no fix yet are also welcome (mark them `Status: mitigated`).

---

## Contents

- [Gemini CLI runs a Mirror hook that no longer exists](#gemini-cli-runs-a-mirror-hook-that-no-longer-exists)
- [`runtime update` blocks on a migration from a newer version](#runtime-update-blocks-on-a-migration-from-a-newer-version)
- [`runtime update` blocks with `unable to open database file`](#runtime-update-blocks-with-unable-to-open-database-file)
- [Runtime update channel `stable` is not fetched or unavailable](#runtime-update-channel-stable-is-not-fetched-or-unavailable)
- [Changing `.mirror-update-channel` makes the git tree dirty](#changing-mirror-update-channel-makes-the-git-tree-dirty)
- [Welcome shows channel `main` when you expected `stable`](#welcome-shows-channel-main-when-you-expected-stable)
- [`runtime release-notes latest` says release notes were not found](#runtime-release-notes-latest-says-release-notes-were-not-found)
- [Portuguese accents appear as mojibake on Windows](#portuguese-accents-appear-as-mojibake-on-windows)
- [Pi Builder conversations appear without journeys](#pi-builder-conversations-appear-without-journeys)
- [A Builder command refuses with `requires a journey`](#a-builder-command-refuses-with-requires-a-journey)
- [`approve-plan` or `done-item` refuses with "Still to author"](#approve-plan-or-done-item-refuses-with-still-to-author)
- [Concurrent writes fail with `table conversations already exists` or `disk I/O error`](#concurrent-writes-fail-with-table-conversations-already-exists-or-disk-io-error)
- [Hooks skip when a runtime cannot find `node`](#hooks-skip-when-a-runtime-cannot-find-node)
- [`mirror` or `mirror-hook` is not found after installing, or after a Node switch](#mirror-or-mirror-hook-is-not-found-after-installing-or-after-a-node-switch)
- [Pi logger fails silently when `python3` resolves outside the project venv](#pi-logger-fails-silently-when-python3-resolves-outside-the-project-venv)
- [The front door misbehaves: telling it apart, restoring data](#the-front-door-misbehaves-telling-it-apart-restoring-data)
- [`extensions install` writes migrations to the wrong database outside production](#extensions-install-writes-migrations-to-the-wrong-database-outside-production)
- [`extensions install` copies through a symlinked extension path](#extensions-install-copies-through-a-symlinked-extension-path)
- [`extensions install` collapses the runtime skill catalog to one extension](#extensions-install-collapses-the-runtime-skill-catalog-to-one-extension)

---

## Gemini CLI runs a Mirror hook that no longer exists

### Symptom

Gemini CLI sessions stopped being logged, or Mirror Mode context stopped
arriving, after updating Mirror Mind to v0.35.0 or newer. Gemini CLI itself
may say nothing: on 0.61.0, a registered hook whose command is missing is
skipped silently (measured in `gemini -p` on 2026-10-18).

### Root cause

Mirror Mind retired its Gemini CLI integration in v0.35.0
([release note](../releases/v0.35.0.md)); Antigravity is its successor. The
wiring an earlier `mirror init` printed told you to merge four hook entries
into `~/.gemini/settings.json` with absolute paths into the installed package.
Those files no longer ship, so the entries point at nothing. The links
Gemini CLI's `skills link` command created still resolve, so the skills
appear to work while logging and injection do not.

### Fix

Install Antigravity (`agy plugin install "<pkg>/plugins/mirror-mind"`, the
step `mirror init` prints), then delete what the old wiring left:

- in `~/.gemini/settings.json`, the four entries named `mirror-session-start`,
  `mirror-log-user`, `mirror-log-assistant`, and `mirror-session-end`;
- in `~/.gemini/skills/`, the `mm-*` links.

Your home, memories, journeys, and the conversations logged as `gemini_cli`
are untouched. To stay on Gemini CLI a while longer, pin
`npm install -g mirror-mind@0.34.0`, the last release that carries the
integration; `runtime update` will keep offering the newer version.

---

## `runtime update` blocks on a migration from a newer version

**Date:** 2026-05-27
**Status:** fixed after CV9.E2.S3
**Affected component:** `runtime update`, `runtime status`, core migrations
**Severity:** update blocked, no data mutation

### Symptom

A production clone detects a newer stable release, but `runtime update` refuses
before fetching or fast-forwarding:

```text
[✗] status gate: runtime status is not ready
Core migrations: attention needed (... unknown 012_create_operation_run_events)
```

This can happen when the user's database has already been opened by a newer
runtime, such as a development or web surface, while the production clone still
runs older code.

### Root cause

The updater used the current checkout's full `runtime status` as a hard
pre-update gate. Old code cannot recognize migrations introduced by newer code,
so it blocked the update that would have restored coherence.

### Fix

`runtime status` remains strict, but `runtime update` now has a narrow
update-safe preflight lane. It may proceed past the initial status gate when the
only blocker is core migration drift and the surrounding safety boundaries are
clean: mirror home resolved, git clean, database exists, and extension health is
ready.

The normal update path still creates and verifies a backup before migrations,
fast-forwards only, applies migrations through `MemoryClient`, and requires
post-update status to be ready.

### Validation evidence

The personal production Mirror moved from `0.15.0` to `0.16.0` through the
corrected updater path with backup
`memory_20260527_183259.zip`, fast-forward `976b421 -> 5e805ae`, migrations
applied, and post-update status ready.

---

## `runtime update` blocks with `unable to open database file`

**Date:** 2026-05-25
**Status:** fixed in `v0.10.6`; older updaters may need one repair update
**Affected component:** `runtime status`, `runtime update`, local web/runtime surfaces
**Severity:** update blocked, no data mutation

### Symptom

`runtime update` refuses to continue because status is not ready, and status
shows the production database as unavailable:

```text
[✗] status gate: runtime status is not ready
Core migrations: attention needed (... unable to open database file)
Extension health: attention needed (... database unavailable)
```

A common trigger is a local Mirror process — an MCP server session, or a runtime
holding a connection — that has recently opened the production database.

### Current behavior

From `v0.10.6` onward, `runtime update` detects this class of status-gate
failure, attempts a safe `MemoryClient` bootstrap, rebuilds status, and continues
if the runtime becomes ready. The same recovery runs during post-update status.
Final users should not need to kill processes or run a one-off Python snippet for
this common case.

### Older updater recovery

If the production clone is still on an older updater and cannot reach `v0.10.6`
through the normal path, run the updater repair lane once. A clone that old
predates the TypeScript core, so run these subcommands through the entry point
its own documentation names:

```bash
mirror runtime update --repair-updater
mirror runtime update
```

If repair is unavailable or still blocked, inspect status and diagnosis:

```bash
mirror runtime status
mirror runtime diagnose
```

### Manual fallback

Manual process inspection should be a last resort, mostly for developers:

```bash
lsof /path/to/memory.db
lsof -i :8765
```

Do not ask final users to do this as the normal update path. If this remains
necessary after `v0.10.6`, treat it as a runtime lifecycle bug.

---

## Portuguese accents appear as mojibake on Windows

**Date:** 2026-06-16
**Status:** mitigated; explicit repair command added
**Affected component:** local SQLite user text, Windows console/runtime compatibility
**Severity:** display/prompt-context degradation; user data should not be mutated silently

### Symptom

Portuguese text appears with mojibake sequences such as:

```text
BioVault Ã© um projeto...
EstratÃ©gia Luvia...
transiÃ§Ã£o...
```

The same symptom can appear in journey lists, identity context, conversation
history, or access-log context snippets.

### Root cause

Older local Windows/runtime combinations could persist UTF-8 text after decoding
it through a legacy code page (Latin-1 or Windows-1252). This is distinct from a
terminal-printing issue: the current CLI entry point already reconfigures
`stdout`/`stderr` to UTF-8 when possible, but previously stored database content
may still contain mojibake.

### Diagnosis

Run the explicit repair command in dry-run mode:

```bash
mirror repair-encoding
```

For another Mirror home:

```bash
mirror repair-encoding --mirror-home C:/Users/you/.mirror/Name
```

The command scans known user-text columns (`identity`, `attachments`, `messages`,
`conversations`, `memories`, `tasks`, `memory_access_log`) and prints repairable
rows without changing the database.

### Repair

Apply only after reviewing the dry-run output:

```bash
mirror repair-encoding --apply
```

The apply path creates a database backup first and aborts if backup fails. Use
`--no-backup` only in disposable test databases.

A journey's slug is the one value the repair leaves. When a record's journey holds
mojibake and a journey has that exact slug, the report lists the slug apart, with
the `mirror journey rename` that changes the journey's slug and every record under
it together. Repairing only the records would file them under a slug no journey
has. Replace `<new-slug>` with a slug you choose: the repaired one keeps its
accents, which a slug cannot have.

### Policy

This is not an automatic migration. The repair mutates user-owned text, so it
must remain explicit, previewable, and backup-gated. It repairs only reversible
mojibake patterns (`Ã©` → `é`, `Ã‰` → `É`, etc.) and deliberately leaves normal
Portuguese such as `Âncora` unchanged.

---

## Text piped from PowerShell loses its accents, or arrives as UTF-16

**Date:** 2026-11-02
**Status:** fixed for the marks (PR #49, CR194); the ASCII pipe is routed around, not detected
**Affected component:** `identity set` without `--content`, `journey update <slug> -`
**Severity:** an identity entry or journey path stored with every accent replaced, or with a stray character at its head

### Symptom

After `Get-Content perfil.md | mirror identity set ego perfil` in Windows PowerShell
5.1, an editor-saved UTF-8 file without a mark can come back as `N??o h??…`: each
accented letter becomes two question marks. Text that PowerShell already decoded
correctly, such as a line typed in the session or read with `Get-Content -Encoding
UTF8`, loses one accented character to one `?` under the default pipe encoding. Or the
entry starts with an invisible character (U+FEFF) that shows up as `ï»¿` in some
viewers. Or, from `cmd.exe` with `< file`, the entry is two replacement characters
followed by the text with a NUL between every letter.

### Root cause

Four Windows PowerShell 5.1 encoding behaviors matter here, none of them Mirror's:

- `Get-Content` reads a UTF-8 file without a mark through the active ANSI code page;
  for example, `ã` becomes the two characters `Ã£` before the pipe runs;
- what it pipes to a native command goes through `$OutputEncoding`, whose default
  is ASCII: every character outside ASCII becomes `?`, and nothing marks the loss;
- what it pipes may begin with a UTF-8 byte-order mark, which is a signature, not
  content;
- what `>` writes to a file is UTF-16LE, with its own mark.

Mirror read stdin as UTF-8 and stored what arrived. PowerShell 7 does none of
these: its pipe and its `>` are UTF-8 without a mark.

### Diagnosis

```bash
mirror identity get <layer> <key>
```

One `?` where an accented letter should be is the ASCII pipe after correct decoding.
Two per letter mean `Get-Content` first decoded an unmarked UTF-8 file through the ANSI
code page and the ASCII pipe then replaced both resulting characters. Mojibake such as
`Ã£` after making the pipe UTF-8 means the source file was still decoded through ANSI.
A leading `ï»¿` is the UTF-8 mark; NULs between letters are UTF-16 read as UTF-8. The
database holds exactly what arrived, so the repair is to set the entry again, correctly,
through one of the routes below.

### Fix

Since CR194 Mirror decodes the marks itself: a UTF-8 or UTF-16 mark on stdin or in
a file chooses the decoding and is dropped. The ASCII pipe is not detectable (`?`
is a character), so the fix is a route that never meets the pipe:

```powershell
mirror identity set ego perfil --file perfil.md
mirror journey update <slug> --file caminho.md
```

`--file` reads the file as bytes, whatever wrote it. It is the route for anything
longer than a line on every platform; on PowerShell 5.1 it is the only safe one.

To use the pipe anyway, make it UTF-8 for the session, or in `$PROFILE`. For an
editor-saved UTF-8 file without a mark, also tell Windows PowerShell 5.1 how to decode
the file:

```powershell
$OutputEncoding = [Console]::OutputEncoding = [Text.UTF8Encoding]::new()
Get-Content -Encoding UTF8 perfil.md | mirror identity set ego perfil
```

The first line alone is enough when the text is already decoded correctly, such as text
typed in the session. It does not repair text that `Get-Content` already decoded through
the ANSI code page. Or use PowerShell 7, where none of this happens.

---

## Pi Builder conversations appear without journeys

**Date:** 2026-05-25
**Status:** fixed for future sessions; historical data may need explicit repair
**Affected component:** Pi `/mm-build`, conversation logging, Workspace web surface
**Severity:** Workspace and journey history can look stale or incomplete

### Symptom

Workspace shows few or no conversations for recently active journeys. The
conversation rows exist and contain messages, but `conversations.journey` is
`NULL`.

Common examples:

```text
/mm-build mirror-mind
/mm-build maestro
/mm-build sandbox-pet-store
```

The session is logged, but the journey-specific Workspace tab does not show the
conversation because it filters by the `journey` column.

### Root cause

Pi invoked SKILL.md commands as separate processes (Python ones, at the time).
`/mm-build` called:

```bash
mirror build load <slug>
```

That process did not always receive `MIRROR_SESSION_ID`. Before the fix,
`switch_conversation()` returned without changing the active runtime session
when no explicit session id was available. The Pi extension still logged user
and assistant messages, but they remained attached to a conversation with
`journey = NULL`.

### Fix

The core conversation logger now falls back to the most recently updated active
runtime session when no explicit session id is available. Pi user-message
logging also refreshes the runtime session's `updated_at`, so the fallback
selects the active session more reliably.

This fixes future Pi Builder activations. It does not silently rewrite
historical conversations.

### Diagnosis

Run a dry-run repair scan:

```bash
mirror conversation-logger repair-journeys
```

This prints high-confidence journeyless conversations whose title or first user
message clearly activates a known journey.

Limit the scan while reviewing:

```bash
mirror conversation-logger repair-journeys --limit 250
```

### Repair

Apply only after reviewing the dry-run output:

```bash
mirror conversation-logger repair-journeys --apply
```

The apply path creates a database backup first and refuses to continue if backup
fails. The repair is conservative: it only updates `conversations.journey` for
high-confidence matches. Ambiguous rows remain unchanged and should be reviewed
manually.

### Prevention

Use a version containing the core fix before relying on Workspace as the source
of truth for recent Pi Builder activity. If Workspace still looks stale after
updating, run the dry-run repair command and inspect the candidates.

---

## A Builder command refuses with `requires a journey`

**Date:** 2026-09-25
**Status:** by design ([CR008](../project/refinement/rs001-ariad-runtime-trust/cr008-bind-lifecycle-commands-to-active-journey.md))
**Affected component:** every `build` lifecycle command, `build inspect-method`
**Severity:** one refused command; nothing is written

### Symptom

```text
Error: Builder method pull candidates inspection requires a journey. Pass --journey <slug>, or name a session in Builder Mode with --session-id or MIRROR_SESSION_ID.
```

`build inspect-method` with no argument renders a card that says
`No Builder journey was named.`

### Root cause

This is intended. Before 2026-09-25, a Builder command without `--journey`
used the journey of the most recently updated session in the database, or else
of the global operating-mode row. Either could belong to another window. The
guess moved other journeys' delivery cursors and wrote roadmap files into other
projects, and the surfaces reported success. An agent's shell names no session
(`MIRROR_SESSION_ID` is unset there), so the runtime now refuses instead of
guessing.

This is not the same heuristic as the
[conversation fallback above](#pi-builder-conversations-appear-without-journeys).
That fallback still attaches a `build load` conversation to the active window.
Only journey binding stopped guessing.

### Fix

Pass the journey:

```bash
mirror build pull-candidates --journey <slug> --method ariad
```

The Builder skill passes it on every command, using the slug `build load`
activated in the session. A caller that names an active session in Builder Mode,
with `--session-id` or `MIRROR_SESSION_ID`, can omit `--journey`.

If you do not know which journey the session loaded, ask. Do not take it from
`mode status` or the status line: they show the last activation in the
database, which may be another window's.

---

## `approve-plan` or `done-item` refuses with "Still to author"

**Date:** 2026-09-30
**Status:** by design ([CR112](../project/refinement/rs001-ariad-runtime-trust/cr112-a-scaffold-cannot-be-told-from-authored-content-and-approve-plan-never-reads-the-plan.md))
**Affected component:** `build approve-plan`, `build done-item`, `build show`
**Severity:** one refused command; nothing is written

### Symptom

```text
Plan approval needs an authored plan. Still to author in docs/project/roadmap/…/plan.md: Objective, Scope, Acceptance Behavior, Validation Route.
```

or, closing a story:

```text
Done needs the story's own record. Still to author in docs/project/roadmap/…/index.md: User Story, Outcome, Acceptance Behavior.
```

A story approved or closed this way before the update now refuses the same step.

### Root cause

This is intended. Plan writes `plan.md`, and Expand or Plan writes the story's
`index.md`, as scaffolds: template sentences with the item's title pasted in.
Until CR112 no approval opened `plan.md` and nothing told a scaffold from an
authored file, so a plan of five template sentences was approvable, on both
the ordinary and the preauthorized route, and a story could close while its
record still said "I want to <title>". The refusal means the file was never
authored. It does not mean the update broke anything.

### Fix

Open the file the refusal names and write each section it lists, by that
heading, for this story. Then check:

```bash
mirror build show --journey <slug> --method ariad
```

`build show` lists `index.md`, `plan.md`, and `test-guide.md` with their state,
and under any that is not authored, the sections still to write. When
`plan.md` reads `authored`, present the plan to the Navigator and approve again.
A journey with no project has no file to read, and neither check applies.

---

## Runtime update channel `stable` is not fetched or unavailable

**Date:** 2026-05-22
**Status:** mitigated
**Affected component:** `runtime update --check|--dry-run|update`
**Severity:** update blocked, no mutation

### Symptom

Runtime update planning or checking reports that the stable channel cannot be
resolved, for example:

```text
update channel stable is not fetched
```

or:

```text
Upstream: origin/stable @ unknown
Availability: unknown
```

### Root cause

The local clone is configured to follow the `stable` update channel, but the
local git checkout has not fetched `origin/stable`, or the remote stable branch
does not exist yet.

### Fix

Fetch the stable branch and retry the check:

```bash
git fetch origin stable
mirror runtime update --check
```

If the project has not created `origin/stable` yet, switch temporarily to the
integration/dogfooding channel only if you intentionally accept mainline updates:

```bash
printf 'main\n' > .mirror-update-channel
mirror runtime update --check
```

### Prevention

User-facing clones default to `stable`. Projects should create and maintain the
remote `stable` branch before recommending self-update to users.

---

## Changing `.mirror-update-channel` makes the git tree dirty

**Date:** 2026-05-22
**Status:** resolved in current versions
**Affected component:** `runtime update`
**Severity:** update blocked, no mutation

### Symptom

After writing `.mirror-update-channel`, runtime update refuses to proceed:

```text
[✗] status gate: runtime status is not ready
Recovery:
- Run: mirror runtime diagnose
```

Diagnosis reports a dirty git tree containing `.mirror-update-channel`.

### Root cause

Older Mirror Mind versions did not ignore `.mirror-update-channel`. Writing the
local marker made the repository dirty, and the updater correctly refused to run
with local uncommitted changes.

### Fix

If the installed updater is old, remove the marker, update first, then recreate
it:

```bash
rm -f .mirror-update-channel
mirror runtime update
printf 'stable\n' > .mirror-update-channel
mirror runtime version
```

Current versions ignore `.mirror-update-channel` in git, so changing it should
not dirty the repository.

---

## Welcome shows channel `main` when you expected `stable`

**Date:** 2026-05-22
**Status:** operational guidance
**Affected component:** `welcome`, `runtime version`
**Severity:** user confusion, no data risk

### Symptom

The welcome shows:

```text
Version 0.7.0 · channel main
```

but the clone should follow stable releases.

### Fix

Write the stable marker and verify it:

```bash
printf 'stable\n' > .mirror-update-channel
mirror runtime version
mirror runtime update --check
```

Expected output includes:

```text
Update channel: stable
```

### Note

The local git branch may still be `main`. The update channel controls the update
target (`origin/stable` or `origin/main`); it does not necessarily rename the
local branch.

---

## `runtime release-notes latest` says release notes were not found

**Date:** 2026-05-22
**Status:** expected before first prospective release note
**Affected component:** `runtime release-notes`
**Severity:** informational

### Symptom

```text
Mirror runtime release notes

Release notes: not found
```

### Root cause

Runtime release notes are prospective from CV9.E5 onward. Historical versions
through `v0.7.0` are recorded by Git tags and the worklog, but do not require
retroactive narrative release notes.

### Fix

No fix is required before the first prospective release note exists under:

```text
docs/releases/vMAJOR.MINOR.PATCH.md
```

After the first post-adoption release is published, `runtime release-notes
latest` should render that release note.

---


## The front door misbehaves: telling it apart, restoring data

Every command enters Mirror Mind through the front door
(`ts/src/frontDoor/cli.ts`). Until CV22.DS10.TS5 an unported or reverted
command fell back to a frozen Python engine, and this entry explained how to
tell the two engines apart and how to roll a skill back to Python. There is no
second engine any more, so there is nothing to roll back to: a misbehaving
command is a bug to report, and a bad write is undone from a backup.

### Symptoms — what the front door's own failures look like

- Error lines prefixed `Mirror TS front door:` (configuration, schema-state
  guard) or `Mirror TS front door could not find database:` — exit code 2.
- Schema-guard messages name migrations explicitly: `database schema is older
  than this TS core (pending migrations: …)` → run `mirror runtime migrate`;
  `… newer than this TS core (unknown migrations: …)` → update this Mirror
  installation so its core matches the database: `mirror runtime update`, for
  a clone and a package alike.
- A name the front door does not own answers with its own usage error (exit 1
  for an unknown command, exit 2 for an unknown subcommand), and a retired
  command answers in one line naming its
  [cutoff](../releases/pending-cutoffs.md), exit 1.
- Node-level stack traces or `node: command not found` — the runtime
  prerequisite (Node ≥ 24), not Mirror data.

### Recovery — restore the pre-write snapshot

A front-door write that can replace or delete first takes a WAL-safe snapshot
at `<mirror home>/backups/frontdoor-pre-write-backup.db`: an identity edit, a
deletion, a session's start and end, and every other write but a turn's. It
holds the state immediately before the **most recent** such write (fixed name,
overwritten per write — an undo, not an archive). A logged prompt, a logged
reply, and the doorman's delivery take no snapshot (CR233), so they no longer
replace it.

**Restoring it takes back more than that one write.** The home returns to the
moment the snapshot was taken, so every prompt and reply logged since goes
with the write you are undoing. Until CR233 the next logged prompt replaced
the snapshot, so it never reached back further than one write. The steps
below keep the database they replace: the turns logged since are in that
copy and nowhere else.

To restore, with **no session or process holding the database open**:

```bash
cd <mirror home>
mkdir before-restore
cp memory.db* before-restore/       # what you are replacing, the turns logged since included
cp backups/frontdoor-pre-write-backup.db memory.db
rm -f memory.db-wal memory.db-shm   # stale sidecars must not replay over the restore
chmod 600 memory.db
```

The restore semantics (verify, copy back, clear sidecars) are implemented and
tested in `ts/src/frontDoor/liveBackup.ts` (`restoreFromBackup`); the manual
steps above are their operator form, with the copy aside added. The pre-write
snapshot reaches back only to the last write that took one; for anything
older, restore a dated archive.

### Recovery — restore a dated archive

A dated archive, `<mirror home>/backups/memory_<stamp>.zip`, holds the whole
database as it was when the archive was made. Mirror makes one before a
command writes, once the newest is more than 20 hours old, and `mirror backup`
makes one whenever you ask. Each is removed 30 days after the date in its name.

The stamp in a name is the local time the archive was made. `front-door.log`
names each archive Mirror made on its own, with the command that was about to
write:

```bash
grep 'archive made=' <mirror home>/front-door.log | tail -5
```

To restore one, with **no session or process holding the database open**:

```bash
cd <mirror home>
mirror runtime backup --verify backups/memory_<stamp>.zip   # readable, and its database passes quick_check
mkdir before-restore
mv memory.db* before-restore/        # what you are replacing, kept until the restore is proven
unzip backups/memory_<stamp>.zip memory.db
chmod 600 memory.db                  # unzip restores this mode; this makes sure of it
```

The database, its `-wal`, and its `-shm` move aside together: a write-ahead log
left beside the restored file would replay over it. Then prove the state, as
below. Everything written after the archive was made is in `before-restore/`
and nowhere else, so keep that folder until you are sure.

If the archive is in a synced folder that keeps files online-only, the sync
client has to download it before `--verify` or `unzip` can read it.

When no archive is being made, `mirror runtime diagnose` reports
`archive_overdue`: the database was written after its newest archive, and that
archive is more than two days old. An archive that cannot be written never
stops a write, so this finding is where it shows. `front-door.log` holds the
reason, one `archive_failed` line a day, and `mirror backup` run by hand says it
in words.

### Verify — prove the state you restored

```bash
mirror journeys
mirror identity get ego behavior | head -2
```

If the schema guard refuses after a restore, the snapshot and the checkout are
from different eras — run `mirror runtime migrate`, or update the checkout,
before writing anything.

---


## A prompt or a reply is missing, and `front-door.log` says `refused:`

**Status:** not expected; a defect in Mirror if it happens (CR233)
**Affected component:** the turn writer: a logged prompt, a logged reply, the doorman's delivery
**Severity:** that turn's log, or its Mirror context, is lost; nothing already in the home changes

### Symptom

A prompt or a reply never reaches `mirror conversations`, or a turn goes
without Mirror's context, and `mirror runtime diagnose` reports
`front_door_errors`. The log names the statement:

```text
<mirror home>/front-door.log:  ERROR conversation-logger ts exit=0 this connection may form only a turn's statements; refused: UPDATE conversations SET …
```

### Root cause

A turn's writes go through a connection that can form a turn's statements and
no other, which is why they take no copy of the database first. The set is
fixed in `ts/src/db/database.ts`. A statement outside it means Mirror's own
code changed what a turn writes and the set was not changed with it. The
refusal comes before the statement reaches the database, so nothing is half
written.

### Fix

There is nothing to repair in the home. Report the line: it names the
statement, and it holds no word you typed. Updating Mirror past the fix is the
remedy; the turns lost in between are not replayed.

---

## Concurrent writes fail with `table conversations already exists` or `disk I/O error`

**Date:** 2026-09-25
**Status:** fixed in CV22.DS10.TS5 (finding F21)
**Affected component:** every routed live write — most visibly Claude Code's prompt hooks and the logging of Pi's opening prompt
**Severity:** lost writes (a message not logged, a Mirror Mode injection not made, a session's maintenance not run); the database itself is never at risk

### Symptom

In Claude Code, Mirror Mode context is missing from some answers. In Pi, a
session's opening prompt, when given at launch (`pi "…"`), never reaches
`mirror conversations`. The logs name it:

```text
<mirror home>/hooks.log:          claude:inject: table conversations already exists
<mirror home>/mirror-logger.log:  stderr from [conversation-logger log-user]: … Error: disk I/O error
<mirror home>/mirror-logger.log:  BackupGateError: recorded backup hash does not match the backup file
<mirror home>/front-door.log:     ERROR conversation-logger ts exit=1
```

### Root cause

Every routed write first snapshots the database into one fixed file,
`<mirror home>/backups/frontdoor-pre-write-backup.db`. Each writer removed that
file and recreated it with `VACUUM INTO`, with no coordination, so two writers
at the same instant broke each other: the second `VACUUM INTO` found the tables
the first was still creating, or one removed the file the other was still
writing. The losing write was aborted, and often the other with it: its
snapshot no longer matched the hash it had recorded. Claude Code runs its two
`UserPromptSubmit` hooks at once, and on a prompt that owes an injection both
write, so the collision was routine. Pi hit it on every session opened with a
prompt at launch: that prompt is logged about 40 ms after the session's
detached maintenance starts, while maintenance is still snapshotting, and
both lost: the prompt went unlogged and the maintenance died, so closing,
retitling, and extraction waited for a session whose first prompt came later. The
`VACUUM INTO` only ever read the live database, so no data was damaged — only the writes that
lost were dropped.

### Fix

Each writer now snapshots into a staging file of its own, the backup gate
verifies that file, and an atomic rename promotes it to the fixed name. Eight
writers released at the same instant all land
(`ts/test/frontDoor/liveWriteConcurrency.test.ts`, which failed seven in eight
before the fix), and the two Claude hooks run together ten times with no error
and every message logged. Nothing to do on your side: new writes no longer collide, and `hooks.log`
stops growing. Writes lost before the fix are not replayed automatically.

Since CR233 a logged prompt, a logged reply, and the doorman's delivery take no
snapshot at all, so Claude Code's two prompt hooks no longer meet at that file.
Every other write still snapshots as described here.

---

## Hooks skip when a runtime cannot find `node`

**Date:** 2026-09-24
**Status:** mitigated by design; diagnosable
**Affected component:** every hook wrapper under `.claude/hooks/`, `plugins/mirror-mind/hooks/`, and `plugins/mirror-mind/agy/`; since CR191, the Pi extension (`.pi/extensions/mirror-logger.ts`) the same way
**Severity:** silent loss of logging, context injection, and the close tail, if nobody reads the log

### Symptom

A runtime launched from the desktop rather than a terminal works normally, but
its sessions are missing from `mirror conversations`, Mirror Mode context is
not injected, and conversations never get titles or memories.
`<mirror home>/hooks.log` holds lines like:

```text
2026-09-24T10:12:03Z claude:session-start: node not found on PATH; hook skipped. Set MIRROR_NODE.
2026-09-25T08:40:11Z claude:inject: node exited 9 before the hook finished (/usr/local/bin/node, v18.19.0); Mirror needs Node 24 or later. Set MIRROR_NODE.
2026-11-04T10:00:00Z claude:user-prompt: MIRROR_NODE=bin/node is relative; searching the PATH and the usual places instead
```

The second line is a Node that was found but is too old to run the hook: an
older install earlier on the runtime's `PATH` than the one your terminal uses.
The third is a `MIRROR_NODE` the hooks will not use (CR192): a relative path, a
directory, a path that no longer exists, such as a Node version an upgrade
removed, or a file that is not executable. The hook still runs, through the
search, and the line is written at most once a day.

On Pi the symptom is louder: the session opens with one warning,
`` Mirror: `node` is not on the PATH Pi inherited, nor in the usual places — set MIRROR_NODE=/path/to/node (Node 24 or later) where Pi is launched. Mirror will not log this session. ``,
no welcome card, and `hooks.log` holds the extension's own line:

```text
2026-11-02T22:10:41.318Z pi:session-start: node not found on PATH or in the usual places; Mirror is off for this session. Set MIRROR_NODE.
```

Through v0.39.0 the same Pi exited at startup instead, with
`pi exiting due to uncaughtException: Error: spawn node ENOENT`; PR #47 kept it
up, and CR191 made it search, speak, and record.

### Root cause

Since CV22.DS10.TS5 every hook wrapper runs one Node entry
(`ts/src/hooks/main.ts`). `node` usually lives under nvm or Homebrew, and a
GUI-launched runtime often does not inherit the `PATH` that holds it. The
Python hooks never met this — `/usr/bin/python3` is on every macOS — which is
why their `|| true` was safe and the Node wrappers' silence would not have
been: the same class of failure as the [2026-05 Pi logger
incident](#pi-logger-fails-silently-when-python3-resolves-outside-the-project-venv),
waiting to happen again.

### Diagnosis

```bash
tail -20 ~/.mirror-minds/<user>/hooks.log
mirror runtime diagnose
```

`runtime diagnose` resolves Node the way the wrappers do and reports when it
cannot. It runs in your terminal's environment, though, not the runtime's, so
it also counts the lines `hooks.log` recorded in the last seven days
(`hook_failures_recorded`). The log is the evidence of what the runtime met.

### Fix

Set `MIRROR_NODE` to the absolute path of a `node` 24 or later, in the
environment the runtime is launched with. A relative path is refused, because
it would resolve against whatever project the runtime was opened in; on
Windows, `C:\Program Files\nodejs\node.exe` is absolute.

```bash
which node   # in a terminal where it works
```

After the fix no new line is written, but `runtime diagnose` keeps counting
the lines from the last seven days, so read the latest stamp. The plugin's MCP
entry reads the same variable and writes the same refusal, prefixed
`mirror-mind: `, to the MCP server's stderr, which the client keeps with its
MCP or debug output; Claude Code and Grok write a debug log when started with
`--debug`. The hooks run in the same environment, so `hooks.log` usually shows
the value first.

Without it, a wrapper tries `command -v node`, then `~/.nvm/current/bin/node`,
`/opt/homebrew/bin/node`, and `/usr/local/bin/node`. A wrapper that finds
none skips the hook, exits 0 so the user's turn is never broken, and writes
the line above instead of failing silently.

The Claude Code plugin's wrappers, which run from wherever Claude Code copied
or linked the plugin, first have to find the hook entry itself: `mirror-hook`,
which `npm install -g mirror-mind` puts beside `mirror`. They look in
`$MIRROR_BIN` (the directory holding both bins), then on the `PATH`, then in
the three directories above. The log line for that case names its own fix:

```text
claude:session-start: mirror-hook not found on PATH; hook skipped. Install mirror-mind (npm install -g mirror-mind) or set MIRROR_BIN to its bin directory.
```

`MIRROR_BIN` follows `MIRROR_NODE`'s rule (CR197): it is used only as an
absolute path, here to the directory holding the bins. Any other value is
refused, and the search goes on without it, with one line saying why:

```text
claude:session-start: MIRROR_BIN=bin is relative; searching the PATH and the usual places instead
```

The other reasons are `missing`, `not a directory`, and `a directory without
an executable mirror-hook`, which is what a prefix left behind by a Node switch
reads. Set it to `$(npm prefix -g)/bin`, as an absolute path. The plugin's MCP
entry refuses a value the same way, for `mirror`, on the MCP server's stderr,
prefixed `mirror-mind: `.

### Recovery of affected sessions

The turns a skipped hook never saw are not in the database, and Mirror has no
backfill for Claude Code or Codex transcripts: fix the Node resolution and
logging resumes from the next session. Pi does not go through these wrappers,
but its extension resolves Node in the same order (CR191): `MIRROR_NODE`, the
`PATH`, the `bin/` of the prefix the package is installed under, then the three
directories above. A Pi session it could not log is not in the database
either, and maintenance reads no Pi session file (CR154): as for the hooks, fix
the resolution and logging resumes from the next session.

---

## `mirror` or `mirror-hook` is not found after installing, or after a Node switch

**Date:** 2026-10-09
**Status:** documented; by design of global npm installs
**Affected component:** the `mirror` and `mirror-hook` bins; the Pi package installed by local path
**Severity:** every skill fails with `command not found`; the plugin's hooks skip

### Symptom

Right after `npm install -g mirror-mind`, or after switching Node versions, a
skill answers `mirror: command not found`; inside Pi the extension says at
session start that `mirror` is not on the `PATH`; the Claude Code plugin's
hooks write `mirror-hook not found` to `hooks.log`. In a clone, the same
symptom appears on the first session after pulling the release whose skills
say `mirror`.

### Root cause

A global npm install lives under one Node's prefix (`npm prefix -g`), and its
bins under that prefix's `bin`. With **nvm**, each Node version has its own
prefix, so switching versions (`nvm use 22`) makes `mirror`, `mirror-hook`,
and the package directory Pi was pointed at vanish from the active environment
— nothing was uninstalled, it is just under another prefix. A GUI-launched
runtime may not have the prefix's `bin` on its `PATH` at all. In a clone,
nothing provides the name until `npm link` runs once at the root.

### Diagnosis

```bash
command -v mirror            # empty: not on this PATH
npm prefix -g                # where the active Node installs global packages
ls "$(npm prefix -g)/bin"    # is mirror here?
mirror runtime status        # Install: package (...) or clone (...)
```

### Fix

- **nvm:** install Mirror under the Node version you use (`nvm use 24 && npm
  install -g mirror-mind`), and make that version the default (`nvm alias
  default 24`) so a new shell and a GUI launch find the same prefix. If you keep
  several versions, install under each, or put one prefix's `bin` on your
  `PATH` explicitly. Pi was given a path under one prefix (`pi install
  "$(npm root -g)/mirror-mind"`); after an install under another, point it at
  the new path.
- **GUI-launched runtimes:** set `MIRROR_BIN` to the directory holding the two
  bins (`$(npm prefix -g)/bin`), as an absolute path, in the environment the
  runtime starts with;
  the plugin's wrappers and the MCP launcher honor it. `MIRROR_NODE` is the
  same idea for `node` itself.
- **A clone:** `npm link` once at the repository root. The Pi extension prints
  that line at session start while `mirror` does not resolve, and so does
  `runtime update` after a successful clone update.

---

## Pi logger fails silently when `python3` resolves outside the project venv

**Date:** 2026-05-10
**Status:** resolved; superseded by the TypeScript core (CV22). The class of
failure is not — see [Hooks skip when a runtime cannot find
`node`](#hooks-skip-when-a-runtime-cannot-find-node).
**Affected component:** `.pi/extensions/mirror-logger.ts`
**Severity:** silent data-pipeline loss (no conversations or messages persisted to the database during affected sessions)

### Symptom

The Pi runtime appeared to work normally — `mm-mirror`, `mm-journeys`, and
other skills ran fine — but the conversation history was never persisted: no
rows in `conversations` from the current session, no active
`runtime_sessions` row, and `mm-recall` and `mm-conversations` answered as
if the session never happened. The only signal was buried in
`~/.mirror-minds/mirror-logger.log`, which accumulated one `No module named
memory` warning per turn that the extension, by design, never surfaced.

### Root cause

The extension spawned the Python core with a bare `python3` resolved from the
user's `PATH`. On a machine with pyenv (or any user-level Python manager)
ahead of the project virtualenv, that interpreter did not have the `memory`
package, and every turn failed silently. The extension swallowed failures on
purpose so a persistence problem could never block a Pi session — correct for
usability, and exactly why the bug lived for a month.

### Fix and recovery

The extension was changed to run the interpreter through `uv`, which found
the project virtualenv regardless of `PATH` order. The Pi session files on
disk still held every turn, and the `conversation-logger session-start`
backfill ingested the 15 orphaned sessions with no data loss.

Since CV22 the extension spawns `node` and the front door, and since
CV22.DS10.TS5 there is no interpreter to resolve. The lesson outlived the code:
**a runtime's `PATH` is not your shell's `PATH`, and a hook that fails
silently needs somewhere to say so.** The Node-era rewrite of every hook was
built around it.

---

## `extensions install` writes migrations to the wrong database outside production

**Date:** 2026-07-16
**Status:** fixed
**Affected component:** `extensions install`, `extensions uninstall`
**Severity:** extension unusable outside production; stray database file

### Symptom

In a non-production environment (`MEMORY_ENV=development` or `test`), installing
a command-skill extension appears to succeed, but the extension's tables are
missing at runtime. Extension subcommands (`mirror ext <id> ...`)
fail with `no such table: ext_<id>_*`, and a stray `<mirror home>/memory.db`
appears next to the real `memory_dev.db`.

### Root cause

The install path (`_post_install_command_skill`) and the uninstall binding
sweep hardcoded `<mirror home>/memory.db` for their migration, register, and
binding-cleanup steps, ignoring `MEMORY_ENV`. Extension *dispatch* (`ext.py`)
already resolved the env-aware database (`db_path_for_home`, CV9.E2.S6), so
install wrote schema into one file while the runtime read another. The two
straddled different databases for every environment except production.

### Fix

`extensions install` and `extensions uninstall` now resolve the database with
`db_path_for_home(mirror_home)` — the same one-(mirror home, environment)→one
database rule the dispatch path uses. Migrations, register validation, and the
binding sweep all land in the database the runtime actually reads.

A companion test-harness fix pins `MEMORY_ENV` to the production default in
`tests/conftest.py`, so a developer's `.env` (which may set
`MEMORY_ENV=development`) can no longer make env-aware tests pass locally while
diverging from CI.

### Validation evidence

New regression tests in
`tests/unit/memory/extensions/test_install_env_database.py` assert that
installing under `MEMORY_ENV=development` creates `memory_dev.db` (not
`memory.db`) with the extension's tables, and that uninstall sweeps bindings
from the same env database. Full suite green, ruff clean. The personal dev
Mirror (`vinicius-dev`) then had `admin`, `meta-ads`, `session-export`, and
`video-processing` migrated into `memory_dev.db`, reaching parity with the
production Mirror's installed-extension set.

---

## `extensions install` copies through a symlinked extension path

**Date:** 2026-07-16
**Status:** fixed
**Affected component:** `extensions install`
**Severity:** external directory mutated, or install aborts with a same-file error

### Symptom

Re-installing an extension whose installed path under
`<mirror home>/extensions/<id>` is a symlink either aborts with a `shutil`
"are the same file" error, or silently writes the source tree *through* the
symlink into an unrelated directory. The production layout links installed
extensions straight at their source repos, so an install could overwrite a real
source repo or hit the self-copy error.

### Root cause

`install_extension` called `shutil.copytree(source, target, dirs_exist_ok=True)`
unconditionally. When `target` resolves to the same tree as `source` (a symlink
back at the source, or `--extensions-root` pointing at the installed dir),
copytree copies files onto themselves and raises. When `target` is a symlink to
a *different* directory, `dirs_exist_ok=True` makes copytree write into the
link's target.

### Fix

A pre-copy guard (`_should_copy_source_tree`) resolves both paths. It skips the
copy when source and target are the same tree (the install proceeds to
migrations, register, and runtime sync through the link, leaving the symlink
intact), and refuses with a clear `ExtensionValidationError` when the target is
a symlink pointing outside the source — pointing the user at
`ext <id> migrate` to re-run migrations without copying.

### Validation evidence

Regression tests in `tests/unit/memory/extensions/test_install_e2e.py` cover all
three shapes: symlink-to-source (copy skipped, symlink preserved, install
completes), source == installed dir (idempotent, no same-file error), and
symlink-to-external (refused, external directory untouched). Full suite green,
ruff clean.

---

## `extensions install` collapses the runtime skill catalog to one extension

**Date:** 2026-07-17
**Status:** fixed
**Affected component:** `extensions install`, Pi `resources_discover`, `expose-claude`
**Severity:** silent loss of extension visibility (installed extensions become unreachable by the runtime)

### Symptom

After installing several extensions one at a time, only the **last-installed**
extension is available to the runtime. On Pi, `resources_discover` loads a single
external skill; on Claude, `expose-claude` copies only one `ext:*` skill into
`.claude/skills/`. The other extensions' `SKILL.md` directories still exist under
`<mirror home>/runtime/skills/<runtime>/`, and `extensions list` (which scans the
extensions source dir) still shows every extension — but the runtime catalog
lists only one:

```bash
mirror inspect runtime-catalog pi --mirror-home <home>
# extensions: admin -> ext-admin        (only one, though 7 ext-* dirs exist)
```

### Root cause

`install_extension` refreshed the runtime catalog by calling
`sync_extensions_for_runtime([installed_manifest], ...)` — a single manifest.
`sync_extensions_for_runtime` ends by overwriting `extensions.json` with exactly
the manifests it is given, so each single install truncated the catalog to that
one extension. The copy step never removes sibling skill directories, so the
`SKILL.md` files remained on disk while the catalog — the sole discovery source
for Pi (`resources_discover`, no directory-scan fallback) and Claude
(`expose-claude`) — dropped them. `uninstall_extension` already merged correctly
via `_prune_catalog_for_extension`; only the install path clobbered.

### Fix

`install_extension` now rebuilds each affected runtime catalog from the **full**
set of installed extensions (`discover_extensions` over the mirror-home
extensions dir) instead of the single installed manifest. This fixes the
eviction and self-heals a catalog a previous single-install run had already
truncated. The CLI install report still lists only the just-installed extension,
and `--runtime <name>` still rebuilds only that runtime's catalog.

### Recovery

A full sync per runtime rebuilds the complete catalog without a code change (it
also runs automatically on the next install once the fix is present):

```bash
mirror extensions sync --runtime pi \
  --mirror-home <home> --target-root <home>/runtime/skills/pi
mirror extensions sync --runtime claude \
  --mirror-home <home> --target-root <home>/runtime/skills/claude
```

### Validation evidence

Red-first `test_second_install_preserves_prior_extensions_in_runtime_catalog` in
`tests/unit/memory/extensions/test_install_e2e.py` installs two extensions and
asserts both survive in the pi and claude catalogs (red → green). Full
unit+integration suite 1863 passed keyless; ruff and format clean; mypy
net-zero. The personal `vinicius-dev` Mirror was repaired live: pi restored to 7
extensions, claude to 6.

---

<!-- New entries go above this line. Keep the most recent first. -->
