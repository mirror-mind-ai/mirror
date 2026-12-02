[< RS010](index.md)

# CR063 — Keep journey slugs consistent across tables in repair-encoding

**Status:** planned
**RS:** RS010
**Driver:** @viniciusteles
**Delivery:** `main`

## Problem

`repair-encoding` scans `memories.journey`, `conversations.journey`, and
`tasks.journey` as user text and repairs mojibake in them cell by cell. Those
columns are join keys to `identity.key` on the `journey` layer, which the
command does not scan (only `identity.content`). A journey slug stored as
mojibake on one side and repaired on the other stops joining: the memory or
conversation silently leaves its journey. The scan also does not consider
`memories.layer` / `tasks.status` as enumerations, though it lists them as
targets. CV22.DS7.TS1 reproduced the target list exactly
(`ts/src/repair/encodingRepair.ts`, `TEXT_TARGETS`) and pinned it in the
golden, including a repaired `memories.journey` cell.

## Expected Behavior

Either the slug columns are excluded from cell-wise repair and handled as a
coordinated rename (repair the identity key and every referencing column in
one transaction, or none), or the dry run reports slug hits separately with
the cross-table consequence stated, so `--apply` cannot break a join by
accident. The golden gains a fixture with a mojibake slug present on both
sides of the join.

## Impact

Low frequency (the mojibake population is small and shrinking; the
Navigator's live database has zero hits), but the failure is silent data
detachment on the command whose purpose is data repair.

## Plan Or Decision

*Revisit trigger fired 2026-09-25; the Navigator kept this CR captured in [CV22.DS10.TS5's Debt Review](../../roadmap/cv22-typescript-core-port/cv22-ds10-python-retirement-npm-distribution/cv22-ds10-ts5-python-core-deletion/review.md).* TS5 deleted the Python core, so the two-core comparison the trigger waited on is gone, and the fix is TypeScript's alone. The `repair-encoding` golden was recorded from the oracle and is now frozen. A fix edits it by hand, with a row in `ts/test/goldens/README.md`.

Decide the behavior first (coordinated rename versus report-only); then TS
first, Python second, golden and oracle baseline in the same commit. Not
urgent; revisit before DS10 deletes the Python side so the decision is made
while both cores can still be compared.

**2026-12-01, planned in CV9.DS11.US2.** The Navigator approved
[the story's plan](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us2-a-journey-can-be-renamed-without-losing-a-record/plan.md)
with its decision 7: report, not a coordinated rename inside `repair-encoding`.

- A hit in `memories.journey`, `conversations.journey`, or `tasks.journey` whose value is a
  journey's key is listed apart, with the consequence and the `mirror journey rename`
  that repairs the key and its records together. `--apply` leaves it.
- A cell whose repaired value is a journey's key is still repaired, because that
  re-attaches records.
- The enumeration half (`memories.layer`, `tasks.status`) is not in the story. This
  Change Request closes with the slug half, and that half becomes its own Change Request
  at the story's Debt Review.

Driver `@viniciusteles`, Delivery `main`.

## Evidence

_Pending._

## Outcome

_Pending._

## Provenance

Database-architect finding in CV22.DS7.TS1's plan review; captured at that
story's Debt Review on 2026-09-08.
