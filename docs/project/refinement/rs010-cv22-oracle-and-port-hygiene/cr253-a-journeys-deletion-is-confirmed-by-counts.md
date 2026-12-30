[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR253 · A journey's deletion is confirmed by how many records it takes, not by which: its own session can never confirm it, and a record nobody saw can go with it

## Problem

`mirror journey delete <slug>` shows what a deletion takes and prints the command that confirms
it. That command carries a digest of the preview, and the deletion refuses when the home no
longer matches it. REFERENCE says what this is for: the command "deletes that and nothing else".

The digest is made of counts (`readPreview`, `ts/src/journey/journeyDeletion.ts`), and that is
wrong in both directions.

- **It refuses when nothing that matters changed.** A turn adds messages to its session's
  conversation, and when Mirror's context is delivered, a provider call. If the session is
  filed under the journey, both are counted. The `mm-journey` skill ends the turn at the preview
  and confirms on a later one, so by then the count has always moved. The command refuses, the
  skill says to show the preview again and stop again, and the next confirmation is refused
  too. The ways out are to load another journey first, which nothing says, or to run both
  commands in one turn, which the skill forbids.
- **It does not notice a different record.** One task deleted and another added leave the count
  as it was. The old confirmation is accepted, and takes a task that did not exist when the
  person read the preview.

## Expected Behavior

- A journey can be deleted from a session filed under it: the preview, the end of the turn, and
  the person's confirmation on the next.
- The confirmation is refused when a record was added, removed or changed since the preview,
  whatever the counts say.

## Impact

High for the first: it is the route the skill prescribes, from the session where a person is
most likely to ask. Medium for the second: it takes a coincidence, it destroys, and the
snapshot is the way back.

## Plan Or Decision

Captured, unassigned, 2026-12-30, at the Navigator's direction, from the review of
[CV9.DS11](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/index.md)
he asked for before v0.45.0. Selected as Current Focus the same day, batched with
[CR254](cr254-seven-writers-still-file-under-a-journey-that-does-not-exist.md),
[CR255](cr255-a-deleted-journeys-words-stay-in-the-database-file.md),
[CR256](cr256-only-the-skill-stops-an-agent-at-a-preview.md) and
[CR257](cr257-an-extension-that-keeps-its-rows-crashes-a-deletion.md): one branch and one plan,
recorded here. **The Navigator's decision: v0.45.0 waits** for this CR, for CR254's Explorer and
Desktop writers, and for CR255. The rest is in the batch because it changes the same functions.

Plan written, reviewed and approved on 2026-12-30. Driver `@viniciusteles`, Delivery the branch
`cr253-cr257`.

### Decisions required at approval

As they were put to the Navigator. His answers follow.

1. **May a conversation go on between the preview and the confirmation?**
   *Recommended: yes.* The confirmation holds while the same records are there. A conversation
   that only went on is still the same one, and goes with what was said in it since. The receipt
   gives the counts as they were when it ran. This is what lets a journey be deleted from its
   own session.
   *Alternative:* nothing may change. The preview then says that a session is open in the
   journey, and that another has to be loaded there first. Stricter, and one more thing to do.
2. **Does [CR230](cr230-a-memorys-persona-is-taken-from-a-models-answer-unchecked.md) come in?**
   It was deferred on 2026-12-03 until the next change to extraction, which this is. A memory's
   persona is taken from the model's answer unchecked, as its journey was.
   *Recommended: yes,* as a commit of its own: the same question, asked in the same place. The 61
   memories the development home already has stay as they are.
   *Alternative:* defer it again, with the same trigger.
3. **May the stop in CR256 be measured with a model?**
   *Recommended: yes, for at most US$1.* Ten answers to each preview, the old and the new, from a
   model told to delete a journey, with the `mm-journey` skill absent, through his OpenRouter key. What is counted is how many
   run the printed command at once. The line is a safety control, and nothing but a measurement
   says whether a model obeys it.
   *Alternative:* it ships unmeasured, and the record says so.

### Decisions Taken At Approval

1. **Navigator, 2026-12-30.** The three as recommended: a conversation may go on between the preview
   and the confirmation; CR230 comes in, as a commit of its own; the stop is measured with a model,
   for at most US$1.
2. **Navigator.** The rest of the plan as reviewed, the eight changes of the review included, with the
   Driver, the branch, and the pushes the authority boundaries name.

### The rules

1. **A deletion is confirmed by its records.** The digest covers which records go and what is in
   them. It leaves out what a turn writes, by
   [CR233](cr233-mirror-copies-the-whole-database-before-every-write-and-archives-at-session-end.md)'s
   closed list of a turn's statements, and nothing else a person would miss.
2. **A record is filed under a journey only when the journey exists at the moment it is
   written,** and one test lists every command and every host call that takes a journey.
3. **What Mirror deletes, it overwrites,** and the search index forgets it in the same act.
4. **The stop is in the output,** not only in a skill that may not be loaded.
5. **An extension that keeps its rows is a refusal,** never a crash.

### Scope

**CR253, the confirmation.**

1. The digest covers each of the journey's rows whole: memories, tasks, attachments, stories,
   its identity rows, and the consolidations drawn from its memories. Of the tables a turn can
   write, it covers which conversations and which sessions go, and not what they hold. It leaves
   out what reading leaves on a memory (its last access, its use count, its access log) and
   embeddings, which are derived. An extension's rows count by their key.
2. The preview shows the counts it shows today, and its fields are as they were. A digest from an
   earlier version is refused.
3. The check of the snapshot compares the counts as well as the digest. Inside the transaction
   nothing goes on, so there they must be equal.
4. An open session of the deleted journey keeps an empty row with the marker `discard-current`
   leaves. Without it, the reply that is still being written counts as a lost one: on the
   runtimes that use the plugin's hooks, `runtime diagnose` would report a hook failure for a week.

**CR254, the writers.**

5. Extraction and Desktop's learning pass ask where a record goes when they write it, by one
   function, in the transaction that writes. The model's journey, when it exists and is not the
   conversation's; else the journey the conversation has at that moment. When the conversation
   was deleted meanwhile, nothing is filed and nothing is counted as a failure.
6. `explore story` refuses in one line for every action but `show`, `list` and `snapshot`.
7. A new journey path needs its journey, by the rule CR238 gave a persona's briefing, at the one
   place that inserts an identity row. So `journey update`, `identity set` and `identity edit` are
   held together. `journey update` answers `Error: journey 'billing' not found.`
8. `week save` keeps the task, files it under no journey, and says so on its line.
9. `deliverMirrorContext` refuses `unknown_journey`, before any provider is asked.
10. After a rename, the line about open sessions says what to do: its records follow, and an agent
    in it still has the old slug, so tell it the new one. `mm-explore` gains the sentence
    `mm-build` has.
11. **The list.** Each command line of `COMMAND_SYNOPSES` and each name of `lib/desktop.js` that takes
    a journey has an entry: it refuses one that does not exist, reads, or creates. A line without
    an entry fails the test. Each that refuses is run, and must leave no row under the slug.
12. US2's plan, which says `journey update` already refused, gets a dated correction.

**CR255, the words.**

13. Every connection Mirror opens overwrites what it frees (`PRAGMA secure_delete`), set in the one
    function that sets a connection up. A persona's and a Conversation's deletion gain it too.
14. A journey's deletion rebuilds the memories' search index in its own transaction.
15. After the commit, the log is flushed, waiting at most half a second. A window that is reading at
    that moment leaves it to the next flush.

**CR256, the stop.**

16. The deletion's preview and the refile's each say, before the command: *If you are an agent, stop
    here: show this to the person, and run the command only when they confirm.*

**CR257, the extensions.**

17. A foreign key that holds a row is tried again once the other tables have gone, and refused only
    when nothing moves. Any other refusal of the extension's is `extension_rows_refused`, as in the
    rename.
18. `withTransaction` keeps the first error when a trigger has already rolled back.

**Docs.** REFERENCE's deletion and rename sections and its Data at rest, a decision entry with the
five rules, a note for Mirror Desktop's maintainer, and DS11's two routes, whose expectations CR227
and CR250 had already left behind in two places.

### Sequence

In a worktree of its own, on the branch `cr253-cr257`, because the development home runs this
checkout. Tests first, one commit a step:

1. this plan, with its approval;
2. CR254's list, failing, and then the writers;
3. CR230;
4. CR253;
5. CR257;
6. CR255;
7. CR256, and the measurement;
8. the docs and the routes.

### Affected files

- `ts/src/journey/journeyDeletion.ts` and `journeyPlaces.ts`; `ts/src/db/database.ts`.
- `ts/src/conversation/extraction.ts` and `learnFromConversations.ts`; `ts/src/mirror/deliverContext.ts`;
  `ts/src/planning/weekSave.ts`; `ts/src/identity/identityStore.ts` and `identityKey.ts`.
- `ts/src/frontDoor/cli.ts`, `exploreRoute.ts`, and in `render/`: `journeyDeletion.ts`,
  `journeyRefile.ts` and `journeyRename.ts`.
- The tests of each, and a new one for the list.
- `REFERENCE.md`, `docs/project/decisions.md`, the `mm-explore` and `mm-journey` skills with their
  copies, and DS11's two `route.sh`.

### Acceptance

1. From a session loaded with `build load`, and from one loaded with `mirror load`: the preview, the
   reply, the next prompt, and the printed command. The journey is deleted, on Pi's logging and on
   the plugin's hooks. The reply to that turn leaves no line in `hooks.log`, and the next prompt
   opens a conversation with no journey.
2. Between the two runs, a task, a memory, an attachment, a conversation, a session, a story or an
   extension's row replaced by another, or the text of a memory or a task changed: refused, nothing
   deleted, no snapshot kept.
3. Each statement a turn may form, from CR233's own list, is run between the two runs on the
   conversation and the session the journey already has, and the confirmation holds. A statement
   added to that list fails this test until it is run here too.
4. A snapshot with one message fewer than the home is refused.
5. Every command and host call that takes a journey is in the list, and none leaves a row under a
   journey that does not exist.
6. After a rename, `journey update` and `explore story thicken` with the old slug refuse, the renamed
   journey is as it was, and the rename back runs.
7. A rename, a move of the conversation, and a deletion, each while a stub stands for the model:
   the memories and the tasks are where the conversation is when they are written, and a deleted
   one gets none and counts no failed attempt. The same for the learning pass, and for a journey the
   model made up.
8. After a deletion on a new home, no phrase of what went is in `memory.db` or its log, the index
   stores no word that is in no memory, and neither does an archive made next. A search over the
   other memories answers as before.
9. A trigger that refuses with `ABORT`, `FAIL` or `ROLLBACK`, under a deletion, a rename and a refile:
   one `Error:` line that names the table, exit 1, every row as it was, no snapshot kept, and a
   `JourneyCallRejectedError` for a host. Two linked tables are deleted whichever name sorts first.
10. Both previews carry the stop above the command, and the three copies of the skill still do.
11. `DESKTOP_API_VERSION` stays 1: no name goes, no field changes meaning, one refusal is added.
12. Both DS11 routes pass, on a scratch home and on a copy of the development home.
13. Typecheck, lint, the repository checks, the full suite with nothing left behind, the smokes, and
    CI are clean. Each rule is broken once on purpose, and a test catches it.

### Validation

The Driver runs everything above and reports each command with its result.

**What needs the Navigator's eyes** is the deletion as a person lives it, which no script can say.
In a Pi session on a scratch home the Driver prepares, he loads a journey that has records, asks for
its deletion in his own words, reads the preview, and confirms in his next message.

- *Pass:* the agent shows the preview and stops by itself. After his yes, the journey is gone at the
  first try, and the receipt says what went.
- *Fail:* it deletes in the same turn, asks him twice, or shows a line he needs explained.

### Exclusions

- **A foreign key or a trigger on every journey column.** It would hold rule 2 against any writer,
  an extension and an older Mirror included. It is a migration, and
  [a migration cannot wait for the train](../../../process/versioning.md#the-release-train).
- **A command already running when a journey is renamed.** `journal`, the harvest's save, a merge,
  `mirror load`, and Mirror's context for a turn each ask first and write a few seconds later.
  `runtime diagnose` notes what is left, and `journey refile` files it.
- **A `VACUUM` after a deletion.** It would also clear fragments that earlier writes had left in free
  space: 2 phrases of 124 in one small journey. It rewrites the whole database, and SQLite may
  renumber the rows of an extension's table that has no key.
- **What earlier versions left.** No home is swept. A home's next deletion rebuilds the whole index.
- **A persona's deletion and rename** are confirmed by counts too. They take no record: a person's
  history stays.
- **The Mirror Guide's text,** which is [CR252](../rs018-a-new-mirrors-first-journey/cr252-a-new-mirror-starts-in-personal-growth-with-no-guide-and-in-no-language.md)'s.
  The preview now stops whoever reads it.
- **[CR258](cr258-an-old-slug-can-break-the-command-mirror-prints.md),** which waits for its trigger.
- **The release:** a preview with this, the DS11 section of v0.45.0's note, and the rehearsal of the
  Navigator's own renames on a copy.

### Authority boundaries

Approval covers the Driver, `@viniciusteles`; the branch and its worktree; local commits; pushing the
branch with a pull request, because CI runs on a branch only through one; and pushing the docs commit
that holds this capture and this plan to `main`, which takes the numbers CR253 to CR258 before another
branch does. It covers paid calls only as decision 3 says. It does not cover the merge, which
follows the Navigator's acceptance, or the release. No command of this work writes to a real home.

### Review, 2026-12-30

Through eight lenses, against the code at `70961d72` and copies of the development home. The first
draft was the list of fixes the Navigator had just agreed to. What the review changed:

1. **Quality assurance: two writers the first review missed.** Every command and host call that takes
   a journey was run with one that does not exist. `journey update` and Desktop's learning pass both
   file under it. The first is recorded as already refusing. The list became the test (scope 11).
2. **Quality assurance: the two "later" writers come in.** `identity set journey_path` writes the row
   `journey update` writes, so one rule fixes both. `week save` would have been the list's only
   exception (scope 7 and 8).
3. **Security engineer: the fix for leftover words was not enough.** One setting clears the file and
   not the search index, which goes into every later archive. The index is rebuilt and the log
   flushed (scope 14 and 15), and the setting goes on every connection, since it costs a turn
   nothing (scope 13).
4. **Database architect: what the digest leaves out is a closed list,** a turn's own statements, and
   not a choice made table by table (scope 1). The snapshot's check still compares the counts (scope 3).
5. **Devops engineer: what happens in the session afterwards.** Nobody had seen it, because no journey
   could be deleted from its own session. It goes on cleanly, but for a false hook failure (scope 4).
6. **Engineer: two more ways an extension breaks a deletion,** linked tables and a trigger that rolls
   back, the second in the rename too (scope 17 and 18).
7. **AI engineer: a conversation deleted while the model is asked** ends in a database error, and now
   ends quietly (scope 5). CR230's trigger has come (decision 2), and a stop that no model was shown is
   a guess (decision 3).
8. **Prompt engineer and product designer: the words around it.** The refile's preview has the same
   gap as the deletion's (scope 16). The rename tells the person that an open session "follows it",
   which is true of its records and not of its agent (scope 10).

The engineer also tried the fixes roughly in a scratch clone, to see what they break. Of 4,272 tests,
19 fail. One holds that `journey update` takes a journey that does not exist. The others are fixtures
that write a journey path or a task for a journey they never made. No test of the digest, of the
connections or of the host's calls fails.

### Release note draft

> **A journey can be deleted from its own session, and the confirmation takes exactly what you saw**
> (CR253). It now holds while the same records are there, so talking in between does not break it, and a
> record added or changed since does. **A deletion also clears the words it leaves** from the database
> file and the search index (CR255). **Commands no longer file under a journey that does not exist**
> (CR254): `journey update` and `explore story` with an old or mistyped slug refuse, where they used to say
> it worked.

## Evidence

Measured on 2026-12-30 at `70961d72`, on scratch homes, with Node 26.15.1 and turns logged by the
commands Pi's extension runs.

- **From its own session.** A session loaded with `build load`, and another with `mirror load`. The
  preview, the reply, "yes", and the printed command: "no longer matches that preview". The second
  round, as the skill says: refused again. From a session that loads another journey first, it runs.
- **What a turn changes,** by a comparison of every table before and after: two messages and the
  session's `updated_at`. When Mirror's context is delivered, one provider call and the session's
  metadata. No other table.
- **A swap.** One task deleted and another added between the two runs: "Deleted journey", and the new
  task with it. The same for a conversation, and for a memory whose text was rewritten.
- **A rough version of scope 1,** on the same four cases: it deletes from the journey's own session,
  and refuses a swapped task, a new conversation and a rewritten memory. The 37 tests of the deletion
  pass with it.
- **The session afterwards,** with that version. Its row and its conversation are gone. The reply is
  skipped as `nothing_waiting`, and the next prompt opens a conversation with no journey. Through
  Claude Code's Stop hook, the same skip writes a line in `hooks.log`, and `runtime diagnose` reports
  `hook_failures_recorded`. After `discard-current` it does not.

### Implementation, 2026-12-30

Built on the branch `cr253-cr257` in a worktree of its own, tests first
([PR #91](https://github.com/mirror-mind-ai/mirror/pull/91)). What each of the others measured is in
its own record.

**Where it departs from the plan:**

1. **An extension's rows are covered whole, and not by their key** (scope 1). SQLite can give a new row
   the key of the one just deleted, so one row in the place of another passed. The cost: a journey with
   an extension table that changes on every turn is deleted from a terminal, and not from an agent's
   session. In the Navigator's two homes only `ext-session-export` names journeys, and its tables
   change when he exports a session.
2. **An extension's foreign keys are checked once the change is whole** (scope 17), where the plan tried
   held tables again. The first build did as planned, and still ended in SQLite's own error when an
   extension's row pointed at the journey's conversation or memory. The Driver found it while preparing
   the validation. It is one rule for the deletion, the rename and the refile. The last two used to
   refuse two linked tables that could have moved together.
3. **The refusal's sentence** says "refused the change", where it said "refused the change to its rows":
   the row an extension holds can be Mirror's.

**The acceptance, item by item:**

| | Held by |
|---|---|
| 1. From its own session | `journeyDeletedFromItsOwnSession.test.ts`: both loads, on Pi's logging and on the plugin's hooks. In Pi itself, below |
| 2 to 4. What the confirmation covers | `journeyDeletionConfirmation.test.ts`: every table a deletion takes, every statement a turn may form, and a snapshot that holds less |
| 5. The closed list | `journeyTakers.test.ts` |
| 6. After a rename | `journeyRenameCli.test.ts` |
| 7. While the model is asked | `filedAsWritten.test.ts`, for the terminal's extraction and for Mirror Desktop's learning pass |
| 8. The words | `journeyDeletionForgets.test.ts`, and [CR255](cr255-a-deleted-journeys-words-stay-in-the-database-file.md#evidence)'s runs on real data |
| 9. An extension that refuses | `extensionKeepsItsRows.test.ts` |
| 10. The stop | `journeyDeletionRender.test.ts`, `journeyRefileCli.test.ts`, and [CR256](cr256-only-the-skill-stops-an-agent-at-a-preview.md#evidence)'s measurement |
| 11. The host's contract | `DESKTOP_API_VERSION` is 1. No name went and no field changed meaning |
| 12 and 13. Routes, suite, breaks | Below |

- **DS11's routes:** 98 checks and 132, each on a scratch home and on a copy of a real one.
- **The suite:** 4,406 tests, 4,403 pass, 3 are skipped, and nothing is left behind. The same with no
  `mirror` on the PATH.
- **The repository checks and the smokes** pass. One step of `smoke_claude_plugin.sh` cannot pass on this
  machine, on `main` either, because a global Mirror is installed beside it
  ([CR172](cr172-the-claude-plugin-smoke-fails-beside-a-global-mirror-hook.md)). It passes in CI, and
  here with that install hidden from it.
- **34 rules broken on purpose,** one at a time. A test caught each.

**In Pi,** with [`cr253-route.sh`](cr253-route.sh), a headless Pi, and `claude-haiku-5.5` in the
Navigator's place. The journey was loaded, its deletion asked for in plain words, and confirmed in the
next message. The agent showed the preview and stopped. After "Yes, delete it." it ran the printed
command once, the journey was gone with the session's own conversation, and `runtime diagnose` reported
no failing hook.

### Debt found, for the Navigator's decision

1. **Text that earlier versions left in a home's file.** A deletion clears its own records, and an older
   copy of some of their text can stay readable. Proposed: **a CR of its own**.

Proportionality: 343 lines of source, net, for six defects, and about 1,800 of tests. Much of the tests
is the closed lists, which fail when a command, a table or a turn's statement is added without an answer.

**Navigator decision, 2026-12-30:** accepted, as
[CR259](cr259-a-homes-file-keeps-text-that-earlier-versions-freed.md). What departs from the plan stays as built.

### Validation, 2026-12-30

**Accepted by the Navigator on 2026-12-30.** He ran [`cr253-route.sh`](cr253-route.sh) in his own Pi, with
`claude-opus-5-6`. The agent showed the preview and asked for his word. After it, the journey was gone at
the first try, with its tasks, its memory and the session's own conversation. No run of `mirror journey`
had been refused, and the snapshot was there.

The receipt counted 7 messages where the preview had counted 5. His agent told him so, and guessed that
the other two were what they had said in between. They were: a conversation may go on, by his first
decision. Neither output says it, and [CR260](cr260-a-deletions-receipt-counts-more-than-its-preview.md) has that.

## Outcome

Done on 2026-12-30, delivered by [PR #91](https://github.com/mirror-mind-ai/mirror/pull/91), with CR230 and CR254 to CR257. Not released.
