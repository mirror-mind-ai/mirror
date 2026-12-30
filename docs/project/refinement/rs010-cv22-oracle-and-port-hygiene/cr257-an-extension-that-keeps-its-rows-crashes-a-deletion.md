[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR257 · An extension that will not release its rows crashes a journey's deletion, and two linked tables block it for good

## Problem

A journey's deletion deletes the rows of extension tables that name it. An extension can
refuse, and the deletion knows one way of refusing: a foreign key that holds the row.

- **A trigger.** A table whose trigger refuses the delete ends the command in a stack trace. A
  host gets a plain `Error` where it is told to expect a `JourneyCallRejectedError`. The rename
  has the right answer for the same table (`isConstraintError`, `journeyPlaces.ts`), and the
  deletion has its own, narrower one.
- **A trigger that rolls back.** With `RAISE(ROLLBACK)`, the deletion and the rename both end in
  "cannot rollback - no transaction is active". `withTransaction` rolls back what the trigger
  already did, and its error replaces the real one.
- **Two linked tables.** Tables are taken in order of name. When an extension has two tables
  that both name the journey, and the one that sorts first is referenced by the other, the
  first delete is refused, though both rows were going. The message tells the extension to
  release rows that nothing but the order was holding.

## Expected Behavior

- Whatever way an extension refuses, the command answers in one `Error:` line that names the
  table, and a host gets a `JourneyCallRejectedError`. Nothing changes.
- Rows that all go are deleted, whatever their tables are called.

## Impact

Low today: none of the Navigator's installed extensions has a trigger or a foreign key.
Nothing was lost in any case tried: the journey and the row were still there, and no copy was
left behind. An extension someone else writes meets it as a crash.

## Plan Or Decision

Captured, unassigned, 2026-12-30, at the Navigator's direction, from the review of CV9.DS11 he
asked for before v0.45.0. Batched with
[CR253](cr253-a-journeys-deletion-is-confirmed-by-counts.md), CR254, CR255 and CR256, in
[CR253's plan](cr253-a-journeys-deletion-is-confirmed-by-counts.md#plan-or-decision).

## Evidence

Reproduced on 2026-12-30 at `70961d72`, on a scratch home, with an extension table whose
triggers refuse a delete and an update:

| The trigger says | `journey rename` | `journey delete --confirm` |
|---|---|---|
| `RAISE(ABORT)` | one line, the table named | stack trace |
| `RAISE(FAIL)` | one line, the table named | stack trace |
| `RAISE(ROLLBACK)` | "cannot rollback - no transaction is active" | the same |

With `ext_lab_a_notes` referenced by `ext_lab_b_items` and one row of each naming the journey:
"an extension still refers to its rows in 'ext_lab_a_notes'", though the preview listed both.

### Implementation, 2026-12-30

Each case on a home of its own, in `ts/test/journey/extensionKeepsItsRows.test.ts`:

| The extension | The deletion | The rename and the refile |
|---|---|---|
| A trigger that says `ABORT`, `FAIL` or `ROLLBACK` | refused, naming the table | the same |
| A trigger that ignores the delete and says nothing | refused, naming the table | they counted again already |
| Two linked tables that both name the journey | both go | both move; they used to be refused |
| A row that names the journey, and points at its conversation or memory | goes with them | moves |
| A row that does not name it, and points at one that would go | refused, naming the table | the same, for one that would move |
| The same, with `ON DELETE CASCADE` or `SET NULL` | goes, or lets go, by the extension's own rule | |

A row that stays refuses whether its key is checked at once, at the commit, or restricts. A link that was broken before the deletion refuses nothing. How the keys are checked departs
from the plan, and [CR253](cr253-a-journeys-deletion-is-confirmed-by-counts.md#evidence) says why.

## Outcome

Done on 2026-12-30, delivered by [PR #91](https://github.com/mirror-mind-ai/mirror/pull/91) and validated with
[CR253](cr253-a-journeys-deletion-is-confirmed-by-counts.md#validation-2026-12-30). Not released.
