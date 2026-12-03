[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR202 — A deleted journey leaves its extension bindings behind, and a new journey with the same slug inherits them

## Problem

`_ext_bindings` says which extension capability applies to which persona, journey, or
everything. A journey binding is a row with `target_kind = 'journey'` and the journey's
slug in `target_id`. Journey deletion does not look at it:

- **`deleteJourneyWithRecords`** (`ts/src/journey/journeyDeletion.ts`) removes the
  journey's identity rows, conversations, memories, tasks, attachments, sessions, stories,
  change requests, and refinement cursor, and its rule 4 deletes rows in `ext_*` tables
  that carry a column named exactly `journey_id` or `journey`. `_ext_bindings` is neither:
  its name starts with an underscore, and its journey is in `target_id`.
- **The inventory test** (`ts/test/journey/journeyDeletion.test.ts`) exists so that a
  table that names a journey cannot be forgotten. It skips every table whose name starts
  with `_` and looks for columns whose names contain "journey", so it cannot see this one.
- **`selectExtensionBindings`** (`ts/src/extensions/contextRuntime.ts`) matches
  `target_kind = 'journey' AND target_id = ?` and does not check that the journey exists.
  When a journey with the same slug is created again, the old bindings apply to it, and
  the extension's context sections go into that journey's Mirror context.

The person asked for the journey to be gone, and an extension's context may be sensitive:
it is whatever that extension collects, such as a mailbox or a drive.

The same table matters to a journey rename (CV9.DS11), which does not exist yet.
Bindings that point at the old slug would silently stop applying to the renamed journey.

## Expected Behavior

- The deletion preview lists the journey's bindings, naming the extension and the
  capability, as it does for rule 4's rows, and the deletion removes them in the same
  transaction. If a binding is kept on purpose, the preview says so and why.
- The inventory test covers tables whose names start with `_` and columns named by
  another column's value (`target_kind`), so the next table of this kind fails the test
  instead of passing it.
- A rename moves the bindings with the journey (CV9.DS11).

## Impact

Low today, and quiet when it happens. It needs a journey that had a binding, deleted, and
another journey created under the same slug. The consequence is an extension's context
appearing in a journey that never asked for it, and nothing says why.

## Plan Or Decision

Captured, unassigned, 2026-11-07, from the database-architect's review of the CV9
re-baseline plan ([evidence](../../roadmap/cv9-mirror-1-0/cv9-ds10-the-1-0-done-condition-describes-the-system-that-exists/evidence/2026-11-07-plan-review.md)).
Current Focus unchanged.

Not planned. [CV9.DS11](../../roadmap/cv9-mirror-1-0/index.md#delivery-stories) carries it,
because rename needs the same decision about this table. The first step of its plan is to
reproduce the leak in a scratch home: create a journey, bind a capability to it, delete
it, create it again, and load Mirror's context for it.

**2026-12-01, the deletion half.**
[CV9.DS11.US1](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us1-a-journey-can-be-reshaped-without-losing-a-record/index.md)
built the first two expected behaviors. The third, the rename, is CV9.DS11.US2's, so this
Change Request stays open until that story closes it.

- **The leak reproduced as described**, as a failing test first: a journey recreated under
  a deleted, bound slug got the bound extension's section in its context.
- **It was open on both deletion paths.** `deleteJourney` takes an empty leaf through
  `removeJourney`, and a journey with a binding and no records is an empty leaf. By the
  Navigator's decision during implementation, that path is fixed too.
- **The routing descriptor leaked the same way** (`identity_descriptors`, read by key
  alone), and is deleted with the bindings.
- **The inventory is closed-world now.** Every table of the schema has a decision, so a
  table is seen whatever its name or the shape of its columns. The plan's widened
  heuristics stay as a second check.
- **Homes that already deleted a bound journey** keep the binding. `mirror runtime
  diagnose` reports it as `orphaned_journey_reference`; it removes nothing.

**2026-12-01, the rename half, planned.** The Navigator approved
[CV9.DS11.US2](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us2-a-journey-can-be-renamed-without-losing-a-record/index.md)'s
plan. A rename moves the journey's bindings, its descriptor, and every other place that
names it, in one transaction, and a journey created later under the old slug takes none
of them. Driver `@viniciusteles`, Delivery `main`.

**2026-12-02, the rename half, built** in CV9.DS11.US2, the third expected behavior.

- **A rename moves the bindings with the journey,** from `mirror journey rename` and
  from Mirror Desktop's `renameJourney`, in the transaction that moves its records. The
  routing descriptor goes with them.
- **The inventory holds both decisions.** Each place that names a journey carries the
  deletion's decision and the rename's, so neither operation can see a place the other
  forgets. A place added without a rename decision does not compile.
- **What the core cannot follow is named.** An extension that keeps the slug in its own
  files, or in a column other than `journey_id` or `journey`, still has the old slug. The
  rename's output names each extension that had a binding or rows for the journey, and
  the extension docs say which columns Mirror follows.

## Evidence

Read from code, 2026-11-07, not reproduced:

- `ts/src/journey/journeyDeletion.ts`: `JOURNEY_DELETION_INVENTORY` lists eleven core
  tables and keeps `journey_mutation_receipts` on purpose. It does not name
  `_ext_bindings`, and no code in `ts/src/journey/` mentions it.
- `ts/src/extensions/bindings.ts`: `bind` accepts a journey only when an identity row of
  the `journey` layer exists. `unbind` removes one named binding and the catalog's
  uninstall removes an extension's bindings. Nothing removes a journey's.
- `ts/test/journey/journeyDeletion.test.ts`: the table list excludes `_*` and `ext_*`.

Reproduced and fixed, 2026-12-01, in CV9.DS11.US1:

- `ts/test/journey/journeyDeletion.test.ts`: `CR202: a Journey created again under a
  deleted Journey's slug takes none of its bindings`, and the same for an empty leaf
  deleted with `deleteJourney`. Both failed before the fix, on the probe's marker in the
  recreated journey's context.
- `ts/src/journey/journeyMachinery.ts`: the one place that deletes a journey's bindings
  and descriptor, called by both deletion paths.
- `ts/test/frontDoor/journeyDeleteCli.test.ts`: the CLI's preview lists the binding by
  extension and capability.

Built, 2026-12-02, in CV9.DS11.US2:

- `ts/test/journey/journeyRename.test.ts`: `CR202: a renamed Journey keeps its binding,
  and a Journey created under its old slug takes none`. The probe's section reaches the
  renamed journey's context, and not the context of a journey created again under the
  old slug.
- `ts/test/frontDoor/journeyRenameCli.test.ts`: the CLI's output lists the binding by
  extension and capability, and names the extension as one whose own data may still
  name the old slug.

## Outcome

Done. The deletion half was implemented in CV9.DS11.US1 and validated by the Navigator
on 2026-12-01. The rename half was implemented on `main` on 2026-12-02 (`41046486`, and
the CLI in `5bcad1a2`), in CV9.DS11.US2, and validated by the Navigator with that story
on 2026-12-03: the story's route checks it in route 1, step 7. Not released yet.
