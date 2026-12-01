# Plan — CV9.DS11.US1

## Objective

Make the `mirror` CLI able to create a journey, move it under another, and delete it.
Each verb runs the call Mirror Desktop already runs (CV24.DS8, CR200). A deletion shows
everything it will take, then takes exactly that and nothing else. Before the CLI can
offer deletion, the deletion has to stop leaving a journey's slug behind, so that a
later journey created under the same slug starts clean.

This is the first half of DS11. Today the only ways to reshape journeys are
delete-with-records through Desktop, or hand-written SQL. After this story, the
Navigator can start the Kobana reorganization from the CLI: create `kobana`, move
`kia`, `kadu`, and the `kobana-*` journeys under it, and re-point folders with the
existing `set-path`. Renaming slugs is the half that follows.

### The decisions this Plan asks for

**1. Split DS11 in two (recommended).** Expand produced one child story with the
Delivery Story's own title. I propose:

- **US1, this story:** create, move, and delete from the CLI; one inventory of every
  place a journey is named; the deletion fixes that inventory requires.
- **US2, A Journey Can Be Renamed Without Losing a Record:** the rename operation and
  `mirror journey rename`. It carries CR063 and the rename half of CR202, and it reads
  the inventory US1 builds.

Why split: rename is the one operation that does not exist yet. It rewrites a key that
about fifteen tables and three session-id prefixes carry, so it deserves its own plan
review, validation, and debt review. Create, move, and delete wrap calls that already
exist and are tested, and they are enough to start the reorganization. On approval,
DS11's candidate table gets the US2 row and this story's row takes this story's title.
The alternative is one story with a single validation at the end, after every verb
exists.

**2. Deletion is confirmed by digest, in two runs.** `mirror journey delete <slug>`
prints the preview and the exact command
`mirror journey delete <slug> --confirm <digest>`. Agents run Mirror's CLI without a
terminal, so an interactive prompt cannot be the confirmation. A `--yes` flag would let
a deletion run that nobody saw. The digest is the Desktop call's own guard: the act
refuses `journey_changed` if the home no longer matches what was shown.

**3. The default journey is cleared, not deleted.** When the deleted journey is the
default journey (the `__global_sticky_defaults__` session row), today's deletion
deletes that whole row with the journey's runtime sessions. The default persona goes
with it. After this story, the deletion clears the journey from that row, keeps the
persona, and the preview says so. This was found by reading `deleteRecords` against
the development home's row (`persona=engineer, journey=mirror`). It has not been
reproduced; the residue test reproduces it first.

**4. The verbs are named after the calls: `create`, `move`, `delete`.** `move` is the
handoff's `set-parent`. Neither verb takes a position: a created or moved journey goes
last among its new siblings. Sibling order stays Desktop's to arrange.

### What the Driver checked, 2026-11-07

- **The CLI has three journey verbs:** the status read, `set-path`, and `update`.
  Routing sends any other word to the status read. `mirror journey create` prints a
  status block for a journey named `create` and exits 0.
- **The calls exist.** `addJourney`, `moveJourney`, `previewJourneyDeletion`, and
  `deleteJourneyWithRecords` are in `ts/src/journey/` and exported by
  `lib/desktop.js`. Each refuses a database that is not `current`. Each writes in one
  immediate transaction behind the front door's snapshot, and refuses with a named
  reason that writes nothing. `moveJourney` already refuses a cycle
  (`validateParentJourney`).
- **The deletion leaves three things behind.** This was found by reading the code; it
  has not been reproduced:
  - `_ext_bindings` keeps the journey's bindings (CR202).
  - `identity_descriptors` keeps its routing descriptor (`layer = 'journey'`, `key` is
    the slug), and no deletion code touches it. `defaultResolution.ts` looks
    descriptors up by key, so a journey created again under that slug is routed by the
    old journey's descriptor.
  - The default-journey row goes, taking the default persona with it (decision 3).
- **The inventory test cannot see the first two.** It skips tables whose names start
  with `_`, and it only looks for columns whose names contain "journey". Both tables
  name a journey through a kind and key pair: `layer` and `key`, or `target_kind` and
  `target_id`.
- **The development home also names journeys in two more places:**
  - Two extension tables have a `journey` column: `ext_session_export_folders` and
    `ext_session_export_log`.
  - Pseudo-sessions use the slug in their ids: `__builder_delivery_cursor__:`,
    `__builder_method_adoption__:`, and `__explorer_story__:`.

  Deletion already handles both: rule 4 covers the extension tables, and the session
  rows name the journey in their `journey` column. Rename will have to rewrite those
  ids.

## Scope

**The inventory and its tests (written first, failing):**

1. `JOURNEY_DELETION_INVENTORY` becomes the list of every place a journey is named,
   with deletion's decision for each. US2 adds rename's decision to the same entries,
   so no place is handled by one operation and forgotten by the other. The places:
   - the eleven core tables' journey columns;
   - the kind and key pairs: `identity` in the `journey`, `journey_path`, and
     `scene_orientation` (`journey:<slug>`) layers, `identity_integrations`,
     `identity_descriptors`, and `_ext_bindings`;
   - the session-id prefixes, and the default-journey row;
   - `ext_*` journey columns (rule 4);
   - what is kept as history: `journey_mutation_receipts`, plus the slug inside
     message text, titles, summaries, logged prompts, and operation parameters.
2. The inventory test also reads tables whose names start with `_`, and it recognizes
   a kind and key pair (`layer` with `key`, `target_kind` with `target_id`). Against
   today's inventory it fails, naming `_ext_bindings` and `identity_descriptors`.
3. A residue test builds a home where every writer has written for one journey:
   - every record kind;
   - an extension row and a binding;
   - a descriptor;
   - the delivery cursor, method adoption, and an explorer story;
   - the default journey and the operating mode.

   It deletes that journey, then scans every text column of every table for the slug.
   Any hit outside the history the inventory names fails the test. Today it should
   fail on the binding, the descriptor, and the default journey, and it will name
   anything the reading missed.
4. CR202's reproduction comes first, as a failing test, as CR202's plan asks. Create a
   journey, bind an extension capability to it, delete it, create it again, and load
   Mirror's context for it. Today the extension's section appears.

**The deletion fixes (`ts/src/journey/journeyDeletion.ts`):**

5. Deletion removes the journey's bindings and its descriptor. It clears the journey
   from the default-journey row and keeps the persona.
6. The preview counts each of these. Bindings are listed by extension and capability,
   the way rule 4 lists extension rows. The digest covers them. Desktop gains preview
   fields, but no name is removed and none changes meaning, so `DESKTOP_API_VERSION`
   stays 1.

**The CLI verbs (front door: `routing.ts`, `cli.ts`):**

7. `mirror journey create <slug> --name <name> --description <text> [--parent <slug>] [--path <dir>]`
   runs `addJourney`. `--path` expands `~` and must name an existing directory, which
   is the call's rule. `set-path` keeps its own rule, unchanged.
8. `mirror journey move <slug> (--parent <slug> | --root)` runs `moveJourney`. The
   journey goes last among its new siblings.
9. `mirror journey delete <slug>` runs `previewJourneyDeletion` and prints:
   - the child journeys, which refuse the deletion;
   - each non-zero kind under rules 1 and 2;
   - what stays with its link cleared (rule 3);
   - extension rows and bindings, by extension;
   - the confirming command.

   With `--confirm <digest>`, it runs `deleteJourneyWithRecords`, prints what was
   deleted, and prints the path of the backup. Every deletion keeps a named backup the
   size of the database, and the core never removes it. The output says so once.
10. Every refusal is one line on stderr, exits 1, and writes nothing. Each says what to
    do:
    - a slug outside the grammar gets the message REFERENCE already shows;
    - a slug already taken, an unknown parent, a cycle, or a description outside 20 to
      4000 characters is named;
    - `journey_changed` says to run the preview again;
    - children are named.
11. `create`, `move`, and `delete` are dispatched before the status read. The `journey`
    usage line lists every verb. `mirror journey status <slug>` still reads a journey
    whose slug is one of these words.

**Docs and records:**

12. `REFERENCE.md`: a `mirror journey` row with every verb, and a short section on
    deletion covering the preview, the digest, the backup, and what stays.
13. The `mm-journey` skill gets the new verbs. Edit the Pi copy, then regenerate the
    Claude copies and the plugin with `ts/scripts/buildClaudePlugin.ts`.
14. `docs/product/extensions/journey-bound-context.md` says that deleting a journey
    removes its bindings.
15. CR202's record: the deletion half is done here, and US2 carries the rename half.
16. A decisions entry records decisions 2 to 4. A worklog entry.

## Non-Goals

- **Rename (US2).** So the database-architect's list is not lost, here is what US2 has
  to touch:
  - both identity rows;
  - each child's parent, in its metadata and in its column;
  - the pseudo-session ids;
  - `active_journey` in mode metadata;
  - `_ext_bindings`, `ext_*` rows, descriptors, and scene orientations;
  - the seed file under `identity/journeys/`, since a later `mirror seed` would
    recreate the old slug from it;
  - CR063;
  - whether Desktop gets a rename call, and whether rename also changes the display
    name.
- **Paths:** changes to `journey set-path`, and a bulk mapping of slugs to paths (the
  handoff's third gap). Re-pointing a folder already works one journey at a time.
- **Other journey edits:** sibling order from the CLI; editing a journey's name,
  description, or status from the CLI (Desktop's `updateJourney`); and CR094's two
  journey documents.
- **Older residue:** cleaning up references left by deletions made before this version.
- **The reorganization itself:**
  - extensions outside the core that hard-code repository paths (`ext-kobana-repos`,
    `ext-kia-intake`);
  - moving the Kobana folders on disk;
  - the reorganization of the Navigator's home, which validates DS11 after US2.
- **The release:** version, release notes, tag, and push. Release intent is DS11's to
  record.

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

## Validation Route

**Automated:**

- The widened inventory test. It fails before the inventory change, naming
  `_ext_bindings` and `identity_descriptors`, and passes after it.
- The residue test and CR202's reproduction. Both fail first, then pass.
- Deletion tests, extended: bindings, descriptors, and the default journey appear in
  the preview, change the digest, and are removed or cleared. The persona is kept.
- CLI tests for each verb, run through the front door:
  - output and exit codes;
  - every refusal writes nothing, checked by comparing the database before and after;
  - `delete` without `--confirm` changes nothing;
  - a stale digest refuses;
  - `journey status create` still reads a journey named `create`.
- The gate: `npm run typecheck`, `npm run lint`, `npm test`, `git diff --check`, and
  the repository checks CI runs: retired surfaces, pack contents, doc links, skill
  command parity, and the plugin `--check`. Then the conversation lifecycle smoke and
  the Builder lifecycle smoke. Tests use temporary homes only.

**Navigator, from the clone (`node bin/mirror.js`), never on the production home:**

1. **A scratch home:**
   - create `kobana`, and a child under it with `--path`;
   - move a journey under it and back to the root, and try a cycle;
   - delete a journey that has records: read the preview, run the printed command,
     find the backup;
   - CR202 on the CLI: install the probe extension in this package's fixtures, bind
     its context capability to a journey, and delete the journey. Create it again and
     run `mirror load --journey <slug>`. The probe's marker must not appear.
2. **A copy of the Navigator's home** (`~/.mirror-minds/vinicius`, copied with
   SQLite's backup), running the first half of the Kobana reorganization:
   - create `kobana`;
   - move `kia`, `kadu`, `kobana-billing`, `kobana-mcp-servers`, and `kobana-sales`
     under it;
   - check `mirror journeys`: the tree is the handoff's tree so far, and `kia`'s
     children are still under `kia`;
   - check a count, per journey, of conversations, memories, tasks, attachments, and
     extension rows: equal before and after;
   - read one deletion preview without confirming it.

   Pass: all of the above. Fail: any count that changed, a child that moved with the
   wrong parent, or a preview that omits a kind the copy holds.

The real reorganization of the production home is DS11's validation, after US2.

E2E decision: required. Both routes run the CLI end to end from the clone, against a
scratch home and a copy of a real one.

## Implementation Contract

- **TDD.** Write the widened inventory test, the residue test, and CR202's
  reproduction first, and see them fail. Then fix the deletion. Then add the CLI
  verbs, each with its CLI tests.
- **One implementation.** The CLI verbs call the Desktop calls. No second
  implementation of create, move, or delete.
- **No real home.** No test touches a real home. Tests build temporary homes.
- **Commits.** In slices:
  1. the inventory, its tests, and the deletion fixes;
  2. `journey delete`;
  3. `journey create` and `journey move`;
  4. docs and records.

  Commit story-scoped files only, never `git add .`. Each commit message goes to the
  Navigator before the commit.
- **Process.** Follow the project's development guide:
  `docs/process/development-guide.md`.

## Stop Conditions

- scope_change_detected
- plan_rule_conflict
- failing_required_check_without_clear_fix
- navigator_decision_needed
- The residue test finds a place that names a journey where the right decision is
  neither "deleted with the journey" nor "link cleared", or a hit that is history by a
  reading this plan does not name.
- A change visible to Desktop would remove a name or change its meaning, which would
  move `DESKTOP_API_VERSION`.
- CR202 does not reproduce as described: report it before fixing anything.

## Decisions Taken At Approval

Approved by the Navigator on 2026-11-30, with amendments 1 to 8 of the
[plan review](evidence/2026-11-07-plan-review.md) folded, and a ninth from the
Navigator's answer to the review's first question. Where this section and a section
above differ, this section governs.

**The Navigator's answers:**

- **The split stands** (decision 1). DS11's candidate table carries this story under
  its own title, and US2, A Journey Can Be Renamed Without Losing a Record.
- **Decisions 2 to 4 stand**, with the amendments below.
- **The `runtime diagnose` finding is built in this story** (amendment 9), not captured
  as a Change Request.

**The amendments:**

1. **The inventory is closed-world** (amends Scope 1 to 3).
   - Every table in the schema has a decision, and "names no journey" is a decision.
     The inventory test is a set difference against
     `ts/src/db/schemaInventorySnapshot.ts`: a table in the schema and not in the
     inventory fails, whatever its shape.
   - The column heuristics of Scope item 2 stay as a second check: that a listed
     decision is still true of the table's columns.
   - The inventory gains a third category, a journey named inside JSON:
     `active_journey` in the operating-mode row and in per-session metadata, and
     `identity.metadata.parent_journey`. No schema scan can see these. The residue
     test is their only guard, and US2 reads them too.
   - Closed sessions' metadata is kept as history. The residue test excludes
     `runtime_sessions.metadata` only for rows with `active = 0`.
2. **Deletion also clears the mode row** (amends Scope 5 and 6).
   - When `active_journey` in `__global_operating_mode__` names the deleted journey,
     the deletion clears it. Otherwise the status line would show Builder Mode active
     for a journey that does not exist.
   - The preview and the digest cover the mode row as they cover the default row.
   - In `deleteRecords`, the two `UPDATE`s, on the default row and on the mode row, run
     before `DELETE FROM runtime_sessions WHERE journey = ?`. A test holds that order,
     not a comment.
3. **The seam between the front door and the Desktop calls** (amends the
   Implementation Contract).
   - The CLI verbs never run inside `withLiveWriteDb`. It opens the live-write
     connection and the Desktop call opens its own: two writers on one file.
   - Each verb resolves the path with `resolveDbPathForCli`, runs
     `ensureDatabaseReadyForCli`, then calls the Desktop function with the path.
   - One `renderJourneyRefusal(error)` in `ts/src/frontDoor/render/` maps each
     `JourneyCallRejectedError` reason to its one line. It is tested once and used by
     all three verbs. The preview's text form is a second renderer in the same place.
     No formatting in `cli.ts`.
   - The CLI deletes only through `previewJourneyDeletion` and
     `deleteJourneyWithRecords`. `deleteJourney` stays for Desktop and is not a second
     CLI path.
4. **The verbs, as a person meets them** (amends Scope 7 to 9 and the Acceptance
   Behavior).
   - `--name` is optional and defaults from the slug: `kobana` becomes `Kobana`. The
     description stays required, and the refusal for a short one names the minimum: "a
     description has at least 20 characters".
   - `create` prints the next step: the `set-path` line for a journey with no path, the
     `build load` line for one with a path.
   - The preview puts rule 3 in plain words, for example: "3 memories of other journeys
     came from these conversations; they stay, and stop pointing at the deleted
     conversation".
   - `move` to the parent the journey already has is a no-op: exit 0, one line saying
     so, nothing written.
5. **`delete` is a Navigator stop in the `mm-journey` skill** (amends Scope 13). After
   the preview, the Driver stops and waits for the Navigator's word before running the
   printed command. The skill names the stop in the language the Builder skill uses for
   its gates. If a skill contract test covers `mm-journey`, it tests the stop.
6. **REFERENCE's `Data at rest` names the deletion backup** (amends Scope 12). Beside
   the new deletion section, it says that every confirmed deletion leaves a complete
   copy of the database in `backups/`, gives the file name pattern, and says that the
   core never removes it: removing it is the person's act.
7. **The test guide** (amends the Validation Route). [test-guide.md](test-guide.md)
   carries:
   - a residue slug that cannot occur in prose, `zq-residue-7f3a`;
   - "text column" defined as every column of TEXT affinity plus JSON, skipping BLOBs
     and the FTS shadow tables, with the hit list asserted equal to the inventory's
     history list exactly;
   - the count query for route 2;
   - the isolation lines for both routes;
   - three scenarios: a deleted journey's `project_path` folder is untouched, `move` to
     the current parent, and the status line and `welcome` after the default journey
     is deleted;
   - after every refusal, `backups/` holds the same files as before.
8. **A note to the Desktop journey** (adds to Scope, docs and records). The preview
   gains kinds Desktop 0.3 does not render: bindings, descriptors, and the default and
   mode rows. Until Desktop updates, a Desktop user confirms a deletion whose preview
   omits them. The core cannot fix that. It is recorded for the Desktop journey as a
   note it can act on, and in this story's Done.
9. **`runtime diagnose` reports orphaned journey references** (adds to Scope). One
   finding, `orphaned_journey_reference`, for a binding or a descriptor whose journey
   has no identity row. It is a read. It names the residue of deletions made before
   this version and of any future writer that forgets; cleaning that residue stays a
   non-goal. Tests first, in the first commit slice.

## Decisions Taken During Implementation

2026-12-01. The Navigator's, and the Driver's calls the Navigator confirmed with each
slice's commit. Where this section and a section above differ, this section governs.

1. **`deleteJourney` is fixed too** (the Navigator's decision; widens Scope 5). The
   Implementation Contract scoped the deletion fix to `journeyDeletion.ts`. An empty leaf
   deleted through `removeJourney` left its descriptor, its bindings, a scene orientation,
   and a mode naming it. The removal now takes them with the row and clears the modes,
   through the same code as the deletion with records (`journeyMachinery.ts`). It refuses
   nothing new, and the association inventory is unchanged.
2. **An open session's mode is cleared, like the operating mode** (extends amendment 2).
   Amendment 1 keeps a closed session's mode as history, so an open one naming the
   deleted journey would be residue. The preview shows it as `cleared.session_modes`.
3. **`consolidations` names no journey** (amendment 1's closed world needs an entry). Its
   `target_layer` and `target_key` are an identity layer and key, and apply accepts only
   `ego` and `self`.
4. **A refusal a read can show is answered from that read** (sharpens Scope 10). A call
   opens for writing before it checks, and that open replaces the front door's pre-write
   snapshot. The CLI answers from the deletion's preview or the journey tree, so
   amendment 7's "after every refusal, `backups/` holds the same files" is literally
   true. A preview of a journey with children is itself the refusal.
5. **The residue scan searches every value stored as text, in any column** (amendment 7).
   That covers the amendment's definition, TEXT affinity plus JSON, and an untyped
   extension column as well.
6. **`mm-journey` has two authored bodies** (corrects Scope 13). Only `mm-build` is
   generated from its Pi copy. The Pi and Claude Code copies were both edited, and the
   plugin copy regenerated from the Claude Code one. The skill's description and its line
   in `AGENTS.md` name the new verbs, so an agent asked to delete a journey loads the
   skill and meets the stop.
7. **No skill contract test covers `mm-journey`**, so none tests the stop (amendment 5's
   condition).
8. **The worklog entry and the roadmap statuses wait for accepted validation** (changes
   Scope 16). The worklog records what was delivered.

## Approval Gate

- active checkpoint: `after_plan`
- pending confirmation: `navigator_approval`
- implementation remains blocked until Navigator approval.
