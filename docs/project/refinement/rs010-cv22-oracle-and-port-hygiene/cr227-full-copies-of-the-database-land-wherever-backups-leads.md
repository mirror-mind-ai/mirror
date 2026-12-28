[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR227 · Full copies of the database land wherever `backups/` leads, a deleted journey's included, and nothing says it may be a synced folder

## Problem

Mirror writes whole copies of a home's database into `<mirror home>/backups/`:

- **A deletion's named backup.** Deleting a journey with its records, or a persona from
  Mirror Desktop, first copies the whole database to
  `backups/pre-journey-deletion-<slug>-<UTC stamp>-<random>.db`, or
  `pre-persona-deletion-…`, mode `0600`. Mirror never removes it.
- **The pre-write snapshot.** Every routed write first snapshots the database to
  `backups/frontdoor-pre-write-backup.db`, which the next write replaces.

The front door creates `backups/` only when it is missing, and leaves one that exists
as it is. In both of the Navigator's real homes, `backups` is a link into Dropbox:
`~/.mirror-minds/vinicius/backups` leads to
`~/Dropbox/Projetos/MirrorMind/vinicius/backups`, and `vinicius-dev`'s to the same
folder under its own name. The `mirror backup` archives are there too, and the
production folder holds 220 of them.

So a journey the person asked to delete stays in a full copy of the database, inside the
synced folder, until the person removes that file by hand. After every routed write, the
synced folder also holds a copy of the current database.

The archive code already treats the folder as possibly synced. `mirror backup` takes its
snapshot in a private directory, "never in the backups directory, which may be a synced
folder" (`ts/src/backup/zipBackup.ts`), and archives older than 30 days are deleted. The
deletion's backup is written straight into `backups/` and never expires. Nothing tells
the person:

- REFERENCE's Data at rest names both copies and `<mirror home>/backups/`, and says that a
  location the user chose stays as the user set it. It does not say that the copies go
  wherever that folder leads.
- The deletion's preview and receipt name the path inside the home, not where the link
  leads.
- `mirror runtime diagnose` does not report a `backups` that leads outside the home.

## Expected Behavior

- A person who reads about deletion and backups learns that every copy goes wherever
  `backups/` leads, and what that means when it leads into a synced folder.
- The deletion's preview and receipt name where the backup actually lands, so a link is
  visible at the moment the person confirms.
- Whether Mirror should do more is for the plan: keep the deletion backup and the
  pre-write snapshot in a folder of their own, or have `runtime diagnose` report a
  `backups` that leads outside the home.

## Impact

Deletion is rare, and the link is the Navigator's own setup. The data is the most
sensitive the home holds: every conversation, memory, and identity row, including the
journey the person asked to be gone. The person chose where archives go. Nothing told
them that a deletion's undo, and the snapshot taken before every write, go there too.

## Plan Or Decision

Captured, unassigned, 2026-12-01, at the Navigator's direction, from the security
engineer's finding in
[CV9.DS11.US2's plan review](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us2-a-journey-can-be-renamed-without-losing-a-record/evidence/2026-12-01-plan-review.md).
The finding named the deletion backups. Reading REFERENCE while capturing it showed that
the pre-write snapshot uses the same folder. Current Focus unchanged.

Selected as Current Focus on 2026-12-03, batched with
[CR226](cr226-a-deleted-journeys-memories-stay-cited-and-distilled-in-consolidations.md) by the
Navigator's decision: one branch and one Plan, recorded here; two CR records, two
validations, two closures, as CR072 and CR073 were. Batched because both change what a
journey's deletion leaves behind, and both change its preview, its receipt, and
REFERENCE's account of it. Plan written the same day, pending Navigator approval. Driver
and Delivery not yet named.

**2026-12-08, held.** Before deciding, the Navigator asked why Mirror copies the whole
database before every write, and chose to settle that first.
[CR233](cr233-mirror-copies-the-whole-database-before-every-write-and-archives-at-session-end.md)
captures it. Decision 2 below is held until CR233 is planned: if a write that only adds
stops taking a copy, no copy reaches `backups/` on every write, and decision 2 is about
the copies that remain. Decision 1 does not depend on CR233, and the Navigator will take
it after CR233 too. The plan is not approved, and both CRs stay `captured`. Current Focus
moved to CR233 the same day, at the Navigator's direction.

**2026-12-23, from CR233's debt review.** CR233 is validated, so what decision 2 waited
for is known. Three things it changes for this plan, folded into it on 2026-12-25:

- **Fewer copies remain.** A logged prompt, a logged reply, and the doorman's delivery
  take no copy. What still does: a session's start and end, and every command that can
  replace or delete. On the Navigator's production home that is about nine copies a day,
  by estimate, where 182 logger writes, each with its copy, were measured on 2026-12-07.
  Decision 2's "a whole copy of the database into Dropbox on every routed write" is no
  longer true in number.
- **Deferred here, CR233's finding 4: the pre-write copy reaches further back, and
  nothing restores it.** A prompt no longer replaces it, so restoring it takes back the
  turns logged since. `restoreFromBackup` in `ts/src/frontDoor/liveBackup.ts` has no
  caller, and the troubleshooting guide's steps, which now copy the database aside
  first, are no longer its operator form. This plan decides where that copy goes. It can
  also decide whether the copy still earns its cost, and what becomes of that function.
- **One more writer of a named copy.** Since CR234 a host's `deleteConversation` writes
  `backups/pre-conversation-deletion-<id>-<UTC stamp>-<random>.db`. Decision 2's list of
  the copies that would move does not have it.

**2026-12-25, resumed and approved.** At the Navigator's direction, while CR233's soak runs
on the development home. Current Focus moved here, batched with CR226. The plan was
rewritten for three things:

- the three points above, from CR233 and CR234;
- the review of 2026-12-03, through seven lenses, which until now was recorded only in
  the conversation that held it (Review, below);
- faults found by reading the plan against today's code and the Navigator's homes
  (Planning reads, 2026-12-25). It counted every accepted consolidation as a change that
  stays, though most of what they wrote goes with the journey. It would have been built in
  the checkout the development home runs. And, under the answer it recommended to decision
  2, it removed the only copy from before the last migration.

It was put to the Navigator the same day, written for the recommended answers. He approved
it with decision 1 as recommended and the alternative to decision 2 (Decisions Taken At
Approval). From The rules on, it is written for what he approved.

### Decisions required at approval

As they were put to the Navigator, with the plan written for the recommended answer to
each. Under each, what the alternative would change. His answers follow.

1. **CR226: which consolidations go with a deleted memory.** Recommended: every
   consolidation that cites one, whatever its status. A pending one is a proposal made of
   the journey's words. A rejected one is the same text, kept for nothing. An accepted one
   has already written what it wrote; its row holds that text again, and the proposal as
   the model wrote it, before any edit the person made. It is the rule a deleted
   conversation's provider calls follow (rule 2): they go because their prompts are the
   journey's words, while the memories they produced for other journeys stay.
   What this gives up is small here: 31 of the 32 accepted consolidations in each of the
   Navigator's homes are merges, and a merged memory names its own sources.
   *Alternative:* pending and rejected ones go, and an accepted one stays as the history
   of what it wrote, the deleted memories' ids removed from its sources, as rule 3 keeps
   another journey's record. Its text, distilled from the deleted memories, stays with it,
   and the preview lists it under Kept. One whose sources were all deleted would cite
   nothing, a state every reader of that column would then have to allow.
2. **CR227: where Mirror's own copies go.** Recommended: into a folder of their own
   inside the home, `<mirror home>/snapshots/`. Every copy Mirror takes before it changes
   the database goes there: the pre-write snapshot, the two migration snapshots, and the
   journey, persona and Conversation deletion backups. `backups/` keeps the archives,
   which are what a person points it elsewhere for.
   Since CR233 the reason is less how many copies there are than what they hold and how
   long they stay. A deletion's copy holds the deleted journey, and Mirror never removes
   it. The pre-write copy the deletion takes holds it too, until the next write that takes
   one, and a logged turn no longer does.
   The cost the review named, that a synced folder loses its most recent copy, is now
   bounded: the archive there is never more than 20 hours of use behind, the interval the
   Navigator chose for CR233. The other cost is the move: six writers, and 32 test and
   script files that name a moved copy or its helper, most of them mechanically.
   *Alternative:* the copies stay in `backups/`. Mirror tells (REFERENCE) and shows (the
   preview and receipt name where the copy lands, resolved), and `runtime diagnose`
   reports a `backups/` that leads outside the home. Scope 3 and 4 drop, and diagnose
   gains that finding.
3. **The pre-write copy that remains.** CR233's debt review left two questions here:
   whether that copy still earns its cost, and what becomes of `restoreFromBackup`.
   Recommended: every write that takes it today still takes it. It is the only undo an
   overwritten identity has, since identity storage keeps no history
   ([the spec](../../../product/specs/runtime-interface/index.md)). Which writes should
   stop taking it, a session's start and end first, is
   [CR246](cr246-a-sessions-end-copies-the-whole-database-before-it-closes-anything.md)'s
   to decide. `restoreFromBackup` goes: nothing in Mirror calls it, and the guide's steps
   do more than it does, since they first copy aside what they replace.
   *Alternative:* the function stays, and the guide keeps naming it.
4. **Where it is built.** Recommended: on a branch in a worktree of its own, merged into
   `main` after the Navigator's validation. The development home runs this checkout: the
   `mirror` on his PATH is a link into it. Built here, as CR233 was, unfinished code would
   run in the soak, and the clearing below would remove files from his synced folder
   before he had validated it.
   *Alternative:* on `main`, in this checkout, with the soak's day starting after the
   last commit.

### Decisions Taken At Approval

1. **Navigator, 2026-12-25.** Decision 1 as recommended: every consolidation that cites a
   deleted memory goes with it.
2. **Navigator.** Decision 2's alternative, where the plan and the review recommended the
   move: Mirror's own copies stay in `backups/`. Mirror says where they go, in REFERENCE,
   in a journey deletion's preview and receipt, and in `runtime diagnose`. No folder is
   added, no writer moves, and nothing is cleared out of `backups/`.
3. **Navigator.** Decisions 3 and 4 as recommended: every write that takes the pre-write
   copy still takes it, `restoreFromBackup` goes, and the work is built on a branch in a
   worktree of its own.
4. **Navigator.** Driver `@viniciusteles`, Delivery the branch `cr226-cr227`.
5. **Navigator.** What a scan leaves in the ledger is captured as a Change Request of its
   own: [CR249](cr249-a-deleted-journeys-words-stay-in-stored-prompts-of-unlinked-calls.md).

### The rules

**Rule 2 gains consolidations (CR226).** What belongs to a deleted memory goes with it,
and that now includes every consolidation whose `source_memory_ids` names a deleted
memory. One condition, written once, says which rows those are, and the count and the
deletion both use it. It reads the array with `json_each` behind a `json_valid` guard: a
row whose array is not valid JSON names no memory the deletion can see and is left as it
is, and without the guard one such row would fail every journey's preview. A pending
proposal over a cluster that spanned another journey goes too; the next
`consolidate scan` can propose again from the memories that stay.

**What an accepted consolidation wrote is not its record.** It stays where it outlives
the journey: an identity layer, the shadow layer, or a merged memory filed under another
journey. A merged memory filed under the deleted journey is that journey's own, and goes
by rule 1. So the preview counts, apart from the consolidations it deletes, the accepted
ones whose change stays, and no others. A merge is filed under its first source's
journey, which is what tells the two apart.

**Mirror's copies go where `backups/` leads, and Mirror says where that is (CR227).**
Every whole copy of the database lands there: the archives, the pre-write and migration
snapshots, and a deletion's. The folder may be a link the person made, and Mirror follows
it, as it does today. What changes is that Mirror names the folder the copies really land
in, resolved through any link, and says when it is outside the home. It says so where it
matters: before a journey's deletion is confirmed, when a copy that holds the journey is
about to be left there for good, and in `runtime diagnose`.

### Scope

1. **CR226, the deletion.** `readPreview` counts the consolidations that cite a deleted
   memory and, apart, the accepted ones whose change stays, and both enter the digest.
   `deleteRecords` deletes them in the deletion's transaction. The header's rule 2 names
   them.
2. **CR226, the inventory and its guard.** `JOURNEY_INVENTORY.references` gains the
   references no schema scan can see: a memory's id inside a JSON column
   (`consolidations.source_memory_ids`, deleted) and inside words (a merged memory's
   `context`, `Merged from: <ids>`, and a shadow scan's prompt, where the ledger is set to
   keep prompts; both kept). The residue test gains a memory-id run, built on `namedIn` as
   the slug's is. Its seed writes a memory's id as `m-r` today, which other text can
   contain, so the id becomes one no text does. The test first shows that every place the
   inventory lists holds the id, then that after the deletion only the kept ones do.
3. **CR227, where the copies are.** One read in `ts/src/backup/` answers the folder a
   home's `backups/` leads to, resolved, and whether it is outside the home. Beside it
   goes the listing of the archives made since a moment, which the import removal (CR154)
   has today, and both use it.
4. **CR227, the deletion says it.** Where the copies are is a read of its own beside the
   preview, which the CLI prints and a host can call. The preview stays what the deletion
   changes, all of it under the digest. That read answers the folder, whether it is
   outside the home, and how many archives there were made since the journey began (its
   row's `created_at`, which a rename keeps). With both CRs, the new lines are:

   ```text
   Deleted:
     5 consolidations drawn from its memories
   Kept:
     1 accepted consolidation already changed your identity or another journey's memories. That change stays.

   Mirror first takes a snapshot of the whole database, in /Users/ana/Dropbox/ana/backups, and never removes it.
   That folder is outside this home: its backups/ leads there.
   7 archives made there since this journey began hold it too. Each is removed 30 days after it was made.
   ```

   A home whose `backups/` is its own folder has no second line. With no such archive the
   last line reads `No archive there holds it.` The receipt says `Snapshot:` where it says
   `Backup:` today, names the file by its resolved path, and gives the archives' line.
5. **CR227, `runtime diagnose`** says where `backups/` leads when that is outside the home.
6. **CR227, `restoreFromBackup`** leaves `liveBackup.ts`. The two test files that restore
   through it do it by the guide's steps.
7. **Docs.** Two nouns, each used one way: an *archive* is the dated zip, a *snapshot* is
   the copy Mirror takes before it changes the database. REFERENCE's Data at rest says
   that every copy goes where `backups/` leads, and what that means when it is a synced
   folder: a deleted journey stays there in the deletion's snapshot until the person
   removes the file, in the archives until they age out, and a sync service may keep a
   removed file for a while. Its journey deletion section names the consolidations and
   the new lines, and its `runtime diagnose` section the note. The troubleshooting guide
   stops naming the function that goes. The `mm-journey` skill follows the receipt's
   noun. A decision entry records both rules.

### Sequence

Two commits on one branch, so that each can be validated and reverted alone: CR226 first,
then CR227. The plan, the approval, and CR249's capture are a commit before them.

### Affected files

- `ts/src/journey/journeyDeletion.ts`, `ts/src/journey/journeyInventory.ts`,
  `ts/src/frontDoor/render/journeyDeletion.ts`, `ts/src/frontDoor/journeyCallsRoute.ts`,
  and `lib/desktop.js` for the new read.
- A new file in `ts/src/backup/`, and `ts/src/frontDoor/importedConversationsRoute.ts`,
  whose listing moves there.
- `ts/src/runtime/diagnose.ts`, `ts/src/frontDoor/runtimeRoute.ts`, and
  `ts/src/frontDoor/liveBackup.ts`.
- The tests of each, among them `ts/test/journey/journeyDeletion.test.ts`,
  `ts/test/helpers/journeyResidue.ts`, `ts/test/frontDoor/journeyDeletionRender.test.ts`,
  `ts/test/frontDoor/journeyDeleteCli.test.ts`, `ts/test/runtime/diagnose.test.ts`,
  `ts/test/frontDoor/liveBackup.test.ts`, and `ts/test/db/migrateOnOpenConcurrency.test.ts`.
- `REFERENCE.md`, `docs/process/troubleshooting.md`, `docs/project/decisions.md`, and the
  `mm-journey` skill with its two copies.

### Acceptance

1. Deleting a journey deletes every consolidation that cites one of its memories,
   pending, rejected or accepted, of every action, a cluster spanning another journey
   included. One that cites none of them is untouched, and so is one whose sources are not
   valid JSON. With such a row in the home, every journey still previews and deletes.
2. What an accepted consolidation wrote stays where it outlives the journey: the identity
   text, the shadow layer's text, and a merged memory filed under another journey.
3. The preview counts the consolidations and, apart, the accepted ones whose change
   stays. An accepted merge filed under the journey itself is in the first count and not
   in the second. Each count changes the digest, and the text preview and receipt say
   both in words.
4. Before a deletion, the test shows a memory's id in every place the inventory lists.
   After it, the id is found only where the inventory keeps it, and an id left anywhere
   else fails the test.
5. The preview and receipt name the folder the snapshot lands in, resolved through a link.
   The preview says when that is outside the home, and says nothing of it for a home whose
   `backups/` is its own folder.
6. They count only the archives made since the journey began, and say so when there is
   none. These facts are outside the preview, and the digest covers everything the preview
   holds.
7. `runtime diagnose`, for a home whose `backups/` leads outside it, says where. For any
   other home its report is byte for byte what it was.
8. Mirror writes each copy where it writes it today, and removes nothing from `backups/`
   that it did not remove before: the suites that hold those paths pass unchanged.
9. The guide's steps restore the pre-write snapshot, and a test does it.
10. Typecheck, lint, `checkDocLinks`, the full suite with nothing left behind, the npm
    package smoke, and CI are clean.

### Validation

Automated, written first. Against today's code, the consolidation, residue, folder and
diagnose cases fail for the reasons these CRs name.

By the Navigator, before `validated`, on a scratch home, with nothing touching a real
home and no paid call. The Driver writes these steps as a script, runs it first, and hands
it over:

1. A scratch home whose `backups/` is a link into a scratch `synced/` folder, holding an
   archive and a file of your own. Their hashes are taken.
2. Two journeys, `doomed` and `keeper`, with memories in each, and then `mirror backup`.
   Consolidations seeded directly: pending over `doomed`'s memories, pending over both
   journeys', a rejected one over `doomed`'s, an accepted merge filed under `doomed`, and
   one over `keeper`'s alone. A sixth, a pending identity update over `doomed`'s, is
   accepted with `mirror consolidate apply`, which calls no model.
3. `mirror journey delete doomed`: the preview counts five consolidations, says that one
   already changed something that stays, names `synced/` for the snapshot and as outside
   the home, and counts the one archive made since `doomed` began, not the older one.
4. Confirm. The receipt names the snapshot in `synced/`, and it is there. Only `keeper`'s
   consolidation is left, the identity text the accepted one wrote is still there, and
   your file and the older archive are as they were.
5. `mirror runtime diagnose` says that `backups/` leads to `synced/`. With `backups/` a
   folder of the home's own, it says nothing of it, and the rest of the report is the same.
6. No real home's `front-door.log` gained a line, and the scratch is removed.

Pass: each step shows what it names. Fail: a consolidation citing a `doomed` memory
survives, the preview promises a change that the deletion takes, or the preview, the
receipt or the diagnosis names a folder the copy is not in.

### Exclusions

- No copy moves, and nothing is cleared out of `backups/` (decision 2). A journey deleted
  from a home whose `backups/` is synced stays in the synced folder, in the deletion's
  snapshot, until the person removes the file.
- A named snapshot still never expires. Neither of the Navigator's homes holds one.
- The pre-write copy holds a deleted journey until the next write that takes one. Which
  writes take it: CR246.
- Archives are not edited: those made before a deletion keep the journey until removed.
- What a sync service keeps of a removed file is outside Mirror. The docs and the release
  note say so.
- The sweep still leaves a killed writer's `.staging-journal`. Production has two, from
  November, with no bytes on disk.
- A persona's deletion preview gains nothing, and neither does a Conversation's deletion,
  though each leaves a snapshot in the same folder. REFERENCE says it for the three.
- Mirror Desktop's screens: a host can call the new read, and showing it is Desktop's.
- Provider calls that keep a prompt and name no conversation: CR249.
- A merge marks its sources `integrated`. When the merged memory goes with its journey,
  its sources in other journeys stay marked, and `shadow scan` does not read them again.
  Rare, and not repaired here.
- The accepted shadow observation that already cites a missing memory in both of the
  Navigator's homes is not repaired: its origin is unknown, it predates this change, and
  nothing can apply it again.
- Forgetting one memory (CR219) will meet the same rows; it is built there.

### Authority boundaries

The deletion's principle holds: the preview shows every change, and the act changes
nothing it did not show. Plan approval grants this branch and nothing more: commit, push,
merge and release are separate gates. The development home runs the main checkout, so
nothing of this reaches it, or the soak on it, before the merge. Mirror Desktop's
maintainers are told at handoff of the two new counts in the deletion's preview and of the
new read.

### Decisions taken during implementation

1. **Driver, confirmed by the Navigator on 2026-12-28: `runtime diagnose` says it as a
   note, not a finding.** Decision 2's alternative said that diagnose gains a finding. Any
   finding, of whatever severity, makes diagnose answer "attention needed" and exit 1. The
   folder is the person's choice and nothing is wrong with it, so a finding would hold both of the
   Navigator's homes there for as long as they keep the link, and hide the next real one.
   So diagnose gains a second kind of line: a note is printed beside the findings, is not
   counted, and changes neither the status nor the exit code.
2. **Driver: the receipt carries where the copies are,** read once the deletion is done.
   The deletion's own write makes the home's dated archive first when one is due (CR233),
   and that archive holds the journey too: read before, it would have been missed.
3. **Driver: an archive from the same second as the journey counts.** An archive's name
   carries whole seconds, so it cannot say on which side of the moment it was made.
4. **Driver: the test runs the guide's own commands,** read from the guide. The function
   that went was also what one migration test restored through. Both now run
   `ts/test/helpers/guideRestore.ts`, so a step that stops working in the guide fails a
   test.

### Release note draft

> **Deleting a journey also deletes the consolidation proposals drawn from its memories,
> and Mirror says where its copies of your database go** (CR226, CR227).
>
> - A proposal drawn from a deleted journey's memories used to stay behind, with the
>   journey's words in it, and some could still be applied. Now they all go with the
>   journey, and the preview counts them. A change you had already accepted stays if it was
>   made to your identity or to another journey's memories.
> - Mirror keeps every copy of the whole database in the home's `backups/`: your archives,
>   the snapshot it takes before a change, and the one it takes before a deletion, which it
>   never removes. If you linked that folder to a synced one, the copies go there, a deleted
>   journey's included. A journey's deletion now says so before you confirm, and
>   `mirror runtime diagnose` says where the folder leads.
> - To have a deleted journey gone from there too, remove the snapshot the receipt names.
>   Your sync service may keep a removed file for a while.

### Review, 2026-12-03

Reviewed through seven lenses: security engineer, database architect, devops engineer,
engineer, quality assurance, product designer, and writer. None dissented from the
recommended answers to decisions 1 and 2, and the Navigator chose the alternative to the
second. Recorded here on 2026-12-25. What each changed, and what that choice left without
an object:

1. **Security engineer.** Removing a file from a synced folder does not remove it from the
   service, which keeps deleted files and older versions for a while. It drew from that
   that the copy should not be written there. As the copies stay, the docs and the release
   note say it (scope 7). It also asked for a Change Request on what a scan logs. It took
   the ledger to keep a scan's prompt, which it does only when set to (CR249).
2. **Database architect.** One condition for the count and the deletion, guarded against
   malformed JSON (the rules, acceptance 1). The alternative to decision 1 leaves
   consolidations that cite nothing. Sources stay `integrated` into a merged memory that is
   gone (Exclusions). The residue test needs ids no other text contains (scope 2).
3. **Devops engineer.** An older Mirror sharing the home, a clearing that must not fail a
   write, and the guide during the transition: all about the move, and without an object.
   It named the move's price, the synced folder's most recent copy, which is kept.
4. **Engineer.** Where the copies are is a read of its own, so that the digest covers the
   whole preview (scope 4). Two commits (Sequence). Its points on the helper and the
   staging journal went with the move.
5. **Quality assurance.** The residue test shows that it can fail (acceptance 4). One
   consolidation is accepted by Mirror itself in the route (Validation 2). Its tests of the
   moved paths and of the clearing went with the move.
6. **Product designer.** The archives' line counts only those made since the journey began,
   or it says nothing a person can act on (scope 4). Where the copies are goes in the
   closing paragraph, not in a new section (scope 4).
7. **Writer.** Two nouns (scope 7). The Kept line as two short sentences (scope 4). The
   release note leads with what changes for the person.

## Evidence

Read on 2026-12-01, at `d4208fad`. Not reproduced:

- `ls -ld ~/.mirror-minds/vinicius/backups`: a link to
  `/Users/vinicius/Dropbox/Projetos/MirrorMind/vinicius/backups`. The same for
  `vinicius-dev`, to `…/MirrorMind/vinicius-dev/backups`. The production folder holds
  `frontdoor-pre-write-backup.db` and 220 `memory_*` archives.
- `ts/src/journey/journeyDeletion.ts`: `verifiedJourneyDeletionBackup` writes into
  `join(dirname(dbPath), "backups")`, and nothing in the core removes the file.
- `ts/src/frontDoor/render/journeyDeletion.ts`: the preview names the backups folder
  inside the home, and the receipt names the backup's path inside the home.
- `ts/src/backup/zipBackup.ts`: the archive's snapshot is taken outside the backups
  directory, "which may be a synced folder", and archives older than 30 days are
  deleted.
- `REFERENCE.md`, Data at rest: the pre-write backup, the deletion backup, and "a
  user-chosen location like `~/Documents` stays as the user set it".

### Planning reads, 2026-12-03

Read at `main`, from this checkout. The homes' folders were listed by name and size only.

- **What the synced folders hold.** Production's `backups/` leads to
  `~/Dropbox/Projetos/MirrorMind/vinicius/backups`: `frontdoor-pre-write-backup.db`,
  102,940,672 bytes, rewritten 2026-12-03 at 11:59; `frontdoor-pre-migration-backup.db`,
  84,860,928 bytes, from 2026-10-25; and two `frontdoor-pre-write-backup.db.<pid>-<hex>.staging-journal`
  files of 1,024 bytes, from 2026-11-05 and 2026-11-09. The development home's holds a
  43,393,024-byte pre-write snapshot from the same day and a 40,366,080-byte migration
  snapshot. Neither holds a `pre-journey-deletion-`, `pre-persona-deletion-` or
  `pre-migration-` copy. Both hold the person's own files beside the archives.
  `~/Dropbox/Projetos/MirrorMind/vinicius-ts-archive/backups`, which no home in
  `~/.mirror-minds` links to, holds a 59,953,152-byte pre-write snapshot from 2026-10-12.
- **Who writes a whole copy into `backups/`.** Five writers: `liveBackup.ts` (the
  pre-write snapshot and its staging files), `migrateOnOpen.ts`
  (`frontdoor-pre-migration-backup.db`), `migrateHome.ts` (`pre-migration-<id>-…`),
  `journeyDeletion.ts` and `personaDeletion.ts`. Archives come from `zipBackup.ts` and from
  `dbSafetyToolsRoute.ts`, whose `repair-encoding` archives the home before it repairs.
- **The sweep.** `STAGING_FILE` in `liveBackup.ts` matches names ending in `.staging`. The
  two `.staging-journal` files above match no pattern.
- **Who reads the paths.** `backupPathFor` is read by `importedConversationsRoute.ts`,
  whose removal names the copies that still hold what it removed (CR154), with the
  archives' days and their removal after `RETENTION_DAYS`.
- **The folder is meant to move.** `docs/project/decisions.md`: "default subdirectories
  `backups/` and `exports/` also live under the user home, but remain configurable to other
  locations".
- **The cost of the move.** 24 files under `ts/test` and `scripts` name a moved copy or
  its path helper; 18 places hardcode `"frontdoor-pre-write-backup.db"`.
  `docs/process/troubleshooting.md` restores with
  `cp backups/frontdoor-pre-write-backup.db memory.db`, and REFERENCE's journey deletion
  section says the copy goes into the home's `backups/`.

### Planning reads, 2026-12-25

Read at `d23919cc`, from this checkout. The two homes were opened read-only
(`immutable=1`) and only counts were read. Their folders were listed by name, size and
attribute, and no file in them was opened.

- **Who writes a whole copy into `backups/`.** Six writers: the five of 2026-12-03, and
  `deleteConversation` in `ts/src/conversation/hostCalls.ts` (CR234, CR242). Archives come
  from `zipBackup.ts` and `dbSafetyToolsRoute.ts` as before, and from the front door's
  archive step (CR233).
- **What still takes the pre-write copy.** `openLiveWriteDatabase` is called from 17
  places. A logged prompt, a logged reply and the doorman's delivery no longer reach it.
  Seen on the development home: its copy, taken at 18:35:59 as a session opened, was the
  same file after the turns logged until 18:41:49.
- **What the synced folders hold.** Production: 136 archives, `frontdoor-pre-write-backup.db`
  (108,740,608 bytes, rewritten that day at 18:40:43, since that home runs 0.44.2), the
  migration copy of 2026-10-25, and the two staging journals of November. The last three
  are online-only now: zero bytes on disk, with Dropbox's placeholder attribute. The
  development home's folder: 10 archives, a 43,552,768-byte pre-write copy, and its
  migration copy of 2026-10-25, also zero bytes on disk. Neither holds a named deletion or
  migration copy.
- **The migration copy has no successor until the next migration.** `takeBackup` in
  `migrateOnOpen.ts` replaces it only then. The plan of 2026-12-03 had the first ordinary
  write remove it.
- **What an accepted consolidation leaves behind.** In production, for each of the four
  journeys whose memories an accepted one cites, how many cite it and how many of those
  wrote something that would outlive its deletion: 8 and 4, 7 and 0, 4 and 0, 1 and 0. The
  plan of 2026-12-03 would have said that all of them stay. Filing a merge by its first
  source's journey agrees with where the merged memory is in every case. Two more slugs
  are cited, by 16 and by 3 accepted ones, and name no journey: their memories outlived
  one, or were never filed under one, and no deletion reaches them.
- **What a pending one could write back today.** In production, nothing. Of the 11
  pending, 10 are merges whose sources are all in one journey, so applying one after that
  journey's deletion answers `source_not_found`. The eleventh, a shadow observation, cites
  only memories with no journey. The text of the 10 would stay in the table. Six accepted
  clusters do span journeys, so a later scan can propose one that writes back.
- **Consolidations.** 60 in each home, in the same counts as on 2026-12-03, the newest from
  2026-06-18. All 31 accepted merges have their merged memory, and each names its sources.
  Neither home's `llm_calls` holds a prompt of any call: the ledger keeps none unless
  `MEMORY_LOG_LLM_CALLS` is `full` (CR249).
- **A memory's id inside words.** `formatShadowMemories` in `ts/src/cultivation/propose.ts`
  writes each memory's id into the shadow scan's prompt, which the ledger keeps under
  `full`.
- **A rename keeps `created_at`.** `journeyRename.ts` changes the journey row's `key` and
  `updated_at` only.
- **The checkout is the development home's install.** `~/.local/mirror-dev/bin/mirror`, the
  one on the Navigator's PATH in this project, links to this checkout's `bin/mirror.js`.
- **The cost of the move.** 32 files under `ts/test` and `scripts` name a moved copy or a
  path helper, 24 on 2026-12-03, and 28 places spell out `frontdoor-pre-write-backup.db`.
  `restoreFromBackup` has no caller in `ts/src`, and two test files use it.
- **The Windows job** runs `installKind`, `packageStrategy`, `mirrorNodeRule`,
  `archiveDue` and `archiveStep`, and none of the snapshot tests.

### Implementation, 2026-12-25

Built on `cr226-cr227`, in a worktree of its own, after CR226's part, whose evidence is in
[its own record](cr226-a-deleted-journeys-memories-stay-cited-and-distilled-in-consolidations.md#implementation-2026-12-25).

- **Where the copies are,** `ts/src/backup/backupsLocation.ts`: `backupsLocation` follows
  every link, and `archivesMadeSince` is the listing the import removal had (CR154), now
  shared.
- **The deletion,** `readJourneyDeletionCopies` in `ts/src/journey/journeyDeletion.ts`,
  exported by `lib/desktop.js`; `copies` in the receipt; and the closing lines in
  `ts/src/frontDoor/render/journeyDeletion.ts`.
- **The note,** `backupsLocationNotes` in `ts/src/runtime/diagnose.ts`.
- **What went,** `restoreFromBackup`.
- **Tests, written first,** and failing on the code as it was:
  `ts/test/backup/backupsLocation.test.ts`, new: a link through a link, a folder beside the
  home whose name begins with the home's, a link whose folder is gone, a home reached
  through a link. And `journeyDeletion`, `journeyDeletionRender`, `journeyDeleteCli`,
  `diagnose`, `runtimeInstallReads`, `liveBackup`, `migrateOnOpenConcurrency`,
  `desktopEntry`.
- **Eleven mutations.** Ten were caught. The eleventh, a note that fails the diagnosis,
  was not: the test's home had findings of its own and exited 1 either way. The test now
  runs on a home with nothing else to report, and catches it.
- **Rebased on 2026-12-28** onto `18a1fdc4`, v0.45.0-next.3, without a conflict. Its
  persona rename (CR248) takes a named copy of its own, a seventh writer into `backups/`,
  and REFERENCE names it with the others.
- **The route,** [`cr227-route.sh`](cr227-route.sh), covers both CRs. The Driver ran it on
  this tree under bash 3.2: every step ok. On the tree before the change eleven steps say
  `NOT OK`, among them that the deleted journey's words were written into `ego/behavior`.

### Validation, 2026-12-28

**Accepted by the Navigator on 2026-12-28,** for CR226 and CR227 together. He ran
[`cr227-route.sh`](cr227-route.sh) on his machine, in the branch's worktree at `1404a202`
(Mirror 0.45.0-next.3), and it passed. Its 23 checks hold, among them:

- the preview of `doomed`'s deletion counted the five consolidations drawn from it, and
  promised the one change that stays;
- it named the folder behind the link for the snapshot, as outside the home, and counted
  the archive that holds the journey and not the older one;
- after the deletion only `keeper`'s consolidation was left, the accepted change was still
  in `ego/behavior`, and a proposal drawn from `doomed` could no longer be applied;
- `runtime diagnose` named the folder in a note, and answered the same with and without it;
- no real home's `front-door.log` gained a line.

### Debt review, 2026-12-28

For both CRs.

1. **REFERENCE did not name the migration snapshots.** It said that they go to `backups/`,
   and named neither file, so a person looking in the folder the link leads to could not
   tell them from their own. Recommendation: **pay now.** Two sentences in Data at rest.
2. **Each writer of a whole copy works out the folder, and names its file, by hand,** and
   nothing holds REFERENCE's list to them. The persona rename (CR248) shipped on 2026-12-26
   without being in it, and was found only because this branch was rebased. A test that
   reads the names from the sources would not see them all: the persona calls build theirs
   from a label. One function that takes every named copy would hold both, the folder and
   the list. Recommendation: **defer.** Revisit trigger: the next writer of a whole copy.
3. **A host's screen may not show the two new counts.** Both are under the digest, so a
   deletion confirmed on a screen that lists only the kinds it knows would take something
   it did not say. Mirror cannot see that screen. Recommendation: **tell Mirror Desktop's
   maintainer**, by name, before a release carries this.
4. **The import removal and the repairs still name their archive by the home's path,** and
   not by where `backups/` leads. Recommendation: **no action.** The archives are what a
   person points that folder elsewhere for, and `runtime diagnose` says where it leads.

Proportionality: two SQL conditions, one module of 81 lines, and a second kind of line in
one report. Nothing runs on a turn's path. Checked, and nothing found: a merge filed by
another rule than its first source's would make the preview's promise wrong, and the test
that holds it accepts the merge through `applyMerge` itself, so it would fail.

**Navigator decision, 2026-12-28:** every recommendation accepted. Finding 1 is paid with
this record. Finding 2 waits for the next writer of a whole copy. For finding 3, Mirror
Desktop's maintainer was told the same day,
[on the pull request](https://github.com/mirror-mind-ai/mirror/pull/88#issuecomment-8156313633). No action on finding 4.

## Outcome

Done on 2026-12-28, delivered by [PR #88](https://github.com/mirror-mind-ai/mirror/pull/88).
Not released.
