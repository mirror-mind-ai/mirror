[< Parent](../index.md)

# CV9.DS11.US1 — A Journey Can Be Created, Moved, and Deleted From the CLI, and a Deletion Leaves Nothing Behind

**Status:** ✅ Done — 2026-12-01
**Type:** User Story

---

## User Story

As a person reorganizing my journeys,
I want to create a journey, move it under another, and delete one from the `mirror`
CLI, and to see everything a deletion will take before it takes it,
so that I can reshape my journeys without hand-written SQL, and a journey I delete
leaves nothing behind that a later journey with the same slug could inherit.

## Outcome

- `mirror journey create`, `mirror journey move`, and `mirror journey delete` exist.
  Each runs the same call Mirror Desktop runs, so one behavior has one implementation.
- `mirror journey delete <slug>` shows what will go and changes nothing. The command it
  prints deletes exactly that, behind a named backup, and refuses if the home changed
  since the preview. In an agent session, the `mm-journey` skill stops at the preview
  and runs the command only on the person's confirmation.
- A deletion takes the journey's extension bindings
  ([CR202](../../../../refinement/rs010-cv22-oracle-and-port-hygiene/cr202-a-deleted-journey-leaves-its-extension-bindings-behind.md))
  and its routing descriptor with it. It clears the live choices that name the journey
  and keeps their rows: the default journey (the default persona stays), the operating
  mode's journey, and an open session's mode. Both deletion paths do this: the deletion
  with records, and Mirror Desktop's `deleteJourney` for an empty leaf.
- One inventory lists every place a journey is named, each with deletion's decision.
  Every table of the schema has an entry, so a test fails for a new table until someone
  decides, whatever its name or the shape of its columns. A second test deletes a
  journey from a home where every writer wrote for it, and finds its slug nowhere except
  in the history the inventory names.
- `mirror runtime diagnose` reports a binding or a descriptor whose journey is gone,
  left by a deletion made before this story.
- A refusal is one line that says what to do, and writes nothing.
- `mirror journey create`, `move`, and `delete` stop answering with a status block for
  a journey called `create`, `move`, or `delete`.

The reorganization this story serves needs create and move now. It needs rename only
once the Navigator decides whether slugs change at all, and that is US2. Delete is here
because the inventory and the residue test are what the rename will stand on.

## Acceptance Behavior

```text
Given a home with no journey `kobana`
When I run `mirror journey create kobana --name "Kobana" --description "<20+ characters>"`
Then `mirror journeys` lists Kobana at the root
And `--parent kobana` creates a journey under it, and `--path <dir>` sets its project path

Given `kia` with two child journeys and their records
When I run `mirror journey move kia --parent kobana`
Then `mirror journeys` shows kia under kobana, with its children still under kia
And every conversation, memory, task, attachment, and extension row of kia and its
  children is still there, and still filed under the same journey
And `mirror journey move kia --root` moves it back
And moving a journey under itself or under one of its descendants is refused, naming why

Given a journey with records, a row in an extension table, and a binding of an extension capability
When I run `mirror journey delete <slug>`
Then I see what will be deleted, by kind, the extension rows and the bindings by extension,
  what stays with its link cleared, and the command that deletes exactly that
And nothing has changed

When I run the command the preview printed
Then the journey and everything the preview listed are gone
And the command names the backup it took
And if anything changed since the preview, it refuses and deletes nothing
And a journey with child journeys is refused, naming them

Given a journey that is the default journey, with a default persona
When it is deleted
Then the default journey is cleared and the default persona is kept

Given a journey bound to an extension capability was deleted
When a journey with the same slug is created again and Mirror's context is loaded for it
Then no binding applies to it, and its context carries no section from that extension

Given a home where every writer has written for one journey
When that journey is deleted
Then its slug appears nowhere except in the history the inventory names

Given a new table that names a journey in a journey column, in a kind and key pair,
  or in a table whose name starts with `_`
When the inventory has no decision for it
Then the inventory test fails, naming the table

Given any refusal (a slug outside the grammar or already taken, an unknown parent, a cycle,
  a description under 20 characters, a home changed since the preview)
Then the command prints one line saying what to do, exits 1, and writes nothing
```

## Scope

Three CLI verbs over the existing Desktop calls. One inventory of where a journey is
named, and two tests that hold it. The deletion fixes those tests require, on both
deletion paths: bindings, descriptors, the default journey, and the modes. One
`runtime diagnose` finding. The docs these change. See [plan.md](plan.md), whose last two
sections record what changed at approval and during implementation.

## Out Of Scope

- Renaming a journey: CV9.DS11.US2 (the plan's first decision, accepted at approval).
- `journey set-path`, which already re-points a journey at a folder, is unchanged.
- The Navigator's reorganization of his own home, which validates DS11 after rename
  exists.

## Validation

Automated tests, including the inventory test, the residue test, and CR202's
reproduction. A Navigator route on a scratch home and on a copy of the Navigator's
home. See [test-guide.md](test-guide.md).
