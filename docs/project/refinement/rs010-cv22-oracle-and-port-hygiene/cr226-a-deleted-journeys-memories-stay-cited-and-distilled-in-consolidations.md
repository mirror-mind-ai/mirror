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

Selected as Current Focus on 2026-12-03, batched with
[CR227](cr227-full-copies-of-the-database-land-wherever-backups-leads.md) by the Navigator's
decision: one branch and one Plan, recorded in
[CR227's Plan Or Decision](cr227-full-copies-of-the-database-land-wherever-backups-leads.md#plan-or-decision);
two CR records, two validations, two closures. Batched because both change what a
journey's deletion leaves behind, and both change its preview, its receipt, and
REFERENCE's account of it.

Resumed on 2026-12-25, at the Navigator's direction, while CR233's soak runs. The plan was
reviewed on 2026-12-03 and is rewritten in CR227's record, the review with it.

Approved by the Navigator the same day. Driver `@viniciusteles`, Delivery the branch
`cr226-cr227`. This CR's part of the plan:

- **Decided at approval** (CR227's decision 1), as recommended: every consolidation that
  cites a deleted memory goes with it, whatever its status, as a deleted conversation's
  provider calls go. What an accepted one wrote stays where it outlives the journey. The
  alternative kept an accepted one as history, the deleted ids removed from its sources.
- The deletion's rule 2 gains consolidations, by one condition that the count and the
  deletion share, guarded against a row whose sources are not valid JSON.
- The preview counts them and, apart, the accepted ones whose change stays: an identity
  update, a shadow observation, or a merge filed under another journey. A merge filed
  under the deleted journey is that journey's own memory and goes with it, so it is not
  promised. The digest covers both counts, and the text preview and receipt say them in
  words.
- The inventory names the references no schema scan can see: a memory's id in a JSON
  column (`consolidations.source_memory_ids`, deleted) and in words (a merged memory's
  `Merged from:`, and a shadow scan's prompt where the ledger is set to keep prompts,
  both kept). The residue test gains a memory-id run that fails when a deleted memory's id is left in any column the inventory
  does not keep, and shows first that every place it lists held the id.
- It is the first of the plan's two commits.
- No existing row is repaired: in both of the Navigator's homes no pending or rejected
  consolidation cites a missing memory (Planning reads, below).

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

### Planning reads, 2026-12-03

Read at `main`, from this checkout. The two homes were opened read-only (`immutable=1`),
and only counts were read.

- **Both homes.** 60 consolidations each: 11 pending, 32 accepted, 17 rejected, the same
  counts in both. Every `source_memory_ids` is valid JSON. One accepted
  `shadow_observation` cites a memory that no longer exists; no pending or rejected one
  does. Neither home's `backups/` holds a journey deletion's copy.
- **A fourth action.** `ConsolidationRow` lists `shadow_observation` beside the schema's
  three, and `shadow apply` appends its text to the `shadow` identity layer
  (`applyShadowApply`): a third way a proposal's text is written, beside a merge and an
  identity update.
- **An accepted row cannot be applied again.** `cultivationRoute.ts` answers
  `already_reviewed` for any consolidation that is not pending.
- **Journey deletion is the only path that deletes a memory.** It is the one
  `DELETE FROM memories` in `ts/src`.
- **The guards.** The reference test in `journeyDeletion.test.ts` reads
  `PRAGMA foreign_key_list`. `namedIn` (`ts/test/helpers/journeyResidue.ts`) searches every
  text column of every table for a substring, which is what a memory-id run needs.
- **Scan prompts.** `consolidate scan` and `shadow scan` log their calls under the roles
  `consolidation` and `shadow_scan`, with the clustered memories' text in the prompt and no
  link to the memories. The development home's `llm_calls` holds no row with either role.
  *Corrected on 2026-12-25: the ledger stores a prompt only when `MEMORY_LOG_LLM_CALLS` is
  `full`, and by default stores none
  ([CR249](cr249-a-deleted-journeys-words-stay-in-stored-prompts-of-unlinked-calls.md)).*

### Planning reads, 2026-12-25

Read again as on 2026-12-03, counts only. The whole reading is in
[CR227's evidence](cr227-full-copies-of-the-database-land-wherever-backups-leads.md#planning-reads-2026-12-25).

- **The counts are unchanged:** 60 consolidations in each home, 11 pending, 32 accepted, 17
  rejected, the newest from 2026-06-18.
- **How often it bites, which Impact calls unknown: today, not at all.** In production no
  pending proposal could write a deleted journey's words back. Ten are merges within one
  journey, which answer `source_not_found` once it is gone, and the eleventh cites only
  memories with no journey. Their text would stay in the table. Six accepted clusters span
  journeys, so a later scan can propose one that writes back.
- **Most of what an accepted merge wrote goes with its journey.** On the journey with the
  most, 8 accepted consolidations cite its memories and 4 of them wrote something that
  outlives it. On the next, 7 do and none did.

### Implementation, 2026-12-25

Built on `cr226-cr227`, in a worktree of its own, from `d23919cc`.

- **The rule,** `ts/src/journey/journeyDeletion.ts`: `CITES_A_DELETED_MEMORY`, the one
  condition the count and the deletion ask, and `LEFT_A_CHANGE`, which picks the accepted
  ones whose text outlives the journey. The preview gains `contents.consolidations` and
  `kept.consolidation_changes`, and the digest covers both.
- **The words,** `ts/src/frontDoor/render/journeyDeletion.ts`.
- **The inventory,** `references.unseen` in `ts/src/journey/journeyInventory.ts`. Three
  places keep a deleted memory's id: the plan named two, and the search index over a
  memory's context is the third.
- **Tests, written first.** Twelve failed against the code as it was. One is this CR's
  defect through the CLI: `billing` deleted, `mirror consolidate apply` on a proposal drawn
  from its memory answered `✓ Updated identity: ego/behavior` and wrote its words there.
  - `ts/test/journey/journeyDeletionConsolidations.test.ts`, new: every status and action;
    sources that span journeys, that are not JSON, that only look alike; and the changes
    that stay, made by Mirror's own `applyIdentityUpdate`, `applyShadowApply` and
    `applyMerge`, then checked again after the deletion.
  - The memory-id run in `ts/test/journey/journeyDeletion.test.ts`. The seed's memory has
    an id no other text contains.
  - `journeyDeletionRender`, `journeyDeleteCli`.
- **Ten mutations** of the two conditions, the digest and the deletion were each caught.
- **On a scratch copy of the production database,** removed after: all 39 journeys were
  previewed, and both counts agree with the same reading done in plain JavaScript from the
  rows. The one with the most was deleted there: 60 consolidations became 48, none of them
  cites a deleted memory, and no foreign key is broken.

### Validation and debt review, 2026-12-28

Accepted by the Navigator on 2026-12-28, with CR227: one route covers both, and one debt
review. Both are in
[CR227's record](cr227-full-copies-of-the-database-land-wherever-backups-leads.md#validation-2026-12-28).

## Outcome

Done on 2026-12-28, delivered by [PR #88](https://github.com/mirror-mind-ai/mirror/pull/88).
Not released.
