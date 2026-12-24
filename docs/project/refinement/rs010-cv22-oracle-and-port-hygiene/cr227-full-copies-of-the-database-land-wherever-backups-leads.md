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
for is known. Three things it changes for this plan, none of them folded into the plan
below yet:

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

### Decisions required at approval

The plan is written for the recommended answer to each. Under each, what the alternative
would change.

1. **CR226: which consolidations go with a deleted memory.** Recommended: every
   consolidation that cites one, whatever its status. A pending one is a proposal made of
   the journey's words. A rejected one is the same text, kept for nothing. An accepted one
   has already written what it wrote; its row holds that text again, and the proposal as
   the model wrote it, before any edit the person made. It is the rule a deleted
   conversation's provider calls follow (rule 2): they go because their prompts are the
   journey's words, while the memories they produced for other journeys stay. Here too,
   what an accepted consolidation wrote stays where it was written: an identity layer, the
   shadow layer, a merged memory filed under another journey.
   *Alternative:* pending and rejected ones go, and an accepted one stays as the history
   of what it wrote, the deleted memories' ids removed from its sources, as rule 3 keeps
   another journey's record. Its text, distilled from the deleted memories, stays with it,
   and the preview lists it under Kept.
2. **CR227: where Mirror's own copies go.** Held until CR233 is planned (see above).
   Recommended: into a folder of their own inside
   the home, `<mirror home>/undo/` (the name is open). Every copy Mirror takes so it can
   undo its own write goes there: the pre-write snapshot, the two migration snapshots, and
   the journey and persona deletion backups. `backups/` keeps the archives, which are what
   a person points it elsewhere for. In the Navigator's homes this ends a whole copy of
   the database into Dropbox on every routed write, 103 MB in production, and keeps a
   deletion's copy on the machine. The cost: five writers move, and 24 test and script
   files name a moved copy's path, most of them mechanically.
   *Alternative:* the copies stay in `backups/`. Mirror tells (REFERENCE) and shows (the
   preview and receipt name where the copy lands, resolved), and `runtime diagnose`
   reports a `backups/` that leads outside the home. Scope 3 and 4 drop, and diagnose
   gains that finding. The per-write copy into the synced folder continues.

### The rules

**Rule 2 gains consolidations (CR226).** What belongs to a deleted memory goes with it,
and that now includes every consolidation whose `source_memory_ids` names a deleted
memory, read with `json_each`. A row whose array is not valid JSON names no memory the
deletion can see, and is left as it is. What an accepted consolidation wrote is not its
record and is not touched. A pending proposal over a cluster that spanned another journey
goes too; the next `consolidate scan` can propose again from the memories that stay.

**Mirror's undo copies stay in the home (CR227).** `undo/` is created owner-only (0700)
when first needed, and each copy in it is 0600, as in `backups/` today. No pre-write,
migration or deletion copy is written into `backups/` again; it receives only archives,
from `mirror backup` and from `repair-encoding` before it repairs.

**Mirror clears its own superseded files out of `backups/`, once, and nothing else.** The
first write that promotes its snapshot in `undo/` removes from `backups/` the two files
Mirror replaces by name, `frontdoor-pre-write-backup.db` and
`frontdoor-pre-migration-backup.db`, and the staging files a killed writer left there,
`frontdoor-pre-write-backup.db.<pid>-<hex>.staging` and its `-journal`, by the sweep's
rule: the process is gone and the file is ten minutes old. Left behind, the first two
would be a whole, stale copy of the database in the person's folder for good. The named
copies already there (`pre-journey-deletion-…`, `pre-persona-deletion-…`,
`pre-migration-…`) are never moved or removed: Mirror promised never to remove them.
Nothing else in `backups/` is read or changed, and a link stays a link.

### Scope

1. **CR226, the deletion.** `readPreview` counts the consolidations that cite a deleted
   memory, and the accepted ones among them, and both enter the digest. `deleteRecords`
   deletes them in the deletion's transaction. The header's rule 2 names them.
2. **CR226, the inventory and its guard.** `JOURNEY_INVENTORY.references` gains the
   references no schema scan can see: a memory's id inside a JSON column
   (`consolidations.source_memory_ids`, deleted) and inside words (a merged memory's
   `context`, `Merged from: <ids>`, kept). The residue test gains a memory-id run, built on
   `namedIn` as the slug's is: after the deletion, a deleted memory's id may appear only
   where the inventory keeps it. An id left in any other column, JSON or text, fails it.
3. **CR227, the copies.** One helper names `undo/` and creates it, and the five writers
   use it: the pre-write snapshot (`liveBackup.ts`), the migration snapshots
   (`migrateOnOpen.ts`, `migrateHome.ts`), and the deletion backups (`journeyDeletion.ts`,
   `personaDeletion.ts`). `backupPathFor` and `migrationBackupPathFor` follow it, so their
   readers follow too, the import removal's list of copies (CR154) among them. The sweep
   takes a staging file's `-journal` with it.
4. **CR227, the one-time cleanup** in the rule above, in `liveBackup.ts`, after the
   promotion, by exact names and the sweep's pattern.
5. **Both, the preview and receipt.** The preview names where the copy will be written,
   resolved through any link, and the archives made before the deletion, which may hold
   the journey: their folder, resolved, how many, the first and last day, and their
   removal after 30 days, as CR154's import removal names them. The receipt names the
   copy's resolved path and the same archives. The preview's JSON carries these facts for
   a host, outside the digest: they say where copies go, not what the deletion changes.
   The text gains a Deleted line for the consolidations and, when some were accepted, a
   Kept line such as "what 2 accepted consolidations wrote into the identity, the shadow
   layer or another journey's memories stays".
6. **Docs.** REFERENCE's Data at rest says where each kind of copy goes, that `backups/`
   holds the archives and may lead anywhere, and what that means for a deletion: the
   archives made before it hold the journey until they are removed after 30 days, and a
   sync service may keep copies of its own. Its journey deletion section names the
   consolidations and where the copy goes. Troubleshooting's restore step
   (`cp backups/frontdoor-pre-write-backup.db memory.db`) and the runtime-interface
   spec's path follow the move. A decision entry records both rules. Roadmap history keeps
   the paths it was written with.

### Affected files

- `ts/src/journey/journeyDeletion.ts`, `ts/src/journey/journeyInventory.ts`,
  `ts/src/frontDoor/render/journeyDeletion.ts`, `ts/src/frontDoor/journeyCallsRoute.ts`.
- `ts/src/frontDoor/liveBackup.ts`, `ts/src/backup/staging.ts` if the journal is swept
  there, `ts/src/db/migrateOnOpen.ts`, `ts/src/db/migrateHome.ts`,
  `ts/src/persona/personaDeletion.ts`, and the new helper.
- `ts/src/frontDoor/importedConversationsRoute.ts`: its archive listing becomes shared
  with the deletion's.
- `ts/test/journey/journeyDeletion.test.ts`, `ts/test/helpers/journeyResidue.ts`,
  `ts/test/frontDoor/journeyDeletionRender.test.ts`, `ts/test/frontDoor/liveBackup.test.ts`,
  the other test files that name a moved copy, and `scripts/smoke_npm_package.sh`.
- `REFERENCE.md`, `docs/process/troubleshooting.md`,
  `docs/product/specs/runtime-interface/index.md`, `docs/project/decisions.md`.

### Acceptance

1. Deleting a journey deletes every consolidation that cites one of its memories,
   pending, rejected or accepted, of every action, a cluster spanning another journey
   included. One that cites none of them is untouched, and so is one whose sources are not
   valid JSON.
2. What an accepted consolidation wrote stays: the identity text, the shadow layer's text,
   and a merged memory filed under another journey.
3. The preview counts the consolidations and the accepted among them; each count changes
   the digest; the text preview and receipt say them in words.
4. After a deletion, a deleted memory's id is found nowhere but in the places the
   inventory keeps, and an id left anywhere else fails the test.
5. No pre-write, migration or deletion copy is written into `backups/`; each goes into
   `undo/`, the folder 0700 and the copy 0600. What these copies do today holds in the
   new folder: the verified pre-write gate, concurrent writers, and the deletion's verified
   backup, removed when nothing was deleted.
6. With `backups/` a link into another folder holding the old fixed-name files, a dead
   writer's staging file and journal, a named deletion copy, an archive and a file of the
   person's own, one write removes the first three kinds and leaves every other file
   byte-identical and the link in place. A live writer's staging file, or one under ten
   minutes old, is not removed.
7. The preview and receipt name the copy's folder and the archives' folder, resolved
   through any link, and the archives' count, days and removal; a home with no archives
   says so.
8. Typecheck, lint, `checkDocLinks`, the full suite with nothing left behind, the npm
   package smoke, and CI are clean.

### Validation

Automated, written first. Against today's code, the consolidation, residue, folder and
cleanup cases fail for the reasons these CRs name.

By the Navigator, before `validated`, on a scratch home, with nothing touching the real
home and no paid call. The Driver writes these steps as a script, runs it first, and hands
it over:

1. A scratch home whose `backups/` is a link into a scratch `synced/` folder holding an
   old `frontdoor-pre-write-backup.db` and `frontdoor-pre-migration-backup.db`, a dead
   writer's staging file and journal, a `pre-journey-deletion-….db`, an archive, and a
   file of your own. Their hashes are taken.
2. Two journeys, `doomed` and `keeper`, with memories in each, and consolidations seeded
   directly: pending over `doomed`'s memories, pending over both journeys', rejected,
   accepted with its identity text written, and one over `keeper`'s alone.
3. One routed write. `synced/` has lost the two fixed-name files and the staging pair, and
   every other hash matches. `undo/` holds the pre-write snapshot.
4. `mirror journey delete doomed`: the preview counts the consolidations, says that what
   the accepted one wrote stays, names `undo/` for the copy, and names `synced/` and its
   archive as made before the deletion.
5. Confirm. The receipt names the copy in `undo/`. Only the `keeper` consolidation is
   left, the accepted one's identity text is still there, and `synced/` gained nothing.
6. `mirror runtime diagnose` reports nothing new. The scratch is removed.

Pass: each step shows what it names. Fail: a consolidation citing a `doomed` memory
survives, anything outside the three kinds changes in `synced/`, or a copy lands in
`synced/`.

### Exclusions

- A named undo copy still never expires: Mirror does not remove it.
- Named copies already in `backups/` stay there. A folder no home writes to keeps its old
  files until the person removes them: the `vinicius-ts-archive` folder in Dropbox, which
  no home links to now, holds a 60 MB pre-write snapshot from 2026-10-12.
- Archives are not edited: those made before a deletion keep the journey until removed.
- What a sync service keeps of a removed file is outside Mirror.
- A home that itself lives in a synced folder, and an `undo/` the person links elsewhere,
  are the person's choice, and the preview names where they lead.
- The persona deletion's preview gains nothing; only its copy moves.
- Mirror Desktop's screens: the preview's JSON gains facts, and showing them is Desktop's.
- A scan's logged prompt (`llm_calls`, roles `consolidation` and `shadow_scan`) carries the
  clustered memories' text with no link to them. It stays as words, as the inventory keeps
  every logged prompt. The development home holds none.
- The accepted shadow observation that already cites a missing memory in both of the
  Navigator's homes is not repaired: its origin is unknown, it predates this change, and
  nothing can apply it again.
- Forgetting one memory (CR219) will meet the same rows; it is built there.
- No new diagnose finding under the recommended answer; the homes-root scan is unchanged.

### Authority boundaries

The deletion's principle holds: the preview shows every change, and the act changes
nothing it did not show. In the person's folder Mirror removes only its own files, by exact
name and the sweep's rule, and never follows a link to anything else. Plan approval moves
both CRs to `planned` and grants nothing more: the Navigator names Driver and Delivery
before `in_progress`, and commit, push and release are separate gates. Mirror Desktop's
maintainers are told of the new preview facts and the moved paths at handoff. CR217, in
progress on another branch, also edits `ts/src/journey/`; Git shows any overlap, and a
semantic conflict stops for the Navigator.

### Release note draft

> **A journey's deletion takes the consolidations drawn from its memories, and Mirror's
> undo copies stay in your Mirror home** (CR226, CR227). A pending consolidation could
> bring a deleted journey's words back when applied. Now every consolidation that cites
> one of its memories goes with it, and what an accepted one already wrote stays. The copy
> Mirror takes before every write, every migration and every deletion is kept in
> `<mirror home>/undo/`, not in `backups/`, which may lead to a synced folder. `backups/`
> holds your archives. The first write after the update removes Mirror's old snapshot
> files from `backups/`; named deletion copies and everything else there stay as they are.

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

## Outcome

Open.
