[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR226 · A deleted journey's memories stay cited, and distilled, in pending consolidations

## Problem

A consolidation is a proposal the model wrote from a cluster of memories. Its row in
`consolidations` holds the cluster as `source_memory_ids`, a JSON array of memory ids, and
the model's text as `proposal`. Neither is a foreign key.

Deleting a journey deletes its memories and does not look at `consolidations`:

- `JOURNEY_DELETION_INVENTORY` (`ts/src/journey/journeyDeletion.ts`) enters the table as
  naming no journey. That is true of the slug, which is what the entry answers.
- The inventory's `references` section, and the test that holds it, see foreign keys
  only. An id inside a JSON array is a reference no schema scan can see.

So a consolidation that cited a deleted journey's memory keeps the id, and keeps a
proposal that was distilled from that memory's content. If it is still pending, applying
it later writes that text:

- **A merge** reads only the first source memory. If that one survives, because the
  cluster spanned journeys, `applyMerge` creates a new memory from the proposal, filed
  under the first source's journey, with `Merged from:` naming the deleted ids. If the
  first is the deleted one, it answers `source_not_found` and writes nothing.
- **An identity update** writes the proposal into the `ego` or `self` layer whether its
  sources exist or not.

The person asked for the journey to be gone, and its memories' substance can come back
through a proposal. [CR219](cr219-a-memory-cannot-be-forgotten.md), forgetting one
memory, will meet the same row.

## Expected Behavior

- A journey's deletion has a decision for a consolidation that cites one of its memories,
  and the preview shows it. Whether a pending one is deleted, rejected, or kept with the
  id removed, and whether an accepted one is history, is for the plan.
- The inventory names this kind of reference, an id inside a JSON column, and a test
  fails when a deletion leaves one behind, as the residue test does for the slug.

## Impact

Unknown in frequency: it needs a pending proposal whose cluster includes the deleted
journey's memories. When it happens it is quiet. A scan without `--journey` clusters
across journeys, so a proposal can span the deleted journey and one that stays.

## Plan Or Decision

Captured, unassigned, 2026-12-01, at the Navigator's direction, from
[CV9.DS11.US1](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us1-a-journey-can-be-reshaped-without-losing-a-record/index.md)'s
Debt Review. Current Focus unchanged.

Not planned.

## Evidence

Read from code on 2026-12-01, at `04de3b3b`. Not reproduced:

- `ts/src/db/schema.ts`: `consolidations.source_memory_ids TEXT NOT NULL`, "JSON array of
  Memory.id values", and `proposal`, "LLM-generated proposal".
- `ts/src/cultivation/applyActions.ts`: `sourceMemoryIds` parses the array. `applyMerge`
  reads `sourceIds[0]`, answers `source_not_found` when it is missing, and otherwise
  writes the merged memory with `Merged from: ${sourceIds.join(", ")}`.
  `applyIdentityUpdate` writes before it touches the sources.
- `ts/src/cultivation/consolidationStore.ts`: `updateMemoryReadinessState` is an `UPDATE`
  by id, so a missing source is a silent no-op; the scan's `journey` filter is optional.
- `ts/src/journey/journeyDeletion.ts`: `deleteRecords` has no statement on
  `consolidations`.

## Outcome

Open.
