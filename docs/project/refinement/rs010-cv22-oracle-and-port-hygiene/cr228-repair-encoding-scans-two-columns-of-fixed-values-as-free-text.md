[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR228 · `repair-encoding` scans `memories.layer` and `tasks.status`, which hold fixed values, as free text

## Problem

`repair-encoding` repairs mojibake cell by cell in the columns its `TEXT_TARGETS` lists
(`ts/src/repair/encodingRepair.ts`). Two of them are not text a person writes:
`memories.layer` and `tasks.status` each hold one of a few fixed ASCII values. In the
development home they are `ego`, `journey`, `self`, and `shadow`, and `done` and `todo`.

A mojibake value in either column cannot come from a person's words. If one appeared,
the repair would rewrite it into a value that is still none of the fixed ones, and
report it beside the user text as if it were a repair.

[CR063](cr063-keep-journey-slugs-consistent-across-tables-in-repair-encoding.md) named
this as its second half. CV9.DS11.US2 closed CR063 with its slug half and left this one
for its own Change Request (its plan, amendment 11).

## Expected Behavior

- The scan treats a column of fixed values as what it is. Either it leaves the two
  columns out, or it reports a value outside the column's set apart, as it now reports a
  journey's slug, instead of rewriting it.
- Which of the two is for the plan. The golden's frozen cases have no hit in either
  column, so neither choice moves an existing case.

## Impact

Low. No path writes mojibake into these columns today. If one did, the result would be a
wrong value repaired into another wrong value, without saying so.

## Plan Or Decision

Captured, unassigned, 2026-12-03, at the Navigator's direction, from
[CV9.DS11.US2](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us2-a-journey-can-be-renamed-without-losing-a-record/index.md)'s
Debt Review. Current Focus unchanged.

Not planned.

## Evidence

Read on 2026-12-03, at `5a904685`. Not reproduced:

- `ts/src/repair/encodingRepair.ts`: `TEXT_TARGETS` lists `layer` among `memories`'
  columns and `status` among `tasks`'.
- The development home, opened read-only: the distinct values of `memories.layer` are
  `ego`, `journey`, `self`, and `shadow`; those of `tasks.status` are `done` and `todo`.
- CR063's Problem, which named the two columns.

## Outcome

Open.
