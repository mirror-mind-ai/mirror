[< Story](index.md)

# Test Guide — CV9.DS11.US2

Two parts. The automated validation is the test suite, the repository checks, and two
smokes. The Navigator validation is the story's `route.sh`, which runs the clone's CLI
end to end against a scratch home and against a copy of a real one. Its `stale` step is
written first, for the measurement the plan starts with. The rest is written and measured
in the story's last slice. Until then, its section below is the plan for it, and nothing
in it has been run.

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

- **A writer files only under a journey that exists,** each test failing before the
  fix:
  - with a provider that answers a slug no journey has, reception resolves the turn as
    if it had named none;
  - extraction files the memory and the task under the conversation's journey;
  - `mirror load --journey` with such a slug refuses in one line and exits 1. The
    session's conversation, the default journey, and the modes are as they were;
  - `ensureConversation`, `renameConversation`, and `rebindConversationJourney` refuse
    it as `unknown_journey`, and write nothing;
  - `mode activate --journey`, `tasks add --journey`, `journal --journey`, and
    `soul harvest save --journey`, one test each: each refuses such a slug in one line
    and writes nothing, and journal and the harvest ask no provider. `ext bind` is held
    by its existing test;
  - the week plan keeps a model's journey only when a journey has it, and otherwise
    gives the item none;
  - a frozen golden that expected the old behavior is edited by hand, with its row in
    `ts/test/goldens/README.md`.
- **The inventory:**
  - every place has the rename's decision, follows or kept. A type test shows that an
    entry without one does not compile;
  - the closed-world test of US1 still holds: a table of the schema with no entry fails;
  - the column check reads the columns of a freshly created database. Before the
    inventory changes, its first failure is `identity.parent_journey`;
  - `identity.parent_journey` is listed as a reference. Listed as words: the themes,
    the run results, an explorer story's words and title, and the words its session
    holds. A pending Plan preauthorization is listed as kept;
  - the rename's statements are registered by place, and the registered places equal
    the places that follow.
- **The residue test for the rename**, on US1's home where every writer has written for
  one journey, with a child journey and a pending Plan preauthorization added.
  - The slug is `zq-residue-7f3a`, and the new one is as unlikely in prose, so a hit is
    a reference and never a word.
  - Every value stored as text is searched, in any column. BLOBs and the FTS shadow
    tables (`memories_fts_*`) are skipped.
  - After the rename, the old slug's hits equal the inventory's kept list exactly, so an
    unexpected absence fails too.
  - Each place that follows holds the new slug as many times as it held the old.
- **There and back:** rename, rename back, and compare every row of every table with
  the home before. Only the journey's and its children's `updated_at` may differ.
- **The neighbor:** `kia` and `kia-backend`, each with every kind of place: records,
  pseudo-session ids, scene orientations, JSON modes, bindings, descriptors, and
  extension rows. Renaming `kia` leaves every row of `kia-backend` as it was.
- **Symmetry:** the dry run of `old → new` before the rename equals the dry run of
  `new → old` after it, kind by kind. The pending Plan preauthorization is the one
  exception: it still names the old slug, so a rename back makes it apply again.
- **What follows, one assertion per kind:**
  - both identity rows and the scene orientation;
  - each child's parent, in the metadata and in the column, with sibling order kept,
    the metadata written in the format it was in;
  - every record kind;
  - the three pseudo-session ids;
  - the descriptor and the bindings;
  - the default journey with its persona kept, the operating mode, an open session's
    mode, and a closed session's mode;
  - an extension table's `journey` column and another's `journey_id`.
- **What stays:** a message, a title, a summary, a tag, a logged prompt, a run's
  parameters and result, and an explorer story's text that mention the old slug are
  unchanged, and so is `journey_mutation_receipts`. A pending Plan preauthorization stays
  as it was, and `approve-plan --use-preauthorization` then refuses it as
  `journey_changed`.
- **No timestamp moves** but the journey's and its children's. An open session's
  `updated_at` is as it was.
- **CR202's rename half:** bind, rename, load the context for the new slug: the
  extension's section is there. Create a journey under the old slug and load its
  context: no section.
- **The check before the commit:** an extension table with a trigger that undoes the
  change. The rename refuses, and the database is as it was.
- **Refusals,** each writing nothing, checked by comparing the database before and
  after, with `backups/` holding the same files:
  - an unknown journey;
  - a new slug outside the grammar;
  - a new slug that is a journey;
  - a new slug held, with no journey, by any place that follows, a closed session's
    mode included. The refusal names what holds it, in words and with counts;
  - an extension table that cannot take the new slug;
  - a database that is not `current`.
- **The same slug:** exit 0, one line saying nothing changed, nothing written.
- **Not in use:** a new slug that appears only in words, in `journey_mutation_receipts`,
  or in a column that is no journey reference, such as `memories.persona`, does not block
  the rename.
- **The memory search index** passes its integrity check after a rename
  (`assertFtsIntegrity`), and a search finds a renamed journey's memory.
- **CLI** (`ts/test/frontDoor/`):
  - output and exit codes, for the rename and for `--dry-run`;
  - `--dry-run` changes nothing;
  - a seed file that names the old slug is named in the output and unchanged, by
    `journey_id` and by file name;
  - the default journey, the operating mode and an open session follow, and the
    open session is named;
  - a rename to the slug the journey has says so, exits 0, and writes nothing;
  - each refusal is one line, exits 1, and writes nothing: an unknown journey, a
    new slug outside the grammar, one that is a journey, and one that records hold
    with no journey, said in words;
  - the words for what holds a slug: a child counted once, the default journey, an
    extension table's rows, a list of three (`journeyRefusalRender.test.ts`);
  - the output's lists, as prose writes them: two extensions joined by "and", three
    with a comma before the last, and the line of words that stay
    (`journeyRenameRender.test.ts`);
  - every printed command quotes its values, and the command the dry run prints
    renames when pasted;
  - a slug from before the grammar is printed whole in that command, which renames
    when pasted, and one that would break the line is named `<slug>`;
  - `journey status rename` still reads a journey called `rename`.
- **`repair-encoding`:** the golden's new case, a mojibake slug that is a journey's key
  and is on its records. The scan lists it apart, `--apply` leaves it, and the journey
  still has its records. The existing cases are unchanged. Beside the golden
  (`ts/test/repair/encodingRepair.test.ts`):
  - a journey cell is set apart only when its value is a journey's key, compared
    whole; one whose repaired value is a key is repaired, and every cell the scan
    finds is in one list or the other;
  - a database with no journeys repairs its journey cells as before;
  - the printed rename is quoted, carries the home the scan was given, and names a
    slug that would break its line `<slug>`, one line per slug;
  - `--limit` caps the hits it previews, never a slug's line.
- **`repair-encoding`, end to end** (`repairEncodingJourneySlugCli.test.ts`): on a real
  home, the report and `--apply` leave every record under its journey and say
  `Applied repairs: 0`; the rename the report prints, given a slug, goes through its
  own dry run and renames, and the next scan says nothing about the slug.
- **`pyHasLineBoundary`** finds each of Python's line boundaries, and nothing else.
- **The `mm-journey` skill (CR224):** one test over the three copies fails when the stop
  after a deletion's preview is missing from any of them
  (`ts/test/scripts/journeySkillContract.test.ts`). In each copy:
  - the preview comes first, then the stop, then the command that deletes;
  - the stop's sentences are there, and so is the rule that the agent never writes a
    digest;
  - the command that deletes appears nowhere else.

## E2E Decision

Required. The Navigator route runs the CLI end to end from the clone
(`bin/mirror.js`), against a scratch home and a copy of the Navigator's home. The
production home is opened once, read-only, to be copied. It is never written.

## Isolation

The route sets US1's isolation for every Mirror command it runs. US1 measured it on
2026-12-01, and this story's `probe` measures it again before anything is written:

```bash
env HOME="$S/home" XDG_CONFIG_HOME="$S/home/.config" MIRROR_USER=<scratch home's name> \
    MIRROR_HOME= DB_PATH= MEMORY_DIR= MEMORY_PROD_DIR= MEMORY_ENV= OPENROUTER_API_KEY= \
    MIRROR_SESSION_ID= CLAUDE_CODE_SESSION_ID= CODEX_SESSION_ID= MIRROR_BIN= MIRROR_NODE= \
    node bin/mirror.js <command>
```

- `HOME` is the scratch, so `MIRROR_USER` resolves inside it.
- The other variables are set to empty, not unset: the clone's `.env` sets
  `MIRROR_USER`, and configuration never overrides a variable that is already set.
  `OPENROUTER_API_KEY` is empty, so Mirror makes no paid call.
- Each route starts with a guard: it reads `runtime status` and stops unless
  `Mirror home:` names the scratch home.
- The real homes are read with Node, read-only. The copy is the product's own
  `VACUUM INTO` from a read-only connection.
- Where a step names a session, it sets `MIRROR_SESSION_ID` for that command only.

## Navigator Validation

Run from the clone's root, with `R` the path of this story's `route.sh`:

```bash
bash $R probe
bash $R setup
bash $R stale
bash $R one
bash $R copy
bash $R two
bash $R untouched
bash $R clean
```

Each step prints the commands it runs and one `ok` or `FAIL` line per check, ends with
`every check passed` or the number that failed, and exits 0 or 1. The scratch is
`/tmp/ds11-us2-route`.

### `probe` and `setup`

`probe` prints the date, Node's path and version, the clone's commit, Mirror's version,
and what the scratch holds. It writes nothing.

`setup` makes the scratch, records the real homes' journey trees and the real
configuration file as a baseline, and creates and seeds the scratch home. It installs
the probe extension: one context capability, whose answer is a marker line, and one
table, `ext_ds11_probe_notes`, with a `journey` column. It creates `ds11-real`, a
journey that stands for one just renamed, and opens two sessions in it, each with its
conversation.

### `stale`: a slug that names no journey

The measurement the plan starts with (its amendment 8). Each line records what one
writer does with `ds11-gone`, a slug no journey has: whether it refuses, and whether it
leaves a row under the slug. It judges nothing. Its lines are `seen`, it ends with the
list, and the Navigator decides from it at the plan's first stop. Run after slice 1, it
shows each writer refusing the slug and leaving nothing under it.

| Step | What it runs | What it records |
|------|--------------|-----------------|
| 1 | `mirror load --journey ds11-gone`, in a session whose conversation is filed under `ds11-real` | Where that conversation is filed afterwards, the default journey, and the modes. |
| 2 | `build show --journey ds11-gone`, `build set-cadence --journey ds11-gone --method ariad --profile stepwise`, then `build adopt --journey ds11-gone --method ariad`, which `set-cadence`'s refusal tells the agent to run | A delivery cursor, an adoption, or a session row under the slug. |
| 3 | `rebindConversationJourney` with `ds11-gone`, through the route's helper, on the other session's conversation | Where that conversation is filed afterwards. |

### `one`: the scratch home

Everything it makes is named `ds11-…`.

| Step | What it runs | What it checks |
|------|--------------|----------------|
| 1 | the guard | The clone's code answers, against the scratch home. |
| 2 | `journey create` for a parent, `ds11-kobana-billing` under it, and a child under that; records of each core kind; the probe's row and binding; `mirror load` and `build load` in a named session | The home holds what the rename has to move, and the counts are recorded. |
| 3 | `journey rename ds11-kobana-billing ds11-billing --dry-run` | The list names every kind step 2 made, the binding by extension, and the open session. No row changed. |
| 4 | `journey rename ds11-kobana-billing ds11-billing` | One line, then what followed. `journeys` shows `ds11-billing` under the same parent with its child. Every count is equal, under the new slug. |
| 5 | `mirror load --journey ds11-billing`, `build load ds11-billing` | The probe's marker is in the context. Builder shows the same method, position, and folder. Every `build load` starts a new conversation in its session, renamed journey or not: the step counts the one it starts. |
| 6 | a turn logged by the session opened in step 2 | The conversation is filed under `ds11-billing`. |
| 7 | `journey create ds11-kobana-billing`, then `mirror load --journey` for it | CR202's rename half: no marker in the new journey's context, and no binding. It is deleted again. |
| 8 | the refusals: a slug that is a journey, a slug a task names with no journey, an unknown journey, a slug outside the grammar | One `Error:` line each, exit 1, no row changed, and `backups/` holds the same files. |
| 9 | a seed file `ds11-billing.yaml`, then `journey rename ds11-billing ds11-kobana-billing` | The rename back names the file and leaves it unchanged. Every count is equal under the old slug again, and is as step 2 recorded but for the conversation step 5's `build load` started. The tree is as step 2 recorded. |
| 10 | `runtime diagnose` | No `orphaned_journey_reference`. |

Steps 3 and 4 print their output in full. Read it: it is what a person decides from.

### `copy` and `two`: a copy of the Navigator's home

`copy` copies `~/.mirror-minds/vinicius/memory.db` into the scratch, with the source
opened read-only, and records the tree, the counts, and a hash of each table's rows
before anything changes. The count is US1's query, with one more line for every `ext_*` table that has a `journey_id` or
`journey` column:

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

`two` rehearses renames on the copy, without depending on which renames the
reorganization will need. By default it picks three journeys by their shape, a
different journey for each where the copy has them:

- the journey with the most records;
- a journey with child journeys;
- a journey with rows in an extension table.

Each is renamed to a throwaway slug, `ds11-rehearsal-1` to `-3`, and back. A shape the
copy lacks is a `note`. `DS11_RENAME` adds the Navigator's own renames, as `old:new`
pairs such as `kobana-billing:billing`, when he names them before the route runs.
Otherwise his renames are first run at DS11's validation, each after its `--dry-run`.

| Step | What it runs | What it checks |
|------|--------------|----------------|
| 1 | the guard | The home is the copy. |
| 2 | `journey rename <old> <new> --dry-run`, for each rename | Printed in full. No row changed. A refused rehearsal is a failure. A refused rename of the Navigator's is a `note` with its line: the route reports what the real home would refuse. |
| 3 | `journey rename <old> <new>`, for each rename not refused | Each is renamed. The route records how long each keeps other writers waiting: while it runs, another connection, with no busy timeout, asks for the write lock every 2 ms, and the longest stretch it is refused is the wait. |
| 4 | the tree | Each renamed journey is where it was, under its new slug, with its children. Every other journey has the parent it had. |
| 5 | the counts | Every count line is equal to the one `copy` recorded, with each old slug read as its new one. No line is left under an old slug. |
| 6 | `journey rename <new> <old> --dry-run`, then `journey rename <new> <old>`, for each rename, last first | Each dry run's list of what would follow equals step 2's. Child journeys are compared by number, because a child renamed in the same rehearsal reads under its other slug while it is. After the renames back, the tree, every count line, and each table's hash equal `copy`'s baseline, the renamed journeys' and their children's `updated_at` excluded. `copy` keeps a copy of the readied copy for this comparison. |
| 7 | the summary | The journeys each shape picked, the refused renames with their lines, and each rename's lock time beside the 30 seconds every connection waits. |

Read step 2's output yourself for an extension's rows and for what does not follow.

Pass: `copy` and `two` end with `every check passed`, and each dry run omits nothing the
copy holds for that journey. Fail: any count that changed, a journey or a child under
the wrong parent, a record left under an old slug, a dry run back that differs from the
dry run there, or a baseline that step 6 does not restore.

### `untouched` and `clean`

`untouched` compares the real configuration file and each real home's journey tree with
`setup`'s baseline, and looks in every real home for a `ds11-` journey. `clean` removes
the scratch, the copy of the home with it. Run it last.

Expected observation: every step ends with `every check passed`, and the outputs of
`one`'s steps 3 and 4 and `two`'s step 2 read as complete.

The real reorganization of the production home is DS11's validation.

## Validation Evidence

### The Driver's run, 2026-12-02

Clone at `2418015c`, with this route uncommitted. Mirror 0.44.2, Node v26.13.1
(`/opt/homebrew/bin/node`), macOS.

- **Automated:**
  - `npm test`: 4010 tests, 0 failed, 3 skipped.
  - `npm run typecheck` and `git diff --check`: clean.
  - `npm run lint`: one warning, in `ts/test/scripts/testTempHomes.test.ts`, which this
    story does not touch.
  - The five repository checks: clean.
  - The conversation lifecycle smoke: all checks passed. The Builder lifecycle smoke:
    every sequence reached its end.
- **`setup`:** 9 of 9.
- **`stale`:** every writer refused `ds11-gone` and left nothing under it. Both
  sessions' conversations stayed filed under `ds11-real`.
- **`one`:** 73 of 73.
  - The dry run and the rename listed 3 conversations, 1 memory, 1 task, 1
    attachment, 2 sessions, the child, the probe's row and binding, the default
    journey, the operating mode, and the open session.
  - Step 5's `build load` started 1 conversation in session c. A control on a fresh
    home showed that every `build load` does, with no rename involved.
- **`copy` and `two`, on a copy of the development home** (`DS11_SOURCE_HOME` set to
  `~/.mirror-minds/vinicius-dev`): 5 of 5 and 40 of 40, in 9 seconds.
  - The copy held 41 MB, 21 journeys, 94 count lines, and 31 tables.
  - The shapes picked three journeys:
    - `mirror`, the most records (574): 100 conversations, 270 memories, 177 tasks,
      67 sessions, 2 child journeys, and 27 rows of the session-export extension;
    - `kia`, with child journeys (2);
    - `mirror-ts-core`, with extension rows (57). It is a child of `mirror`, so a
      child and its parent were renamed together.
  - After the renames back, the tree, all 94 count lines, and all 31 tables' rows
    were equal to the baseline, the renamed journeys' and their children's
    `updated_at` excluded.
  - The write lock kept other writers waiting 26 and 24 ms (`mirror` there and
    back), 8 and 8 ms (`kia`), and 22 and 27 ms (`mirror-ts-core`). Every connection
    waits up to 30 000 ms.
  - The watcher was calibrated on its own: it read a 510 ms hold of the write lock as
    510 ms.
- **`untouched`:** 2 of 2, over the two real homes that have a database.

Not run by the Driver: `copy` and `two` against the production home.

### The Navigator's validation, 2026-12-03

Accepted by the Navigator. Run at 11:09 CET from the clone at `2418015c`, with the
route uncommitted; it was committed unchanged as `5a904685`. Mirror 0.44.2, Node
v26.13.1 (`/opt/homebrew/bin/node`), macOS.

- **`setup`:** every check passed.
- **`stale`:** every writer refused `ds11-gone` and left nothing under it. Both
  sessions' conversations stayed filed under `ds11-real`.
- **`one`:** every check passed.
  - The dry run and the rename listed 3 conversations, 1 memory, 1 task, 1
    attachment, 2 sessions, the child, the probe's row and binding, the default
    journey, the operating mode, and the open session.
  - The rename back named the seed file, with its edit, and left it as it was.
- **`copy`:** the production home (`~/.mirror-minds/vinicius`), opened read-only:
  98 MB, 39 journeys, 199 count lines, and 39 tables.
- **`two`:** every check passed.
  - The shapes picked three journeys:
    - `kia-desktop`, the most records (2057): 275 conversations, 876 memories, 749
      tasks, 7 attachments, 246 sessions, an explorer story, 5 refinement stories,
      106 change requests, a refinement cursor, 150 rows of the session-export
      extension, the default journey, and 4 open and 235 closed sessions' modes;
    - `kia`, with child journeys (3);
    - `kia-backend`, with extension rows (134).

    `kia-desktop` and `kia-backend` are children of `kia`, so two children were
    renamed together with their parent.
  - After the renames back, the tree of 39 journeys, all 199 count lines, and all 39
    tables' rows were equal to the baseline, the renamed journeys' and their
    children's `updated_at` excluded. No rename was refused.
  - The write lock kept other writers waiting 70 and 58 ms (`kia-desktop` there and
    back), 13 and 30 ms (`kia`), and 56 and 55 ms (`kia-backend`). Every connection
    waits up to 30 000 ms.
- **`untouched`:** every check passed. `clean` removed the scratch.
