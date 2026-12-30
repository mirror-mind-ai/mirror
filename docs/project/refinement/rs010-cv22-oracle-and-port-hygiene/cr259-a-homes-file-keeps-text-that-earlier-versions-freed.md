[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR259 · A home's database file keeps text that earlier versions freed, and a journey's deletion does not reach it

## Problem

Since [CR255](cr255-a-deleted-journeys-words-stay-in-the-database-file.md), Mirror overwrites what it
deletes in `memory.db`. Earlier versions did not, and what they freed is in the file until SQLite writes
over it. So a journey's deletion clears the journey's own records, and an older copy of some of their
text can stay readable. It is in two kinds of place:

- **free pages,** which hold nothing and are kept for later;
- **unused space inside pages in use.** Ordinary writes left it there before CR255.

## Expected Behavior

- A home that an earlier version wrote can be cleared of that text, and no record changes.

## Impact

Low. No command and no search reads that text: it takes someone reading the file's bytes. The
production home has almost none of it. The development home has more, nearly all in free pages.

## Plan Or Decision

Captured, unassigned, 2026-12-30, at the Navigator's direction, when he accepted
[CR253](cr253-a-journeys-deletion-is-confirmed-by-counts.md#validation-2026-12-30)'s batch, whose plan swept no home.

Two ways, and neither is chosen:

- **Fill the free pages with zeros,** once. It is quick and renumbers no row. It reaches nothing in the
  production home, which has no free page.
- **Rebuild the file** with `VACUUM`. It reaches both kinds. SQLite may renumber the rows of an
  extension's table that has no key, and no other window can be using the file. Not tried.

Revisit trigger: a deletion in an older home that has to leave nothing behind, or a person who asks for
their home to be cleared.

Not planned.

## Evidence

Measured on 2026-12-30 at `ee6ffb28`, on copies taken page by page, so that the free space came with
them. The copies were removed, and only counts were printed. Three journeys of each home, each deleted
on a copy of its own. A phrase is 40 characters found only in what was deleted.

| Home | Free pages | The journey's messages | Phrases readable after its deletion |
|---|---|---|---|
| Production | 0 of 27,266 | 6,880 | 13 of 14,306 |
| | | 195 | 1 of 303 |
| | | 45 | 0 of 97 |
| Development | 4,701 of 15,637 (18 MB) | 1,830 | 125 of 3,662 |
| | | 157 | 4 of 236 |
| | | 27 | 0 of 57 |

- **Filling the free pages,** after the development home's first deletion: one table with a blob of zeros
  of their size, made and dropped in one transaction. It took 119 ms, 5 of the 125 phrases stayed, and
  `integrity_check` was clean.
- **A home that only this version wrote** keeps none: 0 of 3,786, in
  [CR255's evidence](cr255-a-deleted-journeys-words-stay-in-the-database-file.md#implementation-2026-12-30).

## Outcome

Open.
