[< Story](index.md)

# Test Guide — CV9.DS11.US1

Two parts. The automated validation is the test suite, the repository checks, and two
smokes. The Navigator validation is [route.sh](route.sh), which runs the clone's CLI end
to end against a scratch home and against a copy of a real one.

## Automated Validation

From the repository root:

```bash
npm run typecheck
npm run lint
npm test
git diff --check
node ts/scripts/checkRetiredSurfaces.ts   # stage new files first: it reads the git index
node ts/scripts/checkPackContents.ts
node ts/scripts/checkDocLinks.ts
node ts/scripts/checkSkillCommandParity.ts
node ts/scripts/buildClaudePlugin.ts --check
node --no-warnings ts/smoke/conversation_lifecycle_smoke.ts
node --no-warnings ts/smoke/builder_lifecycle_smoke.ts
```

What `npm test` must cover for this story:

- **Inventory test** (`ts/test/journey/journeyDeletion.test.ts`):
  - it is closed-world: every table in `ts/src/db/schemaInventorySnapshot.ts` has a
    decision in the inventory, and "names no journey" is a decision. A table in the
    schema and not in the inventory fails, whatever its shape;
  - as a second check, each listed decision is still true of the table's columns:
    journey columns and kind and key pairs (`layer` with `key`, `target_kind` with
    `target_id`), in tables whose names start with `_` too;
  - against the old inventory it fails, naming `_ext_bindings` and
    `identity_descriptors`.
- **Residue test:** a home where every writer has written for one journey.
  - The slug is `zq-residue-7f3a`, or another that cannot occur in prose, so a hit is
    a reference and never a word.
  - Every value stored as text is searched, in any column. That covers a column of
    TEXT affinity, a JSON column, and an untyped extension column. BLOBs and the FTS
    shadow tables (`memories_fts_*`) are skipped.
  - After the deletion, the list of hits equals the inventory's history list exactly,
    so an unexpected absence fails too.
  - `runtime_sessions.metadata` counts as history only for rows with `active = 0`.
- **CR202's reproduction:** create, bind, delete, create again, then load the context.
  No section from the extension. Once for the deletion with records, and once for an
  empty leaf deleted with `deleteJourney`.
- **Deletion:**
  - bindings, descriptors, the default journey, the operating mode's
    `active_journey`, and an open session's mode appear in the preview and change the
    digest;
  - bindings and descriptors are removed; the default journey and the modes are
    cleared; a closed session's mode is left as written;
  - the default persona is kept;
  - the order holds: the live choices are cleared before
    `DELETE FROM runtime_sessions WHERE journey = ?`;
  - `removeJourney` does the same for an empty leaf
    (`ts/test/journey/journeyRemoval.test.ts`);
  - a deleted journey's `project_path` folder is untouched: deletion writes nothing to
    disk but the backup.
- **CLI, for `create`, `move`, and `delete`**
  (`ts/test/frontDoor/journeyCreateMoveCli.test.ts`, `journeyDeleteCli.test.ts`):
  - output and exit codes;
  - every refusal writes nothing, checked by comparing the database before and after;
  - after every refusal, `backups/` holds the same files as before;
  - `create` without `--name` names the journey from its slug, and prints the next
    step;
  - `move` to the parent the journey already has exits 0, says so in one line, and
    writes nothing;
  - `delete` without `--confirm` changes nothing;
  - a stale digest refuses;
  - `journey status create` still reads a journey named `create`.
- **`runtime diagnose`:** it reports `orphaned_journey_reference` for a binding or a
  descriptor whose journey has no identity row, and reports none on a home without
  one.
- **The `mm-journey` skill:** no skill contract test covers it, so the stop after a
  deletion's preview is held by the skill's text alone, in its three copies.

## E2E Decision

Required. The Navigator route runs the CLI end to end from the clone
(`bin/mirror.js`), against a scratch home and a copy of the Navigator's home. The
production home is opened once, read-only, to be copied. It is never written.

## Isolation

[route.sh](route.sh) sets this for every Mirror command it runs. It was measured on
2026-12-01, with the clone at `1b33650e`, Mirror 0.44.2, Node v26.13.1, on macOS.

```bash
env HOME="$S/home" XDG_CONFIG_HOME="$S/home/.config" MIRROR_USER=<scratch home's name> \
    MIRROR_HOME= DB_PATH= MEMORY_DIR= MEMORY_PROD_DIR= MEMORY_ENV= OPENROUTER_API_KEY= \
    MIRROR_SESSION_ID= CLAUDE_CODE_SESSION_ID= CODEX_SESSION_ID= MIRROR_BIN= MIRROR_NODE= \
    node bin/mirror.js <command>
```

- **`HOME` is the scratch.** `MIRROR_USER=ds11` then resolves to
  `$S/home/.mirror-minds/ds11`, and `~/.config/mirror/env` is the scratch's, not the
  real one. `mirror init ds11` creates that home and answers "Configuration: already
  selects this home".
- **The other variables are set to empty, not unset.** The clone's `.env` sets
  `MIRROR_USER`, and configuration never overrides a variable that is already set, an
  empty one included (`ts/src/runtime/config.ts`). `OPENROUTER_API_KEY` is empty too, so
  Mirror makes no paid call.
- **`--mirror-home` is not used.** The plan review asked for it on every command. Some
  families refuse a home option before their subcommand
  (`ts/src/frontDoor/argvShape.ts`), so the route names the home once, in the
  environment, for all of them.
- **Each route starts with a guard.** It reads `runtime status` and stops unless the
  line `Mirror home:` names the scratch home.
- **The real homes are read with Node, read-only.** `/usr/bin/sqlite3` could not open a
  home's database from the shell the route was written in (error 14), so the copy is the
  product's own `VACUUM INTO` from a read-only connection (`snapshotDatabaseTo`), and
  the counts are read by `node:sqlite`.

## Navigator Validation

Run from the clone's root:

```bash
R=docs/project/roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us1-a-journey-can-be-reshaped-without-losing-a-record/route.sh
bash $R probe
bash $R setup
bash $R one
bash $R copy
bash $R two
bash $R untouched
bash $R clean
```

Each step prints the commands it runs and one `ok` or `FAIL` line per check, ends with
`every check passed` or the number that failed, and exits 0 or 1. The scratch is
`/tmp/ds11-us1-route`. `one` and `two` run once per scratch: to run either again,
`clean` and start from `setup`.

### `probe` and `setup`

`probe` prints the date, Node's path and version, the clone's commit, Mirror's version,
and what the scratch holds. It writes nothing.

`setup` makes the scratch, records the real homes' journey trees and the real
configuration file as a baseline, creates and seeds the scratch home `ds11`, and
installs a probe extension whose one context capability answers `DS11-PROBE-MARKER`.

Expected: `setup: every check passed`, with the home at
`/tmp/ds11-us1-route/home/.mirror-minds/ds11`.

### `one`: the scratch home

Everything it makes is named `ds11-…`.

| Step | What it runs | What it checks |
|------|--------------|----------------|
| 1 | `runtime version`, the guard | The clone's code answers, against the scratch home. |
| 2 | `journey create ds11-kobana --description …` | One line, the name `Ds11 Kobana` taken from the slug, the `set-path` line as the next step; `journeys` lists it. |
| 3 | `journey create ds11-billing --name Billing … --parent ds11-kobana --path <dir>` | Under its parent, with its folder; the `build load` line as the next step; `build load` names the folder. |
| 4 | `journey move ds11-billing --root`, then `--parent ds11-kobana`, then the same again | To the root and back. The third run says it is already there, exits 0, and writes nothing. |
| 5 | `journey move ds11-kobana --parent ds11-billing` | One line refusing the cycle, exit 1; no row changed, and `backups/` holds the same files. |
| 6 | `journey delete ds11-billing`, then the command it prints | The preview lists a conversation, a memory, a task, and in plain words the memory that stays; it changed nothing. The printed command deletes it and names a backup that exists. The project folder and its file are untouched. |
| 7 | `mirror load --journey ds11-kobana --persona engineer`, `mode activate "Builder Mode" --journey ds11-kobana`, then the deletion | The preview names the default journey and the operating mode. After it: the default persona is kept, the mode is kept with no journey, and `welcome` and the status line show no journey and exit 0. |
| 8 | `ext ds11-probe bind context --journey ds11-probe-target`, the deletion, `journey create` again, `mirror load --journey` | CR202. The marker is in the context before, the preview lists the binding, and the marker is absent from the recreated journey's context. No binding is left. |
| 9 | `runtime diagnose` | No `orphaned_journey_reference`. |

Step 6 prints its preview in full. Read it: it is what a person confirms from.

Expected: `route 1: every check passed` (61 checks).

### `copy` and `two`: a copy of the Navigator's home

`copy` copies `~/.mirror-minds/vinicius/memory.db` into the scratch as the home
`ds11-copy`, with the source opened read-only, and records the counts and the tree
before anything changes. The count is this query, with one more line for every `ext_*`
table that has a `journey_id` or `journey` column:

```sql
SELECT journey, kind, COUNT(*) AS n FROM (
  SELECT journey, 'conversations' AS kind FROM conversations
  UNION ALL SELECT journey, 'memories' FROM memories
  UNION ALL SELECT journey, 'tasks' FROM tasks
  UNION ALL SELECT journey_id, 'attachments' FROM attachments
)
GROUP BY journey, kind
ORDER BY journey, kind;
```

`two` runs the first half of the Kobana reorganization on that copy:

| Step | What it runs | What it checks |
|------|--------------|----------------|
| 1 | the guard | The home is the copy. |
| 2 | `journey create kobana --name Kobana …`, then `journey move <journey> --parent kobana` for `kia`, `kadu`, `kobana-billing`, `kobana-mcp-servers`, and `kobana-sales` | Each is created or moved. A journey the copy does not have is a `note`, not a failure. |
| 3 | the tree | Each moved journey is under `kobana`, and every other journey has the parent it had. It lists what is still under `kia`. |
| 4 | the counts | Every count is equal to the one `copy` recorded. |
| 5 | `journey delete kobana-sales`, not confirmed | The preview is printed in full, lists the conversations, memories, tasks, and attachments the copy holds for that journey, and changed nothing. |

Read step 5's preview yourself for an extension's rows: the route counts only the four
core kinds.

`DS11_SOURCE_HOME`, `DS11_MOVE`, and `DS11_PREVIEW` change the home copied, the
journeys moved, and the journey previewed.

Pass: `copy` and `route 2` end with `every check passed`, the tree and the counts as
expected, and the preview complete. Fail: any count that changed, a journey under the
wrong parent, or a kind the copy holds that the preview omits.

### `untouched` and `clean`

`untouched` compares the real configuration file and each real home's journey tree with
`setup`'s baseline, and looks in every real home for a `ds11-` journey or a `ds11-probe`
binding. A tree changes only when a journey is created, moved, or deleted, never when a
runtime logs a session, so it holds while Mirror is in use. A journey you create, move,
or delete by hand between `setup` and `untouched` shows as a difference.

`clean` removes `/tmp/ds11-us1-route`, the copy of your home with it. Run it last: the
copy is your whole database.

The real reorganization of the production home is DS11's validation, after US2.

## Validation Evidence

### The Driver's run, 2026-12-01

Clone at `1b33650e` with this route uncommitted, Mirror 0.44.2, Node v26.13.1
(`/opt/homebrew/bin/node`), macOS.

- **Automated:** `npm test` 3956 tests, 0 failed, 3 skipped. `npm run typecheck` and
  `git diff --check` clean. `npm run lint` with one warning, in
  `ts/test/scripts/testTempHomes.test.ts`, which this story does not touch. The five
  repository checks clean. The conversation lifecycle smoke: all checks passed. The
  Builder lifecycle smoke: 60 of 60.
- **`setup` and `one`:** 4 of 4 and 61 of 61.
- **`copy` and `two`, on a copy of the development home** (`DS11_SOURCE_HOME` set to
  `~/.mirror-minds/vinicius-dev`, 21 journeys): 4 of 4 and 17 of 17. `kia` and `kadu`
  moved under `kobana`, with `kia-backend` and `kia-desktop` still under `kia`. That home
  has no `kobana-billing`, `kobana-mcp-servers`, or `kobana-sales`, so those three were
  notes and the preview was `kadu`'s: 2 conversations, 6 memories, 5 tasks, as the copy
  holds. All 94 count lines were equal.
- **`untouched`:** 2 of 2, over the two real homes that have a database.

Not run by the Driver: `copy` and `two` against the production home.

### The Navigator's validation, 2026-12-01

Accepted by the Navigator. Run at 19:24 CET from the clone at `04de3b3b`, Mirror 0.44.2,
Node v26.13.1 (`/opt/homebrew/bin/node`), macOS.

- **`setup` and `one`:** every check passed.
- **`copy`:** the production home (`~/.mirror-minds/vinicius`), opened read-only, 97 MB,
  39 journeys, 199 count lines.
- **`two`:** every check passed.
  - `kobana` created, and `kia`, `kadu`, `kobana-billing`, `kobana-mcp-servers`, and
    `kobana-sales` moved under it.
  - `kia-backend`, `kia-desktop`, and `kia-videos` still under `kia`, and every other
    journey with the parent it had (40 journeys).
  - All 199 count lines equal.
  - The preview for `kobana-sales`, not confirmed: 23 conversations, 49 memories, and 31
    tasks, as the copy holds; 24 sessions, 1 explorer story, 562 messages, 19
    conversation summary embeddings, 208 provider calls, and 234 memory access log
    entries; from the `session-export` extension, 1 row in `ext_session_export_folders`
    and 13 in `ext_session_export_log`; and the default journey, which it is in that
    home. It changed nothing.
- **`untouched`:** the real configuration and both real homes' journey trees as `setup`
  found them. **`clean`:** the scratch removed, the copy with it.
