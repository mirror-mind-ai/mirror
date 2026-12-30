[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR255 · A deleted journey's words stay in the database file, and its memories' words in the search index and in every archive made afterwards

## Problem

After `mirror journey delete`, no row names the journey and none holds its text. The text is
still there, in three places:

- **The search index.** Deleting a memory marks its entry in `memories_fts` as deleted. The
  words stay in the index, each with its position in the text, until SQLite happens to merge
  that part of the index. They are live content of the database, so every snapshot and every
  dated archive made after the deletion carries them too.
- **The file's free space.** SQLite does not overwrite what it frees. Deleted messages and
  memories stay readable in `memory.db` until something else is written over them.
- **The write-ahead log.** With another window open, a small deletion stays in the log, and
  the file under it is as it was before.

[CR227](cr227-full-copies-of-the-database-land-wherever-backups-leads.md) had Mirror say which
copies still hold a deleted journey: the deletion's snapshot, and the archives made while it
existed. The archives made afterwards hold its memories' words too, and nothing says so.

## Expected Behavior

- After a deletion, the search index stores no word that is in no memory, and no copy made
  afterwards holds the deleted text.
- What the deletion frees is overwritten in `memory.db` and in its log.
- What is not covered is said where a person reads about deletion.

## Impact

Medium. No Mirror command reads any of the three. A person who deletes a journey asked for it
to be gone, and in the Navigator's homes `backups/` leads into a synced folder: the words of the
memories he deleted would go there again with every day's archive.

## Plan Or Decision

Captured, unassigned, 2026-12-30, at the Navigator's direction, from the review of CV9.DS11 he
asked for before v0.45.0. Batched with
[CR253](cr253-a-journeys-deletion-is-confirmed-by-counts.md), CR254, CR256 and CR257, in
[CR253's plan](cr253-a-journeys-deletion-is-confirmed-by-counts.md#plan-or-decision).

*The review offered one SQLite setting as the whole fix. That holds for the file's free space
and not for the index, which the review had not looked at.*

## Evidence

Measured on 2026-12-30 at `70961d72`, on copies of the development home (42 MB), with Node
26.15.1 and SQLite 3.55.0. The copies were removed. Only counts were printed.

Deleting a journey of 1,830 messages and 213 memories. A phrase is 40 characters found only in
what was deleted. The index was decoded page by page. Before the deletion it stored 8,555
words, exactly the words of the home's memories.

| | Phrases readable in `memory.db` | Words in the index that are in no memory | The deletion took |
|---|---|---|---|
| As it is | 3,343 of 3,662 | 477 | 2.2 s |
| Freed space overwritten (`secure_delete`) | 0 | 477 | the same |
| And the index rebuilt | 0 | 0 | 2.2 s |

- **An archive made after the deletion as it is** stores the same 477 words.
- **With another window open and a small journey** (124 phrases): 124 stay in the file as it is,
  124 with the two fixes, and 2 once the log is flushed too.
- **Those 2** are in no live row. They are fragments that ordinary writes had left in the
  file's free space long before, three copies of each.
- **While another window is in the middle of a read,** the log cannot be flushed, and the file
  keeps the text until a later flush.
- **What overwriting costs everywhere.** With it on every connection, a turn's write takes a
  median of 0.06 ms with it and without it, over 1,500 writes, twice.

## Outcome

Open.
