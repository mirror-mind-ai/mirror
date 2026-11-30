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
  - it reads tables whose names start with `_`;
  - it recognizes kind and key pairs (`layer` with `key`, `target_kind` with
    `target_id`);
  - against the old inventory it fails, naming `_ext_bindings` and
    `identity_descriptors`.
- **Residue test:** a home where every writer has written for one journey. After the
  deletion, a scan of every text column of every table finds its slug only in the
  history the inventory names.
- **CR202's reproduction:** create, bind, delete, create again, then load the context.
  No section from the extension.
- **Deletion:**
  - bindings, descriptors, and the default journey appear in the preview and change
    the digest;
  - all three are removed or cleared;
  - the default persona is kept.
- **CLI, for `create`, `move`, and `delete`:**
  - output and exit codes;
  - every refusal writes nothing, checked by comparing the database before and after;
  - `delete` without `--confirm` changes nothing;
  - a stale digest refuses;
  - `journey status create` still reads a journey named `create`.

## E2E Decision

Required. The Navigator routes run the CLI end to end from the clone
(`node bin/mirror.js`), against a scratch home and a copy of the Navigator's home. The
production home is never written.

## Navigator Validation

Run from the clone's root, so the clone's code answers, not an installed package.

### 1. A scratch home

1. Create a scratch home, and confirm the clone answers with `runtime version`.
2. `node bin/mirror.js journey create kobana --name "Kobana" --description "Parent journey for the Kobana products."`
   Expected: one line confirming the creation; `journeys` lists Kobana at the root.
3. `journey create billing --name "Billing" --description "Billing product of Kobana." --parent kobana --path <an existing directory>`
   Expected: `journeys` shows Billing under Kobana; `build load billing` names the path.
4. `journey move billing --root`, then `journey move billing --parent kobana`.
   Expected: Billing moves to the root and back.
5. `journey move kobana --parent billing`.
   Expected: one line refusing the cycle, exit 1, and nothing changed.
6. Give a journey a conversation, a memory, and a task. Then run
   `journey delete <slug>`.
   Expected: the preview lists each kind, the command to confirm, and that nothing
   has changed. Run the printed command. Expected: what was deleted, and the backup's
   path; the backup file exists.
7. CR202. Install the probe extension from this package's `fixtures/`, bind its
   context capability with `ext <id> bind <capability> --journey <slug>`, and delete
   the journey with the printed command. Create it again, then run
   `load --journey <slug>`.
   Expected: the probe's marker line is absent. Fail: the marker appears.

Pass: every expected observation. Fail: any refusal that wrote something, a preview
that changed something, or the probe's marker in the recreated journey's context.

### 2. A copy of the Navigator's home: the first half of the Kobana reorganization

1. Copy the database with SQLite's backup API into a scratch home:
   `sqlite3 ~/.mirror-minds/vinicius/memory.db ".backup '<scratch>/memory.db'"`.
2. Record a count for each journey of conversations, memories, tasks, attachments,
   and `ext_session_export_*` rows. The query is added here at implementation.
3. Create `kobana`. Move `kia`, `kadu`, `kobana-billing`, `kobana-mcp-servers`, and
   `kobana-sales` under it.
4. `journeys`. Expected: those journeys under Kobana, and `kia-backend`,
   `kia-desktop`, and `kia-videos` still under `kia`.
5. Repeat the counts. Expected: every count equal to step 2.
6. `journey delete kobana-sales`, without confirming. Read the preview, and confirm
   it changed nothing.

Pass: the tree as expected, every count equal, the preview complete. Fail: any count
that changed, a child under the wrong parent, or a kind the copy holds that the
preview omits.

## Validation Evidence

Pending implementation and validation.
