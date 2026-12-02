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

Not planned.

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

## Outcome

Open.
