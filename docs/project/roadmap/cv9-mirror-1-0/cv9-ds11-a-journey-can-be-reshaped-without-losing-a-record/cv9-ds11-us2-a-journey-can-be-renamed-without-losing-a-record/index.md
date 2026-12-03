[< Parent](../index.md)

# CV9.DS11.US2 — A Journey Can Be Renamed Without Losing a Record

**Status:** ✅ Done — 2026-12-03
**Type:** User Story

---

## Outcome

- `mirror journey rename <slug> <new-slug>` exists. It changes a journey's slug and, in
  the same transaction, every place that names the journey: its records, its child
  journeys' parent, its sessions and their modes, its delivery cursor and stories, its
  routing descriptor, its extension bindings
  ([CR202](../../../../refinement/rs010-cv22-oracle-and-port-hygiene/cr202-a-deleted-journey-leaves-its-extension-bindings-behind.md)),
  and the rows of extension tables that name it.
- `--dry-run` shows what would follow and changes nothing.
- A rename never merges: a new slug that anything already names is refused, naming
  where.
- The rename checks itself before it commits. If any place still holds the old slug, or
  a count differs, it rolls back and refuses.
- The inventory US1 built holds the rename's decision for every place a journey is
  named, beside deletion's. A place added later does not compile without one.
- The command says what a rename does not change: the old slug inside text, the seed
  file with the edit that keeps `mirror seed` from creating the old slug again, an
  extension's own data, and the name. It ends with the slug every later command uses.
  In an agent session, the `mm-journey` skill runs a rename only when the person gave
  both slugs.
- `repair-encoding` no longer rewrites a journey's slug cell by cell. It reports it, with
  the rename that repairs the key and its records together
  ([CR063](../../../../refinement/rs010-cv22-oracle-and-port-hygiene/cr063-keep-journey-slugs-consistent-across-tables-in-repair-encoding.md)).
- Mirror Desktop can run the same rename through two calls.
- A record is filed under a journey only when that journey exists. A journey that a
  model names and that does not exist is treated as if the model had named none.
  `mirror load`, `mode activate`, `tasks add`, `journal`, and the soul harvest's save
  refuse a journey that does not exist, as `build load` does, and so do Mirror
  Desktop's conversation calls.
- A test holds the `mm-journey` skill's stop after a deletion's preview, in each copy of
  the skill
  ([CR224](../../../../refinement/rs010-cv22-oracle-and-port-hygiene/cr224-no-test-holds-the-mm-journey-stop-after-a-deletions-preview.md)).

With US1's create, move, and delete, this completes what the Navigator's reorganization
of his journeys needs from the CLI.

## Story Statement

As a person reorganizing my journeys,
I want to rename a journey from the `mirror` CLI, and to see what will follow before it
does,
so that a journey's slug can change with its place in the tree, and every conversation,
memory, task, attachment, session, and extension row stays filed under it.

## Acceptance Behavior

```text
Given a journey `kobana-billing` with a child journey, records of every kind, a row in
  an extension table, a binding of an extension capability, and a session open in it
When I run `mirror journey rename kobana-billing billing`
Then `mirror journeys` shows `billing` where `kobana-billing` was, under the same
  parent, with its child still under it
And every conversation, memory, task, attachment, session, story, and extension row
  that was filed under `kobana-billing` is filed under `billing`, in equal numbers
And its binding applies to `billing`, and Mirror's context for `billing` carries that
  extension's section
And its journey path, routing descriptor, delivery cursor, method adoption, and
  explorer story are `billing`'s
And the default journey, the operating mode, and every session's mode that named
  `kobana-billing` name `billing`
And `kobana-billing` is no journey, and is found only inside text
And the command printed what followed, by kind, and what a rename does not change

Given the same journey
When I run `mirror journey rename kobana-billing billing --dry-run`
Then I see the same list, and nothing has changed

Given the journey renamed to `billing`
When I run `mirror journey rename billing kobana-billing`
Then every row of the home is as it was before the first rename, except the journey's
  own `updated_at`

Given journeys `kia` and `kia-backend`, each with records
When I rename `kia`
Then every record of `kia-backend` is still filed under `kia-backend`

Given a new slug that is a journey, or that a record, a binding, a descriptor, or a
  session names although no journey has it
When I rename a journey to it
Then the rename is refused, naming where the slug is in use

Given a journey bound to an extension capability was renamed
When a journey is created under its old slug and Mirror's context is loaded for it
Then no binding applies to it, and its context carries no section from that extension

Given a seed file under `identity/journeys/` that names the old slug
When the journey is renamed
Then the file is unchanged, and the command names it and says what to change in it

Given a home where every writer has written for one journey
When that journey is renamed
Then its old slug appears nowhere except in the places the inventory keeps
And each place that follows holds the new slug as many times as it held the old

Given a new place that names a journey
When the inventory has no rename decision for it
Then the code does not compile, and a table with no entry fails the inventory test

Given a mojibake slug that is a journey's key and is on its records
When I run `repair-encoding`, and again with `--apply`
Then the scan lists the slug apart, with the rename that repairs it
And every record is still filed under its journey

Given any refusal (an unknown journey, a new slug outside the grammar or in use, an
  extension table that cannot take the new slug)
Then the command prints one line saying what to do, exits 1, and writes nothing

Given a journey was renamed, and a session that loaded it still holds the old slug
When the session runs `mirror load --journey <old slug>`, or a host rebinds a
  conversation to the old slug
Then the command refuses in one line, naming the journey that was not found
And the session's conversation stays filed under the renamed journey

Given a model answers with a value that is no journey's slug
When reception resolves a turn's journey
Then the journey is resolved as if reception had named none
When extraction files a memory or a task
Then it is filed under the conversation's journey, or under none
And no row is filed under the model's value
```

## Scope

The rename's decision for every place in US1's inventory, and the tests that hold it.
Two calls, `previewJourneyRename` and `renameJourney`, and the CLI verb that runs them.
CR063's change to `repair-encoding`. A measurement of what a session that still holds
the old slug does. A journey kept only when it exists, whether a model or a command
names it. CR224's test. The docs and records these change. See [plan.md](plan.md), whose
last two sections record what changed at approval and during implementation.

## Out Of Scope

- Merging two journeys, and filing records that name no journey under one that exists.
- Changing a journey's name, description, or status from the CLI.
- An alias from the old slug to the new one.
- Editing anything outside the database: the seed file, a project folder, an
  extension's files.
- The Navigator's reorganization of his own home, which validates DS11, and DS11's
  release.

## Validation

Automated tests, including the inventory tests, the rename's residue test, the
there-and-back test, and CR202's rename half. A Navigator route on a scratch home and on
a copy of the Navigator's home. See [test-guide.md](test-guide.md).

---

## Artifacts

- [Plan](plan.md)
- [Test Guide](test-guide.md)
