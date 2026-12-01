[< Story](index.md)

# Test Guide — CV9.DS11.US1

The commands below are the route as planned. Exact output, file paths, and the probe
extension's files are filled in during implementation, before Validation.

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

Required. The Navigator routes run the CLI end to end from the clone
(`node bin/mirror.js`), against a scratch home and a copy of the Navigator's home. The
production home is never written.

## Isolation

Neither route may reach a real home. Run these lines before the first command, and
keep that shell for the whole route:

```bash
export REAL_HOME="$HOME"          # read once, in route 2, to copy the Navigator's database
export SCRATCH="$(mktemp -d)"
export HOME="$SCRATCH"            # ~/.config/mirror/env is no longer the real one
export MIRROR_HOME="$SCRATCH/home"
export MIRROR_USER= MEMORY_DIR= MEMORY_PROD_DIR= DB_PATH=
```

- The four variables on the last line are set to empty, not unset. The clone's `.env`
  sets `MIRROR_USER`, and configuration never overrides a variable that is already
  set, an empty one included (`ts/src/runtime/config.ts`). Unset, `.env` would fill it
  again.
- Every `journey` command also passes `--mirror-home "$MIRROR_HOME"`. Other families
  (`build`, `runtime`, and more) refuse a home option before their subcommand
  (`ts/src/frontDoor/argvShape.ts`), so they rely on the exported `MIRROR_HOME`.
- These lines were read from the code, not run. Step 1 of each route is the probe that
  confirms them before anything is written.

## Navigator Validation

Run from the clone's root, so the clone's code answers, not an installed package.

### 1. A scratch home

1. Create the scratch home. Then run `node bin/mirror.js runtime version` and
   `node bin/mirror.js runtime status`.
   Expected: the clone's version, and the home is `$SCRATCH/home`. Stop if it names
   any other home.
2. `node bin/mirror.js journey create kobana --description "Parent journey for the Kobana products."`
   Expected: one line confirming the creation, with the name `Kobana` taken from the
   slug, and the `set-path` line as the next step; `journeys` lists Kobana at the
   root.
3. `journey create billing --name "Billing" --description "Billing product of Kobana." --parent kobana --path <an existing directory>`
   Expected: the `build load` line as the next step; `journeys` shows Billing under
   Kobana; `build load billing` names the path.
4. `journey move billing --root`, then `journey move billing --parent kobana`, then
   the same command again.
   Expected: Billing moves to the root and back. The third run exits 0 with one line
   saying Billing is already under Kobana.
5. `journey move kobana --parent billing`.
   Expected: one line refusing the cycle, exit 1, and nothing changed. `backups/`
   holds the same files as before.
6. Give `billing` a conversation, a memory, and a task. Then run
   `journey delete billing`.
   Expected: the preview lists each kind, says in plain words what stays and stops
   pointing at a deleted conversation, prints the command to confirm, and has changed
   nothing. Run the printed command. Expected: what was deleted, and the backup's
   path; the backup file exists; the folder given to `--path` is still there, with its
   files.
7. Make a journey the default journey and the operating mode's journey, then delete
   it with the printed command. The commands that set both rows are filled in at
   implementation.
   Expected: `welcome` and the Pi status line show no journey, and neither fails; the
   default persona is kept.
8. CR202. Install the probe extension from this package's `fixtures/`, bind its
   context capability with `ext <id> bind <capability> --journey <slug>`, and delete
   the journey with the printed command. Create it again, then run
   `load --journey <slug>`.
   Expected: the probe's marker line is absent. Fail: the marker appears.
9. `runtime diagnose`.
   Expected: no `orphaned_journey_reference`.

Pass: every expected observation. Fail: any refusal that wrote something or left a
backup, a preview that changed something, or the probe's marker in the recreated
journey's context.

### 2. A copy of the Navigator's home: the first half of the Kobana reorganization

1. Point the shell at a second scratch home, and copy the database into it with
   SQLite's backup API:

   ```bash
   export MIRROR_HOME="$SCRATCH/copy"
   mkdir -p "$MIRROR_HOME"
   sqlite3 "$REAL_HOME/.mirror-minds/vinicius/memory.db" ".backup '$MIRROR_HOME/memory.db'"
   node bin/mirror.js runtime status
   ```

   Expected: the home is `$SCRATCH/copy`. Stop if it names any other home.
2. Record the counts. Save this query as `$SCRATCH/counts.sql`:

   ```sql
   SELECT journey, kind, COUNT(*) AS n FROM (
     SELECT journey, 'conversations' AS kind FROM conversations
     UNION ALL SELECT journey, 'memories' FROM memories
     UNION ALL SELECT journey, 'tasks' FROM tasks
     UNION ALL SELECT journey_id, 'attachments' FROM attachments
     UNION ALL SELECT journey, 'ext_session_export_folders' FROM ext_session_export_folders
     UNION ALL SELECT journey, 'ext_session_export_log' FROM ext_session_export_log
   )
   GROUP BY journey, kind
   ORDER BY journey, kind;
   ```

   Then run
   `sqlite3 -readonly "$MIRROR_HOME/memory.db" < "$SCRATCH/counts.sql" > "$SCRATCH/before.txt"`.
   If the copy has no `ext_session_export_*` table, remove that line of the query and
   say so in the evidence.
3. Create `kobana`. Move `kia`, `kadu`, `kobana-billing`, `kobana-mcp-servers`, and
   `kobana-sales` under it. Every command passes `--mirror-home "$MIRROR_HOME"`.
4. `journeys`. Expected: those journeys under Kobana, and `kia-backend`,
   `kia-desktop`, and `kia-videos` still under `kia`.
5. Run the query again into `$SCRATCH/after.txt`, then
   `diff "$SCRATCH/before.txt" "$SCRATCH/after.txt"`.
   Expected: no output. `kobana` is new and holds no record, so it adds no line.
6. `journey delete kobana-sales --mirror-home "$MIRROR_HOME"`, without confirming.
   Read the preview, then run the query a third time and compare it with
   `before.txt`. Expected: no difference.

Pass: the tree as expected, every count equal, the preview complete. Fail: any count
that changed, a child under the wrong parent, or a kind the copy holds that the
preview omits.

## Validation Evidence

Pending implementation and validation.
