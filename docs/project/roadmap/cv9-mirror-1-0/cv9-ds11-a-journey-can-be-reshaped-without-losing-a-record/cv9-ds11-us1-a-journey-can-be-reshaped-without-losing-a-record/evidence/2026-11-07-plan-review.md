[< CV9.DS11.US1](../index.md)

# Plan Review: CV9.DS11.US1, 2026-11-07

The plan reviewed is [plan.md](../plan.md) as authored on 2026-11-07, before approval.
Five personas reviewed it, each for the kind of decision it makes: the database
architect for the inventory and the deletion, the security engineer for the leak and
the confirmation, quality assurance for the tests and the route, the product designer
for the verbs and the split, the engineer for the seam between the front door and the
Desktop calls. The writer, ai-engineer, and prompt-engineer were left out: the plan
changes no prose surface, model, or prompt. Nothing here ran against a person's data;
the three facts below were read from code and from a read-only open of the development
home.

## What the Driver checked before the review

- `__global_operating_mode__` stores the journey as `active_journey` inside its JSON
  metadata (`ts/src/mode/`), with the `journey` column null. In the development home,
  25 closed sessions also hold `operating_mode.active_journey` with no `journey` column.
- `__global_sticky_defaults__` holds `persona = engineer, journey = mirror` in its
  columns, so `DELETE FROM runtime_sessions WHERE journey = ?` deletes it.
- `withLiveWriteDb` (`ts/src/frontDoor/cli.ts`) resolves the path, runs
  `ensureDatabaseReadyForCli`, opens the live-write connection, then runs the write. The
  Desktop calls take a path, check `inspectMigrationState` is `current`, and open their
  own connection through `openLiveWriteDatabase`.

## The panel

### database-architect

- **Make the inventory closed-world.** The plan widens the test's heuristics: tables
  starting with `_`, and kind-and-key pairs. A heuristic sees the shapes we know. Instead,
  list every table in the schema with a decision, where "names no journey" is a decision.
  `ts/src/db/schemaInventorySnapshot.ts` already enumerates the tables, so the test is a
  set difference: a table in the schema and not in the inventory fails, whatever its
  shape. The column heuristics stay as a second check that a listed decision is still
  true of the table's columns.
- **The inventory needs a third category: a journey named inside JSON.** The mode row
  and per-session metadata hold `active_journey` where no schema scan can see it, and
  `identity.metadata.parent_journey` is the same kind (deletion refuses children, so it
  is safe today, and rename must rewrite it). Name these in the inventory, with the
  residue test as their only guard, so US2 reads them too.
- **Clear the mode row with the default row.** Scope item 5 clears the default journey
  and keeps the persona. It must also clear `active_journey` in
  `__global_operating_mode__` when it names the deleted journey, or the status line will
  show Builder Mode active for a journey that does not exist. In `deleteRecords`, both
  `UPDATE`s run before `DELETE FROM runtime_sessions WHERE journey = ?`.
- **Closed sessions keep the slug in their metadata. That is history.** The 25 rows are
  closed sessions recording which mode they ran in. Put them under "kept as history" in
  the inventory, and have the residue test exclude `runtime_sessions.metadata` only for
  rows with `active = 0`.
- **Widening the digest is right.** A Desktop preview taken before an update will refuse
  after it with `journey_changed`, which is the safe direction. The backup check re-reads
  the preview from the copy, so bindings, descriptors, and the two rows must be readable
  from it; they are, it is the same file.
- **For US2's list, two primary keys that carry the slug.** `builder_refinement_cursors.journey`
  is the primary key, and `runtime_sessions.session_id` is the primary key behind the
  three pseudo-session prefixes. `_ext_bindings`'s primary key includes `target_id`, so
  a rename to a slug that already has the same binding conflicts; US2 decides merge or
  refuse. Deletion is unaffected.

### security-engineer

- **The two-run confirmation stops a blind delete, not an agent.** An agent can run the
  preview and the printed command in one turn, and the person sees both after the fact.
  The control that matters is in the `mm-journey` skill, not the code: after the preview,
  the Driver stops and waits for the Navigator's word. Name it as a Navigator stop in
  the skill, in the same language the Builder skill uses for its gates, and test it in
  the skill contract test if one covers `mm-journey`.
- **"Leaves nothing behind" is true of the database, not the disk.** Every confirmed
  deletion leaves a complete copy of the database in `backups/`, 0600, that the core
  never removes. That is the right default, and it must be said where a person reads
  about what is stored: the `Data at rest` section of REFERENCE, beside the new deletion
  section, with the file name pattern and that removing it is the person's act.
- **Orphans from deletions made before this version.** The fix closes new leaks. A home
  that already deleted a bound journey keeps the binding, and the plan's non-goal
  accepts that. Both of the Navigator's homes hold persona bindings only, so the
  exposure today is zero. Proportional control: one `runtime diagnose` finding,
  `orphaned_journey_reference`, for a binding or descriptor whose journey has no identity
  row. It is a read, small, and it also catches what any future writer forgets. Add it
  here if it fits a slice; otherwise capture it as a Change Request in RS010 before Done.
- **The rest holds.** The slug is checked against the grammar before any write; `--path`
  must be an existing directory and a symlink is refused, which is the call's rule; the
  digest is a SHA-256 of what was shown, not a secret; rule 2 deleting the journey's
  `llm_calls` removes its prompts, which is privacy-positive.

### quality-assurance

- **The residue test's slug must not occur in prose.** A slug like `mirror` is in every
  other message. Use one that cannot collide, `zq-residue-7f3a` or similar, so a hit is a
  reference and never a word. Define "text column" as every column of TEXT affinity plus
  JSON, skip BLOBs and the FTS shadow tables (`memories_fts_*`), and assert the hit list
  equals the inventory's history list exactly, so an unexpected absence is also seen.
- **Put the count query in the test guide now, not at implementation.** Route 2's pass
  condition is "every count equal", and the query is what makes that checkable. One
  query, grouped by journey, over conversations, memories, tasks, attachments, and the
  two `ext_session_export_*` tables.
- **Route 2 must not reach the production home.** Every command in the guide passes
  `--mirror-home <scratch>`, and the shell neutralizes `.env` as the development guide
  says: empty-string overrides for `MEMORY_DIR` and `DB_PATH`, and `MIRROR_USER` unset.
  Write the exact export lines into the guide.
- **Three scenarios the acceptance block misses.** A deleted journey with a `project_path`
  leaves the folder untouched: deletion writes nothing to disk but the backup. `move` to
  the parent the journey already has: decide no-op success or refusal (I would take
  no-op, exit 0, one line saying so). After the default journey is deleted, the Pi
  status line and `welcome` show no journey rather than fail: add it to route 1.
- **A refused `delete` leaves no backup.** `journey_changed` and `journey_has_children`
  are checked before the backup is taken, so the assertion is cheap: after every
  refusal, `backups/` has the same files as before.
- **The risk is concentrated in `deleteRecords`.** Create and move wrap tested calls;
  the deletion changes a transaction over fifteen tables. Spend the depth there: the
  residue test, the digest test, and the order test (the two `UPDATE`s before the
  `DELETE`) are the ones that earn confidence.

### product-designer

- **The split is right, and say why in the outcome.** The reorganization in the handoff
  needs create and move today, and rename only once the Navigator decides whether slugs
  change at all. US1 lets him start without that decision, and US2 is where the decision
  lands. Delete is in US1 not because the reorganization needs it but because the
  inventory and the residue test are what rename will stand on. One sentence in the
  Outcome saying so keeps the story honest about its own shape.
- **Default `--name` from the slug.** `mirror journey create kobana --description "..."`
  should work, with the name `Kobana` derived from the slug. The description stays
  required: the call demands it, and a journey without one gives Mirror nothing to
  reason from. The refusal for a short one must name the minimum: "a description has at
  least 20 characters".
- **The preview is read by a person. Rule 3 needs plain words.** "Kept, link cleared" is
  the plan's language. The preview says: "3 memories of other journeys came from these
  conversations; they stay, and stop pointing at the deleted conversation".
- **Say the next step after `create`.** A created journey with no path prints the
  `set-path` line, as `build load` already does; one with a path prints the `build load`
  line. The person is not left looking for the next command.
- **`--root` over `--parent none`.** A word that names the destination, not the absence
  of one.
- **The Navigator stop for `delete` belongs in the skill.** Same finding as the security
  engineer's, from the other side: the preview is a confirmation moment designed for
  comprehension, and an agent that runs both halves in one turn designs it away.

### engineer

- **The CLI verbs cannot use `withLiveWriteDb`.** It opens the live-write connection,
  and the Desktop call opens its own: two writers on one file. The verbs resolve the path
  with `resolveDbPathForCli`, run `ensureDatabaseReadyForCli` so a home that needs a
  migration gets it as every other CLI write does, then call the Desktop function with
  the path. Add that to the Implementation Contract, or the first implementation will
  nest them and meet `SQLITE_BUSY` in a test.
- **One renderer for refusals, one for the preview.** `JourneyCallRejectedError` has
  fifteen reasons; a single `renderJourneyRefusal(error)` in
  `ts/src/frontDoor/render/` maps each to its one line, tested once, used by all three
  verbs. The preview's text form is a second renderer in the same place, and the Desktop
  keeps the JSON. No formatting in `cli.ts`.
- **One deletion path.** The CLI uses `previewJourneyDeletion` and
  `deleteJourneyWithRecords` only. An empty leaf has an empty preview; `deleteJourney`
  stays for Desktop and is not a second CLI path.
- **Routing before the status fallthrough.** `routing.ts` dispatches `create`, `move`,
  and `delete` before the status read, `cli.ts` gains `isJourneyCreate/Move/Delete`
  guards beside the two that exist, and `usage.ts`'s "Inspect or update a journey"
  changes to name the verbs.
- **Desktop shows what it knows.** The preview gains three kinds. Desktop 0.3 renders the
  counts it was built for, so until it updates, a Desktop user confirms a deletion whose
  preview omits bindings, descriptors, and the default row. The core cannot fix that;
  record it for the Desktop journey as a note it can act on, and in this story's Done.
- **The order in `deleteRecords` is a test, not a comment.** The two `UPDATE`s on the
  default and mode rows go before `DELETE FROM runtime_sessions WHERE journey = ?`. The
  residue test is what holds it.

## What the Driver would change

If the Navigator agrees, the plan's Scope and Validation Route change as follows:

1. The inventory becomes closed-world (every table has a decision), with a third category
   for journeys named inside JSON, and closed sessions' metadata recorded as history.
2. Scope item 5 also clears `active_journey` in the operating-mode row, and the
   Implementation Contract names the order of the two `UPDATE`s before the `DELETE`.
3. The Implementation Contract names the seam: resolve, ready, then call; never inside
   `withLiveWriteDb`. One refusal renderer, one preview renderer.
4. `--name` defaults from the slug; `create` prints the next step; the preview puts
   rule 3 in plain words; `move` to the current parent is a no-op.
5. The `mm-journey` skill makes `delete` a Navigator stop after the preview.
6. REFERENCE's `Data at rest` names the deletion backup.
7. The test guide: the residue slug, the text-column definition, the count query, the
   `--mirror-home` and `.env` lines, the three added scenarios, and the no-backup check
   after a refusal.
8. A note to the Desktop journey about the three preview kinds Desktop 0.3 does not show.

## Questions for the Navigator

1. The `runtime diagnose` finding for orphaned bindings and descriptors: in this story,
   or captured as a Change Request?
2. The split into US1 and US2, as the plan proposes.
3. The plan's decisions 2 to 4 (digest confirmation in two runs, the default journey
   cleared not deleted, the verbs `create`, `move`, `delete`) stand with the changes
   above.
