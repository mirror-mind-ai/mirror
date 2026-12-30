# Plan — CV9.DS11.US2

## Objective

Make the `mirror` CLI able to rename a journey: change its slug, and have everything that
names the journey follow in one transaction. Afterwards it is the same journey under a
new slug. Its conversations, memories, tasks, attachments, sessions, stories, extension
rows, and bindings are filed under the new slug, its child journeys are still under it,
and the old slug names nothing.

This is the second half of DS11. US1 built the inventory of every place a journey is
named, with deletion's decision for each. This story adds the rename's decision to the
same entries and builds the rename on them, so no place is handled by one operation and
forgotten by the other. It closes the rename half of
[CR202](../../../../refinement/rs010-cv22-oracle-and-port-hygiene/cr202-a-deleted-journey-leaves-its-extension-bindings-behind.md)
and carries
[CR063](../../../../refinement/rs010-cv22-oracle-and-port-hygiene/cr063-keep-journey-slugs-consistent-across-tables-in-repair-encoding.md).
After it, the Navigator can run the whole Kobana reorganization from the CLI, which is
DS11's validation.

### The decisions this Plan asks for

**1. A rename changes the slug, and nothing else (recommended).** US1 left open whether
slugs change at all. The alternative is that a slug is permanent and only a journey's
name changes. Then this story shrinks to a name edit, and DS11's claim in the 1.0 done
condition, "rename", is restated. I recommend changing the slug: it is what a person
types in every command, CR063 needs the same coordinated change of the key, and US1's
inventory makes it checkable. The name, the description, the status, the project folder,
and the place in the tree stay as they are.

**2. One run, and `--dry-run` shows it first (recommended).**
`mirror journey rename <slug> <new-slug>` renames and prints what followed.
`--dry-run` prints the same list and writes nothing. The alternative is deletion's two
runs with a digest. Deletion needs them because it destroys what the person may not know
is there. A rename destroys nothing, and renaming back restores every reference. What
protects a rename is that it checks itself before it commits (Scope 6).

**3. A rename never merges.** The new slug must name nothing: no journey, and no record,
binding, descriptor, or session filed under it. A rename onto a slug in use would fold
those rows into the renamed journey, and nothing could separate them afterwards. It is
refused, naming where the slug is in use. This is likely to be met: the development home
holds records filed under slugs that name no journey (see below).

**4. Every reference follows, and words stay.** A reference is a place that holds the
slug as a key. Words are the slug inside text someone wrote. Two differences from
deletion:

- A closed session's mode follows. Deletion keeps it as history because the journey is
  gone. After a rename the journey is still there, and a session row whose `journey`
  column says the new slug and whose mode says the old one would contradict itself.
- `journey_mutation_receipts` stays as written. It is the Python administration's audit,
  each row carries a digest of the request as it was made, and nothing reads it.

Words stay: message text, titles, summaries, tags, logged prompts, maintenance-run logs,
and the text of an explorer story.

**5. Nothing outside the database is edited.** The project folder, an extension's files,
and the seed file under `identity/journeys/` are left as they are. The command names the
seed file when there is one, and says what to change in it, because a later
`mirror seed` would create the old slug again from it. The alternative is that the
rename moves and rewrites that file. I recommend against it: the file is authored by the
person, the core only reads that folder today, and a file cannot be changed in the same
transaction as the database.

**6. Mirror Desktop gets the calls.** `previewJourneyRename` and `renameJourney` are
exported from `mirror-mind/desktop`, and the CLI verb runs them, as `create`, `move`, and
`delete` run theirs. No exported name is removed and none changes meaning, so
`DESKTOP_API_VERSION` stays 1. The alternative is to keep them inside the core until
Desktop asks.

**7. CR063: `repair-encoding` reports a journey's slug, and the repair is a rename.** The
Change Request asks to decide between a coordinated rename inside `repair-encoding` and a
report. I recommend the report. A cell in `memories.journey`, `conversations.journey`, or
`tasks.journey` whose value is a journey's key is not rewritten cell by cell, because
that is what breaks the join. The scan lists it apart, with the consequence and the
`mirror journey rename` command that repairs the key and every row together. A repaired
mojibake slug is not ASCII, so it could not pass the slug grammar anyway (CR104): the
person chooses a slug that does.

**8. CR224's revisit trigger has fired.** US1's Debt Review set it for "before the next
change to the `mm-journey` skill", and this story adds the rename to that skill. The
decision is to pay it here or keep it captured. I recommend paying it here, as its own
commit: one test over the three copies of the skill that fails when the stop after a
deletion's preview is missing. It is small, and these are the three files this story
edits.

### What the Driver checked, 2026-12-01

Read from code at `d4208fad` (Mirror 0.44.2), and from the development home opened
read-only. Nothing was run against a home, and nothing below is reproduced yet.

- **Nothing renames.** `routing.ts` dispatches `set-path`, `update`, `create`, `move`,
  and `delete`. Any other word is a status read, so `mirror journey rename a b` would
  answer with a status block for a journey called `rename`, as `create` did before US1.
- **The inventory misses one reference.** `identity.parent_journey` is the parent of a
  child journey, as a column beside the same value in the row's metadata. The
  development home has 6. The inventory lists the metadata and not the column, and I did
  not find the column in `schemaInventorySnapshot.ts`, so the second inventory check
  cannot see it. Deletion is safe, because it refuses a journey with children. A rename
  must write both.
- **Three places hold the slug as words, and the inventory does not name them:**
  - `conversations.tags` and `memories.tags`: 172 and 116 tags in the development home
    equal a journey's slug. A model chose them as themes.
  - `operation_runs.result_json`: 50 `journey` values inside maintenance-run results.
    No code in `ts/src` reads that column or `parameters_json`.
  - The text of an explorer story, in two rows.
- **Three primary keys carry the slug:** the three pseudo-session ids
  (`__builder_delivery_cursor__:`, `__builder_method_adoption__:`, `__explorer_story__:`),
  `builder_refinement_cursors.journey`, and `_ext_bindings`, whose key includes
  `target_id`. No foreign key references `runtime_sessions`. With decision 3, none of
  them can conflict.
- **What the development home holds for its 21 journeys:**
  - 6 journey paths, 2 scene orientations, 3 routing descriptors, and no journey binding;
  - 3 delivery cursors, 3 method adoptions, and 4 explorer stories;
  - the default journey, and 272 sessions whose mode names a journey: 6 open, 266 closed;
  - two extension tables with a `journey` column: `ext_session_export_folders` (8 rows)
    and `ext_session_export_log` (106 rows).
- **Records are already filed under slugs that name no journey.** In the development
  home: 32 conversations, 189 memories, 115 tasks, and 1 session. Decision 3 is about
  these.
- **A stale slug is accepted.** `mirror load --journey <slug>` takes the slug as given
  (`defaultResolution.ts`), without checking that a journey has it. A session that still
  passes the old slug after a rename would file its conversation under a slug that names
  no journey, and make it the default journey. This is how the rows above came to be. It
  is older than this story, and the rename makes it more likely. See Scope 12 and the
  Stop Conditions.
- **The seed file would bring the old slug back.** `mirror seed` takes a journey's slug
  from `journey_id` in the file, or from the file's name, and creates a journey that has
  no row. The development home has 10 seed files for its 21 journeys.
- **`repair-encoding` rewrites slugs as text.** Its targets include `memories.journey`,
  `conversations.journey`, and `tasks.journey` (`encodingRepair.ts`), and not
  `identity.key`. That is CR063.
- **Updating a memory re-indexes it.** The `memories_fts` triggers fire on any update of
  `memories`. The rename's tests check the index afterwards.

## Scope

**The inventory and its tests (written first, failing):**

1. Every place in the inventory gains the rename's decision: it follows, or it is kept.
   The type requires it, so a place added later does not compile without one. The
   inventory moves out of `journeyDeletion.ts` into a module both operations read.
2. The inventory gains what the check above found: `identity.parent_journey` as a
   reference, and the tags, the run results, and the explorer story's text as words.
3. A test holds that the rename writes exactly the places the inventory says follow: one
   statement for each, and none for any other.
4. A residue test for the rename, on US1's home where every writer has written for one
   journey, with a child journey added. After the rename:
   - the old slug is found only in the places the inventory keeps;
   - each place that follows holds the new slug as many times as it held the old.

   A second test renames there and back, and compares every row of every table with the
   home before. Only the journey's own `updated_at` may differ.

**The calls (`ts/src/journey/`):**

5. `previewJourneyRename` reads and answers what would follow, by kind, or the refusal.
   `renameJourney` renames in one immediate transaction, behind the front door's
   snapshot, and answers the tree and what followed. Both keep the other calls'
   contract: an explicit database path, a database that is not `current` is refused, and
   a refusal is named and writes nothing.
6. The rename writes, from the inventory:
   - both identity rows (`journey` and `journey_path`) and a `journey:<slug>` scene
     orientation;
   - each child's parent, in its metadata and in its column;
   - every record's journey column: conversations, memories, tasks, attachments,
     sessions, explorer and refinement stories, change requests, the refinement cursor,
     and identity integrations;
   - the three pseudo-session ids;
   - the routing descriptor and the extension bindings;
   - the default journey, the operating mode's journey, and every session's mode, open
     or closed;
   - rows of `ext_*` tables, in a column named exactly `journey_id` or `journey`, which
     is the rule deletion follows.

   Before it commits, it counts each place again. If any place still holds the old slug,
   or holds the new one a different number of times than it held the old, it rolls back
   and refuses. It moves no timestamp but the journey's own.
7. It refuses, and writes nothing, when:
   - the journey does not exist;
   - the new slug is outside the grammar. It asks the function every new identity key
     answers to (CR104). The old slug may be outside the grammar: this is how a key from
     before the rule gets a slug inside it;
   - the new slug is in use, by a journey or by any place the inventory lists
     (decision 3), naming where;
   - an extension's table cannot take the new slug, because of a constraint of its own,
     naming the table.

   Renaming a journey to the slug it already has changes nothing and says so, as `move`
   does.

**The CLI verb (front door):**

8. `mirror journey rename <slug> <new-slug> [--dry-run]` runs the calls, through the
   seam US1 set: resolve the path, ready the database, then call. It is dispatched
   before the status read, and `mirror journey status rename` still reads a journey
   called `rename`. The usage line names the verb.
9. It prints, through a renderer beside deletion's:
   - one line saying the journey was renamed, or with `--dry-run` that it would be;
   - what followed, by kind, the extension rows and the bindings by extension;
   - what a rename does not change: the old slug inside text, the seed file by its path
     when there is one, and anything outside the database that names the journey;
   - the sessions open in the journey, which keep working under the new slug, and the
     `build load` line for it.
10. A refusal is one `Error:` line that says what to do, exits 1, and writes nothing,
    through `renderJourneyRefusal`. Every command the output prints quotes its values
    (`shellWord`).

**CR063 (`ts/src/repair/encodingRepair.ts`):**

11. A hit in one of the three journey columns whose value is a journey's key is reported
    apart, with the consequence and the rename command, and `--apply` does not write it.
    Every other hit behaves as today. The frozen golden gains a case with a mojibake
    slug on both sides of the join, edited by hand, with its row in
    `ts/test/goldens/README.md`.

**What a session that holds the old slug does:**

12. Measured first, in a scratch home, before the rename is written: what
    `mirror load --journey <old>`, `build show --journey <old>`, and a logged turn of a
    session open in the renamed journey each do once the slug names no journey. The
    result goes to the Navigator before the docs are written. This story does not make
    every writer refuse an unknown slug (Non-Goals).

**Docs and records:**

13. `REFERENCE.md`: the rename in the journey section, with what follows, what stays,
    and the refusals.
14. The `mm-journey` skill, in its two authored bodies, with the plugin copy
    regenerated, and its line in `AGENTS.md` with that file's plugin copy. The skill
    says to present the whole output, and that a session which loaded the renamed
    journey uses the new slug from then on.
15. `docs/product/extensions/journey-bound-context.md`: a binding follows a rename. The
    extension docs say that a column named `journey_id` or `journey` follows a rename
    as it follows a deletion, and that the core sees no other column.
16. A note for the Desktop journey: the two calls, and what they answer.
17. CR202's and CR063's records, a decisions entry for decisions 1 to 7, and, once
    validation is accepted, the worklog entry and the statuses.
18. If decision 8 is to pay CR224: the test, and its record.

## Non-Goals

- **Merging:** folding one journey into another, or filing records that name no journey
  under one that exists. Removing what makes a slug "in use" is the person's.
- **The name:** changing a journey's name, description, or status from the CLI. Mirror
  Desktop's `updateJourney` does it.
- **An alias:** the old slug does not redirect to the new one.
- **Writers that accept an unknown slug:** making `mirror load`, `tasks`, and the others
  refuse a slug that names no journey. Scope 12 measures it, and it becomes a Change
  Request at Debt Review unless the Navigator decides otherwise at that stop.
- **Outside the database:** editing the seed file, moving a project folder, changing an
  extension's files, or rewriting the slug in docs and skills.
- **Words:** rewriting the slug inside messages, titles, summaries, tags, or logs.
- **Personas:** renaming a persona, and `conversations.persona` in `repair-encoding`,
  which is the same kind of key.
- **Other Change Requests:** CR094's two journey documents, CR222's short slugs, CR223's
  home that does not exist, and one body for `mm-journey`.
- **Desktop's interface** for a rename.
- **The reorganization itself:** the Navigator's production home, which validates DS11.
- **The release:** version, release notes, tag, and push. Release intent is DS11's to
  record.

## Acceptance Behavior

```text
Given a journey `kobana-billing` with a child journey, records of every kind, a row in
  an extension table, a binding of an extension capability, and a session open in it
When I run `mirror journey rename kobana-billing billing`
Then `mirror journeys` shows `billing` where `kobana-billing` was, under the same
  parent, with its child still under it
And every conversation, memory, task, attachment, session, story, and extension row
  that was filed under `kobana-billing` is filed under `billing`, in equal numbers
And its binding applies to `billing`, and Mirror's context for `billing` carries that
  extension's section
And its journey path, routing descriptor, delivery cursor, method adoption, and
  explorer story are `billing`'s
And the default journey, the operating mode, and every session's mode that named
  `kobana-billing` name `billing`
And `kobana-billing` is no journey, and is found only inside text
And the command printed what followed, by kind, and what a rename does not change

Given the same journey
When I run `mirror journey rename kobana-billing billing --dry-run`
Then I see the same list, and nothing has changed

Given the journey renamed to `billing`
When I run `mirror journey rename billing kobana-billing`
Then every row of the home is as it was before the first rename, except the journey's
  own `updated_at`

Given journeys `kia` and `kia-backend`, each with records
When I rename `kia`
Then every record of `kia-backend` is still filed under `kia-backend`

Given a new slug that is a journey, or that a record, a binding, a descriptor, or a
  session names although no journey has it
When I rename a journey to it
Then the rename is refused, naming where the slug is in use

Given a journey bound to an extension capability was renamed
When a journey is created under its old slug and Mirror's context is loaded for it
Then no binding applies to it, and its context carries no section from that extension

Given a seed file under `identity/journeys/` that names the old slug
When the journey is renamed
Then the file is unchanged, and the command names it and says what to change in it

Given a home where every writer has written for one journey
When that journey is renamed
Then its old slug appears nowhere except in the places the inventory keeps
And each place that follows holds the new slug as many times as it held the old

Given a new place that names a journey
When the inventory has no rename decision for it
Then the code does not compile, and a table with no entry fails the inventory test

Given a mojibake slug that is a journey's key and is on its records
When I run `repair-encoding`, and again with `--apply`
Then the scan lists the slug apart, with the rename that repairs it
And every record is still filed under its journey

Given any refusal (an unknown journey, a new slug outside the grammar or in use, an
  extension table that cannot take the new slug)
Then the command prints one line saying what to do, exits 1, and writes nothing
```

## Validation Route

**Automated:**

- The inventory tests: every place has a rename decision, and the rename writes exactly
  the places that follow.
- The rename's residue test, the there-and-back test, and the neighbor test (`kia` and
  `kia-backend`). Each fails before the rename exists.
- CR202's rename half: the binding follows, and a journey created under the old slug
  takes nothing.
- The check before the commit: an extension table that undoes the change makes the
  rename refuse and roll back.
- Every refusal writes nothing, checked by comparing the database before and after.
- CLI tests through the front door: output and exit codes, `--dry-run` changes nothing,
  the seed file is named and unchanged, `journey status rename` still reads a journey
  called `rename`.
- `repair-encoding`: the new golden case, and the existing cases unchanged.
- The memory search index is intact after a rename.
- The gate: `npm run typecheck`, `npm run lint`, `npm test`, `git diff --check`, the
  repository checks CI runs (retired surfaces, pack contents, doc links, skill command
  parity, the plugin `--check`), then the conversation lifecycle smoke and the Builder
  lifecycle smoke. Tests use temporary homes only.

**Navigator, from the clone (`node bin/mirror.js`), never on the production home.** The
story's `route.sh`, with US1's steps: `probe`, `setup`, `one`, `copy`, `two`,
`untouched`, `clean`.

1. **A scratch home.** Create a journey with a child, records, a probe extension's row
   and binding, a session open in it, and make it the default journey. Then:
   - `--dry-run`, and check that nothing changed;
   - the rename, then the tree, the counts, `mirror load` for the new slug with the
     probe's marker in its context, and `build load` for it;
   - a turn logged by the open session lands under the new slug;
   - the refusals: a slug in use by a journey, a slug in use by a record with no
     journey, an unknown journey;
   - the rename back, and every count as it was at the start.
2. **A copy of the Navigator's home** (`~/.mirror-minds/vinicius`, copied read-only).
   For each rename the reorganization needs, which the Navigator names at approval:
   - the dry run, printed in full;
   - the rename, then the tree and the per-journey counts of conversations, memories,
     tasks, attachments, and extension rows: equal to before, under the new slug;
   - at the end, every rename undone, and every count line equal to the copy's
     baseline.

   Pass: all of the above, and a dry run that omits nothing the copy holds. Fail: any
   count that changed, a journey or a child under the wrong parent, a record left under
   an old slug, or `untouched` reporting a change in a real home.

The real reorganization of the production home is DS11's validation.

E2E decision: required. Both routes run the CLI end to end from the clone, against a
scratch home and a copy of a real one.

## Implementation Contract

- **Measure first.** Scope 12 runs before the rename is written.
- **TDD.** The inventory's rename decisions and their tests first, then the residue,
  there-and-back, and neighbor tests, each seen failing. Then the calls. Then the CLI
  verb with its tests. Then CR063, its golden case first.
- **One implementation.** The CLI verb runs the calls. The rename's statements are
  derived from, or checked against, the inventory, never a second list kept by hand.
- **The seam.** The verb never runs inside `withLiveWriteDb`: resolve the path with
  `resolveDbPathForCli`, run `ensureDatabaseReadyForCli`, then call. A refusal a read
  can show is answered from the preview, so it writes nothing at all.
- **A key is compared whole.** Every statement matches the slug with `=`, never with
  `LIKE` or a prefix, so `kia` never touches `kia-backend`.
- **JSON is written as its own writer writes it.** A mode's metadata and a child's
  metadata are rewritten through the functions that write them today, not `json_set`.
- **No real home.** No test touches a real home. Tests build temporary homes.
- **Commits.** In slices:
  1. the inventory's rename decisions, the calls, and their tests;
  2. `mirror journey rename`;
  3. CR063;
  4. docs and records;
  5. CR224's test, if decision 8 says so;
  6. the Navigator route, measured.

  Commit story-scoped files only, never `git add .`. `AGENTS.md` is committed with its
  generated plugin copy. Each commit message goes to the Navigator before the commit.
- **Process.** Follow the project's development guide:
  `docs/process/development-guide.md`.

## Stop Conditions

- scope_change_detected
- plan_rule_conflict
- failing_required_check_without_clear_fix
- navigator_decision_needed
- Scope 12's measurement is in: stop and report it before the docs are written.
- A test finds a place that names a journey where the right decision is neither
  "follows" nor "kept as words or history".
- Something outside the database would have to change for a record not to be lost.
- A change visible to Desktop would remove a name or change its meaning, which would
  move `DESKTOP_API_VERSION`.
- The `repair-encoding` golden cannot take the new case without changing what an
  existing case expects.
- CR202's rename half does not behave as its record describes: report it before fixing
  anything.

## Decisions Taken At Approval

Approved by the Navigator on 2026-12-01, with the eleven amendments of the
[plan review](evidence/2026-12-01-plan-review.md) folded, and with his answers to its
questions. Amendments 12 and 13 follow from those answers. Where this section and a
section above differ, this section governs.

**The Navigator's answers:**

- **The eight decisions stand as recommended.** Decision 3 is read as amendment 1
  sharpens it, and CR224 is paid in this story (decision 8).
- **The name stays out.** `rename` takes no `--name`, as decision 1 says: a rename
  changes the slug and nothing else. The output says that the name is unchanged and that
  Mirror Desktop changes it.
- **Journeys taken from a model's answer are fixed in this story, from the start.**
  Amendment 12 holds the fix. It replaces the capture that amendment 11 proposed.
- **The deletion backups that sync to Dropbox are captured** as
  [CR227](../../../../refinement/rs010-cv22-oracle-and-port-hygiene/cr227-full-copies-of-the-database-land-wherever-backups-leads.md).
- **Driver `@viniciusteles`, Delivery `main`,** for the Change Requests this story
  carries: CR063, CR202, and CR224. Each moves to `planned`.

Still open at approval: the renames route 2 runs. The route is written in the last
slice, and the Navigator names them before it runs.

**The amendments:**

1. **"In use" means every place that follows** (sharpens decision 3, amends Scope 7).
   - A new slug is refused when any place whose rename decision is "follows" holds it,
     closed sessions' modes included. The count is the rename's own per-place count,
     run on the new slug.
   - A kept place never blocks: words, a row of `journey_mutation_receipts`, or a
     pending Plan preauthorization.
   - Nothing is matched by value outside the inventory's places. In the development
     home, `memories.persona`, `tasks.stage`, and `_ext_migrations.extension_id` hold
     values equal to journey slugs, and none of them names a journey.
   - The refusal says what holds the slug, in words and with counts, and asks for
     another slug. For example: "`billing` is already in use: 3 tasks and 1
     conversation are filed under it, though no journey has it. Choose another slug."
2. **The column check reads the live schema** (amends Scope 2). US1's check that each
   decision is true of its table's columns reads the columns of a freshly created
   database instead of the frozen snapshot. It then sees the columns TypeScript added
   (`schemaTsDivergence.ts`), and its first failure is `identity.parent_journey`.
3. **A pending Plan preauthorization is a kept place** (amends Scope 1, 6, and 9). A
   receipt in the delivery cursor's JSON holds the journey, and its fingerprint hashes
   it, so it cannot follow. After a rename it is refused as `journey_changed`, and the
   Plan goes back to ordinary approval. The residue home seeds a pending receipt. The
   dry run and the output say that a pending preauthorization will not apply.
4. **Timestamps** (amends Scope 6 and the there-and-back test). The journey's row and
   each child's row move their `updated_at`: a child's parent changed, and `move` does
   the same. No other row's timestamp moves, an open session's included. The
   there-and-back test excludes exactly those.
5. **Statements are checked against the inventory, not generated from it** (amends the
   Implementation Contract).
   - Each rename statement is written by hand and registered under the place it serves.
     A test asserts that the registered places equal the places that follow.
   - One per-place count function serves the dry run, the in-use refusal, and the check
     before the commit.
   - The inventory is declared with `satisfies` instead of `as`. Its helpers take the
     rename decision with no default, and a type test shows that an entry without one
     does not compile.
6. **The neighbor and symmetry tests** (amends the Validation Route).
   - `kia` and `kia-backend` each hold every kind of place: the pseudo-session ids, the
     scene orientations, the JSON modes, the bindings, the descriptors, and extension
     rows.
   - The dry run of `old → new` before the rename equals the dry run of `new → old`
     after it, kind by kind, in the tests and in route 2.
7. **Route 2** (amends the Validation Route).
   - After the renames back, each table of the copy is compared with the baseline by a
     hash of its rows, excluding only amendment 4's timestamps.
   - The route records how long each rename holds the write lock, beside the 30
     seconds every connection waits.
   - It ends with the refused pairs and their lines.
8. **The stale-slug measurement covers more, and is a route step** (amends Scope 12,
   the Implementation Contract, and the Stop Conditions).
   - It runs first, with a slug that names no journey: `mirror load --journey <slug>`,
     `build show` and one Builder write (`build set-cadence`) with `--journey <slug>`,
     and `rebindConversationJourney` with the slug. For each, it records whether the
     command refuses and whether it leaves a row under the slug.
   - A logged turn of a session open in a renamed journey is checked by the route, once
     the rename exists.
   - It is a step of `route.sh`, so the Navigator sees the same evidence.
   - Its stop comes before the first slice. A row left under the old slug makes the
     rename back refuse, so the stop puts three options to the Navigator: check those
     writers in this story; or capture them as a Change Request, and have REFERENCE and
     the output say to close what loaded the journey before renaming; or keep a record
     of renames, so the old slug refuses with "renamed to …".
9. **The output and the skills** (amends Scope 9, 10, and 14).
   - The output, in order:
     1. one line that says what happened;
     2. what followed, by kind;
     3. what still names the old slug: the seed file, with the exact edit; each
        installed extension that had a binding or rows for the journey, whose own data
        may still name it; the journey's own document, if it mentions the old slug; and
        the name, which is unchanged and which Mirror Desktop changes;
     4. the sessions open in the journey;
     5. one line for an agent: "Use `<new>` in every later command: `<old>` names no
        journey."
   - `mm-build`'s Journey Binding gains one sentence: after a rename, the new slug
     replaces the session's slug. The Pi copy is edited, and the others are
     regenerated.
   - `mm-journey` runs a rename only when the person gave both slugs. It never chooses
     the new slug, and never retries a refused one with another.
   - A slug from before the grammar is printed through `shellWord`, in
     `repair-encoding`'s report and in the rename's output, one line per hit, with the
     rule `render/journeyRefusal.ts` has for a slug that cannot be printed on one line.
10. **REFERENCE says how to run a rename** (amends Scope 13). Before a batch of renames,
    take `mirror backup` and close the sessions and Mirror Desktop windows that loaded
    the journeys. Rename, then run `mirror runtime diagnose`. The undo is renaming back,
    and it works only while nothing has been filed under the old slug.
11. **CR063's second half stays out** (amends Scope 11 and 17). CR063 also says the scan
    treats `memories.layer` and `tasks.status`, which are enumerations, as free text.
    CR063 closes with its slug half, and the enumeration half becomes its own Change
    Request at Debt Review. A cell whose repaired value is a journey's key is still
    repaired, because that re-attaches records.
12. **A journey taken from a model's answer must exist** (the Navigator's answer; adds
    to Scope).
    - Reception's journey is used only when a journey has that slug. Otherwise the turn
      resolves as if reception had named none (`ts/src/mirror/defaultResolution.ts`).
    - Extraction keeps a memory's or a task's journey from the model only when a journey
      has it. Otherwise it uses the conversation's journey, as it does when the model
      names none (`ts/src/extraction/conversation.ts`).
    - One function answers whether a journey exists, and both writers ask it.
    - Test first: a provider that answers with a slug no journey has. The record is
      filed under that slug before the fix, and not after it.
    - A frozen golden that expects the old behavior is edited by hand, with its row in
      `ts/test/goldens/README.md`, and the commit message names it.
    - Records already filed under a value that names no journey stay as they are. The
      development home holds 189 memories and 115 tasks like that. Filing them under a
      journey is the merge this plan excludes.
    - A model's persona for a memory is the same kind of defect: `memories.persona`
      holds journey slugs in the development home. It is not in this story.

    ```text
    Given a model answers with a value that is no journey's slug
    When reception resolves a turn's journey
    Then the journey is resolved as if reception had named none
    When extraction files a memory or a task
    Then it is filed under the conversation's journey, or under none
    And no row is filed under the model's value
    ```
13. **The order of work** (amends the Implementation Contract's commits). First the
    measurement and its stop (amendment 8). Then the slices, each committed on the
    Navigator's word:
    1. journeys taken from a model's answer (amendment 12);
    2. the inventory's rename decisions, the calls, and their tests;
    3. `mirror journey rename`;
    4. CR063;
    5. docs and records;
    6. CR224's test;
    7. the Navigator route, measured.

## Decisions Taken During Implementation

2026-12-01. The Navigator's. Where this section and a section above differ, this section
governs.

1. **Route 2 does not wait for the Navigator's renames** (amends the Validation Route,
   amendment 7, and what was still open at approval). Nothing in the repository says
   which renames the reorganization needs. By default, route 2 picks three journeys from
   the copy by their shape: the one with the most records, one with child journeys, and
   one with rows in an extension table. It renames each to a throwaway slug and back.
   That proves the rename on real data on its own. If the Navigator names his renames
   before the route runs, it runs those too. Otherwise they are first run at DS11's
   validation, on the production home, each after its `--dry-run`.
2. **A writer files under a journey only when the journey exists** (the Navigator's
   choice at the measurement's stop, option (a); amends amendments 8, 12, and 13, and
   the Non-Goals).
   - **Measured on 2026-12-02** with `route.sh stale`, on a scratch home, with the clone
     at `9bb85595`, Mirror 0.44.2, and Node v26.13.1. It ran twice, with the same
     result. With a slug that names no journey:
     - `mirror load --journey`, in a session that had a conversation, moved that
       conversation off its journey. It also made the slug the default journey, the
       operating mode's journey, and the session's;
     - `rebindConversationJourney` moved a conversation the same way;
     - `build show` and `build adopt` refused, because the journey was not found.
       `build set-cadence` refused because the journey had not adopted Ariad, and its
       refusal told the agent to run `build adopt`.
   - **Why it matters.** After a rename, such a write detaches a record from the
     renamed journey. It also makes the rename back refuse, because the old slug is then
     in use.
   - **The change.** `mirror load --journey` refuses a slug that names no journey, as
     `build load` does, in one line that writes nothing. So do `ensureConversation`,
     `renameConversation`, and `rebindConversationJourney`, with a new reason,
     `unknown_journey`, on `ConversationCallRejectedError`. So does any other writer
     that takes a journey from a command, once a failing test shows it open.
     `journal --journey` reads as open. `tasks`, `soul`, and `ext bind` are tested
     first.
   - **Where it goes.** The writers ask the function amendment 12 adds. The work joins
     slice 1, with amendment 12, as one concern: a writer files only under a journey
     that exists.
   - **Mirror Desktop.** The note for the Desktop journey names the new refusal.
     `DESKTOP_API_VERSION` stays 1, because a journey that does not exist was never a
     valid input.
   - **Not changed.** `set-cadence`'s refusal still points to `build adopt` for a slug
     that names no journey. `adopt` refuses, so nothing is written.
3. **Slice 1, as built** (2026-12-02; the Driver's calls, confirmed with the slice's
   commit). Where this and decision 2 differ, this governs.
   - **Changed, each with a test that failed first:**
     - a journey a model names. Reception resolves as if it had named none. Extraction
       files a memory or a task under the conversation's journey. The **week plan**,
       a third writer of this kind found while building, gives the item no journey,
       since a plan has none of its own;
     - a journey a command names: `mirror load --journey`, `mode activate --journey`,
       `tasks add --journey`, `journal --journey`, and `soul harvest save --journey`.
       Each refuses in one line, exits 1, and writes nothing. Journal and the harvest
       refuse before a provider is asked;
     - a journey a host names. `ensureConversation` and `rebindConversationJourney`
       refuse it as `unknown_journey`. `renameConversation` was already safe, because it
       renames only a conversation filed under the journey it names. It now gives that
       reason first.
   - **Already refusing, unchanged:** `build load`, `build show`, `build adopt`,
     `explore load`, `soul <slug>`, `ext bind` (held by its existing test),
     `journey set-path`, `journey update`, and `tasks import` and `sync`.
     *Corrected on 2026-12-30: `journey update` did not refuse, and a test held that it did
     not. `explore story`, Mirror Desktop's learning pass and its `deliverMirrorContext` were
     open too
     ([CR254](../../../../refinement/rs010-cv22-oracle-and-port-hygiene/cr254-seven-writers-still-file-under-a-journey-that-does-not-exist.md)).*
   - **The check for `mirror load` lives in the CLI route, not in `runMirrorLoad`.** The
     doorman loads through `runMirrorLoad` with the session's own journey. A session
     already filed under a slug that names no journey, as one in the development home
     is, would otherwise make the hook fail.
   - **One function and one line.** `journeyExists` (`#identity/identityRead.ts`) answers
     for every writer. `renderJourneyNotFound` (`render/journeyRefusal.ts`) prints the
     line the existing commands print, with the slug through `pyRepr`. Those commands
     keep their own copy of the line.
   - **Fixtures.** Five fixtures, behind thirteen existing tests, filed records under
     journeys they never created, and now create them: the host calls', `tasks add`'s,
     extraction's `manual`, `createHome`'s, and `migrateHome`'s. No frozen golden
     changed.
   - **Measured again.** `route.sh stale`, run after the slice, shows every writer
     refusing `ds11-gone`, and both sessions' conversations still under `ds11-real`.
4. **Slice 2, as built** (2026-12-02; the Driver's calls, confirmed with the slice's
   commit). Where this and a section above differ, this governs.
   - **The inventory** moved to `ts/src/journey/journeyInventory.ts`. Each place has an
     `id` and both decisions, and the map is checked with `satisfies`. This was measured
     first: with `as`, an inline place without a decision compiled when it sat beside
     helper calls in one array, as `runtime_sessions`'s do. The type test holds it.
   - **Places it gained.** `identity.parent_journey` is a reference, and a child's
     parent now follows a rename. Words, kept by both operations: a conversation's
     and a memory's themes, a run's results, an explorer story's words and its title,
     and the words its session holds. The residue test found the title: it is taken
     from the story's words. A pending Plan preauthorization is kept by a rename and
     deleted by a deletion. The Journey's own row and its `journey_path` row became
     two places.
   - **US1's column check** reads a freshly created database. Before the inventory
     changed, its one failure was `identity.parent_journey`.
   - **The residue home** moved to `ts/test/helpers/journeyResidue.ts`, keyed by
     slug, for both operations' tests. US1's check that an open session no longer
     names the deleted Journey now reads the modes' paths, not every word, since an
     open session's words may mention the slug, and words stay.
   - **A child's metadata keeps the format it was written in:** compact, as Mirror
     Desktop's calls write it, or with the Python core's separators. This was found by
     renaming `mirror` in a copy of the development home, whose children Python wrote.
     Written compact, they changed bytes but not values, which a rename should not do.
   - **One mode function** (`setModeJourney`, `journeyMachinery.ts`). A deletion clears
     a mode with it, and a rename points the mode at the new slug.
   - **Refusals.** `journey_slug_in_use` names each place that holds the new slug as
     `<place>=<rows>`. An extension table's own constraint gives
     `extension_rows_refused`, and the check before the commit gives
     `rename_incomplete`. A refusal a read can see is answered before anything is
     opened for writing, so not even the snapshot is taken. A rename to the slug the
     Journey has changes nothing and writes nothing.
   - **The preview's `pending_preauthorization`** is true only when the receipt names
     the Journey being renamed. The symmetry test leaves it out, with its reason: the
     receipt is the one kept place that names a slug, and a rename back makes it apply
     again.
   - **Mirror Desktop** exports `previewJourneyRename` and `renameJourney`.
     `DESKTOP_API_VERSION` stays 1.
   - **Order of work.** The module was written beside its tests, not after them. A new
     module's tests cannot fail on behavior before it exists. Instead, four deliberate
     breaks of the module were each caught by the test made for them: a statement left
     out, the pseudo-session ids left as they were, a key matched by prefix, and no
     check before the commit.
   - **Measured on a copy of the development home,** on 2026-12-02. All 21 of its
     Journeys were renamed and renamed back. Each came back byte for byte, but for the
     Journey's and its children's `updated_at`, and each place held the new slug as
     often as the old. The slowest pair took 307 ms.
5. **Slice 3, as built** (2026-12-02; the Driver's calls, confirmed with the slice's
   commit). Where this and a section above differ, this governs.
   - **`mirror journey rename <slug> <new-slug> [--dry-run]`** runs the calls, one run
     as `move` is. `--dry-run` prints the same list and the command that renames,
     with the home options it was given, quoted.
   - **The output, in order:**
     1. the line;
     2. what follows, in the deletion's words, which its renderer now exports;
     3. what still names the old slug: the seed file, the journey's document and
        journey path with how often each mentions it, a pending Plan
        preauthorization, and words;
     4. the extensions whose own data may still name it;
     5. the name, which stays and which Mirror Desktop changes;
     6. the open sessions;
     7. after a rename, the line for an agent.
   - **The seed file** is found by the seed's own rule (`ts/src/seed/journeySeedFile.ts`),
     in the home's `identity/journeys/`, where `mirror seed` reads. The line names
     the edit: change `journey_id`, or rename the file when its name is the slug. The
     file is left as it was.
   - **Mentions are whole words, case and all.** A slug that is also a word, as
     `mirror` is, is counted wherever that word appears. The line only points at the
     document.
   - **"In use" in words** (`render/journeyRefusal.ts`). A slug that is a journey is
     said so. Otherwise the line names what holds it: a child is counted once,
     though the call counts its metadata and its projection; the default journey
     and the operating mode are named as "the"; and an extension's rows are named
     by their table. A new slug outside the grammar is named as the new slug.
   - **The CR104 guard.** `commandSlug` gives a slug inside the grammar through
     `shellWord`, and any other slug as the literal `<slug>`. It is the rule the
     deletion's preview used, now shared, and it is on the guard's list with that
     reason. The two `identity edit` commands are written out in full, and the seed
     command is on a line of its own, so the guard reads each command whole.
   - **Measured on a copy of the development home,** with its `identity/` folder, on
     2026-12-02. Renaming `mirror` to `mirror-mind` was refused: one task holds that
     slug, though no journey has it. The dry run to `mirror-core` listed 270
     memories, 177 tasks, 2 children, 27 rows of the session-export extension, 66
     closed sessions' modes, and the seed file `mirror.yaml` with its edit.
   - **Left to the docs slice:** REFERENCE, the skills, and the note for the Desktop
     journey.
6. **Slice 4, CR063, as built** (2026-12-02; the Driver's calls, confirmed with the
   slice's commit). Where this and a section above differ, this governs.
   - **The report.** A section follows the hits: `Journey slugs with mojibake, which
     --apply does not repair: N`. Then one line per slug: the slug and its repair,
     escaped; the records it files, by kind, in the rename's order; and the rename,
     with `<new-slug>` for the person to choose. Then one line says why the records
     are not repaired alone and what the rename does. `Repairable mojibake hits`
     counts only what `--apply` writes. Every other line is as it was.
   - **One line per slug, not per cell.** The rename repairs the slug with every
     record, so a row id adds nothing to act on.
   - **`--limit` does not cap a slug's line.** It caps the previews of hits. Each
     slug's line carries its command, and a home has few.
   - **`--apply` with only slugs left** prints `Applied repairs: 0` and takes no
     backup. "No changes needed" would be untrue.
   - **The printed rename carries the home the run was given** (`--mirror-home`,
     `--db-path`), quoted, so it reaches the same database.
   - **The one-line rule (amendment 9).** A slug is printed whole through `shellWord`.
     It is named `<slug>` only when it holds one of Python's line boundaries
     (`pyHasLineBoundary`). The rule holds in the report and in the rename's dry-run
     command.
     - **Slice 3 departed from amendment 9 here,** and this slice corrects it. Its
       dry run named every slug from before the grammar `<slug>`, the rule US1 wrote
       for a refusal. The command the report prints led to a dry run whose own
       command could not be pasted.
     - `journey delete`'s refusal keeps US1's rule, in US1's code again.
       `commandSlug` is gone, and so is its entry on the CR104 guard's list.
   - **The golden** gains `journey_slug`, written by hand, with its row in
     `ts/test/goldens/README.md`. Every other case is byte for byte as it was.
   - **The process docs** say what the report does with a slug:
     `docs/process/troubleshooting.md` and `docs/process/runtime-repair-policy.md`.
   - **Measured on a copy of the development home,** on 2026-12-02.
     - As it is: no hits, and the output is unchanged.
     - With `casalpartiu` given a mojibake slug in its row and its three columns:
       - the report listed it with its rename, and `--apply` left its 11 records;
       - the printed rename to `casalpartiu` was refused: a session and a closed
         session's mode still held that slug, because the simulation had not moved
         them;
       - to `casal-partiu`, the rename ran, and the next scan was clean.
   - **Three deliberate breaks** were each caught by the test made for them: keys
     matched by prefix, the slug cells written with the rest, and a slug that breaks
     a line printed whole.
7. **Slice 5, the docs and records, as built** (2026-12-02; the Driver's calls,
   confirmed with the slice's commit). Where this and a section above differ, this
   governs.
   - **REFERENCE.**
     - The rename has a subsection, with output taken from a scratch home, not
       written by hand. It covers what follows, what stays, what stops applying, what
       is unchanged, the refusals, and amendment 10's guidance.
     - It names the commands that refuse the old slug afterwards, which are slice 1's
       writers, and says that a child journey keeps its own slug.
     - The section is now "Creating, moving, renaming, and deleting a journey". Both
       table rows that link to it follow the new anchor.
     - CR104's paragraph says that a journey's slug can be renamed into the grammar.
   - **The skills.**
     - `mm-journey`'s two bodies gain a rename section before the deletion. In the
       Claude body, Delete becomes section 6. Nothing referred to its number.
     - `mm-help`'s two bodies gain a line. `mm-build`'s Journey Binding gains
       amendment 9's sentence, in the Pi copy. `AGENTS.md`'s line names the rename.
     - The generator rewrote the plugin's copies and `mm-build`'s Claude copy.
   - **The extension docs.**
     - `journey-bound-context.md` says that both links follow a rename.
     - `migrations.md` gains a section on the columns Mirror follows. Until now, only
       REFERENCE said it; no extension doc did.
   - **Mirror Desktop** gets a note in `evidence/` and a paragraph in CV24.DS8's
     "Later extension". The note also gives slice 1's `unknown_journey` in the
     Conversation calls, and says that the deletion calls answer as before, field for
     field.
   - **The records.**
     - CR202 and CR063 say what was built, and stay `planned` until validation.
     - CR202's Outcome said US1 still awaited validation, though US1 has closed. It
       now says that the deletion half was accepted.
     - The decisions log gains an entry. It holds decisions 1 to 7, and as 8 and 9
       the Navigator's option (a) and the one-line rule, with five items left for
       Debt Review.
   - **The fold (the Navigator's).** The rename's output now puts a comma before the
     last item of a list. Two lists lacked it:
     - the extensions' line, when it names three or more;
     - the fixed line of words, which never had it.

     `journeyRenameRender.test.ts` holds both.
   - **Left for Debt Review.** `runtime diagnose` still advises recreating a journey
     whose key is outside the grammar. The plan does not cover that advice, and a
     frozen golden may pin its text.
   - **Waiting for validation:** the worklog and the statuses.
8. **Slice 6, CR224, as built** (2026-12-02; the Driver's calls, confirmed with the
   slice's commit).
   - **Where the test lives.** `ts/test/scripts/journeySkillContract.test.ts` sits beside
     `mirrorSkillContract.test.ts`, the precedent CR224 names. It has two tests for
     each copy, and each failure names the copy.
   - **What it holds:**
     - the preview command, the stop, and the command that deletes, in that order;
     - the stop's three sentences, and "Never write a digest yourself";
     - one command that deletes in the whole copy.
   - **The sentences are held exactly,** with the prose's line breaks collapsed. A
     rewording that keeps the meaning fails the test too, so it becomes a deliberate
     edit to both. The commands are matched by their shape, because the two bodies
     have their own placeholders.
   - **Six deliberate breaks** were caught, each naming its copy:
     - the stop dropped;
     - the stop reworded into "confirm, then delete";
     - the command that deletes duplicated before the stop;
     - the same command swapped with the preview, which proves the order check on
       its own;
     - the digest rule dropped;
     - a second command that deletes, added outside the deletion's section.
9. **Slice 7, the Navigator route, as built** (2026-12-02; the Driver's calls,
   confirmed with the slice's commit). Where this and the test guide's first version
   differ, this governs.
   - **`setup` installs the probe extension,** with its context capability and a table,
     `ext_ds11_probe_notes`, created by its own migration with a `journey` column.
   - **`one` checks step 9 twice.**
     - The rename back moves exactly what was there: the counts taken just before it,
       read under the old slug.
     - Compared with step 2, the only difference is the conversation that step 5's
       `build load` starts.

     Every `build load` starts a new conversation in its session, renamed journey or
     not. A control on a fresh home showed it, and a `build load` with no session
     starts one too. So the route counts that conversation instead of avoiding it.
   - **`two` measures the write lock from outside.** While each rename runs, a second
     connection with no busy timeout asks for the write lock every 2 ms. The longest
     stretch it is refused is how long every other writer waited. The product does
     not change for it. Calibrated on its own, it read a 510 ms hold as 510 ms.
   - **`two`'s picks.** They take only slugs a shell word carries as they are, and none
     of the Navigator's own renames. The renames go back last first. The dry runs'
     lists compare child journeys by number, because a child renamed in the same
     rehearsal reads under its other slug while it is.
   - **`copy` keeps a copy of the readied copy.** `two`'s last comparison can then
     leave out exactly the renamed journeys' and their children's `updated_at`,
     whichever journeys `two` picks.
   - **Measured** on a scratch home and on a copy of the development home, as US1's
     Driver did. The test guide's Validation Evidence has the run. The production
     copy is the Navigator's, at Validate.
   - **Seen on the way, outside this story:** in the scratch, the conversations
     each `build load` left behind stayed, with no messages. Whether a session's end
     removes them was not checked.

## Approval Gate

- active checkpoint: `after_plan`
- pending confirmation: `navigator_approval`
- implementation remains blocked until Navigator approval.
