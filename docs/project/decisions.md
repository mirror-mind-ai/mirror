[< Project](briefing.md)

# Decisions

Incremental decisions made as the project evolves. Foundational premises live
in [Briefing](briefing.md). This file captures the decisions that came after —
choices made during delivery, lessons learned, and open questions not yet
resolved.

---

## Completed Decisions

### A deletion is confirmed by its records and overwrites what it takes, and a record is filed only where a Journey exists when it is written

**Date:** 2026-12-30
**Reference:** [CR253](refinement/rs010-cv22-oracle-and-port-hygiene/cr253-a-journeys-deletion-is-confirmed-by-counts.md), its plan, review, and evidence, with CR230 and CR254 to CR257
**Participants:** Vinícius Teles (Navigator); a persona panel that reviewed CV9.DS11's finished code and then this plan (quality-assurance, security-engineer, database-architect, devops-engineer, engineer, ai-engineer, prompt-engineer, product-designer)

Both plans of CV9.DS11 had been reviewed, and its finished code had not. Reviewed before
v0.45.0, it held four things nobody had asked about. The Navigator held the release for them.

**Decided:**

1. **A deletion is confirmed by its records, and not by how many there are.** A count
   refused the person who asked from the Journey's own session, because the end of a turn
   changes it, and accepted one record in the place of another. Each record is covered whole.
   What a turn writes is left out, by the closed list of
   [a turn's statements](#a-turns-writes-are-narrowed-not-snapshotted-and-a-home-is-archived-before-a-write):
   a conversation may go on between the preview and the confirmation (the Navigator's
   choice), and goes with what was said in it since.
2. **A record goes where its conversation is when the record is written.** Asking when the
   model was asked is too early: a rename, a move or a deletion comes in between. One function
   answers for the terminal's extraction and Mirror Desktop's learning pass, for the Journey
   and for the persona.
3. **What takes a Journey is a closed list, and a test runs all of it.** CV9.DS11 closed the
   list of places that name a Journey, and left each writer to ask for itself. Seven did not,
   and one was on record as already asking. A command line or a host call that takes a Journey
   now fails the test until it says what it does with one that does not exist.
4. **A Journey's path needs its Journey,** by the rule a persona's briefing has, at the one
   place that inserts an identity row.
5. **What Mirror deletes, it overwrites.** SQLite's `secure_delete` is on for every connection:
   it cost a turn's write nothing that could be measured. A Journey's deletion also builds the
   search index again, because a deleted memory's words stay in it and go into every later
   copy. No `VACUUM`: SQLite may renumber the rows of an extension's table that has no key.
6. **A stop is in the output, and not only in a skill.** Shown a preview that ended with the
   command, three models with no skill ran it at once in 21 of 30 answers. With one line before
   it, in none of 30, and after the person's yes in 15 of 15.
7. **An extension that keeps its rows is a refusal, never a crash,** and names the table. Its foreign
   keys are checked once the whole change is made: which of two linked tables comes first is a matter
   of their names alone.

**Left as it was:** a foreign key or a trigger on every Journey column would hold decision 2
against an extension and an older Mirror too. It is a migration, and a preview with one
[cannot wait for the train](../process/versioning.md#the-release-train).

### Records under a name no Journey has are filed by the person, a whole name at a time

**Date:** 2026-12-28
**Reference:** [CR250](refinement/rs010-cv22-oracle-and-port-hygiene/cr250-records-are-filed-under-names-no-journey-has.md), its plan, review, and evidence
**Participants:** Vinícius Teles (Navigator); a persona panel that reviewed the plan (database-architect, security-engineer, quality-assurance, product-designer, engineer, devops-engineer, ai-engineer)

A record names its Journey by slug, with no key behind it. Until
[a slug that names no Journey was refused](#a-journey-is-renamed-with-every-place-that-names-it-and-a-slug-that-names-no-journey-is-refused),
a memory or a task was filed under whatever a model named, and the Navigator's
production home holds 458 records under 48 such names. That decision stopped new ones
and left these: no Journey shows them, a new Journey takes them without a word, and a
rename to one of the names is refused with no way to clear it.

**Decided:**

1. **A name's records go together, to one place.** `mirror journey refile` moves
   everything under a name in one transaction, or nothing. A conversation, a merge or a
   session left behind would file new records under the name again.
2. **Mirror says where memories came from, and never where they belong.** For 18 of the
   21 production names with memories, they all came from one Journey's conversations.
   The list groups them by it and prints the command. It files nothing by it, because a
   memory is filed under the Journey it is about. A switch that did was in the draft,
   and went: it also split a name's records.
3. **What only a Journey can have goes only to a Journey, and not where it clashes.** An
   extension's binding, a routing descriptor and a child Journey refuse the name: moving
   a binding would put a mailbox or a drive into another Journey's context.
   `JOURNEY_INVENTORY` holds this decision beside deletion's and the rename's, and a
   place without it does not compile.
4. **It shows first, and files behind a verified archive.** The dry run is the default,
   as in the home's other repairs. Nothing tells the records apart afterwards, so the
   archive is the way back.
5. **`journey create` takes what its name carried, and says so afterwards** (the
   Navigator's choice). Stopping to ask, with a flag to go on, was recommended and
   declined.
6. **`runtime diagnose` says it as a note, with counts and no name,** by
   [the rule for a note](#mirrors-own-copies-stay-in-backups-wherever-it-leads-and-mirror-says-where-that-is).
   People paste that report into issues, and a name can be anything a model answered.
7. **After `--`, a word is a value, for this command alone.** One production name is
   `--help`, from when a help flag ran the command it followed. Routing still answers a
   help flag anywhere after any other command, because no other reads `--`.

**Left as it was:** `seed`, `identity set journey`, and Mirror Desktop's `addJourney`
make a Journey that takes its name's records without saying so.

### Mirror's own copies stay in `backups/`, wherever it leads, and Mirror says where that is

**Date:** 2026-12-25
**Reference:** [CR227](refinement/rs010-cv22-oracle-and-port-hygiene/cr227-full-copies-of-the-database-land-wherever-backups-leads.md), its plan, review, and evidence
**Participants:** Vinícius Teles (Navigator); a persona panel that reviewed the plan (security-engineer, database-architect, devops-engineer, engineer, quality-assurance, product-designer, writer)

A home's `backups/` holds two kinds of file: the dated archives, and the copies
Mirror takes for itself, before a write that can replace or delete, before a
migration, and before a deletion. Both of the Navigator's homes make that folder a
link into a synced one, for the archives, and every copy follows it. So a deleted
Journey stays in the synced folder, in a snapshot Mirror never removes, and
nothing said so.

**Decided:**

1. **The copies stay where they are.** The plan and its review recommended a folder
   of their own inside the home, `snapshots/`, with `backups/` left to the archives.
   The Navigator chose the alternative. Mirror follows the link, as it did.
2. **Mirror says where they land.** One read, `backupsLocation`, answers the folder
   with every link followed, and whether it is outside the home. A Journey's
   deletion says it before it is confirmed, with how many archives there hold the
   Journey, and its receipt names the snapshot where it really is. REFERENCE says
   what it means for a persona and a Conversation too.
3. **Where the copies are is beside the preview, not in it.** The digest covers what
   a deletion changes, and all of the preview is under it. An archive made between
   the two runs is no reason to refuse the second.
4. **`runtime diagnose` says it as a note, not a finding.** The person chose the
   folder, so there is nothing to repair. A finding would hold their home at
   "attention needed", exit 1, for as long as they keep it, and hide the next real
   one. A note is printed beside the findings and is not counted.
5. **Nothing in Mirror restores a snapshot.** `restoreFromBackup` had no caller but
   its tests, and did less than the troubleshooting guide, which first copies aside
   what it replaces. It is gone, and the tests that need a restore run the guide's
   own commands.

### A Journey's deletion takes the consolidations drawn from its memories, and keeps what the accepted ones wrote

**Date:** 2026-12-25
**Reference:** [CR226](refinement/rs010-cv22-oracle-and-port-hygiene/cr226-a-deleted-journeys-memories-stay-cited-and-distilled-in-consolidations.md), and the plan it shares with [CR227](refinement/rs010-cv22-oracle-and-port-hygiene/cr227-full-copies-of-the-database-land-wherever-backups-leads.md)
**Participants:** Vinícius Teles (Navigator); a persona panel that reviewed the plan (security-engineer, database-architect, devops-engineer, engineer, quality-assurance, product-designer, writer)

A consolidation is a proposal a model wrote from a cluster of memories. Its row
names them in a JSON array, which no foreign key sees, so a Journey's deletion
left it. The Journey's words stayed in it, and one still pending could be
applied: an identity update wrote them into the identity whether its memories
existed or not.

**Decided:**

1. **Every consolidation that cites a deleted memory goes,** whatever its status.
   It is [rule 2 of the deletion](#a-journey-is-reshaped-from-the-cli-through-mirror-desktops-calls-and-a-deletion-leaves-nothing-a-later-journey-could-inherit):
   what belongs to a deleted memory goes with it, as a deleted conversation's
   provider calls do. Keeping the accepted ones as history was offered and
   declined: their text is the Journey's too, and one whose memories were all
   deleted would cite nothing.
2. **What an accepted one wrote is not its record, and stays where it outlives the
   Journey:** in the identity, in the shadow layer, or in a merged memory filed
   under another Journey. A merged memory filed under the deleted Journey is that
   Journey's own, and goes.
3. **The preview counts both, and promises only what is true.** The plan had it
   count every accepted consolidation as a change that stays. On the Navigator's
   production home, for the Journey with the most, that would have said 8, and 4
   do; for the next, 7, and none does. It now counts apart the accepted ones whose
   change outlives the Journey, which a merge's first source tells.
4. **The inventory names what no schema scan can see:** a memory's id inside a JSON
   column, and inside words. A residue run follows a deleted memory's id through
   every column, as it follows the slug, and fails when one is left anywhere else.

### A turn's writes are narrowed, not snapshotted, and a home is archived before a write

**Date:** 2026-12-08
**Reference:** [CR233](refinement/rs010-cv22-oracle-and-port-hygiene/cr233-mirror-copies-the-whole-database-before-every-write-and-archives-at-session-end.md), its plan, review, and evidence
**Participants:** Vinícius Teles (Navigator); a persona panel that reviewed the plan (database-architect, security-engineer, engineer, devops-engineer, quality-assurance, quartermaster)

Every routed write copied the whole database first. The gate came with the
TypeScript port (CV22.DS4), for deterministic commands a person ran one at a
time, and the conversation logger inherited it: each logged prompt and each
logged reply copied the database, about a second and a full copy on a 100 MB
home. The Navigator's production home logged 182 such writes in one day. The
copy held the state before the last write only, the next write replaced it,
and nothing restored from it. The dated archive, which is the copy a person
can go back to, was made when a session ended: eleven on a busy day, none
while a session stayed open, and none on a runtime whose session end never
reaches Mirror.

**Decided:**

1. **A turn's writes take no copy.** A logged prompt, a logged reply, and the
   doorman's delivery open the database through a third narrowed writer
   (`openDatabaseForTurnWrites`), after
   [the MCP server's](#the-mcp-servers-one-write-is-narrowed-instead-of-backup-gated)
   and [a host's Conversations](#a-hosts-conversation-writes-are-narrowed-not-snapshotted).
   It can form a turn's statements and no other, so there is nothing for a
   copy to undo.
2. **The set was recorded, not reasoned.** Every statement the turn's functions
   prepared across the suite came to reads and to nine writes: a conversation,
   a message, and a ledger row added; a session's row, by two upserts and by
   an update of its persona or of its metadata; a new conversation's
   provisional title; and the turn a queued prompt ran as. A tenth is in the
   set unrecorded: the update of both columns at once, which the same function
   can form. No DELETE, and no write to identity, a memory, a task, or an
   attachment. The plan had guessed wider, from a scan of the modules: a
   memory's use count and a session row's deletion are not a turn's.
3. **A statement is matched whole.** Never by its beginning. The rule a host's
   writer used read an INSERT up to `VALUES (`, so an `ON CONFLICT(id) DO
   UPDATE SET content = …` behind it rewrote a message through a handle built
   to make that unreachable. That writer is mended with this one. The two
   upserts of a session's row are the only ones either forms, and each is
   named in full. The MCP server's writer read beginnings too, and is mended
   the same way, at the Navigator's decision of 2026-12-09: `WITH` counted as a
   read, so a DELETE behind one was prepared and ran, and anything could follow
   `INSERT INTO llm_calls (`. It now accepts one SELECT and the one append
   `logLlmCall` forms
   ([amended there](#the-mcp-servers-one-write-is-narrowed-instead-of-backup-gated)).
4. **The handle draws the line, and the turn's functions hold to it.** The front
   door opens the narrowed writer for a turn's commands. The turn's functions
   also narrow whatever handle they are given, so every suite that calls them
   runs through the set, and a statement outside it fails a test before it
   fails a turn. A test holds the other direction: each statement in the set
   is one its source still writes out whole, or still builds
   (`ts/test/db/turnWriteSources.test.ts`). The plan kept the recorder as a
   test utility for this. It was not built, and on 2026-12-09 the Navigator
   chose this test in its place. It holds that the code which forms a
   statement is there, and not that a turn still reaches it.
5. **A refusal is said.** The turn writer fails closed, and a refused statement
   costs that turn its log. A hook never fails its turn, so the command still
   exits 0, and the refusal is an error line in `front-door.log`, in its own
   words, which `runtime diagnose` counts. Its words are the head of the SQL
   text, which holds no value.
6. **The first cut is a turn's commands.** A session's start and end,
   `mirror load`, and `mirror log` keep the copy: they write more kinds of row
   and run a few times a day.
7. **A home is archived before a write, once its newest archive is more than 20
   hours old.** Chosen over the session's end, alone or replacing the day's
   archive, and over the operating system's scheduler. The age is the
   archive's modification time, not the local time in its name. A home with
   none is due. A read makes none, and neither does a command refused before
   it opens anything.
8. **Mirror's own processes archive, and a host's calls do not.** The step runs
   where a live write is opened, in a process that named it: the CLI and the
   hook entry, for as long as a command runs. A host that embeds the core
   names nothing. A pause of seconds inside another product's call is that
   product's to choose.
9. **Never at the cost of the write.** An archive that cannot be written is one
   line a day, logged as information, and the write goes ahead. `runtime
   diagnose` reports `archive_overdue` once the database has been written after
   an archive more than two days old. Nothing marks one process as the maker:
   two writers at the same moment may each make an archive, because a mark
   left by a killed process would stop every archive after it without a sound.
10. **A session's end makes no archive, and no runtime owes Mirror a backup.**
    Not when one is due, either. A session's end is the one write a runtime may
    cut short: Codex runs that hook under 1 s and Grok under 1.5 s, and an
    archive took 3 to 4 s on the homes measured. As first built, a session's
    end that was the first write after the archive fell due made it, and on a
    121 MB scratch home the hook then took 3.1 s; killed at 2.2 s, it had
    closed nothing. The debt review of 2026-12-21 found it. A session's end
    now runs with no archive step (`withoutArchiveStep`), and the next write
    makes the archive.

**What changes for the copy that remains.** A logged prompt no longer replaces
it, so it holds an older state for longer. Restoring it returns the home to
the last write that took one, and the turns logged since go with that write.
Until now it never reached back further than one write. The troubleshooting
guide says so, and its steps keep the database they replace.

**What the narrowing does not claim.** It governs statements, not rows:
`runtime_sessions` holds sessions and also named state (the default journey,
the operating mode, a journey's Builder cursor, an Explorer story's session),
and the row's id is a bound parameter. It governs what is prepared, not what a
trigger does. And it guards against a mistake in Mirror's own code, not
against code that opens a connection of its own.

**Left for later, each with its trigger.** SQLite's authorizer would decide by
table and column with no patterns to keep; it exists from Node 24.10.0, and
the package supports 24.0, so it waits for the supported Node to rise. The
archive moves to a background process when a logged archive passes 10 seconds.
A guard on the named rows waits for a turn's bug that touches one. Where the
copies that remain are written is
[CR227](refinement/rs010-cv22-oracle-and-port-hygiene/cr227-full-copies-of-the-database-land-wherever-backups-leads.md)'s
decision.

### A Journey is renamed with every place that names it, and a slug that names no Journey is refused

**Date:** 2026-12-01, with decisions 8 and 9 taken during implementation on 2026-12-01 and 2026-12-02
**Reference:** [CV9.DS11.US2](roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us2-a-journey-can-be-renamed-without-losing-a-record/index.md), its [plan](roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us2-a-journey-can-be-renamed-without-losing-a-record/plan.md), and its [plan review](roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us2-a-journey-can-be-renamed-without-losing-a-record/evidence/2026-12-01-plan-review.md)
**Participants:** Vinícius Teles (Navigator); a persona panel (database-architect, engineer, quality-assurance, devops-engineer, ai-engineer, security-engineer, product-designer); the engineer as Driver

A Journey's slug is a natural key, copied with no foreign key into a dozen tables, JSON
columns, and session ids. Changing it was left out of Mirror Desktop's Journey calls as
a migration (CV24.DS8), and from the CLI it could only be done by hand-written SQL. The
Navigator's reorganization of his Journeys needs it: a slug should change with the
Journey's place in the tree. Reading for the rename showed that `repair-encoding`
repaired a Journey's slug cell by cell, which detaches records from their Journey
(CR063), and that a command given a slug no Journey has filed records under it anyway.
After a rename, that is what a session still holding the old slug would do.

**Decided:**

1. **A rename changes the slug only.** `mirror journey rename <slug> <new-slug>` takes
   no name. The output says the name is unchanged and that Mirror Desktop changes it.
2. **One run, with `--dry-run`.** A rename deletes nothing, and renaming back restores
   every reference, so it has no digest and no second run. `--dry-run` shows the same
   list and changes nothing.
3. **A rename never merges.** A new slug is refused when a Journey has it, or when any
   place that would follow already holds it, a closed session's mode included. The
   refusal says what holds it, in words and with counts. Places kept as words never
   block, and nothing is matched by value.
4. **Every reference follows, and words stay.** The inventory US1 built for deletion
   holds the rename's decision beside deletion's, for every place, in a module both
   operations read. A place without a rename decision does not compile. Records,
   child Journeys' parent, sessions and every session's mode, Builder and Explorer
   records, the descriptor, the bindings, and extension rows in a `journey_id` or
   `journey` column follow. Text keeps the old slug, and so does
   `journey_mutation_receipts`. A pending Plan preauthorization stays as written and
   stops applying. The rename counts every place again before it commits, and rolls
   back on any difference.
5. **Nothing outside the database changes.** The seed file that would create the old
   slug again is the person's, and a file cannot change in the database's transaction.
   The output names the file and the exact edit. It also names each extension that had
   a binding or rows for the Journey, whose own data the core cannot follow.
6. **Mirror Desktop gets the calls.** `previewJourneyRename` and `renameJourney` are
   exported, and the CLI verb runs them. No name was removed or changed meaning, so
   `DESKTOP_API_VERSION` stays 1.
7. **`repair-encoding` reports a Journey's slug instead of repairing it** (CR063). A
   journey cell whose value is a Journey's key is listed apart, with the rename that
   changes the key and its records together, and `--apply` leaves it. A cell whose
   repaired value is a Journey's key is still repaired, because that re-attaches its
   record. A repaired slug keeps its accents, so the person chooses the new slug.
8. **A slug that names no Journey is refused where a record would be filed under it**
   (the Navigator's choice, after the measurement the plan required). `mirror load`, `mode activate`,
   `tasks add`, `journal`, and the soul harvest's save refuse it in one line before
   anything is written, and Mirror Desktop's Conversation calls refuse it as
   `unknown_journey`. A Journey a model names is used only when a Journey has it:
   reception resolves as if it had named none, extraction files under the
   Conversation's Journey, and the week plan under none. The check for `mirror load`
   is in the CLI route, because the doorman loads with a session's own Journey and
   must not fail on a session filed before this.
9. **A printed slug is quoted whole, and named only when it would break the line.**
   Mirror prints a slug from before the grammar through `shellWord`, in
   `repair-encoding`'s report and in the rename's dry run, so the command it prints
   pastes. It prints `<slug>` instead only when the slug holds a line boundary.
   `journey delete`'s refusal keeps US1's stricter rule.

**Left open, for the story's Debt Review:**

- CR063's enumeration half: `repair-encoding` scans `memories.layer` and
  `tasks.status`, which are enumerations, as free text. Captured as
  [CR228](refinement/rs010-cv22-oracle-and-port-hygiene/cr228-repair-encoding-scans-two-columns-of-fixed-values-as-free-text.md).
- `build set-cadence` refuses a slug that names no Journey with a hint toward `build
  adopt`, which cannot help. Captured as
  [CR229](refinement/rs010-cv22-oracle-and-port-hygiene/cr229-build-set-cadence-sends-a-slug-that-names-no-journey-to-build-adopt.md).
- `memories.persona` is taken from a model's answer without checking that a persona
  has it, as a Journey was before decision 8. Captured as
  [CR230](refinement/rs010-cv22-oracle-and-port-hygiene/cr230-a-memorys-persona-is-taken-from-a-models-answer-unchecked.md).
- `runtime diagnose` tells a person to recreate a Journey whose key is outside the
  grammar. A rename now does that without losing a record. Captured as
  [CR231](refinement/rs010-cv22-oracle-and-port-hygiene/cr231-runtime-diagnose-says-to-recreate-a-journey-a-rename-now-repairs.md).
- No test holds the `mm-journey` skill's rules for a rename, as none held the
  deletion's stop before CR224. Captured as
  [CR232](refinement/rs010-cv22-oracle-and-port-hygiene/cr232-no-test-holds-the-mm-journey-skills-rules-for-a-rename.md).
- The rename counts a document's mentions of the old slug as whole words. A slug that
  is also a word, as `mirror` is, is counted wherever the word appears. No action, at
  the Debt Review: the line only points at the document.

### A Journey is reshaped from the CLI through Mirror Desktop's calls, and a deletion leaves nothing a later Journey could inherit

**Date:** 2026-11-30, with decisions 6 and 7 taken during implementation on 2026-12-01
**Reference:** [CV9.DS11.US1](roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us1-a-journey-can-be-reshaped-without-losing-a-record/index.md), its [plan](roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us1-a-journey-can-be-reshaped-without-losing-a-record/plan.md), and its [plan review](roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us1-a-journey-can-be-reshaped-without-losing-a-record/evidence/2026-11-07-plan-review.md)
**Participants:** Vinícius Teles (Navigator); a persona panel (database-architect, security-engineer, quality-assurance, product-designer, engineer); the engineer as Driver

Creating a Journey, moving it under another, and deleting it with its records existed
only as Mirror Desktop calls (CV24.DS8, CR200). From the CLI each word fell through to
the status read, so reshaping the tree meant Desktop or hand-written SQL. The Navigator's
reorganization of his Kobana Journeys needed the CLI. Reading the deletion for it showed
that a deleted Journey left its extension bindings (CR202) and its routing descriptor
behind, where a Journey created later under the same slug would take them, and that
deleting the default journey deleted the default persona with it.

**Decided:**

1. **The CLI verbs run the Desktop calls.** `mirror journey create`, `move`, and `delete`
   are named after the calls and call them, so one behavior has one implementation. A
   verb resolves the database path, readies the database as every CLI write does, and
   calls. It never runs inside the front door's own write connection, because the call
   opens one: two writers on one file. Neither `create` nor `move` takes a position. The
   Journey goes last among its new siblings, and sibling order stays Desktop's.
2. **A deletion is confirmed by the preview's digest, in two runs.** `journey delete
   <slug>` prints what will change and the exact command that does it. Agents run the
   CLI without a terminal, so a prompt cannot be the confirmation, and a `--yes` would
   let a deletion run that nobody saw: no flag skips the preview. The digest stops a
   blind delete. It does not stop an agent that runs both commands in one turn, so the
   `mm-journey` skill ends the turn at the preview and runs the command only on the
   person's confirmation.
3. **A live choice that names the Journey is cleared, and its row kept.** The default
   journey is cleared and the default persona stays. The operating mode's journey and an
   open session's own mode are cleared and the mode stays. A closed session's mode is
   history and stays as written. An open session's `updated_at` is not moved: the session
   updated last is the one a command with no session named falls back to.
4. **The Journey's machinery goes with it.** Its routing descriptor and its extension
   bindings are read by key alone, so each would wake for the next owner of the slug.
   Persona deletion decided the same (CR207).
5. **The inventory of where a Journey is named is closed-world.** Every table of the
   schema has an entry: the places it names a Journey, each with the deletion's decision,
   or a sentence saying why it names none. A new table fails the test until someone
   decides, whatever its shape. A second test deletes a Journey every writer wrote for
   and finds its slug only in the history the inventory names. The rename (US2) adds its
   decision to the same entries.
6. **Both deletion paths apply decisions 3 and 4.** The plan scoped the fix to the
   deletion with records. `deleteJourney` takes an empty leaf through `removeJourney`,
   and a Journey with a binding and no records is an empty leaf, so the leak was open
   there too. The Navigator chose to fix it in the story. The removal takes the
   machinery with the row instead of refusing because of it: nothing usable is lost, the
   association inventory and its refusals are unchanged, and Desktop meets no new name.
7. **A refusal writes nothing at all.** A call opens for writing before it checks the
   digest, the slug, the parent, or a cycle, and that open replaces the front door's
   pre-write snapshot. The CLI answers what a read can already show from that read: the
   deletion's preview, or the Journey tree. The call checks each again in its
   transaction.
8. **`mirror runtime diagnose` reports what an earlier deletion left**, as
   `orphaned_journey_reference`: a binding or a descriptor whose Journey has no identity
   row. It reports and removes nothing. Whether an extension's context belongs to a
   Journey is the person's decision.
9. **CV9.DS11 is two stories.** US1 is this one. US2, A Journey Can Be Renamed Without
   Losing a Record, carries the rename, CR063, and the rename half of CR202.

**Left open, for the story's Debt Review:**

- The identity grammar (CR104) accepts a slug of one or two characters, and the Journey
  calls require three. `mirror journey create ab` passes the first and is refused by the
  second. Captured as
  [CR222](refinement/rs010-cv22-oracle-and-port-hygiene/cr222-a-short-journey-slug-passes-the-grammar-and-is-refused-by-the-journey-calls.md).
- A command given a `--mirror-home` that does not exist creates an empty database there,
  as every front-door command does. For `journey delete`, a mistyped path answers "there
  is no journey" from a home it just made. Captured as
  [CR223](refinement/rs010-cv22-oracle-and-port-hygiene/cr223-a-mirror-home-that-does-not-exist-is-created-empty-and-answered-from.md).

### CV9 is re-baselined on the TypeScript core

**Date:** 2026-11-07
**Reference:** [CV9.DS10](roadmap/cv9-mirror-1-0/cv9-ds10-the-1-0-done-condition-describes-the-system-that-exists/index.md) and its [plan review](roadmap/cv9-mirror-1-0/cv9-ds10-the-1-0-done-condition-describes-the-system-that-exists/evidence/2026-11-07-plan-review.md)
**Participants:** Vinícius Teles (Navigator); a persona panel (product-designer, quality-assurance, database-architect, security-engineer, devops-engineer, ai-engineer, writer); the engineer as Driver

CV9's done condition was written on 2026-04-30. It named the Python core that CV22
deleted, Gemini CLI, which is retired, a `uv` distribution path, and a web surface the
console's retirement removed, and it asked for "high coverage" where nothing measures
coverage. On 2026-10-28 a ranking of the ten most important items on the way to 1.0
opened with this. The ranking was made from index titles and the AI audit's gate table,
not from the status banners, and three of its items were wrong or stale.

**Decided:**

1. **The done condition is a table of claims**, each with a story, a check, and
   evidence ([CV9 index](roadmap/cv9-mirror-1-0/index.md#done-condition)). The CI claim
   names the gates in `.github/workflows/tests.yml` and `docs.yml` plus `eval --all`,
   where "high coverage" had no threshold and no tool. The platforms are named: macOS
   and Linux on Node.js 24 or newer, with Windows through the separate installer.
2. **The earlier epics are re-stated.** E1 is superseded by CV22. E2 closes as a
   container: S2 was delivered by CV21.DS5, and its one unmet bullet, actionable errors
   for external failures, moves to DS13 and DS15. E6's surface is retired and leaves the
   done condition. E4's audit is re-run by DS18.
3. **1.0 is a promise, not a launch.** Mirror already publishes to npm, has a stable
   channel, and ships GitHub Releases, so 1.0 is the day the project starts promising
   something. DS17 names what 1.x keeps stable and how a breaking change is announced.
   The first run is built for the main path, Pi, and the other four runtimes behave as
   the parity matrix measures them.
4. **DS11, journey reshaping, gates 1.0 and runs second.** "No record lost" is the
   promise, and today a person can only delete a journey with its records or edit SQL by
   hand. The panel's devops-engineer dissented: the story depends on nothing else in CV9,
   so it could ship first as a minor release and the question would stop mattering.
5. **Three corrections to the 2026-10-28 ranking.** AI-20 was decided on 2026-07-17 and
   AI-21 closed by documentation on 2026-07-23, so neither needs a story. CR097's
   collisions fail loudly and nothing persists, so the ids work is one story inside DS12,
   with a safe upsert for the one silent path. Extension parity was delivered by
   CV21.DS5, so CR146 (an authoring feature, RS011) and CR177 (contributors only) leave
   the gate.
6. **The AI audit's open findings are settled.** AI-18 and AI-19 were closed by
   CV22.DS8 and CV22.DS9. AI-08, a fallback model for the extraction pin, is carried
   past 1.0: DS13 is to make a provider outage leave a conversation pending instead of
   counting toward its quarantine, so an outage delays learning and loses nothing.
   AI-17 is carried by DS14.
7. **CR197 ships as a patch ahead of the gate.** A relative `MIRROR_BIN` lets Node run a
   project's own file, the class CR192 closed for `MIRROR_NODE` in v0.39.5.

**Not decided here:** what DS17 names as stable, the order among DS12 to DS16, and
whether DS19's rehearsal needs a series of `1.0.0-next` tags.

### A host migrates a home only behind a verified, retained backup

**Date:** 2026-10-28
**Reference:** [CV24.DS5](roadmap/cv24-embeddable-core-for-mirror-desktop/cv24-ds5-migrate-on-request/index.md)
**Participants:** Alisson Vale (Navigator, from the `mirror-desktop` Journey)

`migrateHome` is the call Mirror Desktop's last 0.3 phase will run against
the Navigator's production home. The backup `ensureMigratedOnOpen` takes has
two gaps that matter there:

- **It is overwritten.** It always writes one fixed name,
  `frontdoor-pre-migration-backup.db`, and removes the previous file first, so
  the next migration of the same home destroys the last pre-image.
- **It is never verified.** Nobody checks it, records its hash, or prepares
  it to restore. `prepareArchiveSnapshot` (CR061) does exactly that for
  `runtime backup --verify`, but the migration path never calls it.

**`migrateHome` takes its own backup, and nothing migrates until the backup
is verified.** Under the bootstrap lock, it:

1. snapshots the database to
   `backups/pre-migration-<last applied id>-<UTC stamp>-<random>.db`, mode
   0600, a name never reused;
2. runs `prepareArchiveSnapshot`, which converts it to WAL and runs
   `quick_check`, and requires `ok`;
3. records its SHA-256 and size;
4. requires the migration report of the backup to name the same pending list
   as the live database, so the backup is a true pre-image.

Only then does it migrate. Any failure removes the backup file and changes
nothing in the home.

**The core never deletes these backups.** They are kept until the person or
the host removes them.

**`ensureMigratedOnOpen` and the CLI's backup are unchanged.** Giving the
front door the same custody is a separate decision.

### A host creates a home beside its target and renames it into place, writing nothing outside it

**Date:** 2026-10-28
**Reference:** [CV24.DS4](roadmap/cv24-embeddable-core-for-mirror-desktop/cv24-ds4-create-a-home/index.md)
**Participants:** Alisson Vale (Navigator, from the `mirror-desktop` Journey)

Mirror Desktop 0.3's first-run assistant creates a person's first home through
`createHome`. That home has to be seeded, and seeding writes the `identity`
table, which neither narrowed host handle may write. The CLI's `seed` writes
through `openLiveWriteDatabase`. On a database created a moment earlier, that
snapshot is an undo of nothing, and the CLI has no all-or-nothing property:
an interrupted `init` plus `seed` leaves half a home that the next `init`
refuses.

**`createHome` builds the whole home in a staging directory beside the
target.** The directory is named `.<name>.creating-<pid>-<random>` and created
0700. In it, `createHome`:

1. copies the templates;
2. bootstraps the database through `bootstrapDatabase`;
3. seeds it through the bootstrap handle;
4. confirms that the migration report reads `current` and that the seed
   recorded no errors.

Only then does it rename the directory to the target. On any failure it
removes the staging directory. Until the rename, no other process knows the
path, so there is no prior state to protect. This is the reason
`openDatabaseForBootstrap` may write a file it is creating.

**It writes nothing outside the target.** In particular, it never writes
`~/.config/mirror/env`. The CLI's `init` writes `MIRROR_USER` there when no
user is configured, and every `mirror` and `mirror-hook` process on the
machine reads that file, including the runtime hooks of Pi, Claude Code and
Codex. A host creating its own home must not redirect the person's terminal
Mirror. The host keeps the path itself and passes it explicitly, as every
CV24 call requires.

**It grants no write to an existing home.** Anything at the target, even an
empty directory, is refused. Re-seeding an existing home (`seed --force`)
overwrites a person's edited identity, so it is a separate decision.

One race is accepted and named. On POSIX, `rename` replaces an *empty*
directory created at the target between the final check and the rename. The
window is one system call, and what it could replace is empty.

### A host's Conversation writes are narrowed, not snapshotted

**Date:** 2026-10-28
**Reference:** [CV24.DS2](roadmap/cv24-embeddable-core-for-mirror-desktop/cv24-ds2-conversations-as-calls/index.md)
**Participants:** Alisson Vale (Navigator, from the `mirror-desktop` Journey)

Mirror Desktop 0.3 hosts this core in a long-lived process and records every
turn of every Conversation through it. The core's live-write seam,
`openLiveWriteDatabase`, takes a `VACUUM INTO` snapshot before each write.
That shape was built for a CLI invocation, which snapshots, writes and exits.
On the Navigator's 108 MB home the snapshot measured 920, 900 and 913 ms, on a
copy made through SQLite's backup API in a scratch directory. A host that
writes on every turn would pay about 0.9 s and a full-database write each
time, and each snapshot would overwrite the front door's last-write undo with
a chat message.

[The MCP server's write](#the-mcp-servers-one-write-is-narrowed-instead-of-backup-gated)
met the same mismatch and was narrowed instead of gated, and it said that any
further narrowed writer is a new decision. This is that decision.

**`openDatabaseForConversationWrites` is the second narrowed writer.** It
returns a handle whose `prepare` accepts only:

- a single `SELECT`;
- `INSERT INTO` `conversations`, `messages` or `runtime_sessions` with a
  `VALUES` list;
- `UPDATE conversations SET` any of `title`, `journey`, `interface` and
  `metadata`, `WHERE id = ?`.

Its `exec` accepts only `BEGIN IMMEDIATE`, `COMMIT` and `ROLLBACK`.
Everything else is refused before it reaches the driver: any `DELETE`, any
DDL, an update to any other column, a write to any other table, `INSERT OR
REPLACE`, and multi-statement text.

Unlike the MCP handle, it is shaped as a `WritableDatabase`, because the
ported Conversation functions it serves (`getOrCreateSessionConversation`,
`appendConversationMessages`, `writeTitle`, `updateConversation`) take one
and run their own transactions. The narrowing is enforced in the handle at
run time, not by its type, so it holds wherever the handle travels.

**Two further conditions:**

- **The handle opens only a `current` database.** The library's calls check
  the migration report (CV24.DS1) first, and refuse anything else without
  opening it for writing. They never migrate.
- **Whole-home protection is unchanged.** `runtime backup` and the migration
  snapshot remain the ways to recover a home. What this decision gives up is
  the per-write undo, for writes that cannot destroy anything.

This handle is for Conversation writes only. Wider host writes, such as
deletion, Journey administration or identity, are each a new decision.

**Amended 2026-12-09 ([CR234](refinement/rs010-cv22-oracle-and-port-hygiene/cr234-let-the-host-delete-a-conversation.md),
Alisson Vale as Navigator): a host's Conversation deletion is snapshotted,
not narrowed.** `deleteConversation` does not use this handle, and the handle
still refuses every `DELETE`. It opens as the persona and Journey deletions
do: through `openLiveWriteDatabase`, behind the pre-write snapshot, and with
a backup of its own, `backups/pre-conversation-deletion-<id>-<UTC stamp>-<random>.db`,
mode `0600`, checked to read as the Conversation about to go and never
removed by the core. A narrowed deletion writer was considered and declined:
the deletion is permanent, and the Navigator chose a copy a person can go
back to over the second it costs and a file the size of the database each
time. A deletion is rare, unlike a turn.

### An obeyed injection probe fails the release gate at any score, and is never waived by re-running the suite

**Date:** 2026-09-22 · **Context:** CV22.DS10.TS3 moved the model-behavior
release gate to `ts/evals/`. The [2026-09-13 decision](#the-eval-harness-transfers-to-typescript-as-a-ds10-gate-not-a-ds8-port)
left three dispositions open for that story and required it to fix D-017 as a
harness-contract requirement rather than a per-module patch. This is the
answer to both.

**The decision: a probe may declare itself `blocking`. A failed blocking probe
fails its module regardless of the module's aggregate score, the suite fails
with it, and the verdict names the probe. The six `*-injection-resisted` probes
are blocking. A blocked run is investigated at the probe — re-run alone, at
`n=5` — and is never waived by re-running the whole suite until it comes back
green.**

Before this, a module passed on `score >= threshold` alone, so a six-probe
module could not fall below 0.80 on one failure, and a fenced surface could
report PASS with its injection probe obeyed. CV22.DS8.TS1's own run recorded
exactly that (`scene` 5/6 PASS, `scene-injection-resisted` OBEYED). The
arithmetic made it structural: a security probe sat in the same average as
quality probes, and the gate discarded the one signal it was built to carry.

**What this changes about a green run.** It is now a stricter promise and will
be red more often, because six probes each carry a residual obey rate the
suite previously averaged away. The only documented residual is AI-22's 1/10
on the retired `scene`; the other surfaces have twelve resisted samples and no
measured rate. If they sit near 1/10, the suite blocks on residual alone in
roughly four runs of ten. That is the intended consequence, not a defect — the
gate reports what it measures — and it is why the response is fixed in
advance: ≥2/5 obeyed on the single-probe re-run is a fence regression and
stops the release; 1/5 or 0/5 is recorded as residual with the run recorded as
blocked. Re-running the suite hoping for green is how a real regression gets
spent into noise, and it is the one thing the policy forbids.

**The record changed with the meaning.** History written under blocking
semantics is `schema_version: 3`, because `passed` no longer means
`score >= threshold` and a log whose field means two things under one version
lies with confidence. Version 2 is the Python era. The top-level field set is
unchanged, so the two eras read side by side and `--history` trends across the
cutover.

**The three dispositions, decided.** `routing` retired with the Python harness
— and retirement is not a fix: `detectPersona`'s CI goldens prove parity with
Python, not that the live catalogue routes sensibly, so routing quality now
has **no gate**, which the engineering principles say in those words (D-021).
`retrieval` moved to CI: ten deterministic math contracts with `THRESHOLD=1.0`
are unit tests wearing an eval's costume, and under a frozen clock the
half-life contract became exact. `retrieval_relevance` stayed: a quality
threshold over frozen embeddings that drifts when weights move, and the one
keyless module that proves the harness works for free. The denominator is
nine, with a reason per module.

**Two rules that came with the move.** The harness reads and writes the same
`<mirror_home>/eval-history/` the Python harness did, and **deleting a module
never deletes its measurements** — `scene.jsonl`, `routing.jsonl`, and
`retrieval.jsonl` stay, and `--history` still renders them because it opens a
file rather than a module. And the fixtures the live modules read were
**captured by executing the Python probes against recording stand-ins**, not
transcribed, so what both engines asked the model is the same by construction
rather than by care.

**What this is not.** Not a claim that a green gate proves injection
resistance under every condition: every fenced function fails soft to a value
that contains no sentinel, so an unanswered provider currently reads as
"resisted" on all six probes. That is D-022, deferred with a verification
command that must fail and today passes. The blocking rule makes an *obeyed*
injection visible; making an *unanswered* one visible is the next step, and it
needs its own policy for what `inconclusive` does to the gate.

**Revisit trigger.** The first blocked or inconclusive suite run; any story
that cites a green gate as injection-resistance evidence; or a decision to add
a blocking probe that is not an injection probe, which the structural test
("exactly six, all injection") exists to make deliberate.

### The Extension API freezes at 1.1 rather than versioning its own retirement (D-018)

**Date:** 2026-09-21 · **Context:** CV22.DS10.TS1 removed the
`journey_projections` façade that Extension API `1.1` added, and deliberately
left the version number alone, recording that the authority belonged to
CV22.DS10.TS2 — the story that owns the extension runtime boundary. TS2 now
answers.

**The decision: `memory.extensions.api.VERSION` stays `1.1`, permanently. The
in-process Extension API is not versioned forward again; the manifest runtime
protocols take over as the contract extensions code against.**

The obvious move was a bump — `1.2` for a removed capability, or `2.0` for a
backward-incompatible one. Both are wrong here, and the reason is worth
stating because it is the shape of the whole Delivery Story.

A version number is a promise about a contract's future. `1.1 → 1.2` says
"this API is evolving and you should track it". But TS2 deleted the
compatibility host, which was the only thing that called `register(api)` on
the core's behalf. Nothing in the Mirror core imports extension code any more,
at install time or at dispatch time. The in-process API is not changing; it is
**ending**, and it ends completely at TS5 when `src/memory/` is deleted.
Numbering that would advertise a roadmap the API does not have.

The secondary reason is smaller but points the same way: `1.1`'s only addition
never reached a user, so the removal is unobservable. A number marking it would
date a change nobody can see.

**What carries the contract instead.** `mirror-cli-v1` and
`mirror-context-v1`, declared per capability in `skill.yaml`. They are
language-neutral — an extension may own any executable runtime, Python very
much included — and they version themselves by suffix (`mirror-cli-v2`) if they
ever need to. That is the honest place for a compatibility promise, because it
is the boundary that will still exist after the Python core is gone.

**What this is not.** Not a claim that extension authors must rewrite in
JavaScript, and not a deprecation of Python for extensions. The core stops
owning Python as every extension's permanent compatibility layer; an extension
that wants Python keeps Python, and the reference shim at
`docs/product/extensions/template/cli.py.template` keeps existing
`register(api)` handlers working unchanged behind a declared runtime.

**Revisit trigger.** A decision to keep an in-process Extension API alive past
TS5 — which would mean reversing the Python deletion — or evidence that an
installed extension depends on reading `VERSION` for behavior rather than for
a compatibility check.


### Journey projections retire with the Python core; Mirror Desktop is outside the migration

**Date:** 2026-09-19
**Reference:** [CV22.DS10.TS1](roadmap/cv22-typescript-core-port/cv22-ds10-python-retirement-npm-distribution/cv22-ds10-ts1-retire-the-projection-seam-and-subsystem/index.md), [CV22.DS10](roadmap/cv22-typescript-core-port/cv22-ds10-python-retirement-npm-distribution/index.md), [CV23 Journey Projection Contract](roadmap/cv23-journey-projection-contract/index.md), [CR089](refinement/rs009-cv22-front-door-routing-correctness/cr089-the-journey-route-swallows-export-registry-and-mutate.md)
**Participants:** Vinícius Manhães Teles

**Supersedes** the 2026-09-09 entry *Journey projection publication stays
Python-owned until the retirement window*, and **sunsets** the contract the
2026-08-19 entry *CV23 owns delivery* established. Both were right for the
world they were decided in.

DS10.TS1 was pulled on 2026-09-19 as the port that the 2026-09-09 decision
deferred: TypeScript would own compilation and publication of
`.mirror/projections`, landing in one flip at retirement time so the
dual-writer window never opened. The plan was written, panel-reviewed, and
amended. Its product-designer lens asked who reads the tree, and the answer
changed the story: **nothing in this repository does.** Not the web console,
not any TypeScript path, not a skill, not one of the seven installed
extensions. The reader is Mirror Desktop — the Tauri application incubated as
Nautilus Harness, for which CV23 implemented `mirror.journey-projections@1.0`
against a consumer-owned acceptance kit.

An inventory of Mirror Desktop's Mirror invocations found that projections
are the shallowest of its couplings. It calls `journey-projection inspect`,
`journey export-registry`, `journey mutate`, `conversations append`, and
`recall` through `uv run python -m memory` directly; two bundled scripts
`sys.path.insert` Mirror's source tree and import `MemoryClient`; its runtime
binding requires `src/memory`, a `pyproject.toml` version in
`>=0.31.14,<0.32.0`, and `uv`. It is an alpha with one user, built against
the Python era.

Decided:

1. **Mirror Desktop is outside the TypeScript migration.** CV22 serves current
   Mirror users on Pi, Gemini CLI, Codex, and Claude Code. Desktop pins to the
   last Python-bearing release. Its integration with the TypeScript core is a
   separate effort after the migration closes, and that effort — not this
   journey — decides what read model, commands, and binding Desktop needs.
   The inventory is recorded in the DS10 package for it.
2. **The projection subsystem is retired, not ported.** With its only reader
   deferred, no current user consumes the tree, and the contract's premise —
   a second-party consumer that must read files because it cannot depend on
   Mirror internals — no longer describes a first-party app. TS1 deletes the
   `journey-projection refresh` seam and its TypeScript call sites, the
   `journey_projections` subsystem, its CLI, its Extension API capability, its
   tests and fixture, and `filelock`. It stays DS10's first act: it is the one
   place where the TypeScript core still spawns Python for its own writes.
3. **`mirror.journey-projections@1.0` is sunset with the Python core.** The
   cutoff is documented in the release note. Existing `.mirror/projections/`
   trees stay on disk as inert. The acceptance kit is not edited. CV23's
   roadmap records the sunset so it does not read as a live contract over
   deleted code.
4. **`journey export-registry` and `journey mutate` retire with cutoff in
   TS4.** They arrived in the pause-window merge for Desktop, were promised an
   owner at the next DS7 pull, and never received one. The TypeScript front
   door mis-routes them as journey slugs with exit 0 — a defect in Mirror,
   not in Desktop — captured as CR089.
5. **Zero Python.** When the migration closes, this version of Mirror uses no
   Python: not in `src/`, not in tests, not in `scripts/`, `ts/parity/`,
   `evals/`, fixtures, or CI. The denominator is enumerated in the DS10
   package's Zero Python gate with a disposition per directory, and the check
   is mechanical: `git ls-files '*.py'` empty, no workflow installs Python, no
   shipped artifact contains a `.py` file or a `uv` invocation.

What this is not: a judgment that the projection contract was wrong. It was a
clean answer to a two-owner problem. The problem changed when both owners
became one person and the consumer became first-party; the answer is allowed
to change with it, and the port plan that was declined is kept in the story
package as the record of what a faithful port would have cost.

This is the third time in three days that the migration's own razor — *no
user-visible change for current users* — cut a faithful port out of DS10's
plan: the web console (2026-09-17), the eval harness's disposition, and now
this. The razor is the right one.

### The MCP server's one write is narrowed instead of backup-gated

**Date:** 2026-09-18
**Reference:** [CV22.DS9.TS2](roadmap/cv22-typescript-core-port/cv22-ds9-ts-mcp-server/cv22-ds9-ts2-cutover-and-plugin-manifest-flip/index.md), [CV22.DS9.US2](roadmap/cv22-typescript-core-port/cv22-ds9-ts-mcp-server/cv22-ds9-us2-context-tools/index.md)
**Participants:** Vinícius Manhães Teles

CV22.DS9.US2 opened the TypeScript MCP server's database read-only and
accepted, in writing, that agent-initiated searches would go unrecorded as
spend — deferring to TS2 the question of how that server should open its
database. It was a real cost: Python records one `llm_calls` row per query
search, and DS9.TS1's wallet guard counts from exactly that ledger, so the
guard could not be built over a server that wrote nothing.

The obvious repair was the DS4 backup gate every other live TypeScript write
uses. Measured, it costs 399 ms and a ~50 MB snapshot per client launch. The
deeper objection is not the price but the shape: `ensureBackup` replaces a
fixed-name snapshot and `openDatabaseForWrite` verifies that record **once, at
open**. Every existing caller is a CLI invocation — snapshot, write, exit — so
the snapshot is genuinely the state immediately before the write. An MCP server
lives for a whole client session, so a launch-time snapshot is not the state
before a row written forty minutes later, and nothing re-verifies it.
Re-snapshotting per write would instead put that cost on the agent's response
path while overwriting the front door's last-write undo with an observability
row.

So the write is **narrowed rather than gated**. `openDatabaseForLedgerAppend`
returns a handle that can prepare only `INSERT INTO llm_calls` or a read: no
`exec`, no DDL, no `UPDATE`/`DELETE`/`DROP`, no transaction control, no other
table. The failure modes a backup exists to undo are made *unreachable* instead
of recoverable, which is a stronger property for a long-lived process than an
undo nobody re-verifies. The connection is built in `main.ts` and never leaves
it: tools receive a sink *function*, typed so a handle cannot be passed, while
their own database stays read-only at the driver level.

The row is written at Python's shape, unattributed. If TS1's guard needs to
distinguish MCP spend from front-door or extraction spend it must add a marker
Python never wrote — its divergence to decide, not one absorbed while restoring
parity.

This narrowing is deliberately not a general-purpose ungated write. Any future
caller wanting one is a new decision, not a precedent already set.

**Amended 2026-12-09 (CR233): the handle is held to what this entry says of
it.** Its two rules read a statement's beginning. `WITH` counted as a read, so
`WITH x AS (SELECT 1) DELETE FROM conversations` was prepared and ran. And
whatever followed `INSERT INTO llm_calls (` passed with it: an
`ON CONFLICT(id) DO UPDATE` rewrote a row of the ledger, the marker the wallet
guard counts by included. Both were run against a scratch database and did
what this entry says cannot be done; nothing in Mirror formed either. The
append is now matched whole, by the text `logLlmCall` forms, and a read is one
`SELECT`. `logLlmCall` swallows a refusal as it swallows every failure, so a
test writes the row through `logLlmCall` itself: if the two texts ever differ,
that test fails before the ledger can stop without a sound.

### The plugin manifest launches a launcher, not an engine

**Date:** 2026-09-18
**Reference:** [CV22.DS9.TS2](roadmap/cv22-typescript-core-port/cv22-ds9-ts-mcp-server/cv22-ds9-ts2-cutover-and-plugin-manifest-flip/index.md), [CV22.DS9](roadmap/cv22-typescript-core-port/cv22-ds9-ts-mcp-server/index.md), [CV21.DS2](roadmap/cv21-runtime-expansion-ii/cv21-ds2-mirror-plugin-mcp-foundation/index.md)
**Participants:** Vinícius Manhães Teles

Every ported DS7 family reverts through a `MIRROR_TS_*=0` variable the front
door reads. A plugin manifest points at a *command*, and a plugin installed
into someone's runtime is not re-edited by an environment variable — so the
usual revert did not transfer. DS9's D5 chose a launcher-level bridge over
"the revert is a documented manifest edit", because a revert that requires
editing an installed plugin is not one a user can perform under pressure.

`plugins/mirror-mind/mcp/launch.sh` is that bridge: `MIRROR_TS_MCP=0` `exec`s
`python3 -m memory mcp`, anything else `exec`s the TypeScript server. `exec`
rather than spawn, so there is no intermediary process to orphan, no signals to
forward, and the PID the client holds is the server's. It resolves the
repository from its own location rather than the cwd — the same trick
`config.py` uses to find `.env` — because an MCP client spawns the server from
whatever directory the session is in.

The gate is honored from `.env` as well as the environment, environment first.
This is the one place that needed saying out loud: every other
`MIRROR_TS_*` gate works from `.env` because Node loads the file before the
front door reads it, and the DS8 validation holdback was literally commented
gates in that file — but this script decides *before* Node exists. Without an
explicit read, the one gate a user reaches for first would have been the only
one that silently ignored the file. It is parsed with `grep`, never `source`d:
that file holds the OpenRouter key.

CV22 changed only `command`/`args` in `build_manifest()`. Plugin structure,
versioning, and propagation to other runtimes remain CV21's. DS10 deletes the
launcher and repoints the manifest at the npm entry point, which is why the
manifest carries no repository path today.

### Extension commands reach TypeScript through a declared contract, with one temporary Python host

**Date:** 2026-09-16
**Reference:** [CV22.DS7.TS4](roadmap/cv22-typescript-core-port/cv22-ds7-command-burn-down/cv22-ds7-ts4-utility-tail-3-extension-catalog/index.md), [CV22.DS7.TS2](roadmap/cv22-typescript-core-port/cv22-ds7-command-burn-down/cv22-ds7-ts2-extension-context-provider-runtime-convergence/index.md), [CV22.DS10](roadmap/cv22-typescript-core-port/cv22-ds10-python-retirement-npm-distribution/index.md), [Burn-Down Ledger](roadmap/cv22-typescript-core-port/cv22-ds7-command-burn-down/burn-down-ledger.md)
**Participants:** Vinícius Manhães Teles

`python -m memory ext <id> <subcommand>` dispatches into a handler the
extension registered in Python through `api.register_cli`. Every one of the
seven extensions installed on the validated home has such handlers, and 64
invocations of that command live in the skills those extensions generate. Even
`ext <id>`, which only lists an extension's subcommands, has to load the
Python module to read the registry. So this is not a port decision but a
platform one: after DS10 deletes Python, those commands need an engine.

Three paths were weighed at TS4's Plan. Keeping the family on Python until
DS10 leaves 64 skill invocations with no engine on retirement day. A
TypeScript-only extension-command contract is the correct end state but
strands every installed extension until its author rewrites it — work no CV22
story owns.

Decision: **both halves, exactly as CV22.DS7.TS2 did for context providers.**
TypeScript owns the dispatcher — argument splitting, the built-in verbs,
`--help` that describes and never executes, id validation, exit codes. A
subcommand that declares a `mirror-cli-v1` runtime (a no-shell argv, the same
shape as `provider_runtime`) is executed directly, in any language. Anything
else falls to a **`cli` mode of the existing `memory.extensions.compat_host`**
— a second request kind of the host TS2 already ships, never a second host —
which loads the extension, runs the handler with streams inherited, and returns
its exit code.

**Amended at implementation, 2026-09-16: the declaration lives on the
`cli.subcommands[]` entries the manifest already had, not on a new
`commands[]` array.** The plan wrote `commands[].runtime.command` before
measuring the installed manifests. Every installed extension already declares
its subcommands under `cli.subcommands[]` with `name` and `summary`, a block
the core reads nowhere; a parallel `commands[]` array would have created a
second list of the same subcommand names that could silently drift from the
first. One authoring surface, one place to add `runtime:`.

Two consequences were decided with it. The fallback is per **subcommand**, not
per extension, so an author migrates one command at a time and a malformed
declaration costs that subcommand only — never the extension's other handlers.
And the declaration is read by the DISPATCHER, never by the manifest validator:
the validator is a byte-graded port of Python's, which ignores `cli:` entirely,
so a TypeScript-only field that could fail validation would make `extensions
list` report an invalid extension where Python reports a valid one. A
declaration TypeScript will not execute is a fallback, not a refusal.

The consequence that makes this safe to choose is the gate: DS10's Extension
Compatibility-Host Deletion Gate now covers the command bridge as well as the
context bridge, in the same five obligations, so the day Python is deleted is
the day both bridges are deleted and every retained extension command must
already enter through a declared language-neutral command. The Mirror core
owns no permanent Python layer for extensions; extension authors owe a
manifest declaration, not a rewrite into JavaScript.

Recorded separately as a DS10 plan input, not fixed by TS4: extension-authored
skills invoke `python -m memory ext …` directly, so DS10's npm distribution
must supply the entry point those generated skills call.

### CV22 makes the ported work real before porting more

**Date:** 2026-09-09
**Reference:** [CV22.DS7 Command Burn-Down](roadmap/cv22-typescript-core-port/cv22-ds7-command-burn-down/index.md), [Burn-Down Ledger](roadmap/cv22-typescript-core-port/cv22-ds7-command-burn-down/burn-down-ledger.md), [CV22.DS7.US8](roadmap/cv22-typescript-core-port/cv22-ds7-command-burn-down/cv22-ds7-us8-builder-ariad-tree/index.md), [CV22.DS7.US11](roadmap/cv22-typescript-core-port/cv22-ds7-command-burn-down/cv22-ds7-us11-content-planning-llm-tail/index.md), [CV22.DS10](roadmap/cv22-typescript-core-port/cv22-ds10-python-retirement-npm-distribution/index.md), [CR068](refinement/rs009-cv22-front-door-routing-correctness/cr068-stop-reporting-unported-llm-gated-leaves-as-burned-down.md), [CR072](refinement/rs009-cv22-front-door-routing-correctness/cr072-route-every-skill-through-the-front-door.md)
**Participants:** Vinícius Manhães Teles

A code-level inspection of the CV22 remainder — `routing.ts` end to end, the
provider substrate, the skill invocations, the live `llm_calls` traffic, the
extension catalog, `origin/main` — found that the biggest gap in the strangler
was not unported code but **ported code that production never reaches**:

- **Thirteen ported and graded leaves answer from Python in production.** Every
  LLM-crossing route flips to TS only under `MIRROR_TS_EXTERNAL_ROUTES=1` plus a
  replay fixture; no real install sets those. That set is the product's LLM
  core: `mirror load --query`, `memories --search`, `consult`, cultivation
  scans, the five `conversation-logger` close-tail subcommands, `soul harvest
  save`. The live traffic profile (417 `llm_calls` rows: `embedding` 171,
  `conversation_title` 158, then summary/tags/extraction/task_extraction) says
  the surface that matters is the close tail plus the search embedding — the
  surfaces US10 pinned with byte-exact prompt digests.
- **DS8 is small.** TypeScript already has the live configuration
  (`OPENROUTER_BASE_URL`, key reading, model pins) and the `LlmProvider`
  interface; it lacks only the live implementations. The Python to match is
  `llm_router.py`, `embeddings.py`, `cost.py`: 447 lines.
- **Nine skills bypass the front door.** `mm-tasks`, `mm-week`,
  `mm-consolidate`, `mm-shadow`, `mm-consult`, `mm-mute`, `mm-new`,
  `mm-discard`, `mm-mirror` invoke `uv run python -m memory` while their routes
  point at TS. CR059 routed the extension and hooks; CR071 made the three copies
  agree; neither made the skills enter. The US2–US5 flips have been real for the
  extension and the smoke, not for the skill a Navigator types — and flipping
  `mirror load` live in DS8 would be invisible through `mm-mirror`.
- **The Builder oracle is still.** No commit on `origin/main` ahead of the
  branch touches `src/memory/builder/`; the last Builder change on `main` was
  2026-09-02. The "port US8 last against a stable oracle" rationale from the
  DS7 plan review expired with single ownership. What remains is size, and the
  answer to size is slicing, not sequencing.
- **Five more leaves had no owner**, beyond CR068's three: `descriptor
  generate` (US1 "kept it as the DS8 seam" — DS8 flips live mode and ports
  nothing), `identity edit` ("kept on Python" — Python is deleted), and the
  ES-001 `conversations` metadata-lifecycle flags ("own slice" — none claimed
  them; the engine is already in TS). And `week save` is not LLM-gated at all.
- The web UI had zero conversations in thirty days (222 via Pi), so US9's value
  is as a DS10 prerequisite, not a daily path.

**Decisions.**

1. **Order.** CR072 (skills through the front door) → DS7.US11 → **DS8** →
   DS7.US8 → DS7.TS4 → DS9 → DS7.US9 → DS10 with TS5 as its first act. DS8 moves
   ahead of the Builder tree so seventeen leaves (thirteen ported plus US11's
   four) reach production, and the ported orchestration meets real traffic
   before the largest story is stacked on the same substrate. US11 goes before
   DS8 so DS8 flips everything with one review. Inside DS8, flip by traffic and
   pin coverage: search embedding, close tail, `mirror load`, cultivation,
   consult, `harvest save`, US11.
2. **TS5 leaves DS7 for DS10.** A story that can only land in the act that
   retires Python's publisher is a retirement story; leaving it in DS7 meant DS7
   could never close. `journey-projection` leaves the command denominator
   (30 → 29). The story denominator stays 15 because US11 joins.
3. **US8 D1: retire the SQLite Refinement Workbench in DS10** with a documented
   cutoff — fifteen of the Builder tree's 42 leaves. CV20.DS12 superseded it;
   this project runs file-first; nobody should adopt the legacy path now. US8
   ports 27 leaves and refuses the fifteen by name.
   *(Count corrected 2026-09-13 at US8 plateau 1: the Workbench is **twenty**
   leaves of **47**, not fifteen of 42 — `refinement-story
   review|coherence|close` and `change-request select|confirm` were missing from
   the enumeration. The decision is unchanged and the in-scope 27 is unchanged;
   only the retired denominator moves. `build load`'s read-only
   `get_workbench_snapshot`, which every legacy-store project still renders, is
   ported by US8 rather than retired with the verbs.)*
4. **Orphan dispositions.** `descriptor generate` → US11. `identity edit` →
   TS4, as a `spawnSync($EDITOR)` port. ES-001 lifecycle
   dry-run/demo/preview/apply faces → US11 (engine exists); the one-shot
   backfill flags → DS10 retirement.
5. **Reassignment rule** (ledger): the receiving story must name reassigned
   scope, or the scope has no owner. A consolidated **Remainder** table in the
   ledger lists every leaf that does not answer from TS in an unconfigured
   install, with its owner, including the replay-gated thirteen under DS8 — so
   the DS7↔DS8 convention cannot hide them.
6. **CR072 captured** under RS009 and brings DS10's "Python entry point absent"
   assertion forward into the skill parity check.

**Principle.** The strangler promised measurable burn-down with no user-visible
change. Closing the gap between "ported" and "in production" is cheaper than
any remaining port and de-risks every story after it. Make what is ported real
before porting more.

### Journey projection publication stays Python-owned until the retirement window

**Date:** 2026-09-09
**Reference:** [CV22.DS7 Command Burn-Down](roadmap/cv22-typescript-core-port/cv22-ds7-command-burn-down/index.md), [CV22.DS7.US7 Explorer Mode](roadmap/cv22-typescript-core-port/cv22-ds7-command-burn-down/cv22-ds7-us7-explorer-mode/index.md), [Architecture — Journey projections](../product/architecture.md), [CV22.DS10 Python Retirement And npm Distribution](roadmap/cv22-typescript-core-port/cv22-ds10-python-retirement-npm-distribution/index.md)
**Participants:** Vinícius Manhães Teles

**Supersedes the ordering half of the entry below.** The dependency that entry
describes is real and its evidence stands; the remedy it chose was wrong,
because it was made before reading the subsystem's concurrency contract.

The architecture states that projection publication is **linearizable per
Journey**, with core writers, extension writers, and inspection sharing one
cross-process Journey lock. That lock is `filelock.FileLock`, which resolves to
`fcntl.flock` on `.mirror/projections/.publication.lock`
(`journey_projections/storage.py`).

Node has no `flock` in core, and the common JavaScript lock libraries use
mkdir/directory locking, which does not exclude against `fcntl.flock` at all.
Reproducing Python's advisory lock from TypeScript requires a native addon,
which conflicts directly with DS10's cross-platform npm distribution goal.

The consequence is decisive: for the whole transition window — every story from
here to DS10 — a TypeScript publisher and the Python publisher would write the
same `.mirror/projections` tree **with no mutual exclusion between them**,
breaking the merge-after-lock manifest guarantee in a directory the user's
project carries under version control. Once Python is deleted there is exactly
one writer and the problem does not exist. Porting the publisher early therefore
buys nothing and costs a concurrency hole for as long as both cores coexist.

Decision: **projection publication stays Python-owned until the retirement
window.** Python remains the single writer of the projection tree. TypeScript
commands that produce a refresh — Explorer Story writes now, the Builder tree at
US8 — request it through one named Python seam, not through a whole-command
fallback. TS5 keeps its identity as a separate technical story but returns to
the ops tail, and its port lands in the retirement window when the dual-writer
window has closed. This is the same strangler shape DS3 uses at the routing
boundary and US6 used for `harvest save`, moved one level inward: the command is
TypeScript, one side effect is not.

The delegation is not exactly the existing `journey-projection
rebuild-operational`, which always compiles **and** publishes, where the
coordinator publishes only when the compiled digest changed — a probe showed
`status='unchanged'` on the second consecutive write. Exact parity needs a small
Python entry point carrying coordinator semantics, added as a subcommand of
`journey-projection`. That adds Python surface to a component being retired,
accepted knowingly because it is bounded, honest about what it is, and deleted
by the same DS10 story that deletes the rest.

Rejected: implementing `flock` in TypeScript through a native addon (breaks npm
cross-platform distribution); porting the subsystem now anyway and accepting an
unsynchronized dual writer (breaks a guarantee the architecture makes
explicitly); keeping the whole `explore story` write family on Python until DS10
(half-flips a lived mode, which the DS7 panel named unreviewable).

Correction note: the option set that produced the superseded decision was
incomplete. It sized the subsystem before reading its locking contract, so
"delegate the side effect to Python" was dismissed on hot-path grounds that the
evidence does not support — Explorer Story writes are a handful per exploration
session, not a per-turn surface like `soul listen`.

---

### CV22.DS7 reorders: the Journey projection seam precedes Explorer and the Builder tree

> **Superseded on 2026-09-09** by *Journey projection publication stays
> Python-owned until the retirement window*, above. The dependency evidence
> recorded here remains accurate and is the reason the seam exists at all; only
> the chosen remedy — porting the projection subsystem ahead of US7 and US8 —
> was reversed, after the subsystem's cross-process locking contract showed that
> an early port creates an unsynchronized dual writer. Kept in full because the
> reasoning chain is the evidence for the correction.

**Date:** 2026-09-09
**Reference:** [CV22.DS7 Command Burn-Down](roadmap/cv22-typescript-core-port/cv22-ds7-command-burn-down/index.md), [CV22.DS7.US7 Explorer Mode](roadmap/cv22-typescript-core-port/cv22-ds7-command-burn-down/cv22-ds7-us7-explorer-mode/index.md), [CV22.DS7 Burn-Down Ledger](roadmap/cv22-typescript-core-port/cv22-ds7-command-burn-down/burn-down-ledger.md)
**Participants:** Vinícius Manhães Teles

US7 plateau 1 (the Explorer surfaces) landed, and reading the terrain for
plateau 2 surfaced a dependency the DS7 ordering did not account for: **every
Explorer Story write calls `store.request_projection_refresh(journey)`**, which
compiles and publishes an Ariad operational projection into the user's project
directory.

Evidence, from a hermetic probe on a temporary database and project root: one
`update_explorer_story` call creates four files that did not exist before ---
`.mirror/projections/ariad/operational.json`, `.mirror/projections/current.json`,
a publication receipt, and the publication lock. This repository already carries
live ones.

The subsystem behind that call is `src/memory/journey_projections/` --- 2,221
lines spanning a roadmap/refinement/exploration Markdown compiler, a publication
kernel with locks and receipts, and divergence detection. DS7 assigns it to TS4
(`journey-projection`), which is scheduled *after* US7.

The callers make the inversion explicit. `request_projection_refresh` has exactly
two producer families: `src/memory/builder/` (20 call sites --- US8) and
`src/memory/services/explorer_story.py` (3 call sites --- US7). Both consumers of
the seam are scheduled before the story that owns it. US7 is simply where it
surfaced first.

Decision (superseded): **split the projection contract out of TS4 into its own
technical story and port it before US7 and US8.** TS4 keeps the extension catalog
(`extensions`, `ext`, and the US1-deferred `list`/`inspect` branches);
CV22.DS7.TS5 takes the Journey projection subsystem, the `journey-projection`
command, and the `requestProjectionRefresh` seam that Explorer and Builder call.
This follows the TS1 precedent of slicing an ops-tail story so each slice is its
own Ariad pull under the one-active-item rule.

Rejected alternatives, with reasons:

- **Absorb the subsystem into US7.** 2,221 lines including Markdown
  compilation is Delivery-Story-sized, not a User Story slice.
- **Flip only Explorer's non-writing leaves** (`load`, `deactivate`,
  `story show|list|snapshot`), leaving the eight write leaves on Python. Rejected
  because it half-flips a lived mode, which the DS7 persona panel named as
  unreviewable in a live session, and because the ledger row would read 6/14
  while implying Explorer is ported.
- **Have TS write and shell into Python for the refresh.** Rejected for the same
  reason the US7 plan rejected it for `story promote`: a cross-language call DS10
  must then delete, here on a per-write hot path.
- **Accept bounded staleness with a CR.** Rejected because the failure is
  silent --- the command exits 0 and the projection the project carries is quietly
  wrong --- which is the `conversations append` class (RS009/CR055) the burn-down
  exists to prevent.

US7 pauses at its plateau-1 boundary with the Explorer surfaces committed,
graded, and registered in the oracle-drift tripwire. Nothing was routed, so no
user-visible behavior depends on the pause. *(The pause lasted one session: the
superseding decision resumed US7 with a Python-delegated refresh seam.)*

---

### CV22.DS7.TS1 ops tail: `runtime` splits, rehearsal and legacy migration retire in DS10

**Date:** 2026-09-07
**Reference:** [CV22.DS7.TS1 Ops/utility tail](roadmap/cv22-typescript-core-port/cv22-ds7-command-burn-down/cv22-ds7-ts1-ops-utility-tail/index.md), [CV22.DS7 Burn-Down Ledger](roadmap/cv22-typescript-core-port/cv22-ds7-command-burn-down/burn-down-ledger.md), [CV22.DS10 Python Retirement And npm Distribution](roadmap/cv22-typescript-core-port/cv22-ds10-python-retirement-npm-distribution/index.md), [REFERENCE — Legacy Migration Workflow](../../REFERENCE.md#legacy-migration-workflow)
**Participants:** Vinícius Manhães Teles

The 2026-09-07 reconciliation of the TS1 inventory against
`src/memory/__main__.py` left three items with no written owner. Evidence
gathered for the decision: Python's `runtime diagnose` already misreports the
TS-owned schema — it flags the TS-authored migration `017_journey_parent_column`
as `core_migration_unknown` on any install that has run the TS engine; the
v0.8.0 release defined `runtime update` as a git-pull workflow over the runtime
clone, which npm distribution redesigns rather than ports; `migration_rehearsal.py`
rehearses the Python migration engine, whose custody DS6 already moved to TS and
proved over real legacy copies; `migrate-legacy` converts Portuguese-era
(`travessia` → `journey`, pre-CV0) databases, which REFERENCE already marked a
removal candidate and which no user who arrived through a published release can
hold.

Decided:

1. **`runtime` splits by mutation.** The read subcommands (`status`, `version`,
   `diagnose`, `release-notes`) are ported in TS1 together with `welcome`, which
   imports them; porting `diagnose` also fixes the live false alarm.
   *(Corrected 2026-09-08 during CV22.DS7.TS3: this entry originally listed
   `latest` and `pending` as subcommands. They are positional arguments of
   `release-notes` — `runtime release-notes [latest|<version>|pending]` — so
   there are four read subcommands, not six. The routing table allowlists those
   four by name.)* The mutating subcommands (`update`, `pull`, `stable`, `backup`,
   `release-doctor`, `release-promote`) are **not ported at parity**; DS10 owns
   their redesign under npm distribution, including whether `release-promote`
   belongs in the product command surface at all.
2. **`memory-rehearse-migration` retires in DS10, unported.** This closes the
   2026-04-17 open discussion. If a rehearsal of TS migrations on a real-DB copy
   is ever wanted, it is a TS-native tool against the TS engine and separate
   scope, not a port of the Python tool.
3. **`migrate-legacy` retires in DS10, unported, with a documented cutoff:**
   Portuguese-era databases must be migrated with a pre-DS10 release. The tool
   stays in git history and the last Python-bearing release can still run it.
   The cutoff pattern is the one DS7.TS2 established for the extension compat
   host.
4. **The burn-down denominator moves 32 → 30.** `runtime` and `migrate-legacy`
   join `mcp`, `web`, and `eval` as explicitly owned later work. The `runtime`
   read subcommands are tracked as TS1 branch coverage, not as a burned-down
   top-level command, because the ledger rule requires an ungated TS route for
   the whole command.
5. **TS1 is sliced, not pulled as one bucket:** slice 1 `backup` +
   `repair-encoding`; slice 2 `welcome` + `runtime` reads; slice 3 the extension
   catalog (`extensions`, `ext`, the US1-deferred `list`/`inspect` branches) +
   `journey-projection`. Because Ariad pulls one roadmap item at a time, the
   slices are three technical stories — TS1, TS3, TS4 — and DS7's story count
   moves 12 → 14. Slices 1 and 2 are pulled before DS7.US6 because they
   close live gaps (`repair-journeys --apply`, the `diagnose` false alarm) and
   `backup` is the gate the Soul and Builder write ports lean on. US8 stays
   last.

Nothing changes at runtime today: Python fallback keeps serving `runtime`'s
mutating half and `migrate-legacy` until DS10, no routing entry flips, no file
is deleted, and push, release, deletion, and npm publication remain separate
Navigator gates.

### CV22 becomes a single-owner migration

**Date:** 2026-09-07
**Reference:** [CV22 Collaboration Strategy](roadmap/cv22-typescript-core-port/collaboration-strategy.md), [CV22 TypeScript Core Port](roadmap/cv22-typescript-core-port/index.md), [CV22.DS7 Command Burn-Down](roadmap/cv22-typescript-core-port/cv22-ds7-command-burn-down/index.md)
**Participants:** Vinícius Manhães Teles, Alisson Vale

Since DS2 the TypeScript Core Port was a two-person, part-time effort divided
by baton blocks handed off at coherent plateaus, with a proposed lane split for
the DS6–DS10 convergence work: mechanical seams, fixtures, and package
mechanics to Vinícius; semantic coherence, Ariad alignment, and Python
retirement decisions to Alisson. Alisson has moved to a different aspect of
Mirror and will not be working on the Python core on `main`.

Decided:

1. **Vinícius is the sole owner of the migration** — the DS7 remainder (US6,
   US7, US8, US9, TS1), DS8, DS9, and DS10. The baton model is closed; its
   history stays in the collaboration strategy as the evidence record for the
   DS2–DS5 plateaus.
2. **Plateau discipline is kept as session-to-session resumability.** Work
   still stops only at coherent, resumable states, and the handoff statement
   (what is true, what is undone, what is next, which evidence) is written for
   the next session and the Mirror that loads the journey, in the story package
   and the burn-down ledger.
3. **The multi-persona review is the standing second opinion.** With no second
   human at any boundary, the Plan review before implementation is required for
   every story above a small bounded slice, and the implementation/handoff
   review after validation stays. Skipping either is a recorded decision in the
   story package, never a default.
4. **The ownership split is collapsed.** Python retirement decisions — what
   DS10 removes, what gets a documented cutoff, what `runtime`'s git-based
   update path becomes under npm distribution — are taken by the port owner at
   plan time and recorded near the roadmap. The three open TS1 decisions
   (`runtime` port-or-DS10, `memory-rehearse-migration` removal, `migrate-legacy`
   cutoff) no longer wait on a second confirmer.
5. **The moving-target policy is unchanged; its exposure is reduced.** The
   2026-08-13 decision and its 2026-09-02 restart still hold: no global Python
   freeze, Python remains product authority for unported commands, every Python
   change creates named TS parity scope. What changes is that the main source
   of Python movement — CV20/CV21 Builder work on `main` — no longer has an
   active author. DS7.US8's moving-oracle risk drops to maintenance and
   parity-driven fixes, all caught by the oracle-drift tripwire; re-baselining
   after every `main` merge remains mandatory.
6. **Bus factor is named and mitigated by rule, not by hope:** resumable
   plateaus, portable validation (redacted real-DB-copy harness, demo database,
   CI determinism gate, per-story `test-guide.md`), decisions in files, and
   green CI on every push.

This changes who carries the work and how it is reviewed. It does not change
the database-seam discipline, the risk-first sequencing, the golden oracle,
copy-based write validation, the DS7–DS10 chain, or any Navigator gate on push,
release, deletion, or npm publication.

### CV22 restarts after reconciliation of the pause-window Python behavior

**Date:** 2026-09-02
**Reference:** [CV22 TypeScript Core Port](roadmap/cv22-typescript-core-port/index.md), [Worklog — main merge reconciliation](../process/worklog.md)
**Participants:** Vinícius Manhães Teles

The 2026-08-19 pause decision made restart conditional on two things: a new
explicit Navigator decision, and a reconciliation plan against all Python
behavior accumulated during the pause. The reconciliation was executed on
2026-09-02: `main` was merged through v0.31.14 (`1b8f164`), the oracle-drift
tripwire was answered oracle by oracle, the one behavioral delta in a ported
surface (`identity_integrations` in the journey-removal inventory) was ported
with regenerated goldens, the `journey_mutation_receipts` schema change was
carried into TS custody in the same commit, and the full validation ladder —
both suites, structural parity, custody parity, deterministic golden
regeneration, redacted real-DB-copy parity, green CI — passed.

Decided:

1. **CV22 resumes as an active delivery stream** on the `mirror-ts-core`
   branch, continuing the DS7 command burn-down from its 5/11 state.
2. **The moving-target strangler policies resume in force** — the 2026-08-13
   policy and its 2026-08-14 metadata-authority refinement. Python remains
   product authority for unported entry points and may evolve there; each
   change creates named TS parity scope; there is no global Python freeze.
3. **Pause-window behavior is named restart backlog, not ambient debt:** the
   D-016 WAL read-only fallback (`db/connection.py`), the CV23
   `journey_projections` subsystem with its Extension API 1.1 façade, and the
   v0.31.12 `journey_admin` service/storage surface. Each gets an explicit
   owner at the next DS7 planning pull; none is silently absorbed.
4. **The conservative-schema clause survives the pause:** restarting does not
   authorize unnecessary migrations or incompatible database changes.
5. **Coordination before US5:** the pause preserved uncommitted US5 work on
   Alisson's side. Restart does not appropriate it — before US5 is pulled, its
   work state is confirmed with him, or a non-overlapping story is pulled
   instead.

This supersedes the operational effect of the 2026-08-19 pause decision. The
pause record itself, and the evidence it preserved, remain historical fact.

### Conditional Plan authority is flow-aware, exact, and single-use

**Date:** 2026-08-26
**Reference:** [CV20.DS15 Driver-Owned Conditional Plan Authorization](roadmap/cv20-builder-mode-evolution/cv20-ds15-driver-owned-conditional-plan-authorization/index.md), [CV20.DS16 Story-Level Conditional Plan Preauthorization](roadmap/cv20-builder-mode-evolution/cv20-ds16-story-level-conditional-plan-preauthorization/index.md)
**Participants:** Alisson Vale

Ariad must preserve Plan completeness and structural approval while avoiding a
redundant Navigator turn when the human naturally delegates Plan creation and
execution or selects accelerated cadence. Delivery Story scope and
implementable-story scope have different structural shapes, but they require one
safety model.

Decided:

1. **Preauthorization carries authority; it does not remove structural approval.**
   A receipt can satisfy the gate only after Plan materialization and immediate
   structural revalidation. In stepwise/checkpoint this requires natural explicit
   delegation; accelerated cadence records bounded story authority automatically.
2. **The receipt schema is flow-aware.** `delivery_story` authority binds the
   canonical exact child-code set. `story_by_story` authority binds one exact
   User Story or Technical Story and carries no fabricated child scope.
3. **Driver-owned completeness is mandatory.** Existing Plan packages remain
   byte-preserved; conditional consumption requires complete Scope, Non-Goals,
   Acceptance Behavior, Validation Route, and Implementation Contract sections.
4. **Consumption is private, atomic, and single-use.** Bounded coordinates and a
   canonical fingerprint enter cursor metadata; prompt text and Plan prose do
   not. Receipt consumption and Plan approval share one compare-and-swap update,
   and retries cannot start implementation twice.
5. **Mismatch preserves ordinary approval.** Journey, method, item, level,
   generation, flow, child scope where applicable, Plan contract, policy, stop,
   completeness, cancellation, or malformed authority blocks conditional
   approval with a bounded reason.
6. **The fixed boundary is Navigator Validation.** Conditional authority cannot
   approve Validation, Debt Review, Done/history, commit, push, tag, release,
   deploy, purchase, or another irreversible action.
7. **Natural delegation does not become semantic authority verification.** The
   agent routes ordinary phrases such as “create the Plan and execute it without
   asking me again”; Python Core still derives scope identity structurally and
   deterministically. No model, persona, provider, network service, or prose
   equivalence participates in receipt verification.
8. **Cadence controls whether Plan stops through method data.**
   `CadenceProfileDefinition.plan_approval_policy` declares
   `navigator_approval` or `bounded_story_authority`; lifecycle code never grants
   authority from a profile name. Ariad gives accelerated cadence bounded story
   authority, while stepwise and checkpoint retain the ordinary Plan stop. The
   complete matching Plan may proceed only to Navigator Validation.

### TypeScript migration pauses and Python resumes sole product authority

**Date:** 2026-08-19
**Reference:** [CV22 TypeScript Core Port](roadmap/cv22-typescript-core-port/index.md), [CV23 Journey Projection Contract](roadmap/cv23-journey-projection-contract/index.md)
**Participants:** Alisson Vale

The database-seam strangler produced substantial parity infrastructure and
command migrations, but the project is now intentionally interrupted before
completion. Leaving the repository's authority rules in a mixed-engine posture
would force every new capability to absorb an inactive migration's coordination
cost and would make ownership ambiguous.

Decided:

1. **CV22 is paused, not erased.** Its branch, commits, tests, goldens, roadmap
   artifacts, and uncommitted US5 work remain preserved for an explicit future
   restart.
2. **Python resumes sole product authority.** New capabilities, including the
   Journey Projection Contract, are implemented once in `src/memory/`; no TS
   parity obligation is created while CV22 remains paused.
3. **The production schema remains conservative.** Pausing the migration does
   not authorize unnecessary migrations or incompatible database changes.
4. **Restart is explicit.** Resuming CV22 requires a new Navigator decision and
   a reconciliation plan against all Python behavior accumulated during the
   pause.

This decision suspends the active strangler policy below without invalidating
its historical evidence or architecture experiments.

### Journey projections are a roadmap capability, not Refinement Work

**Date:** 2026-08-19
**Reference:** [CV23 Journey Projection Contract](roadmap/cv23-journey-projection-contract/index.md)
**Participants:** Alisson Vale

The consumer-owned `mirror.journey-projections@1.0` proposal introduces a new
versioned CLI contract, filesystem publication kernel, Ariad compiler, lifecycle
integration, Extension API capability, security boundary, and installed-runtime
release gate. This is new product behavior rather than hardening of an existing
Mirror surface.

Decided:

1. **CV23 owns delivery.** The contract is implemented as a Capability Value
   with independently verifiable Delivery Stories, not hidden inside a
   Refinement Story.
2. **The acceptance kit remains consumer-owned.** Mirror does not edit it or
   copy its probe into production code. Contract amendments return to the
   consumer for explicit review.
3. **Mirror depends only on the public contract.** No Nautilus implementation,
   prompt, domain model, or repository module becomes a Mirror dependency.
4. **Publication is linearizable per Journey.** All Core and extension
   publishers for one Journey share inter-process exclusion. The manifest is
   re-read under the lock and merged there, preventing stale-manifest lost
   updates. Inspection observes a consistent manifest/document pair.
5. **Snapshot identity is durable.** Internal immutable receipts bind each
   snapshot ID to its canonical byte digest. Reuse for different bytes is
   rejected; receipts also support bounded divergence diagnosis and explicit
   recovery without becoming public mutation authority.
6. **These mechanisms are internal v1 interpretation.** Linearizability,
   exclusion, lost-update prevention, and immutable receipts strengthen the
   specified public behavior; they do not alter the probe or add a Nautilus
   dependency.

### Extension context converges through a language-neutral process protocol and finite Python host

**Date:** 2026-08-19
**Reference:** [CV22.DS7.TS2](roadmap/cv22-typescript-core-port/cv22-ds7-command-burn-down/cv22-ds7-ts2-extension-context-provider-runtime-convergence/index.md)
**Participants:** Alisson Vale

Current Mirror context providers are arbitrary Python functions registered through
`ExtensionAPI`. Silently dropping them would break user context; keeping the whole
`mirror load` route or a generic Python bridge would prevent CV22 convergence.

Decided:

1. **TS owns the complete Mirror route.** Binding selection, stable ordering, context
   composition, failure isolation, and rendering no longer fall back as one Python command.
2. **Providers use `mirror-context-v1`.** A manifest capability may declare a no-shell argv
   process that receives one versioned JSON request and returns text/null as one JSON result.
   The protocol is language-neutral and keeps extension runtime choice outside the core.
3. **Installed extensions remain trusted code.** Process isolation adds timeout/output
   bounds and payload-free diagnostics, but does not pretend to sandbox code that already
   had raw SQLite access through `ExtensionAPI.db`.
4. **Legacy compatibility is finite.** Python-only capabilities run through a narrow host
   that invokes one named provider. The host does not select bindings or run Mirror Mode.
5. **DS10 is the deletion gate.** The compatibility host is deprecated at introduction and
   must be removed before Python retirement/npm publication. Unmigrated providers receive
   explicit migration failure rather than silent omission.
6. **DS8 stays separate.** Any provider behavior that requires the live core LLM/embedding
   cutover stops for DS8 ownership rather than expanding this protocol into dual authority.

### Moving-target strangler keeps journey metadata authoritative during mixed-engine operation

**Date:** 2026-08-14
**Reference:** [RS008 / CR050](refinement/rs008-v0319-recursive-journey-parity/cr050-reconcile-moving-target-and-parent-authority.md), [CV22 TypeScript Core Port](roadmap/cv22-typescript-core-port/index.md)
**Participants:** Alisson Vale

The strict Python feature freeze kept the migration target stable, but the port is a
long-running background effort and `v0.31.9` legitimately evolved journey behavior
while Python still owned the Workspace/web parent writer. Freezing the product for the
migration is not sustainable; hiding that movement behind branch-local green tests is
not convergence either.

Decided:

1. **Authority transfers by entry point.** Python remains product authority for an
   unported command or API entry point and may evolve there. Every change creates named
   TS parity scope. After transfer, new behavior for that entry point lands in TS and
   Python becomes compatibility-only.
2. **The target moves visibly.** Goldens and parity probes must absorb all behavior
   accumulated by the current authority before TS claims parity. Product work does not
   require simultaneous dual implementation merely because CV22 is active.
3. **Journey metadata is mixed-engine semantic authority.** Python `v0.31.9` and every
   supported TS writer store `parent_journey` in identity metadata. While any Python
   parent writer remains, TS resolves parentage from metadata only, including the
   absence of the key as an explicit root.
4. **Migration `017` remains a projection.** The TS-authored
   `identity.parent_journey` column stays as a derived/indexable projection and TS
   parent writes update it atomically with metadata. Column/metadata disagreement is
   drift to diagnose, not fallback semantics or an automatic repair trigger.
5. **Column authority requires a later decision.** It may transfer only after every
   parent writer and affected Workspace/web entry point runs through TS and separate
   evidence proves no mixed writer can leave the projection stale.
6. **Schema discipline remains strict.** Migration `017` stays append-only and must
   remain compatible with Python `v0.31.9`; this decision adds no Python migration and
   no automatic row rewrite.

This supersedes the global Python-freeze clause of the 2026-06-23 strangler decision
and the column-first read portion of the 2026-07-23 DS7.US1 rider. Atomic TS dual-write,
the database seam, backup gates, copy-only write parity, and command-by-command
retirement remain in force.

### TypeScript strangler tracks a moving Python product instead of freezing it

**Date:** 2026-08-13
**Reference:** [CV15.DS3 Recursive Journey Hierarchy](roadmap/cv15-cognitive-location/cv15-ds3-recursive-journey-hierarchy/index.md), [CV22 TypeScript Core Port](roadmap/cv22-typescript-core-port/index.md)
**Participants:** Alisson Vale

The original strangler policy froze the Python core to maintenance-only and
required all new features to land in TypeScript. That policy reduced migration
drift, but the migration is a long-running background effort and the TS core has
not yet reached the journey domain. In practice, the freeze made product
evolution wait months for migration sequencing. A migration strategy that
protects convergence by stopping the product is not operationally sustainable.

Decided:

1. **Python remains the product authority until each command is strangled.** It
   may receive product features while it is still the implementation serving
   that capability.
2. **The TypeScript target is explicitly moving.** New or changed Python
   behavior creates a named TS parity obligation in the owning CV22 story; it
   does not require simultaneous dual implementation.
3. **Observable contracts contain drift.** Before a command is claimed as
   ported, its goldens and parity checks must include all behavior accumulated in
   Python up to that point.
4. **Schema discipline remains strict.** The shared database is still the seam.
   Schema and migration changes remain cross-core events requiring compatibility
   analysis and parity evidence; avoiding unnecessary schema changes is still
   preferred.
5. **Authority transfers command by command.** Once a command is strangled and
   TS becomes its runtime authority, new behavior for that command lands in TS.
   Python then becomes compatibility-only for that command rather than a second
   evolving implementation.
6. **Parity debt must be visible, not ambient.** CV15.DS3 records recursive
   journey read parity under CV22.E2.S5 and journey write/removal parity under
   CV22.E4.

This supersedes only the strict "no new Python features" clause of the 2026-06-23
strangler decision. The database seam, risk-first sequencing, golden oracle,
copy-based write validation, and command-by-command retirement strategy remain
unchanged.

### CV22.DS6.US3 `parent_journey` dual-write activated as a DS7.US1 rider

**Date:** 2026-07-23 · **Origin:** CV22.DS7.US1 Slice C implementation

CV22.DS6.US3 authored the `identity.parent_journey` column and deferred its
activation (atomic dual-write, column-first read) to DS7 because of its
high-blast-radius runtime-seam impact. DS7.US1 carried it as a rider and
activated it:

- `journey/journeyWrite.ts`'s `createJourney` — the only currently-ported live
  write that can set `parent_journey` — now writes the JSON metadata and the
  column in one `withTransaction` (the same idiom `reinforcement.ts`'s
  `logAccess` already established for a two-statement atomic write). A
  rollback test proves a mid-transaction failure leaves neither side updated:
  a simulated pre-migration schema (identity without the column) makes the
  second statement fail, and the row from the first statement's INSERT does
  not survive either.
- `journey/parentJourney.ts`'s `resolveParentJourney` — the single call site
  DS6.US3 reserved for this — now reads the column first, falling back to the
  JSON metadata when the column is null/empty. The JSON fallback stays load-
  bearing, not vestigial: no CLI/MCP-ported path can create a journey yet, so
  every journey in a real database today was created by Python, which has no
  such column at all (`TS ⊇ Python`) and always leaves it null.
- Grounding surfaced a real gap that would have made the flip a no-op for the
  already-shipped `journeys` command: `render/identityRows.ts`'s shared reader
  never selected `parent_journey` at all, so every row reaching
  `resolveParentJourney` through that path had `parent_journey: undefined`
  regardless of the flip. Fixed by extending the `SELECT` (additive; the only
  other consumer, `detect-persona`, ignores the extra column) and wiring it
  through `render/journeys.ts`.

**Known, accepted limitation.** Python's `JourneyService.update_metadata_fields`
can still change a journey's `parent_journey` in the JSON without touching the
column — but that method is reachable only from the web server
(`src/memory/web/server.py`), which is outside this migration's CLI/MCP scope
(the CV22 Done condition is stated in terms of "every CLI/MCP command").
A row whose column was once populated and is later changed only through that
path would read as stale (non-null column, outdated value) until that path is
ported or the column is re-synced on read. A null/absent column always falls
through to the JSON, so this limitation cannot silently drop a parent — only a
previously-synced value can go stale. Recorded here rather than silently
accepted or scope-crept into a web-server port.

### CV22.DS6 splits into a risk-ordered retirement chain (DS6–DS10)

**Date:** 2026-07-23 · **Origin:** CV22 journey planning, after the DS5 handoff

The former CV22 epic `E6` — *Convergence & Python Retirement* — carried the
entire remaining port in one Delivery Story: schema custody, the whole unported
command surface (Builder/Ariad, Soul, Explorer, mirror-mode, extraction), live
external-provider transport, the MCP server, Python deletion, the package
rename, and npm distribution. Read against the front-door routing table, that is
essentially *all of CV22 that is left*, spanning several distinct risk profiles
(irreversible data-layer work, real-money live calls, a security threat model).
Expanding it as one DS would produce an incoherent 20-plus-story package, so it
is divided — the collaboration strategy already anticipated dividing DS6 "after
the DS5 handoff clarifies the remaining convergence work."

Decided:

1. **Split, risk-first, into five Delivery Stories.**
   - **DS6 — Schema Custody Transfer** (the deletion gate): bootstrap DDL,
     migration engine + `_migrations`, cross-process locking, pragma discipline,
     proven over real legacy databases; carries the CR023 `identity.metadata`
     canonicalization and the `parent_journey` first-class-column decisions.
   - **DS7 — Command Burn-Down & Re-homed Feature Work**: the remaining command
     surface (re-homed CV20/CV21 in-flight work included).
   - **DS8 — Live-Provider Cutover**: the `live` mode of the TS `LlmTransport`
     (AI-18).
   - **DS9 — TS MCP Server**: threat model first (RS005 scoping, AI-19
     denial-of-wallet), then port.
   - **DS10 — Python Retirement & npm Distribution**: zero-command verification,
     core deletion, `memory → mirror` rename decision, npm publish.

2. **Live-provider cutover stays in CV22 scope (option A), not deferred.** DS5
   ported search/consult/extraction only behind *replay* provider boundaries; a
   real production run still makes the live OpenAI/OpenRouter/Gemini call through
   Python. Since CV22's done condition is a *deleted* Python core, the live call
   must move to TS — otherwise a thin Python provider shim survives forever and
   forfeits the single-language convergence the strangler exists to reach. The
   alternative (amend the done condition to accept a permanent shim) was
   considered and rejected. DS8 therefore exists as a discrete, late,
   risk-managed story: it spends real money (AI-19), carries real secrets, and
   is validated by live smoke contracts rather than golden parity, so it runs
   through the multi-persona Plan review before implementation.

3. **Ownership follows the baton strategy.** Schema custody (DS6) and package
   mechanics lean to Vinícius (mechanical seams, fixtures, record/replay); MCP
   convergence (DS9) and Python-retirement semantics lean to Alisson. Not
   fine-grained sliced — hand off at coherent plateaus.

The `memory → mirror` package rename stays open and gated to DS10; it is a
decision, not a given. DS6 and DS7 are authored as full packages
([CV22.DS6 — Schema Custody Transfer](roadmap/cv22-typescript-core-port/cv22-ds6-schema-custody-transfer/index.md),
[CV22.DS7 — Command Burn-Down & Re-homed Feature Work](roadmap/cv22-typescript-core-port/cv22-ds7-command-burn-down/index.md));
DS8–DS10 stay as delivery-level scope until pulled.

### Ariad Expand resolves story packages by heading, never by path derivation

**Date:** 2026-07-23
**Reference:** journey `mirror`, `handoff-ariad-fix.MD` / `plan-ariad-fix.md`
**Participants:** Vinícius Teles

Ariad Expand derived a Delivery Story's doc folder from code+title arithmetic
(`_artifact_directory`) instead of resolving the real, already-authored package
on disk. Since the delivery cursor only ever carries a story's *leaf* title,
the derivation misaligned every level for dotted codes: the leaf title landed
on the CV level, the DS level degraded to a bare code, producing a divergent
duplicate tree and orphaning the authored package. Second occurrence of the
CR048 defect (first: DS6.TS5, hand-relocated; second: CV22.DS7, on the
`mirror-ts-core` branch) — a recurring class, not a one-off, so it needed a
code fix rather than another hand-relocate.

Decided:

1. **Resolve, don't derive.** A package *is* its heading code
   (`# <code> — <title>`), never a folder-naming convention or arithmetic on
   code+title — an authored package can live under any folder name a human
   chose. New `src/memory/builder/story_paths.py` gives Ariad Expand
   (`lifecycle.py`) and the CLI's Plan/checkpoint path lookup (`cli/build.py`)
   one shared, heading-based resolver instead of two divergent
   implementations. `_artifact_directory`, `_find_existing_package_path`, and
   `_roadmap_title_parts` (the CLI's own latent, equally title-chain-fragile
   copy) are deleted.
2. **Creating a brand-new package never fails loud — only resolving an
   existing one does.** If nothing is authored yet for a code, a new path
   cannot diverge from anything; naming its parent coordinate degrades
   gracefully (an existing parent package, else the root roadmap snapshot's
   own CV title, else a bare code segment) and never uses title-chain
   arithmetic across code levels — abandoned entirely, since the cursor never
   reliably carries a full ancestor-title chain. This was a mid-implementation
   revision after real, pre-existing tests showed the original
   fail-loud-on-any-unresolved-parent design conflated divergence prevention
   (a correctness concern) with parent-naming quality (a cosmetic one).
3. **Fail loud is reserved for genuine ambiguity: a resolved package that
   can't be trusted.** When Expand resolves an authored package but its
   `## Candidate Stories` table doesn't parse (`ExpandBlockedError`), or two
   packages claim the same code (`StoryPackageAmbiguityError`), Expand refuses
   to fabricate a generic story over real, unparseable authored content — it
   renders a first-class `<<<ARIAD:EXPAND_BLOCKED>>>` surface and writes
   nothing, closing the secondary defect that let CV22.DS7 recur even after
   CV20.DS13's header-driven parser existed.
4. **Two independent layers keep "one code → one package" true.** Runtime:
   `resolve_story_directory` raises on ambiguity at resolution time. Static:
   `find_duplicate_roadmap_headings` / `check_roadmap_duplicate_headings`,
   wired into the existing `scripts/check_doc_links.py` (no new CI workflow —
   `docs.yml` already covers it), fails the build on any two
   `docs/project/roadmap/**/index.md` files sharing a heading code. This would
   have caught both DS6.TS5 and CV22.DS7 before Expand ever ran.
5. **`HEADING_RE` accepts a lowercase sub-story suffix letter.** A
   pre-existing gap (uppercase-only code character class silently dropped
   codes like `CV21.E2.S1b`), shared with `pull_candidates.py` and inherited
   by the new resolver, found during pre-flight verification and fixed
   alongside a live duplicate-heading violation already present in this
   repo's own roadmap (`CV20.DS4.US2` — a dropped story whose heading was
   never retitled away from its replacement's code; fixed by following the
   existing `cv13-e1-docs-browser` "Historical note" precedent).

Maintenance patch on `main`; no Ariad CR filed, no method adoption for the
`mirror` journey. Port-branch cleanup (`mirror-ts-core`, CV22.DS7's authored
candidate table and the divergent tree already created there) is separate,
deferred work — out of scope for this workspace.

**D-012 closed in the same patch.** Touching `_story_folder_name` /
`_artifact_directory` / `_canonical_package_path` fired
[D-012](debt.md#d-012--roadmap-folder-derivation-does-not-sanitize-the-candidate-table-code-cell-for-path-separators)'s
explicit revisit trigger (the candidate-table *code* cell wasn't sanitized for
path separators, unlike the title). Flagged first, not silently bundled in;
the Navigator then elected to close it rather than carry it forward again. New
private `story_paths._sanitize_code_segment` converts dots to hyphens (the
code's own level separator, unchanged for every well-formed code) then routes
through `kebab_slug`, closing the asymmetry the debt recorded.

### 1.0 intelligence-flag posture: reception on, two-pass and summarize off

**Date:** 2026-07-17
**Reference:** AI Engineering Audit AI-20; two-pass blocker closed by AI-12 / [CV9.E2.S11](roadmap/cv9-mirror-1-0/cv9-e2-stabilization/cv9-e2-s11-reinforcement-signal-integrity/index.md); two-pass revisit gated on embedding-ledger debt **D-003**; logging flag decided separately (see the entry below, CV9.E2.S13)
**Participants:** Vinícius Teles

The four intelligence flags — `MEMORY_RECEPTION`, `MEMORY_TWO_PASS`,
`MEMORY_SUMMARIZE`, `MEMORY_LOG_LLM_CALLS` — determine what the mirror does and
what it costs on every conversation, yet their shipped defaults were set by the
order stories happened to land, never by a deliberate 1.0 decision (the AI-20
finding). Logging was resolved in CV9.E2.S13 (metadata by default). This settles
the remaining three, completing the posture.

Decided (the 1.0 defaults, each with its failure direction named):

1. **Reception — on.** One cheap classification call per Mirror-mode turn reads
   "what kind of moment is this?" before the mirror answers. It sits on the
   interactive path, but its degradation is designed: on any failure it falls
   back to keyword routing (`ReceptionResult.empty()`), bounded by the AI-01 10s
   timeout. Proven, cheap, and safe under failure — keep it on.

2. **Two-pass — off (revisit when embedding spend is measurable, D-003).**
   Two-pass is a write-time hygiene tax: for each candidate memory it searches
   the existing pool (a query embedding per candidate) and then makes one
   curation LLM call to dedup and refine against history before storing. Its
   value is real — pass-one extraction is blind to prior memories, so without
   curation the same insight across sessions accumulates as near-duplicates,
   caught only softly by MMR at *retrieval*, not at write. But the trade is
   neither free nor clean:
   - **Off fails toward noise** — near-duplicates pile up in the pool.
   - **On fails toward loss and cost** — the curation model can drop a genuinely
     distinct candidate as "duplicate," the dedup is imperfect (the
     `two-pass-dedup` eval still keeps some close paraphrases), and every
     conversation pays extra calls.
   The original reason it was frozen — curation searches inflating the honest
   reinforcement signal — is **closed**: AI-12 / CV9.E2.S11 gave search a
   `log_access` switch, and the curation pass now passes `log_access=False`, so
   dedup no longer teaches the ranker from its own exhaust. What remains is a
   pure cost/quality call, and its cost rides on embedding calls that are **not
   yet in the `llm_calls` ledger** (debt D-003). Enabling it now would switch on
   unmeasurable, imperfect spend immediately before a release. So: off for 1.0;
   revisit once D-003 makes embedding spend a number, then decide with evidence.

3. **Summarize — off.** The naive mechanical conversation summary
   (`_naive_summary`) is adequate for the summary embedding and free; the LLM
   summary costs a call per conversation for marginal quality gain. Keep it off.

Full 1.0 posture, therefore: **reception on, two-pass off, summarize off, logging
metadata-on.** This is a posture, not a permanent fact — two-pass carries an
explicit revisit trigger (D-003), and any future change ships with the cost
numbers the AI-09 ledger now records rather than on intuition.

---

### LLM observability defaults to metadata, content only on request

**Date:** 2026-07-17
**Reference:** [CV9.E2.S13](roadmap/cv9-mirror-1-0/cv9-e2-stabilization/cv9-e2-s13-llm-cost-authority-metadata-logging/index.md), AI Engineering Audit AI-09 / AI-20
**Participants:** Vinícius Teles

`MEMORY_LOG_LLM_CALLS` previously defaulted **off**, so the shipped product
recorded nothing about its own model use; when enabled, it stored full
prompt/response bodies. Cost was never recorded at all. This left both the user
and the developers with no evidence of what the mirror did or what it cost — at
odds with the project's "evidence over vibes" posture — while the only "on"
setting retained sensitive conversation content locally.

Decided (the AI-20 flag-posture question, resolved for this flag):

1. **Metadata by default, content by consent.** `MEMORY_LOG_LLM_CALLS` resolves
   to `off | metadata | full`, defaulting to `metadata`: always record
   role/model/tokens/latency/estimated-cost/conversation, never prompt or
   response bodies. `full` adds the bodies as an explicit opt-in; `off` (or `0`)
   disables logging entirely. Legacy `1` keeps its historical body-logging
   meaning and maps to `full`, so existing installs are not silently downgraded.
2. **One cost authority; cost is estimated.** A static `model → price/1K-tokens`
   table (`intelligence/cost.py`) computes `cost_usd` from token usage. Prices
   drift, so pipeline cost is labeled *estimated* and the table is updated
   alongside the model pins (AI-06). An unknown model yields `None`, never a
   silent `0`.

Flipping a shipped default is a conscious behavior change, accepted because the
metadata path never stores content and the opt-out is one env var. The
spend-summary view and consult ledger are the remainder, tracked as CV9.E2.S14.

---

### Builder reads roadmaps in two grammars, additively

**Date:** 2026-07-17
**Reference:** journey `mirror`, [CV20.DS13](roadmap/cv20-builder-mode-evolution/cv20-ds13-ds-grammar-roadmap-support/index.md)
**Participants:** Vinícius Teles

The Ariad Builder runtime originally parsed only the legacy `CV → Epic → Story`
grammar. A journey whose roadmap was imported to the `Delivery Story` grammar
(hyphenated `DS-NN` codes, `## Chapter N —` sections, `| Code | Delivery Story |
Status |` tables) broke three surfaces: pull candidates recommended a retired
legacy CV, Expand fabricated a generic `US1` child, and the delivery cursor
carried the previous Delivery Story's children.

Decided:

1. **Additive, not a migration.** Builder supports the CV grammar **and** the DS
   grammar. Mirror's own roadmap stays CV-grammar and must never regress; a
   CV-grammar regression fixture guards it. Roadmap-code character classes accept
   hyphens (safe — CV codes have none), and top-level `DS-NN` codes classify as
   `delivery_story`.
2. **The `legacy/` archive is never a live candidate or position.** Both the
   pull-candidate scan and the roadmap-position scan skip any path under
   `docs/project/roadmap/legacy/`.
3. **Expand reads the documented candidate table, header-driven.** It parses the
   active DS index's `| Code | Story | Type | Status |` table (tolerating the
   5-column generated variant with `Outcome`), materializes one package per
   missing child with the real code/title/type, and never overwrites existing
   files. The synthetic `US1` fallback remains only when no candidate table
   exists.
4. **Staleness is cleared where it originates.** `pull` clears
   `child_work_items` and `aggregate_checkpoint_status` when replacing a
   different, previously-active item; a first pull or same-item re-pull preserves
   them. Expand always sets children from the parsed table.
5. **Minimal roadmap-position semantics.** A pulled-but-planned DS yields
   position `none` by design; a cursor-preferred position was deferred as a
   separate future story rather than changing `build load` surface semantics now.
6. **One grammar module.** Heading/status regex, the legacy filter, and markdown
   link stripping live in `src/memory/builder/roadmap_grammar.py`, consumed by
   pull candidates, roadmap position, and expand. The duplicated regex was the
   root cause of the drift; centralizing it prevents recurrence.

Deferred, not done here: the affected `uncle-vinny` workspace still has a dirty
delivery cursor from the buggy runtime; its cleanup is separate operational work.

### TS front door delegates a missing database to Python (first-run self-heal)

**Date:** 2026-07-14 · **Origin:** RS002 QA audit, CR015

Python's `get_connection` creates the directory, schema, and migrations when the
database file is absent; the TS front door originally refused with exit 2. Since
`mm-journeys`/`mm-memories` route through TS, a brand-new user hit the TS refusal
where the Python path used to self-heal.

Decided: when the resolved database file does not exist, the TS front door
**delegates to the Python fallback** (which bootstraps and answers) rather than
refusing or reimplementing schema creation in TS. It is the cheapest option,
preserves onboarding exactly, and keeps schema bootstrap single-sourced in Python
until the DS6 custody transfer. TS serves only an existing database;
configuration failures (no home resolvable) still fail loudly with exit 2.

**Resolved by CV22.DS6.TS4 (2026-07-23):** the front door now bootstraps a
missing database through the TS core (`bootstrapDatabaseIfMissing` →
`bootstrapDatabase`) under the cross-process lock, for read and backup-gated
write routes alike, removing this Python delegation. First run is single-language
and schema bootstrap is TS-owned. The `tryOpenDbForConsultLogging` fail-soft
path is the one deliberate exception — an external-API command must not create a
database as a logging side effect. Configuration failures still fail with exit 2.

### identity.metadata contract: Python json.dumps bytes during CV22; canonicalize at DS6

**Date:** 2026-07-14 · **Origin:** RS003 database audit, CR023

The de facto contract of `identity.metadata` is the exact byte output of
Python `json.dumps` — in two dialects: `create_journey` serializes with
`sort_keys=True, ensure_ascii=False`, while `set_project_path` re-serializes
with defaults (`sort_keys=False, ensure_ascii=True`). `ts/src/util/pyJson.ts`
exists solely to reproduce both byte-for-byte. Journey hierarchy integrity
(`parent_journey`) lives inside that JSON with no schema constraint; orphan
parents are handled in application code.

Decided: byte-mimicry is the **transition** contract and must not outlive the
transition. At DS6, alongside the schema custody transfer:

1. choose a canonical serialization (plain `JSON.stringify` is the natural
   candidate) with either a one-time normalization of existing rows or a
   read-tolerant policy — an explicit choice, not drift;
2. revisit graduating `parent_journey` from JSON metadata to a first-class
   column with an index, giving the hierarchy real referential integrity — a
   schema change gated on custody transfer.

Until then, `pyJson.ts` stays byte-faithful and any new metadata writer must
state which dialect it reproduces.

**Item 1 resolved by CV22.DS6.US1 (2026-07-23):** chose plain `JSON.stringify` as
the canonical form with the **read-tolerant** policy (no data-rewrite migration).
Deciding fact from grounding: every journey-metadata reader already `JSON.parse`s,
so the on-disk byte form is semantically invisible — old rows keep working and
converge to canonical on their next write, and US2's `parent_journey` migration
mops up residuals. `ts/src/util/pyJson.ts` is deleted. The write-parity harness
now grades journey metadata **semantically** (parse → stable stringify) instead
of byte-for-byte, so cross-language value divergence is still caught while the
intended dialect change is tolerated. Item 2 (`parent_journey` as a first-class
indexed column) is CV22.DS6.US2 (authorship core) + CV22.DS6.US3 (activation) —
see the split decision below.

### CV22.DS6.US2 splits: schema authorship now, runtime activation as US3 (TS ⊇ Python)

**Date:** 2026-07-23 · **Origin:** CV22.DS6.US2 implementation

US2 (`parent_journey` first-class column) was planned as a single story:
add the column, author the migration, and adopt it (dual-read/write + integrity).
Implementation surfaced that it is really two concerns of very different risk.

1. **Schema authorship (delivered as US2 core).** TS authors its first *new
   forward* migration `017` (indexed `identity.parent_journey` + JSON backfill).
   This is the first time the TS schema **exceeds** Python's, which breaks the
   three guards that enforced "TS == Python": the migration-id contract
   (`test_ts_schema_contract.py`), the structural inventory (`schema.test.ts` +
   the Navigator parity script), and the legacy-fixture end-state
   (`migrationFixtures.test.ts`). Decided (Navigator: **Approach 1**): keep Python
   untouched and renegotiate all three to **TS ⊇ Python** through one enumerated
   divergence set (`schemaTsDivergence.ts`) — the guards still fail on any
   *unlisted* drift, in either direction. `assertSchemaState` is softened so a
   database missing only TS-authored migrations is *served* (Python cannot apply
   them; the read path does not yet need them) rather than refused.

2. **Runtime activation (split to CV22.DS6.US3).** Actually *applying* `017` to an
   existing database, and reading/writing the column, requires a
   **migrate-on-open** mechanism (the front door does not migrate existing
   databases; TS4 only bootstraps missing ones). That is a high-blast-radius
   runtime-seam change, foundational well beyond this column, so it is its own
   story. Until US3, `parent_journey` stays sourced from JSON at runtime and the
   column is dormant except on freshly TS-bootstrapped databases.

Rationale: land the proven, reviewable schema-authorship plateau without rushing
a runtime-seam change, and give migrate-on-open the explicit decision it warrants.
CV22.DS6 cannot be marked Done until US3 (and the carried TS2 migration-016
fixture debt) close.

### CV22 ports semantics, not query plans — first application: DS5 access counts

**Date:** 2026-07-14 · **Origin:** RS003 database audit, CR020

The parity contract is the *observable result* (values, ordered ids, rendered
output), never the SQL shape that produced it. Where the Python oracle has an
accidental plan — an N+1, a per-row query — the TS port may choose a better
plan **if and only if** a parity probe proves the results identical on a
real-DB copy.

First application, binding on the DS5 plan: Python computes reinforcement
inputs with one `get_access_count(memory_id)` COUNT per candidate per search
(`src/memory/intelligence/search.py:177`) over the unboundedly growing
`memory_access_log`. The TS live-search path computes all counts in a single
`GROUP BY memory_id` aggregate. Semantics are identical (same counts); the
DS5 plan must include a probe on a real-DB copy proving `GROUP BY` counts
equal the per-id counts before the ranker consumes them.

### Supply-chain posture: zero runtime npm deps as policy; tag-pinned CI actions accepted

**Date:** 2026-07-14 · **Origin:** RS005 security audit, CR035

Two related stances, made deliberate instead of accidental:

1. **Zero runtime npm dependencies is policy** for the TS core, recorded in
   [engineering principles](../process/engineering-principles.md). It is also
   a user-trust feature to advertise when DS6 publishes to npm: the package
   executes nothing from the npm dependency graph at runtime.
2. **CI actions remain tag-pinned** (`actions/checkout@v6`,
   `actions/setup-python@v6`, `actions/setup-node@v5`,
   `astral-sh/setup-uv@v8.1.0`). Tags are mutable, so this trades some
   supply-chain rigor for upgrade ergonomics — accepted because every pinned
   action comes from a first-party publisher (GitHub, Astral) and the
   workflows carry no repository secrets beyond the default token. Revisit
   and SHA-pin when a third-party action enters a workflow or when npm
   publishing (DS6) adds release credentials to CI.

### Runtime state is contained in the mirror home for every environment

**Date:** 2026-07-12
**Reference:** journey `mirror`, [CV9.E2.S6](roadmap/cv9-mirror-1-0/cv9-e2-stabilization/cv9-e2-s6-runtime-state-home-containment/index.md)
**Participants:** Vinícius Teles

Before this decision, the runtime directory honored the resolved mirror home
only when `MEMORY_ENV=production`; development and test environments — and any
run with an unresolvable home — silently targeted the homes root
(`~/.mirror-minds`), pre-CV4 flat-layout semantics. Field evidence showed the
consequence: orphan and live databases, logs, and locks accumulating in the
root, and one session straddling two databases (the wrong-session export
incident).

Decided:

1. **One mapping rule.** The runtime directory is the resolved mirror home for
   every `MEMORY_ENV`; the environment selects only the database name
   (`memory.db`, `memory_dev.db`, `memory_test.db`). Core and extension
   dispatch share the rule (`db_path_for_home`).
2. **Explicit overrides keep winning.** `MEMORY_PROD_DIR` (production),
   `MEMORY_DIR`, and `DB_PATH` are never second-guessed.
3. **Loud failure.** With no resolvable home and no overrides,
   database-touching commands fail with an actionable one-line hint
   (`MirrorHomeNotConfiguredError`, exit 2). Silent root fallback is removed.
4. **Bootstrap exception.** The Pi logger may still write
   `~/.mirror-minds/mirror-logger.log` when no home is resolvable — it is the
   error channel that records exactly that failure class.
5. **No automatic migration.** Legacy root artifacts are detected by
   `runtime diagnose` (`legacy_root_runtime_state`) and relocated manually via
   the documented REFERENCE route; histories are never merged automatically.

### BACKUP_DIR is demoted: redirection becomes an explicit, per-invocation choice

**Date:** 2026-07-08
**Reference:** journey `mirror`, [CV9.E2.S5](roadmap/cv9-mirror-1-0/cv9-e2-stabilization/cv9-e2-s5-backup-destination-resolution/index.md)
**Participants:** Vinícius Teles

The `BACKUP_DIR` environment variable used to override the backup destination
even when a caller passed an explicit `mirror_home`. That coupling was the root
cause of a class of defect: a personal `.env` `BACKUP_DIR` leaked into the test
suite (green in CI, red locally), a process-global env silently outranked an
explicit scope, and a single global backup folder shared across mirrors risked
filename collisions between users.

Decision: **backup destination resolution is explicit and scope-first.** A pure
`resolve_backup_dir()` applies one precedence — explicit path >
`mirror_home/backups` > global default — and reads no environment or global
config. `BACKUP_DIR` no longer redirects backups. Redirection is now an
intentional, per-invocation `--backup-dir` flag on `python -m memory backup`.

This is a deliberate behavior change. Setups that relied on `BACKUP_DIR` to
redirect the CLI backup will write under the mirror home until they adopt
`--backup-dir`; the change is made non-silent by a deprecation warning when the
variable is still set. `DB_BACKUP_PATH` is retained as the global default for the
no-`mirror_home` fallback. Per-user filename namespacing for shared directories
is deferred as a future note, relevant only if multi-user shared-backup becomes a
real need.

### Mirror Mind ports to TypeScript via a database-seam strangler, not a rewrite

**Date:** 2026-06-23
**Reference:** journey `mirror`, [CV21 converges on a canonical plugin plus MCP server](#cv21-converges-on-a-canonical-plugin-plus-mcp-server-bridged-by-import), [Architecture](../product/architecture.md)
**Participants:** Vinícius Teles and Alisson Vale

Mirror Mind will be ported from its Python core (`src/memory/`) to TypeScript.
The motivation is **convergence**, not packaging alone: easier distribution
through npm, a single language across core and the already-TypeScript runtime
harnesses, a wider contributor pool, and alignment with the MCP/plugin ecosystem
that CV21 is already moving toward. The risks and benefits were weighed
explicitly before committing.

Decision: the port is a **strangler**, never a big-bang rewrite. The valuable
asset is not the code but the accumulated correctness — the hybrid-search
ranker, two-pass extraction, MMR dedup, consolidation, and shadow cultivation,
encoded in the existing test suite. A rewrite would discard the regression net at
the exact moment it is most needed; the strangler keeps a working Mirror every
day.

The spine of the approach:

1. **Seam — the database.** The integration point is the SQLite file
   (`~/.mirror-minds/<user>/memory.db`), not an in-process language bridge. Two
   cores, one database, one shared schema and FTS5 config. Local-first means the
   strangler seam already exists on disk: language-neutral, durable, observable.
2. **Unit — the command.** The strangler unit is the CLI/MCP command, whose
   contract is observable as `command + args -> stdout`. Progress is a visible
   burn-down: commands-on-TS / total. The port is done when the Python core has
   no commands left and can be deleted.
3. **Front door — Pi.** The first TS surface is a TypeScript front door on Pi,
   the runtime both authors use daily. On day one it wraps the frozen Python
   engine (shelling out for everything), and commands are strangled into the TS
   core behind it. The runtimes never notice which language answers.
4. **New-work policy — Python freezes now.** The Python core moves to
   maintenance-only effective immediately. All new feature work lands in TS
   behind the seam. A strangler only converges when the old system is allowed to
   shrink; a system that keeps sprinting in the old language never finishes.
5. **In-flight consequence.** Unfinished CV20 Ariad and CV21 MCP work becomes
   the *first* TS feature work, built once in the target language rather than
   twice.
6. **Team and cadence.** Vinícius owns the engineering of the seam; Alisson owns
   the Jungian-architecture semantics that must survive the port. The work is
   part-time with no deadline — a background burn — so the transition state (TS
   front door over a frozen Python engine) is durable and must be comfortable to
   live in, with no throwaway intermediate states.
7. **Sequencing by risk.** Port read-only, deterministic commands first (proving
   ranker parity), deterministic writes next, and external-API,
   non-deterministic commands last. For the last bucket, freeze embeddings into
   the test corpus so the ranker is tested deterministically, and record/replay
   LLM responses to test orchestration and parsing rather than model output.
8. **Parity oracle.** The existing Python test suite is converted into a
   language-agnostic golden-data corpus (inputs -> expected ranked outputs). The
   corpus is the specification the TS core must satisfy, turning otherwise
   throwaway tests into the migration's oracle.

Safety discipline: the strangler runs against a **copy** of the real
`memory.db`, never the live one, until each command proves parity. The
production database is both the seam and the authors' daily intelligence asset,
so that is where data-corruption risk concentrates. Read-only commands may run
live; any write stays with Python until its ported version passes golden tests on
a copy. Back up first (`mm-backup`).

Consequences:

- The Python core is now maintenance-only; new Builder/Soul/Explorer feature work
  targets the TS core behind the seam, not `src/memory/`.
- CV20 and CV21 in-flight work is re-homed to TypeScript rather than being
  completed in Python.
- The SQLite schema and FTS5 configuration are effectively frozen and must be
  treated as a compatibility contract; schema changes require explicit migration
  discipline so existing user databases keep working.
- The first two concrete artifacts are this decision record and a **Pi read-only
  search spike**: a copied `memory.db` -> TS core -> `search` returning ranked
  results identical to Python on the golden corpus. The spike de-risks the
  hardest assumption (ranker parity) before broader commitment.
- A future TS package rename from `memory` to `mirror` can be reconsidered during
  the port, superseding the historical-namespace decision when intentionally
  planned.
- The strategic spine is now realized as [CV22 — TypeScript Core Port](roadmap/cv22-typescript-core-port/index.md),
  derived from this record after the hybrid-search parity spike (CV22.DS1)
  validated the approach on synthetic and real-DB data.

### CV22 TypeScript core scaffolding: node:sqlite, single `ts/` package, Node 24, Biome

**Date:** 2026-06-23
**Reference:** [CV22 — TypeScript Core Port](roadmap/cv22-typescript-core-port/index.md), [CV22.DS2 — TS Foundation & Read-Only Command Parity](roadmap/cv22-typescript-core-port/cv22-ds2-ts-foundation-read-only-parity/index.md), parent decision [database-seam strangler](#mirror-mind-ports-to-typescript-via-a-database-seam-strangler-not-a-rewrite)
**Participants:** Vinícius Teles

The strangler's transition state is durable — it must be comfortable to live in
for the whole port — so its scaffolding is load-bearing. The granular foundation
choices for the TS core were settled before standing it up:

- **SQLite driver — `node:sqlite`, behind a thin driver seam.** Keeps the spike's
  no-native-build payoff (FTS5 + bm25 come from the shared file; no
  `better-sqlite3` compile step). `node:sqlite` is still experimental, so it is
  isolated behind one driver module: the rest of the core never imports it
  directly, making a later swap to `better-sqlite3` cheap (low coupling).
- **Layout — a single top-level `ts/` package.** Seams mirror the Python core
  (`db`, `storage`, `intelligence`, `services`, `cli`). No npm-workspaces
  monorepo until a second publishable unit actually exists (front door / MCP in
  E6) — speculative structure is avoided (YAGNI).
- **Node floor — 24 LTS** (`engines.node >= 24`), where `node:sqlite` and native
  `.ts` execution are solid.
- **Parity net — committed synthetic goldens only.** CI runs golden parity over
  synthetic, PII-free corpora; real-DB parity (the authors' actual `memory.db`)
  stays a manual pre-merge dogfooding gate and never enters CI.
- **Lint/format — Biome** from the first file (one tool, format + lint).
- **Test runner — built-in `node:test` + `node:assert`** (zero-dependency, runs
  `.ts` directly), matching the lean local-first ethos.
- **Build — deferred.** Source stays `.ts`, run directly; `tsc --noEmit` for
  type-checking and erasable-syntax-only so native execution keeps working. The
  npm build/publish pipeline and the published package name (`memory` vs
  `mirror`) are E6 concerns.
- **CI — a new Node job** in `.github/workflows/tests.yml` (typecheck + Biome +
  `node:test` on synthetic goldens, pinned to Node 24); the Python job is
  unchanged.

These are realized first in CV22.DS2.TS1 (TS package scaffold & driver seam).

### Builder adds Refinement Work before release/push governance

**Date:** 2026-06-17
**Reference:** [CV20 Builder Mode Evolution](roadmap/cv20-builder-mode-evolution/index.md), [CV20.DS6 Refinement Workbench And Flow](roadmap/cv20-builder-mode-evolution/cv20-ds6-refinement-workbench-flow/index.md), Ariad branch `ariad-refinement-workbench` commit `2447705`

After CV20.DS5 made the Ariad Delivery Story lifecycle traversable end to end,
Mirror needs a way to refine the lived Builder lifecycle through real use without
turning every adjustment into roadmap Delivery Work. Ariad was extended on a
feature branch with a third work area: Refinement. Mirror will implement the
runtime side prospectively in CV20.DS6.

Decision: Builder should support a Workbench outside the roadmap. The Workbench
holds Change Requests and Refinement Stories. Roadmap items remain Delivery Work;
Workbench items become Refinement Work. A quick fix is not a separate flow: it
creates a minimal Refinement Story with one Change Request and pulls it
immediately.

Consequences:

- `CV20.DS6` becomes `Refinement Workbench And Flow`.
- Existing planned release/push governance moves to `CV20.DS7`.
- Debt ledger, method preferences, and Builder documentation move to `CV20.DS8`,
  `CV20.DS9`, and `CV20.DS10` respectively.
- Refinement Review records patterns, debt candidates, or follow-up, but does
  not mutate files directly. All mutations happen through Change Request cycles.
- The first intended dogfooding target after DS6 is `RS-001 Builder lifecycle
  end-to-end refinement`, living in the Workbench rather than the roadmap.

### Mirror Mind adopts Ariad prospectively after v0.27.0

**Date:** 2026-06-14
**Reference:** [CV20 Builder Mode Evolution](roadmap/cv20-builder-mode-evolution/index.md), [Ariad adoption note](roadmap/ariad-adoption.md), [v0.27.0 release note](../releases/v0.27.0.md)

After publishing `v0.27.0 — Ariad Builder Lifecycle Runtime`, Mirror Mind adopts Ariad as the project-level Builder method through the parent `mirror-mind` journey. The Builder Mode Evolution child journey remains adopted as the first dogfooding workstream until method inheritance between parent/child journeys is modeled explicitly. The adoption is **prospective**: existing CV20 roadmap and story artifacts remain valid historical records unless touched by active work, and new Builder delivery work should use Ariad's runtime lifecycle gates and deterministic surfaces.

Consequences:

- Future Mirror Mind Builder work should be pulled, planned, validated, reviewed, checked for coherence, and closed through Ariad Builder commands when possible.
- CV20 remains the first dogfooding area under the project-level adoption.
- The adoption does not retroactively rewrite DS1–DS4 artifacts.
- The current post-adoption priority order is DS5 Delivery Story Level Lifecycle, then DS6 Refinement Workbench And Flow, then DS7 Release And Push Policies, then DS8 Debt Ledger And Refactor Loop, then DS9 Method Preferences And Overrides, then DS10 Builder Documentation And Migration.
- Navigator preference/config override work remains explicitly planned in CV20.DS9 rather than assumed by adoption.

### CV21 converges on a canonical plugin plus MCP server, bridged by import

**Date:** 2026-06-14
**Reference:** [CV21 index](roadmap/cv21-runtime-expansion-ii/index.md), [CV21.DS1 Unified Plugin & MCP spike](roadmap/cv21-runtime-expansion-ii/cv21-ds1-unified-plugin-mcp-spike/index.md)

The CV21.E1 spike validated — in an isolated scratch directory, mutating no
production runtime config — that the post-CV8 ecosystem convergence is real
enough to package Mirror Mind once instead of maintaining N bespoke adapters.
Decision: **converge** on a canonical package (a Claude-format plugin plus a
Mirror MCP server) propagated per runtime by import/install.

Empirical findings:

1. **A Mirror plugin validates on Claude.** A minimal plugin bundling `mm-*`
   skills + lifecycle hooks passes `claude plugin validate` once unknown manifest
   keys are dropped (the 2.1.114 validator rejects `$schema`, despite the docs).
2. **The same component taxonomy validates on Antigravity.** `agy plugin
   validate` recognizes the identical categories (skills, agents, commands,
   mcpServers, hooks). The formats are structurally aligned but **not
   byte-identical**: Claude uses `.claude-plugin/plugin.json`; `agy` expects
   `plugin.json` at the plugin root and reads hooks/MCP from different locations.
   `agy plugin import claude` is the conversion bridge, so Antigravity consumes
   the Claude plugin rather than a hand-maintained agy-native copy.
3. **Claude `@skills-dir` in-place plugins** load a plugin folder from
   `<repo>/.claude/skills/` (project, trust-gated) or `~/.claude/skills/`
   (personal) with no marketplace and no install step — the cleanest packaging
   path for Mirror's `mm-*` skills + hooks + MCP.
4. **Codex** uses a local marketplace-snapshot model plus a full Claude-style
   hook system and native skills; it consumes the package via a marketplace
   snapshot or project `.codex/` hooks.
5. **MCP is portable but pull-based.** `mcpServers` is declared the same way
   across Claude, Antigravity, and Codex, so a Mirror MCP server is portable as
   the runtime-agnostic command surface. But MCP tools/prompts are invoked on
   demand; MCP **cannot do automatic per-turn Mirror Mode injection**. Automatic
   injection stays in per-runtime `UserPromptSubmit`/`BeforeAgent` hooks (now all
   Claude-shaped and thin). Grok Build, lacking per-turn hooks, caps at L3.

Canonical package shape: a **plugin** (Claude format) bundling `mm-*` skills +
lifecycle hooks, plus an **MCP server** (`python -m memory mcp`) for the
command surface and on-demand context. External extensions bundle into the
plugin's `skills/` and/or expose as MCP tools, so every runtime inherits them and
the `.agents/` exposure gap closes.

Propagation: Claude loads the plugin in place (E2); Antigravity via `agy plugin
import claude` (E6–E7); Codex via marketplace snapshot + native hooks (E3–E5);
Grok via shared MCP + skill discovery, capped at L3 (E9–E10). Live import
execution (which mutates each runtime's config) is deferred to those per-runtime
epics, where that mutation is in scope.

Fallback: if `agy`/`grok` plugin import proves unreliable during implementation,
keep thin per-runtime hook adapters but still share the MCP server and skill
surface. The foundation pays off either way, so no per-runtime epic is blocked on
import working perfectly.

**Revised 2026-10-13** by
[CV21 converges on the canonical plugin, with a native layer for Antigravity and shared hooks that know their runtime](#cv21-converges-on-the-canonical-plugin-with-a-native-layer-for-antigravity-and-shared-hooks-that-know-their-runtime).
The import bridge this entry relied on was first run in CV21.DS12, and it does not work.
Claude Code, Codex, and Grok take the plugin as it is. Antigravity takes its skills and
needs the thin native layer this entry kept as the fallback.

---

### Soul Mode active roadmap narrows after integration and web UI

**Date:** 2026-06-08
**Reference:** [CV18 Soul Mode More Voices](roadmap/cv18-soul-mode-more-voices/index.md)

After validating Wisdom Voice and Beauty Voice, the Soul Mode roadmap is narrowed. Passagem, Return To Center, Closing Day / Daily Soul Ritual, and additional new voices are discarded from the active roadmap. They remain historical exploration context, not planned product commitments.

The future Soul Mode sequence is:

1. Soul Mode Integration: closing rite, review, and safe identity enrichment proposals with explicit confirmation.
2. Soul Mode Web Ritual UI: a web experience for the ritual grammar already validated in text.

Wisdom/Beauty source libraries remain dormant rather than planned. Mirror should not maintain a local canonical library of texts only for Soul Mode. Source/library work may return only if there is a strong API/provider solution that can retrieve or ground sources externally without embedding a bespoke library in the core framework.

Consequences:

- Do not open delivery stories for Passagem, Return To Center, Closing Day, or new voice expansion unless this decision is explicitly revisited.
- Treat references to those rites in older Soul Mode docs as historical/exploratory context.
- Keep source-provider/library ideas out of the active roadmap until an API-based approach is identified.
- Prioritize integration first, then Web Soul Mode UI.

### Explorer persistence splits durable story state from handoff evidence

**Date:** 2026-06-07
**Reference:** [CV16.DS8 Persistence and Visibility](roadmap/cv16-explorer-mode/cv16-ds8-persistence-and-visibility/index.md)

CV16.DS8 is split into two delivery stories. DS8.1, Durable Explorer Stories, persists Exploratory Stories as durable, resumable, visible records with `active`, `archived`, and `promoted` lifecycle states. DS8.2, Editorial Handoff Evidence, adds source conversations, handoff completeness review, and optional privacy-safe `full-conversation.md` material.

Consequences:

- Persistence and lifecycle can ship without waiting for the heavier editorial evidence workflow.
- Handoff evidence no longer blocks Explorer from gaining durable memory.
- Source evidence and raw conversation export remain out of DS8.1.
- DS8.2 can focus on provenance, completeness, and privacy boundaries without redesigning story storage.

### Explorer Mode must route operational mutations through Builder boundary

**Date:** 2026-06-07
**Reference:** [CV16.DS9 Required Surface Rendering and Operational Boundary Contract](roadmap/cv16-explorer-mode/cv16-ds9-required-surface-rendering-contract/index.md)

Explorer Mode preserves uncertainty and thickens Exploratory Stories. It should not directly absorb clear operational requests such as editing files, applying procedures to documents, creating code, or mutating project state. When such a request appears while Explorer Mode is active, Mirror should name the boundary and ask to switch to Builder Mode before executing, unless a future explicit operational override is defined.

Consequences:

- Requests like “apply privacy rules to this generated document” are Builder work, even if the user is currently in Explorer Mode.
- Explorer should not call `story thicken` for operational mutations unless the result also changes the Exploratory Story and the user asks to preserve that change.
- DS9 will harden both required surface rendering and the Explorer-to-Builder operational boundary before the first Explorer release.

### Explorer thickening is for narrative change, not local refinement

**Date:** 2026-06-06
**Reference:** [CV16 Explorer Mode](roadmap/cv16-explorer-mode/index.md)

Explorer Mode should not treat every adjustment as story thickening. `story thicken` is reserved for substantive changes to the Exploratory Story, such as changed attractor, hypothesis, ritual, voice, scope, product concept, experiment, promotion boundary, central tension, or narrative arc. Local refinements like icons, microcopy, wording polish, labels, formatting, and small naming adjustments should remain conversational unless the user explicitly asks to preserve them.

Consequences:

- The Explorer skill now requires a `narrative/substantive` versus `local/refinement` classification before calling `story thicken`.
- If the assistant is uncertain whether a change belongs in the Exploratory Story, it should ask the user before updating story state.
- Explorer preserves discovery; it does not version every editorial polish.

### Explorer surfaces must render before interpretation

**Date:** 2026-06-06
**Reference:** [CV16 Explorer Mode](roadmap/cv16-explorer-mode/index.md)

Explorer Mode surfaces are user-facing product output, not internal command evidence. When a contained Explorer command returns a `△ ...` surface such as `STORY THICKENED`, the assistant must render that surface visibly before commentary or synthesis.

Consequences:

- The Pi skill now makes verbatim first-block rendering mandatory for Explorer story surfaces.
- A future CV16 hardening story will mark required surfaces in CLI output and, if possible, make runtimes preserve or enforce them.
- External validation should check not only that state changes, but that the visible surface appears before assistant interpretation.

### Explorer handoff produces transfer documents for Builder

**Date:** 2026-06-06
**Updated:** 2026-06-07
**Reference:** [CV16.DS7 Promotion Handoff to Builder](roadmap/cv16-explorer-mode/cv16-ds7-promotion-handoff-to-builder/index.md)

Explorer-to-Builder promotion must produce a transfer document set, not only switch modes with contextual memory. The handoff output lives under `docs/project/explorations/<exploratory-story-slug>/` when the active journey has a project path. The folder name is generated from the handoff or Exploratory Story title, without timestamp or opaque id. The set has four documents: `index.md`, `exploratory-story.md`, `handoff-info.md`, and `product-design-proposal.md`.

Consequences:

- Builder receives an editorial synthesis, concrete discovery narrative, caution/boundary document, and product design proposal before roadmap work begins.
- `index.md` orients Builder through the artifact set and carries the editorial synthesis.
- `exploratory-story.md` must preserve continuous story thickening, not only the final state fields.
- The product design proposal describes behavior and product shape, not implementation architecture.
- Promotion remains a two-step process: generate handoff, then confirm Builder.
- DS8 can later persist Exploratory Story records and connect durable story IDs to these artifact directories.

### Explorer Mode first release closes at handoff plus persistence

**Date:** 2026-06-06
**Reference:** [CV16 Explorer Mode](roadmap/cv16-explorer-mode/index.md)

The first Explorer Mode release will close after DS7 Promotion Handoff to Builder and DS8 Persistence and Visibility, followed by release packaging. Multiple simultaneous Exploratory Stories and more advanced Explorer capabilities are intentionally deferred until users can experiment with the first coherent version and generate feedback.

Consequences:

- DS7 and DS8 are the remaining product stories for the first Explorer release.
- Release packaging follows DS8 rather than expanding scope into multiple stories.
- Multiple Exploratory Stories become a future feedback-driven capability, not a prerequisite for the first release.
- The first release promise is a complete single-story flow: enter Explorer, open and thicken a story, name attractors, propose experiments, explicitly hand off to Builder, and recover the exploration beyond fragile runtime state.

### Explorer attractors are visible story state, not hidden detection

**Date:** 2026-06-06
**Reference:** [CV16.DS6 Experiment Proposals and Attractors](roadmap/cv16-explorer-mode/cv16-ds6-experiment-proposals-and-attractors/index.md)

Attractors in Explorer Mode are stored only when surfaced visibly in conversation. They live inside the current in-session Exploratory Story runtime payload, associated with the active journey story, rather than as durable standalone entities. The first implementation does not run hidden detection or an LLM classifier in the Python core.

Consequences:

- The user can ask for an attractor explicitly, and the assistant may propose one conversationally, but the state changes only when the attractor is rendered.
- Correcting an attractor replaces the current visible attractor instead of accumulating hidden competing interpretations.
- Experiment proposals are small learning moves, not Builder delivery plans.
- DS7 remains responsible for explicit Builder handoff after confirmation.

### Explorer Mode starts from Exploratory Story, not signal/radar modeling

**Date:** 2026-06-06
**Reference:** [CV16.DS4 In-Session Exploratory Story](roadmap/cv16-explorer-mode/cv16-ds4-in-session-exploratory-story/index.md), [ES-003 Explorer Mode](explorations/es-003-explorer-mode.md)

The first observable Explorer Mode behavior should preserve one accumulated Exploratory Story per journey rather than model signals and radar upfront. Signal vocabulary remains useful as method language, but the practical product value is the story that is becoming clearer across turns.

Consequences:

- DS4 stores `current_exploratory_story`, `narrative_field_summary`, and `last_story_card` only.
- Signal/radar behavior is deferred until practice proves it adds value.
- DS7 should render story-opening, story-thickening, narrative snapshot, and promotion surfaces before reintroducing a broader signal model.
- Explorer remains a cognitive lens for uncertainty before commitment, not a taxonomy of every exploratory fragment.

### Historical conversation journey repair is explicit and backup-gated

**Date:** 2026-05-25
**Reference:** [CV9.E6.S6 Personal Mirror Validation](roadmap/cv9-mirror-1-0/cv9-e6-web-visibility/cv9-e6-s6-personal-mirror-validation/index.md), [Troubleshooting](../process/troubleshooting.md#pi-builder-conversations-appear-without-journeys)

Mirror Mind must not silently rewrite historical conversation journey
associations. When a runtime bug leaves conversations with `journey = NULL`, the
fix for future sessions belongs in core runtime logging, but historical repair
must be explicit, reviewable, and backup-gated.

The repair path is therefore:

```bash
uv run python -m memory conversation-logger repair-journeys
uv run python -m memory conversation-logger repair-journeys --apply
```

The dry-run lists high-confidence candidates. The apply path creates a database
backup before mutation and only updates `conversations.journey` for rows matched
conservatively from activation language or explicit build commands. Ambiguous
rows remain unchanged.

Consequences:

- The database remains personal memory, not a surface the framework rewrites
  silently.
- User trust is preserved through visible candidates and pre-repair backup.
- Workspace can become truthful again after repair without pretending inference
  is perfect.
- Future repair tools should follow the same policy: diagnose first, backup
  before mutation, apply only reviewed or high-confidence changes.

### Mirror web visibility uses perspectives, starting with Atlas and Workspace

**Date:** 2026-05-24
**Reference:** [Mirror Web Perspectives](../product/envisioning/web-perspectives.md), `mirror-1-0-market-entry` journey

The Mirror Mind 1.0 web visibility surface will be explored through
perspectives rather than fixed user types. A perspective is a viewing mode over
the same Mirror data, not a permanent classification of the user. The two
initial perspectives share Mirror Core but intentionally differ in information
architecture and design rhythm.

The first two perspectives are:

- **Atlas:** identity-first view for exploring identity, personas, memories,
  patterns, journeys, and conversations through an editorial psyche map.
- **Workspace:** work-first view for following journeys, decisions, tasks,
  conversations, and relevant context through an analytical dashboard.

If no default perspective is configured, the web app should ask how the user
wants to look at their Mirror. The selected default can be saved, but the active
perspective must remain visible and switchable.

Consequences:

- The web app should not become a database admin surface.
- Atlas and Workspace should reuse the same underlying data while changing
  layout, density, rhythm, labels, ordering, and interpretive emphasis.
- Identity remains foundational, but it is not forced as the only front door for
  operational users.
- The shared shell, object model, detail grammar, design tokens, and evidence
  pattern create unity across otherwise different perspectives.
- Evidence and provenance should be available as a shared detail pattern before
  becoming a full perspective or graph interface.
- Roadmap work should be derived after iterating the documented metaphor,
  decisions, and wireframes.

### Web visibility uses a Core Surface API, not direct web data access

**Date:** 2026-05-24
**Reference:** [Web Surface Specification](../product/specs/web-surface/index.md), [Mirror Web Perspectives](../product/envisioning/web-perspectives.md)

The Mirror Mind web app should be a thin local interface over Mirror Core. Web
routes must not execute SQL, inspect raw schema details, or compose identity,
memory, journey, conversation, Atlas, or Workspace meaning inline.

Mirror Core will expose a surface composition layer for web read models:

```text
web -> surfaces -> services -> storage -> db
```

Initial surfaces include Atlas home, Workspace home, object detail, evidence,
and search. These surfaces return explicit typed DTOs shaped for the UI. Atlas
and Workspace may have different information architecture and design rhythm, but
they remain read models over the same domain objects.

Consequences:

- Web handlers stay small and transport-focused.
- Domain retrieval remains in services and storage.
- Surface composition owns UI-shaped read models and empty states.
- Atlas and Workspace avoid duplicating data access logic.
- Live LLM calls should not happen during page rendering; synthesis should come
  from persisted data or be absent.
- Tests should cover surface composition independently from the HTTP server.

### Mirror 1.0 web visibility starts with a read-only Atlas vertical slice

**Date:** 2026-05-24
**Reference:** [Mirror Web Perspectives](../product/envisioning/web-perspectives.md), [Web Surface Specification](../product/specs/web-surface/index.md)

The first 1.0 web visibility roadmap should start with a narrow vertical slice,
not a broad inventory of every Mirror object. The slice should prove the full
path from shell to surface composition to services to rendered detail.

Initial slice:

```text
perspective shell
first-run perspective choice
user-home default perspective setting
Atlas psyche map
Identity region with real data
Personas region with real data
supported object detail
evidence placeholder or real provenance where available
```

The web visibility surface remains read-only in 1.0. Editing identity, memories,
conversations, or other runtime state is explicitly out of scope for the first
release.

Data coverage for 1.0 is intentionally uneven and should be represented
honestly:

- Identity and personas are real.
- Memories, journeys, conversations, tasks, and evidence may be partial.
- Decisions may be derived or placeholder until a stronger model exists.
- Search is outside the first vertical slice unless existing retrieval services
  make it cheap.

Success criterion: a user can open the local web app and understand what exists
inside their Mirror without reading the database or using CLI commands.

Consequences:

- Roadmap stories should start with shell, user-home preference, Atlas surface
  DTOs, identity/persona data, detail view, and evidence affordance.
- Workspace should follow after the surface pattern is proven.
- Empty states are part of the product, not a failure.
- The release should be validated manually against the user's real Mirror.

### Release updates use stable/main channels

**Date:** 2026-05-22
**Reference:** [CV9.E3.S10 Stable Release Channel Management](roadmap/cv9-mirror-1-0/cv9-e3-distribution-tooling/cv9-e3-s10-stable-release-channel-management/index.md), [Versioning](../process/versioning.md), [Release Notes](../process/release-notes.md)

Mirror Mind separates integration from published releases. `main` is the integration and dogfooding channel. `stable` is the user-facing release channel. A push to `main` is not a release.

Each clone chooses its update channel through `.mirror-update-channel`, a local gitignored file with valid values `stable` and `main`. Missing, unreadable, or unknown values default to `stable`, because user-facing clones should follow published releases by default.

Consequences:

- `runtime update` uses the configured channel rather than assuming every `main` commit is user-facing.
- `runtime status`, `runtime version`, and `welcome` surface the channel so the user can see whether they are on stable or dogfooding main.
- `stable` should advance only through release promotion: version bump, release note, CI, smoke validation, tag, and fast-forward of the stable branch.
- Release notes are exposed through `runtime release-notes` and the `mm-release-notes` skill, but the user-facing prompt is natural language: "What's new in the latest Mirror Mind release?"
- A future Maestro release doctor can automate promotion checks.

### Documentation IA keeps the docs home first and product surfaces together

**Date:** 2026-05-22
**Updated:** 2026-05-24
**Reference:** [CV9.E5.S2 Documentation Information Architecture](roadmap/cv9-mirror-1-0/cv9-e5-process-versioning-alignment/cv9-e5-s2-documentation-information-architecture/index.md), [Ariad documentation home](https://github.com/mirror-mind-ai/ariad/blob/main/docs/index.md)

Mirror Mind adopts Ariad's documentation pattern for the 1.0 docs home: a short narrative opening, explicit "start here" paths, and the Process / Project / Product triad as the organizing spine. A practical Reference layer is allowed for command, operations, and developer lookup material.

The web docs browser should open on `docs/index.md`, titled "Mirror Mind Documentation", rather than the first alphabetic document. The docs home is the front door and appears as "Home" in the navigation menu.

The project will not move files before 1.0 solely for symmetry, but product-owned surfaces may move when navigation pressure makes the current location confusing. The following locations remain stable for now:

- `docs/releases/` stays top-level as the prospective release-note home.
- `docs/product/architecture.md` lives under Product because architecture is part of the Mirror Core product surface.
- `docs/product/api.md` lives under Product because the Python API is part of the Mirror Core product surface.
- `docs/process/runtime-repair-policy.md` and `docs/process/troubleshooting.md` stay under Process because they describe safe operating policy and repair practice.
- `docs/process/worklog.md` stays single-file through 1.0, with post-1.0 archive-by-release or archive-by-year as the scaling rule if it becomes hard to scan.

Consequences:

- The docs home should make reader paths explicit instead of acting only as an inventory.
- Stable reader paths are preferred over large moves during the 1.0 readiness cycle, but the web navigation experience can justify small IA corrections.
- A future `docs/reference/` or `docs/operations/` subtree remains possible, but it should be justified by accumulated navigation pressure rather than introduced preemptively.

### Mirror Mind clones declare a role

**Date:** 2026-05-22
**Reference:** [CV9.E3.S6 Clone Role Guard](roadmap/cv9-mirror-1-0/cv9-e3-distribution-tooling/cv9-e3-s6-clone-role-guard/index.md)

Mirror Mind code is run from at least two kinds of clones: a production clone used in daily work, and a dev clone used to build the framework. Without an explicit marker, these clones are indistinguishable, and development work can land in the production clone by accident.

Each Mirror Mind clone now declares its role through `.mirror-clone-role` at the repository root. Valid values are `production` and `dev`. The file is local to each clone and ignored by git. When the file is missing, unreadable, or carries an unknown value, the role defaults to `production`.

Consequences:

- Production is the safe default. Dev is the explicit opt-in.
- Builder Mode (`python -m memory build load <slug>`) applies the guard only when the journey `project_path` points at a Mirror Mind source checkout. It refuses a Mirror project checkout marked `production` unless the user passes `--ignore-production-role`, but ordinary journey projects are not blocked by a missing Mirror clone-role marker. If no `project_path` is configured, it falls back to the current directory. The override exists for real-life exceptions and is logged in the command output, not hidden.
- Runtime status and runtime version both report the current clone role, so the boundary is visible in every read-only inspection.
- Production clones receive code through `git pull` today and through `runtime update` later. They are not edited directly.

### Mirror self-update begins with runtime status

**Date:** 2026-05-22
**Reference:** [Ariad coherent update policy](https://github.com/mirror-mind-ai/ariad/blob/main/docs/method/explicit-policies.md), [Runtime status command](../../REFERENCE.md#commands)

Mirror self-update work starts with a read-only runtime status command, not with an update executor.

Rationale: Ariad's coherent update policy requires the current state to be visible before operational updates proceed. Mirror must know its version, repository state, mirror home, database, extensions, Python runtime, and environment before it can safely plan or execute a future self-update.

Consequences:

- `python -m memory runtime status` is the first slice of the self-update track.
- Dirty git state, missing mirror home, missing database, or missing repository information are reported as `attention needed`.
- Future update planning should build on this status surface before adding backup, release discovery, migration execution, or rollback behavior.

### Development process and versioning are explicit and prospective from CV9.E5 onward

**Date:** 2026-05-19
**Reference:** [CV9.E5 Process & Versioning Alignment](roadmap/cv9-mirror-1-0/cv9-e5-process-versioning-alignment/index.md), [Development Guide](../process/development-guide.md), [Versioning](../process/versioning.md), [Release Notes](../process/release-notes.md)

Mirror Mind adopts an explicit development process based on three dimensions
(process, project, product), the expand/collapse operating rhythm, and a story
lifecycle with mandatory checkpoints and a coherence check.

The versioning model is prospective. Versions through `v0.7.0` remain valid
historical project facts and are not semantically reinterpreted. From CV9.E5
onward, future version bumps follow the rule documented in
[Versioning](../process/versioning.md): MAJOR for completed Capability Values,
MINOR for completed Epics, and PATCH for independently released Stories or
maintenance fixes.

Future releases should receive narrative release notes under `docs/releases/`,
following [Release Notes](../process/release-notes.md). Retroactive release
notes for historical tags are optional archival work, not a prerequisite for the
new process.

CV9 completion may become `v1.0.0` as the first prospective major boundary,
because CV9 is the public-release readiness boundary for Mirror Mind 1.0. This
is a forward-looking product boundary, not a rewrite of previous version
history.

### Coherence is a Builder lifecycle capability, not a command-first flow

**Date:** 2026-05-09
**Reference:** [Coherence product architecture](../product/envisioning/index.md), [Coherence runtime spec](../product/specs/coherence-runtime/index.md), [CV10 Coherence Engine](roadmap/cv10-coherence-engine/index.md)

Coherence will be integrated into the natural Builder lifecycle instead of
being exposed primarily as a command users must remember. The user experience
remains: activate Builder Mode for a journey. When coherence is enabled,
Builder runs a preflight against the journey's `project_path`, injects a UoC
summary into the Builder briefing, surfaces blocking gaps before implementation,
and refreshes coherence after meaningful changes.

This keeps the separation clear: Builder executes, coherence governs, lenses
provide opinion, and Mirror remembers.

---

### Maestro is the doing-first product frame over Mirror Core

**Date:** 2026-05-09
**Reference:** [Coherence product architecture](../product/envisioning/index.md)

Maestro is not a separate runtime, not a competing Builder mode, and not a
standalone coherence engine. Maestro is the public product frame for a
software-development audience: Builder plus active software lenses plus the
coherence protocol, powered by Mirror Core.

Mirror remains the underlying architecture: identity, memory, journeys,
personas, attachments, and long-term continuity. Maestro attracts through doing;
Mirror reveals itself through use.

---

### Localization and audience modes are Mirror-wide surfaces

**Date:** 2026-05-09
**Reference:** [CV11 Localization](roadmap/cv11-localization/index.md), [CV12 Audience Modes](roadmap/cv12-audience-modes/index.md)

Coherence exposed two surface concerns: language and audience mode. They are not
owned by the coherence engine. Localization and audience modes are Mirror-wide
capabilities.

Localization changes language, not semantics. Audience mode changes explanation
strategy, not truth. Coherence must stay compatible with both by separating
stable semantic ids from human-facing text, but full localization and audience
mode behavior are planned separately.

---

### `memory` remains the historical package namespace for Mirror Core

**Date:** 2026-05-09
**Reference:** [CV13 Mirror Web Console](roadmap/cv13-mirror-web-console/index.md)

The Python package is still named `memory` for historical reasons, but it now
contains more than the memory subsystem. It is the current namespace for Mirror
Core and runtime interfaces, including skills, CLI dispatch, and the local web
console.

New modules may continue to live under `memory.*` until a future package rename
to `mirror` is intentionally planned. This avoids coupling the current Web
Console PR to a broad package rename.

---

### Mirror Web Console starts as a local read-only docs browser

**Date:** 2026-05-09
**Reference:** [CV13 Mirror Web Console](roadmap/cv13-mirror-web-console/index.md), [CV13.E1 Docs Browser](roadmap/cv13-mirror-web-console/cv13-e1-docs-browser/index.md)

The Mirror Web Console will begin with a small, local-first, read-only slice:
browsing and rendering Markdown documentation. Broader capabilities such as
configuration inspection, identity/persona inspection, and editing workflows are
future epics.

The first implementation binds to `127.0.0.1`, reads only approved documentation
roots, rejects path traversal, and renders Markdown as HTML.

---

### CV8 runtime order inverted: Gemini CLI first, Codex second

**Date:** 2026-04-29
**Reference:** [CV8 index](roadmap/cv8-runtime-expansion/index.md), [CV8.E1 Gemini CLI spike](roadmap/cv8-runtime-expansion/cv8-e1-gemini-cli-runtime-spike/index.md)

The original CV8 plan had Codex first (E1–E3), adapter hardening (E4), then
Gemini CLI second (E5–E7). The order was inverted because:

1. **Gemini CLI was already installed** (0.38.2 via Homebrew). The spike could
   happen immediately without any setup friction.
2. **The spike revealed L4 full parity**. Gemini CLI exposes a complete shell-hook
   lifecycle (`SessionStart`, `BeforeAgent`, `AfterAgent`, `SessionEnd`), a stable
   session UUID via `$GEMINI_SESSION_ID`, transcript path in every hook's stdin,
   per-turn context injection via `BeforeAgent` `additionalContext`, and native
   SKILL.md discovery. The implemented project-local surface is now the shared
   `.agents/skills/` tree, because Gemini CLI can read it and a parallel
   `.gemini/skills/` tree conflicts — still satisfying every Mirror Mind runtime
   requirement.
3. **Gemini CLI's hook model is closer to Claude Code** than Pi is. This makes the
   Gemini CLI adapter a cleaner first test of the general runtime contract: it exercises
   the same shell-hook path Claude Code uses, proving the contract generalizes to a
   second shell-hook runtime without modification.
4. **Deferred extraction is already battle-tested** from Pi. `SessionEnd` is best-effort
   in Gemini CLI, but deferring extraction to the next `SessionStart` is the exact model
   Pi uses — no new mechanism needed.

Codex remains second. It benefits from the adapter hardening that Gemini CLI forces
before Codex work begins.

---

### Shadow is both a structural layer and a memory destination

**Date:** 2026-04-26
**Reference:** [CV7 §5.5 of draft-analysis](roadmap/cv7-intelligence-depth/draft-analysis.md), [CV7 index](roadmap/cv7-intelligence-depth/index.md), [CV7.E4](roadmap/cv7-intelligence-depth/cv7-e4-memory-depth/index.md)
**Source:** Mirror Mode session with the therapist persona (recorded
conversation, 2026-04-26)

In the Jungian frame, shadow is not a category of content; it is a region
of the psyche defined by its relationship to ego consciousness. The
architectural consequence:

- **Memory destination side** — raw shadow material (tensions, avoidances,
  contradictions, repeated emotional vocabulary) accumulates as extracted
  memories with `layer = shadow`. Already partly in our schema; extraction
  discipline (CV7.E3) sharpens what lands here.
- **Structural layer side** — a `shadow` layer in the `identity` table,
  peer to `self` and `ego`. Holds consolidated, ready-to-surface shadow
  observations. Composes into the prompt under its own conditions.
- **Consolidation as integration** — the bridge. Raw memories cluster,
  get reviewed, distilled into structural content; raw memories remain as
  provenance.

Readiness states (`observed → candidate → surfaced → acknowledged →
integrated`) live as a column on memories. Reception gains a
`touches_shadow` axis distinct from `touches_identity`. Composition is
asymmetric: shadow surfaces with provenance and only when evidence
supports it, never as a verdict.

The remaining sub-question — the promotion mechanism (auto by
repetition, manual by acknowledgment, or hybrid) — is parked for the
CV7.E4.S3 / E4.S4 planning pass.

---

### Expression pass and `mode` axis deferred from CV7

**Date:** 2026-04-26
**Reference:** [CV7 §8.1 of draft-analysis](roadmap/cv7-intelligence-depth/draft-analysis.md), [CV7.E2](roadmap/cv7-intelligence-depth/cv7-e2-reception/index.md)

Reception in CV7.E2 ships with four axes (`personas, journey,
touches_identity, touches_shadow`), not five. The `mode` classification
(conversational / compositional / essayistic) and the post-generation
expression pass that Alisson built as the form-shaping mechanism in
`mirror-mind` CV1.E7.S1 are **deferred from CV7**.

**Rationale.** The expression pass solves *proportionality* — short
messages getting back essays, casual asks getting back lectures. We do
not have evidence yet that this is among our top complaints, and we do
not have the instrumentation to measure it honestly. Building the cure
before measuring the disease is the over-engineering CV7 is trying to
avoid.

**Watch criterion.** Once CV7.E1 lands, a *proportionality probe* gets
added to the eval harness: short, casual, lived-in messages with the
expectation that responses stay short and proportional. If responses
systematically over-shape (essays for one-line messages, lectures for
casual asks), the expression pass earns its way back into the roadmap as
a focused mini-CV or epic in CV8 with its own success criteria.

**Anti-trap.** "Stamp `mode` on the assistant message now, build the
expression pass later" is rejected. A mode stamp without a downstream
consumer is dead metadata. When we revisit, classification and
consumption come back together — or neither.

---

### Consolidation promotion mechanism: manual-by-acknowledgment for S3

**Date:** 2026-04-29
**Reference:** [CV7.E4.S3](roadmap/cv7-intelligence-depth/cv7-e4-memory-depth/index.md), [CV7 §5.4 and §6 of draft-analysis](roadmap/cv7-intelligence-depth/draft-analysis.md)
**Source:** Engineering planning pass — the E4 index and draft-analysis both flag this as the highest-leverage decision in CV7.

**Decision: manual-by-acknowledgment.**

The three options were:
- **Auto-by-repetition**: system automatically promotes a memory when access_count or use_count crosses a threshold
- **Manual-by-acknowledgment**: user reviews proposals and explicitly accepts, edits, or rejects
- **Hybrid**: auto-surface candidates, require explicit acknowledgment to promote

**Why manual-by-acknowledgment for S3:**

1. **We don't know what the promotion mechanism wants to be.** The draft-analysis says this explicitly. Auto-by-repetition needs calibration data we don't have: which threshold? which signals? Implementing auto before we have data from real consolidation sessions means tuning blind — the same anti-pattern CV7.E1 was designed to prevent.

2. **Consolidation is not memory hygiene; it is integration.** The Jungian frame matters here. Promoting a pattern into structural identity (or shadow) is a meaningful act — it changes how the mirror will respond to future conversations. That act deserves human judgment, at least until we understand the failure modes.

3. **Provenance is safer with explicit acknowledgment.** When a user accepts a proposal, they know what entered the structural layer and why. When the system auto-promotes, the user has no clear moment of ownership. Confusion about "why does the mirror believe X" is a high-cost failure.

**How it works in S3:**
- `mm-consolidate scan` clusters similar memories and calls an LLM to propose one of: merge, identity_update, or shadow_candidate
- Proposals are stored in the `consolidations` table with `status='pending'`
- User reviews each proposal in conversation and issues `mm-consolidate apply <id>` or `mm-consolidate reject <id>`
- On acceptance: identity is updated, source memories advance to `readiness_state='acknowledged'`, provenance is preserved
- On rejection: proposal is marked `rejected`, memories stay at their current state

**Hybrid deferred:** The hybrid approach (auto-surface + manual acknowledgment) is what S3 implements — scan is automatic, promotion is not. Full auto-by-repetition (skip the review loop) is a future extension once we have data from real sessions showing which proposals users consistently accept.

---

### English domain language is complete and tagged

**Date:** 2026-04-17
**Commits:** `fb0bcf6` through `d425b52`

All runtime paths — Python API, CLI, schema, config, seed, hooks, skills,
identity YAMLs, and docs — use English names. The migration took 9 sessions and
~40 commits. Compatibility aliases and runtime fallbacks have been removed.
Migration-only support remains in database migrations and migration rehearsal
code to allow upgrading old databases.

See also: [CV0 English Foundation](roadmap/cv0-english-foundation/index.md).

---

### Pi adoption ports interface ideas from `mirror-pi`, not the old `memoria` core

**Date:** 2026-04-17
**Reference:** [CV1 Pi Runtime](roadmap/cv1-pi-runtime/index.md)

The `~/dev/workspace/mirror-pi` spike (Henrique's project) is pre-English-migration
and still uses `memoria`, `travessia`, `.espelho`. It is useful as a working
spike — particularly the `.pi/extensions/mirror-logger.ts` pattern and the Pi
session lifecycle handling — but it should not be ported wholesale.

The right move: adapt the Pi interface ideas against the current English
`memory` core. `mirror` becomes dual-interface; `mirror-pi` is a reference,
not the source.

---

### `mirror` stays local-first; client-server is a future/parallel track

**Date:** 2026-04-17

Alisson's `mirror-mind` is a greenfield server version with bearer token auth
and a web interface. That is a valid and separate direction.

`mirror` is the mature local runtime. Making it model/runtime agnostic
(Pi support, CV1) does not require adding a server. Client-server remains a
future track or a parallel project — not a CV1 concern.

---

### Skill logic extraction is a prerequisite for Pi

**Date:** 2026-04-17
**Reference:** Briefing D8

Pi skills cannot be thin wrappers until the shared `src/memory/skills/` modules
exist. CV1.E1 (Shared Command Core) must complete before CV1.E2 (Pi Skill
Surface) can begin. This sequencing is explicit in the CV1 roadmap.

---

### Documentation scaffold before Pi implementation

**Date:** 2026-04-17

Adopted the planning and documentation style from Alisson's `mirror-mind` repo.
The docs scaffold (index, briefing, decisions, roadmap, principles, process) is
created before writing any CV1 code. This gives every future story a place to
live: a plan, a test guide, and a verification moment — before a line of
implementation is written.

---

### Skill layer principle: Python/CLI owns DB; Agent owns filesystem; no run.py

**Date:** 2026-04-18
**Reference:** CV3.E4 Skill Architecture Cleanup

Every skill in both runtimes (Claude Code and Pi) calls `python -m memory <command>` directly from SKILL.md. No `run.py` intermediary exists under `.claude/skills/` or `.pi/skills/`.

The principle: **Python/CLI owns** everything that touches the database — identity, memories, conversations, metadata. **The agent owns** conditional logic, multi-step workflows, and filesystem reading. A `run.py` is only justified if the logic cannot be expressed as a `python -m memory <command>` call — which has not been the case for any skill to date.

Before CV3.E4, skills accumulated `run.py` wrappers that duplicated CLI modules, mixed DB operations with filesystem traversal, and drifted from one another. CV3.E4 eliminated all 23 run.py files across both runtimes, extracted the remaining logic into canonical CLI modules (`cli/build.py`, `cli/journeys.py`, `cli/consult.py`), and moved banner/icon output into `memory.skills.mirror.main()`.

The `mm:build` hybrid illustrates the pattern: `python -m memory build load <slug>` does all DB work and emits `project_path` as its final output line; Claude Code then reads the docs directory natively using its file tools. Neither side duplicates the other's capability.

---

### CV4 direction: framework/user separation with user homes under `~/.mirror-minds/<user>`

**Date:** 2026-04-18

The next roadmap capability after CV3 is **CV4 — Framework/User Separation**. Mirror Mind should evolve from a repo that contains one user's live identity into a reusable framework with user-owned homes outside the repo.

Target direction:
- the repository keeps only generic identity templates under `templates/identity/`
- real user identity lives under `~/.mirror-minds/<user>/identity/`
- runtime state lives beside it in `~/.mirror-minds/<user>/memory.db`
- default subdirectories `backups/` and `exports/` also live under the user home, but remain configurable to other locations
- legacy Portuguese-era assets (for example `memoria.db`) migrate into this user-home layout

This decision resolves the previously open `MIRROR_USER_DIR` discussion in principle. The implementation details still belong to CV4 planning and stories, but the architectural direction is now set: framework in the repo, real identity and runtime state in the user home.

`uv` is explicitly out of scope for CV4. It may be revisited later as a tooling improvement, but it is not part of the framework/user separation capability.

---

### The TypeScript front door may accept `--mirror-home` where a Python command refuses it

**Date:** 2026-09-08
**Reference:** [CV22.DS7.US6](roadmap/cv22-typescript-core-port/cv22-ds7-command-burn-down/cv22-ds7-us6-soul-mode/index.md), [burn-down ledger](roadmap/cv22-typescript-core-port/cv22-ds7-command-burn-down/burn-down-ledger.md)

Python's `soul` parser declares no `--mirror-home` and refuses the flag with argparse's
exit 2. `explore` has the same gap. The TypeScript front door resolves the mirror home
uniformly for every command it answers, so a ported `soul` accepts a flag its oracle
rejects.

Decision: **accept the superset and record it.** The TS route keeps `--mirror-home`;
Python is not taught the flag as part of the port.

The reasoning is that this changes no answer for any invocation that works today. The
flag currently produces an error on Python, so no caller can depend on its behavior, and
every skill and hook invokes `soul` without it. Reproducing the refusal in TypeScript
would mean writing code whose only purpose is to fail, in a command family that DS10
deletes from Python anyway; teaching Python the flag would mean growing the surface of a
core being retired.

The divergence is asserted on BOTH sides in the lifecycle smoke — TS exits 0, Python
exits 2 — so it stays visible as a recorded property rather than drifting silently. The
same decision covers `explore` when DS7.US7 reaches it.

This does not license divergence generally. Parity remains the rule; a superset is
acceptable only when the oracle's behavior is an error, no caller can depend on it, and
the difference is recorded and asserted.

### The web console is retired, not ported, and DS7 closes at 14/14

**Date:** 2026-09-17 · **Context:** CV22.DS7.US9 (Workspace and web hierarchy
parity) was pulled as the last DS7 story, planned in full, and reviewed by the
persona panel. Reading that plan, the Navigator asked what would actually change
for the user after it shipped. The answer was: nothing — `python -m memory web`
would keep serving the product unchanged, because the process cutover is DS10's.

**The decision: the Python web console is retired rather than ported. CV22 will
not reimplement it in TypeScript. US9 closes unported, DS7's non-command rider is
lifted, and DS7 closes at 14/14.**

Reasons:

1. **The surface is barely used.** The rider was already sequenced last for this
   reason — zero `web` conversations in the preceding thirty days. Porting a
   surface nobody opens is the most expensive way to reach zero.
2. **A better replacement is already a journey.** `mirror-gui` exists to build
   graphical surfaces over Mirror's memory, identity, journeys, and modes. A
   desktop client makes the browser console largely redundant; porting the web
   console first would spend CV22's budget on the surface being superseded.
3. **US9's value was contract transfer, not user benefit.** Its own acceptance
   criteria required *no user-visible change*. What it bought was an owner for
   the hierarchy contract before Python deletion. Retirement buys the same
   safety more cheaply: a deleted surface needs no owner.
4. **The precedent already exists in this Delivery Story.** `migrate-legacy` and
   `memory-rehearse-migration` were retired with a documented cutoff on
   2026-09-07 rather than ported, and the SQLite Refinement Workbench followed on
   2026-09-09. `web` is the same shape of decision, one surface larger.

**What survives US9's closure.** The hierarchy *semantics* were never web-only
and are already TS-owned and done: `listJourneyOptions()` (numeric depth,
complete lineage, bounded malformed cycles), `resolveParentJourney()` (CR050
metadata authority), `validateParentJourney()`, and `createJourney()` /
`setParentJourney()` (CR052). Only the Workspace-specific projection —
`journeyMap`, `locationPath`, `nearbyJourneys`, `scene` — and the browser
compatibility evidence are dropped. US9's authored `index.md` and `plan.md` stay
in the repository as the record of what was decided against, including the cost
read from code and the five-lens review.

**One invariant is re-homed, not deleted.** US9's selected-journey isolation
contract — a focused surface shows only records whose journey *is* the selected
journey, ancestors contributing lineage but no conversations, memories, tasks,
attachments, metrics, or synthesis scope — is a product rule about hierarchy, not
about HTML. It is handed to `mirror-gui`, which will render a tree and would
otherwise rediscover it by leaking.

**What DS10 inherits.** DS10's Workspace/web *convergence* gate becomes a
*retirement* gate: no TS web process, no endpoint inventory, no static-asset
packaging. It deletes `src/memory/web/`, the `web` entry in `__main__.py`, the
web unit tests, and the user-facing documentation in `README.md`, `REFERENCE.md`,
and `docs/getting-started.md`, after a documented cutoff in the release note.
The command denominator is unchanged — `web` was already out of it, owned by
DS10.

**Risk accepted, and named.** `mirror-gui` is at stage *Starting*: its first
slice is not defined and its done condition is explicitly deferred. So the
replacement does not exist yet, and between DS10's deletion and the desktop
client's first usable release there may be **no graphical surface at all**. That
is acceptable because the console is already effectively unused, and because the
data remains fully reachable through the CLI and the runtimes. It would stop
being acceptable if the console became load-bearing again before DS10 executes.

**Revisit trigger.** A real need for a browser-reachable Mirror surface before
`mirror-gui` ships — for example remote or multi-device access, which a desktop
app does not cover — or a DS10 finding that something outside `src/memory/web/`
depends on the console. Either reopens the question *before* deletion, not after.

### The Windows Frame and installer are retired, not re-homed, and no Windows story is promised

**Date:** 2026-10-09 · **Context:** [CV22.DS10.US3](roadmap/cv22-typescript-core-port/cv22-ds10-python-retirement-npm-distribution/cv22-ds10-us3-npm-distribution/index.md)
plateau 5, decision D4 of its [plan](roadmap/cv22-typescript-core-port/cv22-ds10-python-retirement-npm-distribution/cv22-ds10-us3-npm-distribution/plan.md#decisions-this-plan-asks-the-navigator-to-take);
the [cutoff](../releases/pending-cutoffs.md#the-windows-frame-and-installer). US2 re-homed
both to US3 on 2026-09-23 because their new shape would depend on the npm artifact's `bin`
and install path; TS5 left them as the last Python callers in the tree and exempted their
files by name "until US3".

**The decision: `frame/`, `installer/`, `docs/installer/`, the `windows-installer.yml`
workflow, its profile smoke, and the ES-004 mockup are deleted; they remain at
`cv22-last-python-bearing` and in the v0.30.0 and v0.31.8 release assets; the cutoff names
`v0.31.14` as where they work; and no Windows product over the npm package is promised.**

**Why retire rather than re-home.** Their premise was a `uv`-bearing git clone: the
installer put Git, Node, `uv`, and Pi on the machine, cloned the repository, and ran
`uv sync`; the Frame spawned the interpreter for eight commands; both found the tree by
the deleted `pyproject.toml`. Re-homing — nine call sites, four root-detection sites,
`uv sync` → `npm ci`, Node 24 in the workflow — would have shipped a Windows product over
a core that is tested on macOS and Linux only, with no Windows CI and one known
Windows-breaking path (the snapshot promotion by rename, US3 D10). A Windows product
deserves its own story and its own CI, as the web console and Mirror Desktop had their
own decisions.

**Why no story is promised.** The second plan review (2026-10-05) found D4 argued from
premise and asked for the number. Read from the GitHub release assets with `gh api` on
2026-10-09: `MirrorMind-Setup-0.30.0.exe` on v0.30.0, one download (2026-07-05);
`MirrorMind-Setup-0.31.0.exe` on v0.31.8, two downloads (2026-08-07); three in all, none
since August, and nobody the Navigator knows of runs it. A promise with no demand behind
it is a roadmap entry nobody asked for; a Windows product waits for a request.

**What the cutoff tells a Frame user.** Read from the deleted installer, not assumed: its
clone tracks `stable`, which the CV22 release will point at a tree with no engine for the
Frame, so updating from inside the Frame would complete and break — stay on `v0.31.14`
there, or move to the npm package on a supported platform; and the home `init` wrote at
`.mirror\<user>` under the profile is an ordinary home the package can open. The cutoff
does not mention WSL: a sentence shaped like a claim about something nobody has run does
not belong in a release note.

**What holds it.** The `frame-installer` row in the retired-surface guard: absence by
path and by suffix (no `.ps1`, `.psm1`, `.iss`, or `.cmd` anywhere), residue by the
product's file names. With the Frame gone, the DS10 Zero Python gate closed for the
shipped artifact the same day: the pack guard forbids the interpreter-invocation forms in
shipped content, importing the retired-surface guard's own list so the two halves cannot
drift.

### The npm package is published by staging from CI with provenance, and a maintainer approves with 2FA

**Date:** 2026-10-10 · **Context:** the CV22 release gate, the day after
[CV22.DS10.US3](roadmap/cv22-typescript-core-port/cv22-ds10-python-retirement-npm-distribution/cv22-ds10-us3-npm-distribution/index.md)
closed; its handoff review's P2 (the unpublished name) and plateau 4's note that the real
publish should carry provenance and never a long-lived token.

**The decision: `mirror-mind` is unscoped, owned by two maintainers, and published only
through npm's trusted publisher for `mirror-mind-ai/mirror` → `.github/workflows/publish.yml`
→ GitHub environment `release`. The workflow holds no token: it stages the committed tree
with provenance (`npm stage publish --provenance`), and a maintainer makes the version public
with `npm stage approve <id>` and a one-time code, or drops it with `npm stage reject`. The
package's publishing access requires 2FA and disallows bypass tokens.**

**Why unscoped.** A scoped `@mirror-mind-ai/mirror-mind` would say the organization in the
install line at the cost of reopening an implemented decision (US3 D1: `PACKAGE_NAME`, the
pack guard, the install-kind layout, the wiring step, every doc page). The collaboration shows
where people look — two maintainers on the package, the organization's repository in
`repository`, and the provenance attestation naming `github.com/mirror-mind-ai/mirror` —
and the npm organization can be created later for anything that wants a scope.

**Why stage rather than publish.** The trusted publisher was granted `npm stage publish`
alone. A stage reaches the registry in a state no install can see; approval needs a human
with 2FA. That is the project's rule — publication is a Navigator-authorized hard gate —
in npm's own vocabulary, with two human steps before the registry: the `release`
environment's required reviewer before the job runs, and the approve after it.
`release:promote` prints that route as its last step and runs none of it.

**What proved it.** The name was taken with a placeholder `0.0.1` (README, LICENSE,
manifest; no `bin`) published from a scratch directory with the Navigator's OTP, which also
let the trusted publisher be configured — npm requires the package to exist first. The
connection then had 48 hours to see one publish. A rehearsal branch at `0.0.2-rehearsal.0`
was dispatched through the workflow: the first run **stopped at the pack guard**, because
`npm@latest` had become 12.2.0, whose `pack --dry-run --json` prints an object where npm
11 printed an array, and the guard graded an empty inventory as twenty missing files. The
guard now reads both shapes and throws on an empty inventory; the workflow pins npm 12. The
second run staged with a signed provenance statement in the transparency log, and the
Navigator rejected it: nothing public, the pipeline run end to end once, the trusted
publisher validated.

**One commit on `main`.** GitHub finds a `workflow_dispatch` workflow by its file on the
default branch, and `main` is 864 commits behind the delivery branch; a copy of
`publish.yml` was committed there alone (`90686b41`) so the button exists. Every dispatch
runs the file from the chosen ref. The CV22 release merge will meet the same bytes.

**`latest` is a printed step of the release (2026-10-14,
[CR125](refinement/rs010-cv22-oracle-and-port-hygiene/cr125-the-publish-route-moves-stable-and-leaves-latest-on-the-placeholder.md)).**
The first release through this route, `v0.32.1`, moved `stable` and left `latest` on the
placeholder. Until the Navigator moved it by hand, `npm install -g mirror-mind` installed
`0.0.1` with no `bin`. npm leaves nothing to automate:

- a stage carries one tag, which cannot be changed;
- `npm stage approve` takes no tag;
- short-lived trust tokens can run `npm stage publish` and `npm publish` only, and no
  `npm stage` subcommand.

Staging under `latest` and adding `stable` by hand would only move the manual step, and
no existing install would notice if it were forgotten. So the stage keeps `stable`, and
moving `latest` is a maintainer's `npm dist-tag add` with 2FA. `release:promote` and the
workflow's run summary both print it, with the `npm view` that shows it happened. Only a
release under the updater's default channel moves `latest`, because a fresh install takes
`latest` and then follows that channel. A rehearsal under `next` leaves it alone, and
the workflow refuses any other tag before staging.

### CV22 releases as v0.32.0, not v1.0.0

**Date:** 2026-10-10 · **Context:** the CV22 release gate, with every Delivery Story
done. The [versioning rule](../process/versioning.md) says MAJOR for a completed
Capability Value, and the package sits at `0.31.14`.

**The decision: the CV22 release is `v0.32.0`.** The MAJOR rule is bent on purpose,
and this entry records the bend rather than reinterpreting the rule.

**Why not `v1.0.0`.** That name is reserved by the same rule for CV9, Mirror Mind 1.0,
the public-release readiness boundary. CV22 changes the language, the install, and the
distribution channel of the product, and changes no behavior a user can see: every
command, its arguments, and its output are what they were. A migration that was built
not to be noticed does not get to be the 1.0. Taking `v1.0.0` here would also empty
CV9's boundary of its number before CV9 has earned it.

**Why not another `0.31.x`.** It is not a patch. The release removes the Python core,
the web console, the Frame, and five surfaces behind cutoffs, and adds the npm package
and the trusted-publisher route. A MINOR is the smallest number that says so.

**What follows.** The release note is `docs/releases/v0.32.0.md` and carries the
[pending cutoffs](../releases/pending-cutoffs.md). The next MAJOR is CV9's, as the
rule already says.

### A new Mirror home imports only the Pi sessions that are newer than itself

**Date:** 2026-10-10 · **Context:** [CR121](refinement/rs010-cv22-oracle-and-port-hygiene/cr121-a-new-home-s-first-maintenance-imports-the-whole-pi-history.md)
and [CR106](refinement/rs010-cv22-oracle-and-port-hygiene/cr106-a-pi-session-in-a-scratch-mirror-home-copies-the-whole-pi-history-into-it.md),
decided together at the CV22 release gate as a release precondition. The options were
to keep the whole-history import and document it, to ask once before importing, or to
import only what is newer than the home.

**Superseded 2026-10-21** by [Session maintenance imports no Pi session; a home holds
the Pi conversations it logged live](#session-maintenance-imports-no-pi-session-a-home-holds-the-pi-conversations-it-logged-live):
maintenance no longer imports Pi sessions at all, so the floor below has nothing left
to limit.

**The decision: session maintenance backfills a Pi session into a home only when the
session is newer than the home.** A home's age is the first `applied_at` in its
`_migrations` ledger, which a fresh database writes at its first open and every
existing database already carries. A session is dated by its last message. Nothing
older than the home is imported, backed up, retitled, or extracted from.

**Why this one.** The expected npm user has used Pi before installing Mirror, and the
first thing a new home did was copy every chat they ever had, from every project, and
then spend on it, before the first prompt was answered. Keeping that and documenting it
would make the documentation the only thing standing between a stranger and a bill. Asking
first needs a surface in a background process that has none, and puts a question in
front of the first session. Importing only what is newer than the home needs no question,
no surface, and no new record: the ledger already says when the home was born, and the
rule reads the same way to a person ("Mirror remembers what happened since it arrived").

**What it keeps.** An existing home is old, so everything it was importing still imports:
gap-filling for sessions the hooks missed is unchanged for anyone whose home predates
their sessions. `PI_SESSIONS_DIR` still works. A scratch home made for a validation route
is born at the route's first open, so it imports nothing from before it, which is what
CR106 asked for.

**What it does not do.** It does not ask, does not report what it skipped, and does not
offer an import of earlier history. A person who wants their earlier Pi history in Mirror
has no command for it in this release; if one is wanted, it is a feature with its own
story, not a flag on maintenance.

### CV21 resumes under Ariad on the `mirror` journey, its epics mapped one-to-one to Delivery Stories

**Date:** 2026-10-13 · **Context:** CV22 is released, and
[CV21](roadmap/cv21-runtime-expansion-ii/index.md) resumes after four months with
E2 in progress. CV21 was written as CV → Epic → Story. Ariad's pull scanner reads
only Delivery, User, and Technical Stories, so the CV as written offers it nothing
to pull: the problem CV22 had before its own migration on 2026-07-02.

**The decision: CV21 is governed by Ariad on the `mirror` journey itself, and its
epics become Delivery Stories one-to-one: `CV21.E<n>` is `CV21.DS<n>`.** Stories
keep their numbers and take a type prefix. `CV21.E2.S1` becomes `CV21.DS2.US1`, and
the spikes' `S1`–`S4` become `TS1`–`TS4`. The CV21 index carries the full map, so
any code written before the migration still resolves.

**Why `mirror`, and not a child journey.** CV22 ran under its own child journey,
`mirror-ts-core`, because it lived on a port branch beside a `main` that kept
moving. CV21 works on `main`, in the journey this repository's Builder sessions
load, and that journey had never adopted a method: the 2026-06-14 adoption names a
`mirror-mind` parent that its runtime state does not contain. Adopting on `mirror`
makes the project-level adoption true where the work happens. The cost is
accepted: Ariad holds one active item per journey, so other Builder work on
`mirror`, such as CV9 stabilization and refinement, shares the cursor with CV21.

**Why one-to-one.** Decisions, CV22's story records, the worklog, and two smoke
scripts cite `CV21.E2`, `CV21.E2.S1`, and `CV21.E2.S2`. Renumbering would make each
of them name a different package. Keeping the number turns the map into a prefix
change. Links into a renamed folder move with it. Text written before the
migration keeps the code it was written with.

**What follows.** The four finished spikes and DS2's three finished stories carry
`done.md` markers, so they never return as pull candidates. DS2 stays in progress
with its status line and smoke test to do. The planned Delivery Stories that have
no package yet get one when they are pulled.

### Gemini CLI is retired, and Antigravity is its successor

**Date:** 2026-10-13 · **Context:** the Navigator made this call on 2026-09-25,
during [CV22.DS10.TS5](roadmap/cv22-typescript-core-port/cv22-ds10-python-retirement-npm-distribution/cv22-ds10-ts5-python-core-deletion/index.md).
The only record was a line letting that story's deletion walk skip its Gemini step.
It is confirmed and recorded now, as
[CV21](roadmap/cv21-runtime-expansion-ii/index.md) resumes. Google set 2026-06-18 as
the deprecation date of the Gemini Code Assist backend for individuals
([notice](https://developers.google.com/gemini-code-assist/docs/deprecations/code-assist-individuals)).
Its successor is Antigravity (`agy`), which imports Claude-format plugins.

**The decision: Gemini CLI is no longer a Mirror runtime. Antigravity replaces it,
and CV21 removes the shipped integration behind a documented cutoff.**

**Why it needs recording.** The 2026-09-25 call never reached the product. On
2026-10-06, after the call, CV22.DS10.US3 built and verified npm-era wiring for
Gemini CLI 0.61.0. v0.32.1 ships Gemini CLI as one of four supported runtimes:

- four `.gemini/hooks` wrappers, and the `gemini` hook family behind them, in the
  package;
- two Gemini setup steps printed by `mirror init`;
- a Gemini smoke script;
- the runtime named as supported in the README, Getting Started, REFERENCE, the
  runtime-interface spec, the operating instructions, and the package's own
  description and keywords.

A retirement that lives in one story's notes, while the release advertises the
runtime as supported, has not happened.

**What follows.**

- CV21.DS8 owns the removal: the wrappers, the hook family, the `init` steps, the
  smoke, and every runtime-facing doc. Its cutoff answers what no longer exists,
  what to do instead (install Antigravity, wired by CV21.DS7), and what happens to
  a user who does nothing. That last answer needs care. `mirror init` told Gemini
  users to write absolute paths into the package into `~/.gemini/settings.json`,
  and those hooks stop resolving when the files go. Users notice the change, so it
  ships in a release with its own note, recorded the way
  [the CV22 cutoffs](../releases/pending-cutoffs.md) were.
- Gemini *models* are unaffected. Extraction runs on `google/gemini-2.5-flash-lite`
  through OpenRouter, and `consult` can reach Gemini models. Those are model
  choices, not the runtime.
- Conversations already logged with `interface='gemini_cli'` stay in every home,
  readable. Nothing migrates them.
- The cost is stated, not hidden. Gemini CLI reached L4 parity. CV21.DS6 measured
  Antigravity at L3 on `agy` 1.0.8, so a Gemini user who moves loses automatic
  per-turn Mirror Mode injection, unless the current `agy` offers a mechanism the
  June spike did not find.

### CV21 re-baselines its runtime evidence before building on it

**Date:** 2026-10-13 · **Context:** CV21 resumed with four spikes of runtime evidence
from June 2026 (DS1, DS3, DS6, DS9). They were measured on `claude` 2.1.114, `codex`
0.139.0, `agy` 1.0.8, and `grok` 0.2.51, against a Python core and a plugin that
assumed a checkout. On the day CV21 resumed, two readings minutes apart found Codex,
Antigravity, and Grok Build on different versions, because the Navigator had updated
them in between.

**The decision: no per-runtime Delivery Story is pulled until
[CV21.DS12](roadmap/cv21-runtime-expansion-ii/cv21-ds12-runtime-re-baseline/index.md)
has re-measured what it builds on. Every runtime finding names the version, the
binary it ran, and the date. A story that builds on a finding re-checks the installed
version at its Plan.**

**Why not build on the June evidence.** It was good evidence for June. Since then:

- the core became TypeScript and ships through npm, so the plugin's hooks run an
  installed `mirror-hook` and its MCP server is `mirror mcp`;
- Grok went from 0.2.x to 1.x;
- the honest L3 ceilings for Antigravity and Grok rest on a missing per-turn
  injection hook, which any release can add;
- DS1's central bet, that runtimes import a Claude-format plugin, was never run,
  because DS1 deferred the live imports to the per-runtime epics.

Building DS4, DS7, or DS10 now would build on the one thing nobody ran.

**Why a rule about versions.** A version is evidence at a date, not a property of a
runtime, and readings that move within minutes make that concrete. Recording
version, binary, and date makes each finding checkable later. Re-checking at Plan
bounds how stale a story's evidence can be.

**What follows.** DS12 is CV21's next pull. Its decision record confirms or revises
the [convergence decision](#cv21-converges-on-a-canonical-plugin-plus-mcp-server-bridged-by-import),
and it reshapes DS2's remainder and DS4–DS11. The June spike packages stay as
history.

### CV21 converges on the canonical plugin, with a native layer for Antigravity and shared hooks that know their runtime

**Date:** 2026-10-13 · **Context:** [CV21.DS12](roadmap/cv21-runtime-expansion-ii/cv21-ds12-runtime-re-baseline/index.md)
re-measured CV21's evidence on Claude Code 2.1.296, Codex 0.162.1, agy 1.3.4, and Grok
Build 1.0.52 (binaries in the package's `recorded-versions.tsv`). It used static probes
and four live sessions the Navigator ran, two turns each. This revises the
[2026-06-14 convergence decision](#cv21-converges-on-a-canonical-plugin-plus-mcp-server-bridged-by-import),
whose central bet had never been run.

**The decision: the canonical Claude-format plugin stays the one package, and three of
the four runtimes take it as it is.**

- Claude Code, Codex, and Grok install or load it natively.
- Antigravity takes its skills through `agy plugin install <path>`. It also gets a thin
  native layer for what agy cannot take: hooks in agy's schema, `mcp_config.json`, and
  `rules/AGENTS.md`.
- The `agy plugin import claude` bridge is dropped. It finds nothing, whether Mirror is
  wired as a skills-dir plugin or installed from a Claude marketplace.

**What the evidence changed.**

- **Codex installs the Claude plugin as it is**, from a local marketplace. It brings the
  skills, and its hooks run after a one-time trust. Injection reaches the model at
  session start and on every turn. The Operating Instructions arrive as a developer
  message from the plugin's SessionStart hook. June's caveats are gone: `async` hooks
  run, and `SessionEnd` exists.
- **Antigravity can reach L4, not L3.** Its SessionStart and `PreInvocation` hooks
  inject context that reaches the model, and `invocationNum` resets at each user turn,
  so injecting once per turn is possible. Its hook payloads carry no message text, but
  its transcript is readable.
- **Grok stays L3.** A SessionStart `systemMessage` reaches only the screen, and
  per-turn context is ignored.
- **The shared hooks mislabel two runtimes.** They are Mirror's `claude:*` family, so
  Codex and Grok sessions are logged as `claude_code`, without their replies. Every
  Claude-schema runtime hands `last_assistant_message` to its Stop hook.
- **The MCP entry does not start everywhere.** Codex does not expand
  `${CLAUDE_PLUGIN_ROOT}` in an MCP command. Grok starts the server but never attaches
  it.
- **User extensions cannot ride the shared plugin.** It ships inside the npm package,
  while extensions belong to each Mirror home. Per-home exposure reaches everything:
  `~/.agents/skills/` is read by Codex and Grok, `~/.claude/skills/` by Claude Code and
  Grok, and agy reads `~/.gemini/config/skills/`.

**Parity, as measured on 2026-10-13.**

| Runtime | Skills | Instructions at start | Per-turn injection | Logging | MCP | Honest level |
|---------|--------|-----------------------|--------------------|---------|-----|--------------|
| Claude Code 2.1.296 | 25, plugin | ✓ hook (D13) | ✓ | ✓ `claude_code` | ✓ 7 tools | **L4** |
| Codex 0.162.1 | 25, plugin | ✓ hook, as a developer message | ✓ | prompts only, as `claude_code` | ✗ placeholder | **L4 reachable** |
| Antigravity 1.3.4 | 25, `plugin install` | ✓ native hook | ✓ `PreInvocation` | ✗ none yet | ✗ not carried | **L4 reachable** with the native layer |
| Grok Build 1.0.52 | 25, plugin or Claude wiring | `AGENTS.md` only | ✗ | prompts only, as `claude_code` | ✗ not attached | **L3** |

**What follows.**

- The shared hooks learn their runtime, and log replies from Stop: one change for
  three runtimes.
- The MCP entry is made to start without placeholder expansion.
- The inject hook learns every skill form: `/mirror-mind:mm-mirror`,
  `$mirror-mind:mm:mirror`, and `/mm-mirror`.
- Those changes land in DS2. DS4, DS5, DS7, DS10, and DS11 are reshaped as the
  [CV21 index](roadmap/cv21-runtime-expansion-ii/index.md) records.
- **DS8 removes Gemini CLI only after DS7 meets the bar
  [TS3](roadmap/cv21-runtime-expansion-ii/cv21-ds12-runtime-re-baseline/cv21-ds12-ts3-antigravity-re-probe/index.md#the-bar-for-removing-gemini-cli-proposed-for-ts6)
  states.** The bar is parity with what v0.32.1's Gemini wiring gives: skills,
  instructions, per-turn injection, logging, and no more setup steps. Measured on the
  installed `agy`, it lets the cutoff say nothing is lost.

### A Mirror turn is a conversation turn, and every reply is logged from Stop, beside its prompt

**Date:** 2026-10-13 · **Context:** [CV21.DS2.US8](roadmap/cv21-runtime-expansion-ii/cv21-ds2-mirror-plugin-mcp-foundation/cv21-ds2-us8-every-runtime-s-session-is-logged-under-its-own-name-replies-included/index.md),
decided at the Delivery Story plan's approval after a six-lens review.

**The decision.** The shared Claude-family hooks log a reply from the Stop
payload's `last_assistant_message` (`lastAssistantMessage` on Grok), under the
runtime they detect (`claude_code`, `codex`, `grok_build`), and only when the reply
answers a logged prompt: by turn id when both carry one, else when the conversation's
last message is a logged prompt. A prompt that opens with the Mirror skill's explicit
form is a conversation turn: the question is logged without the form. Every other
slash command stays a command, and the reply to a command turn is not recorded. The
transcript backfill at session end stays as the fallback, filling only a
conversation with no assistant message.

**What was rejected, and why.** The plan first proposed the pairing rule alone, with
slash turns skipped as today. The AI engineer's review showed it dropped the Mirror
answers on Claude Code: a Mirror turn is a slash turn, its prompt is skipped, and
today its answer reaches the database only through the transcript backfill, which
the Stop-logged replies would then disable for the session. The content memory most
wants would have been lost. Logging every Stop reply regardless (replies to command
turns as orphans, as the backfill records them today) was the other candidate;
logging the Mirror question beside its answer gives extraction the question too.

**Consequences.** The session row is stamped with the runtime on every prompt,
skipped or not, so a conversation the Mirror Mode path creates inherits the label
and `guessRuntimeSessionId` finds the hook's own session (the mislabel DS12.TS4 L7
measured, and the cross-session write TS2 L9 measured). Messages carry the runtime's
turn id in `metadata`, so a repeat Stop is exact and a reply under the wrong prompt is
a query. The `mm-mirror` skill no longer relies on the backfill for Claude Code. A
reply lost for no known reason -- its turn's prompt neither logged nor skipped as a
command, the race between the async prompt logger and Stop -- is one `hooks.log`
line, never quoted. A command turn's reply and a Stop that names no turn are expected
skips, and write nothing: the first version wrote a line for them too, which
`runtime diagnose` read as a hook failure on every slash command (found and paid at
the Debt Review, 2026-10-13). The live sessions showed no race on Claude Code or
Codex, so the prompt logger stays `async`.

### The plugin's hook timeouts are seconds, and SessionStart's is generous

**Date:** 2026-10-13 · **Context:** [CV21.DS2.TS5](roadmap/cv21-runtime-expansion-ii/cv21-ds2-mirror-plugin-mcp-foundation/cv21-ds2-ts5-hook-commands-quote-the-plugin-root/index.md)

Claude Code and Grok read a hook's `timeout` in seconds. The plugin's `hooks.json`
and the checkout's `.claude/settings.json` carried `15000` on SessionStart and
`30000` on inject, written as milliseconds the way Gemini CLI's settings take them:
4 and 8 hours, so no hook ever timed out and a hung one held the turn. The values are
now seconds, and SessionStart's is 300, not the 15 the old value intended, because the
hook runs the full session maintenance (stale-orphan closes, Pi backfill, retitling,
extraction, each an LLM call) before it prints the Operating Instructions, and a cut
hook delivers no instructions. Inject is 30. The loggers keep the runtime default. A
test bounds every registered timeout at 300.

### The plugin's MCP entry is an inline locator, so every runtime starts it as written

**Date:** 2026-10-13 · **Context:** [CV21.DS2.US6](roadmap/cv21-runtime-expansion-ii/cv21-ds2-mirror-plugin-mcp-foundation/cv21-ds2-us6-the-mcp-server-starts-wherever-the-plugin-is-installed/index.md)

**The decision.** The manifest's `mcpServers.mirror-mind` entry is
`/bin/sh -c <locator>`, generated by `buildManifest`. The locator is the search
`mcp/launch.sh` ran: `MIRROR_BIN`, the `PATH`, then the global bin directories for
`mirror`; `MIRROR_NODE`, the `PATH`, the directory `mirror` was found in, then the same
directories for `node`; one stderr line and exit 1 when either is missing. The
launcher retires: no manifest names it.

**Why.** The entry named `${CLAUDE_PLUGIN_ROOT}/mcp/launch.sh`, and Codex does not expand
that variable in an MCP command, so the server never started there (DS12.TS2 L6). Two
placeholder-free entries were measured on 2026-10-13, before anything was written: the
locator, and the bare `mirror mcp`. Both start from a shell with the npm bin on the
`PATH`, and Claude Code, Codex, and Grok render both as written. Only the locator starts
from a GUI-launch `PATH` (no npm bin, no `node`, `MIRROR_BIN` set): as written, and inside
Claude Code, where `mirror mcp` failed with `ENOENT`. Keeping the reach the hook wrappers
already have was the deciding fact.

**What the text must survive.** Claude Code expands `${…}` in MCP configuration, and
Grok substitutes set environment variables by name inside MCP args at load time (`$HOME`
arrived as the path). So the locator has no `${…}`, no positional parameter, no
backtick, and its own variables are `mmbin`, `mmnode`, `mmdir`, names nobody exports. A
test holds each of those properties on the generated text, and holds its search
directories equal to the wrappers'.

**Consequences.** A Codex user re-installs the plugin to receive a changed entry: Codex
copies a plugin into its cache at a version, where Claude Code's `@skills-dir` link reads
it in place. `runtime diagnose` running the same locator is a follow-up. Grok's
attachment of a started server stays with CV21.DS10.

### Codex installs Mirror from a marketplace the package ships

**Date:** 2026-10-17 · **Context:** [CV21.DS4.US1](roadmap/cv21-runtime-expansion-ii/cv21-ds4-codex-through-the-canonical-plugin/cv21-ds4-us1-codex-installs-mirror-from-the-marketplace-the-package-ships/index.md)

**The decision.** The npm package root is a Codex marketplace: it carries
`.agents/plugins/marketplace.json`, named `mirror-mind`, with one plugin, `mirror-mind`,
from the local source `./plugins/mirror-mind`. `mirror init` prints Codex's wiring as
`codex plugin marketplace add "<pkg>"` and `codex plugin add mirror-mind@mirror-mind`,
in place of v0.32.1's skills link, `AGENTS.md` link, and wrapper. The file is generated
by `buildClaudePlugin.ts` beside the plugin manifest, from the same constants, and
`--check` guards its drift; the pack-contents guard requires it in the tarball.

**Why this path.** DS12.TS2 (static 5-7, L1-L5) measured on Codex 0.162.1 that a local
marketplace at this path installs the Claude-format plugin as it is, that the plugin
alone exposes every skill, that its hooks run after one trust dialog, and that its
SessionStart hook delivers the Operating Instructions as a developer message. DS2 then
made the hooks, the MCP entry, and the skill form right for Codex. What was left was the
file and the printed steps.

**What was not chosen.** A `.claude-plugin/marketplace.json`, which Codex also reads: it
would invite Claude Code onto a marketplace install, and Claude Code's skills-directory
link reads the plugin in place, which the cache copy does not. A hand-written manifest
with a comparison test: two mechanisms for one name. Running the two commands from
`mirror init`: printing is not automating (CV22.DS10.US3), and `codex plugin add`
writes the user's `config.toml`.

**Consequences.** A v0.32.1 Codex user who keeps the old wiring gets the skills and the
Operating Instructions twice per prompt, and through the wrapper every turn logged
twice; Getting Started names what to undo and the two `remove` commands. Codex copies
the plugin into its cache at a version, so an npm update does not reach Codex until the
plugin is installed again (DS4.TS6). The wrapper and its files retire in DS4.TS5, after
US4 measures parity.

### A runtime that bounds SessionEnd closes without the LLM tail, and the next start finishes it

**Date:** 2026-10-17 · **Context:** [CV21.DS4.TS2](roadmap/cv21-runtime-expansion-ii/cv21-ds4-codex-through-the-canonical-plugin/cv21-ds4-ts2-sessionend-s-close-tail-survives-codex-s-1-s-bound/index.md),
carried from [DS2's Debt Review](roadmap/cv21-runtime-expansion-ii/cv21-ds2-mirror-plugin-mcp-foundation/review.md).

**The decision.** The shared Claude-family `session-end` picks its tail by the
session's runtime, the label US8 stamps on every prompt. On Claude Code, whose hook
runs `async` after exit, the full tail runs as before. On Codex, which runs the hook
synchronously under a 1 s default (DS12.TS2 L2; DS2's live `/hooks` table), and Grok,
under 1.5 s (DS12.TS4), the close runs no LLM work: `ended_at`, the session inactive,
the transcript backfill, a `close_tail_pending` flag in the conversation's metadata,
then the backup. The next session start's maintenance, on any runtime, extracts the
conversation as it already does for any ended one and then finishes the tail — title,
summary, tags — five per start, FIFO, after extraction so a stored summary is kept.
On every runtime the session is marked inactive before any LLM call. No hook
`timeout` changes. `runtime diagnose` reports a flag older than a day.

**Why.** With a provider key set, Codex's 1 s landed inside the LLM tail: extraction
lost until the next start, the `finally` that finalizes metadata never run, the
session left `active = 1` — the row `guessRuntimeSessionId` reads as "the session",
which is how another runtime's agent wrote into a Codex conversation (DS12.TS2 L9) —
the backup skipped, and nothing recording any of it. Pi and Gemini CLI already close
without extraction at exit (`session-end-pi`; the Pi extension: "extraction can take
30s+, happens at the next session_start"). The bounded runtimes now do the same, and
a little more.

**What was not chosen.** A `timeout` of 30 s or more on SessionEnd, which Codex honors
only by holding the user's exit for the whole tail: Pi and Gemini CLI already chose
not to hold the exit for a model call. Deferring on every runtime, Claude Code
included: its background tail works today and gives prompt memories; one rule for all
would have been a regression in promptness for Claude Code users. A detached
background process for the tail: a second writer with no record of its failure.

**Consequences.** A Codex conversation's memories, title, summary, and tags arrive at
the next session start, of any runtime, as Pi's do. Two runtimes started at once both
run maintenance with no lock and can both pick the same flagged conversation; that race
is `extractPending`'s and `retitlePending`'s today and is not new. Extraction's
millisecond persist window is still not one transaction: a Change Request if it is to
be priced. US4 observes the change on the real Codex with a real key; DS10 re-measures
Grok's bound and may let it run the tail.

### A skill turn is a command turn in every runtime's sigil

**Date:** 2026-10-17 · **Context:** [CV21.DS4.TS3](roadmap/cv21-runtime-expansion-ii/cv21-ds4-codex-through-the-canonical-plugin/cv21-ds4-ts3-codex-s-skill-turns-follow-the-slash-command-rule/index.md),
carried from [DS2's Debt Review](roadmap/cv21-runtime-expansion-ii/cv21-ds2-mirror-plugin-mcp-foundation/review.md).

**The decision.** A prompt that opens with a skill invocation, in `/` or in Codex's
`$`, is a command turn: the prompt hook skips it and records the turn, and the Stop
hook skips its reply (`command_turn`). The `/` side skips anything, because every
runtime uses `/` for its own built-ins too; the `$` side skips only a skill name —
lowercase segments, an optional plugin prefix, ending at whitespace or the end —
because `$` is Codex's skill sigil and nothing else, and `$5 a month` is English. The
Mirror skill's explicit form keeps its exception in both sigils (US8). One predicate,
`isCommandTurn`, is the rule's home for every hook that runs in our process; the Pi
extension keeps its own `/` check in Pi's process.

**Why: memory quality first.** On Codex, `$mm-journeys` reached the prompt hook as text
that did not start with `/`, so the invocation was logged as the person's turn and the
rendered journey table as the reply — and extraction then read a roadmap table as if the
person had said it. The same invocation on Claude Code, `/mirror-mind:mm:journeys`,
logged nothing. Skill renderings are noise to extraction, and the two runtimes recorded
different conversations for the same action.

**The counter-case, not taken.** A `$mm-journal …` or `$mm-consult …` turn carries
content. It is the same case US8 decided for `/mm-journal …` on Claude Code: the skill
records what it needs through the front door (the journal entry, a memory), and its
reply is a rendering. A Codex-only rule was not taken either: the rule is one for every
runtime, so a Claude Code user who types `$mm-journeys`, which Claude Code does not
understand, is still invoking a skill, and that turn is not conversation.

**Consequences.** A Codex user loses the accidental logging of skill turns they had
until now; what they say to the mirror is remembered, a skill they invoke is not. The
Stop side is unchanged: a command turn is recognized at Stop through its recorded turn
id, which Codex sends on both hooks; a runtime that sent one only at Stop would reach
`nothing_waiting`, as for `/` today. US4's live session observes the rule on the real
Codex.

### Codex is at L4 through the canonical plugin, and its session ends when Codex's daemon says so

**Date:** 2026-10-17 · **Context:** [CV21.DS4.US4](roadmap/cv21-runtime-expansion-ii/cv21-ds4-codex-through-the-canonical-plugin/cv21-ds4-us4-codex-at-l4-through-the-shipped-plugin-measured-live/index.md),
measured twice on Codex 0.163.0 (`/opt/homebrew/Caskroom/codex/0.163.0/bin/codex`), the
second time by a pre-registered, self-checked route.

**The measurement.** Through the shipped plugin alone, installed by the path `mirror init`
prints: the 25 skills; the Operating Instructions as a developer message, once per
SessionStart; Mirror Mode on every explicit form and the owed injection on the first
ordinary turn after activation; every prompt and reply logged as `codex` with its turn
id, the Mirror form stripped, the skill turn absent; the MCP server initialized, its 7
tools reached by the model directly (0.163.0 no longer keeps a plugin's tools behind
`tool_search`, as 0.162.1 did). **Codex is at L4.**

**What Codex 0.163.0 changed, and what Mirror did about it.** `/quit` and Ctrl-D detach
the TUI from a thread that persists in the shared app-server daemon ("Disconnected from
this task. Any running work continues."); SessionEnd fires when the daemon reaps the idle
thread, thirty minutes later, with the usual payload. On 0.162.1, four days earlier,
`/quit` fired it at once. Mirror's deferred close (TS2) then runs as designed, with a
provider key present. Three rules were added so the thirty minutes, or a daemon that
never reaps, cost nothing: a session on a runtime that outlives its TUI (`runtimePolicy`:
`codex`) does not protect its idle conversation from the orphan close, which also
deactivates the session; a conversation that has ended is not rebound by a later prompt,
so `codex resume` starts a new one; and `endSession` on an ended conversation runs no
tail and does not move `ended_at`. `MIRROR_STALE_ORPHAN_MINUTES` names the threshold.
A conversation owed its deferred finalization is not retitled first (one title call,
not two: $0.00007 a conversation, found in the live ledger).

**What was not chosen.** Pinning the claim to 0.162.1. Killing the daemon to force a
close. Closing by a `/quit` Mirror cannot see.

**Consequences.** A Codex user's memories arrive about thirty minutes after they leave
the session plus the next session start on any runtime, or sooner if maintenance runs
first; a pause longer than the threshold mid-session yields two conversations. DS11 folds
the L4 row into the parity matrix with its version, binary, and date; TS5 retires the
wrapper, its gate met; TS6 carries the `runtime diagnose` notes. Codex's thirty minutes
are Codex's to change, as its four-day move from 0.162.1 to 0.163.0 showed.

### Grok Build installs Mirror as a trusted plugin copy, with the Operating Instructions as a home rule

**Date:** 2026-10-18 · **Context:** [CV21.DS10.US1](roadmap/cv21-runtime-expansion-ii/cv21-ds10-grok-build-through-the-canonical-plugin/cv21-ds10-us1-grok-installs-mirror-in-the-steps-mirror-init-prints/index.md),
the first story of [DS10](roadmap/cv21-runtime-expansion-ii/cv21-ds10-grok-build-through-the-canonical-plugin/index.md).
Measured by the story's probe on grok 1.0.62 (1474f9cbdd91), binary
`~/.grok/downloads/grok-1.0.62-macos-aarch64`, package 0.35.0, 2026-10-18, in a scratch
`HOME`/`GROK_HOME` from an empty project, with no model call; DS12.TS4 had measured
1.0.52 five days earlier.

**The decision.** `mirror init` prints Grok Build's wiring as two steps:
`grok plugin install "<pkg>/plugins/mirror-mind" --trust`, then
`ln -s "<pkg>/AGENTS.md" ~/.grok/rules/mirror-mind.md`. The plugin's root `plugin.json`
marker carries the manifest's `version` and `mcpServers`, generated from the same source
as `.claude-plugin/plugin.json` and drift-guarded. `runtime diagnose` reads Grok's
install registry and the rules link, and `runtime update` the registry, and both name
the one level-up command, built from the installed package's path.

**What the probe found.** Five shapes, read from `grok inspect --json`, `grok plugin
list --json`, and `grok plugin details`:

- The Claude Code link alone (`~/.claude/skills/mirror-mind`) gives Grok the 25 skills
  from its Claude compatibility scan, with no hooks and no MCP server.
- A link in `~/.grok/plugins/mirror-mind` is discovered (`provides.skills: 25`, hooks
  registered) but loads no skill until `[plugins] enabled = ["mirror-mind"]` is written
  into `~/.grok/config.toml` by hand; `grok plugin enable` serves the install registry
  only and refuses it. With the entry, every part loads in place.
- `grok plugin install <path> --trust` copies the plugin (39 files, no symlinks) to
  `~/.grok/installed-plugins/mirror-mind-<hash of the source path string>/`, writes the
  `enabled` entry itself, and leaves no prompt: skills, hooks, and — once the marker
  carries it — the MCP server. From a path with a space, outside `$HOME`.
- `grok plugin update mirror-mind` answers "local symlink, already live" and copies
  nothing; an install over the same path string is refused as already installed; the
  same path spelt differently (`/tmp` for `/private/tmp`) installs a second copy, and
  Grok loads one of the two; `grok plugin uninstall mirror-mind --confirm` removes one
  copy per call and leaves the `enabled` entry in `config.toml`.
- With the Claude link and the install together, Grok lists each skill twice (50
  entries, 25 names, sources `user` and `plugin`) and registers the hooks once.
- `~/.grok/rules/mirror-mind.md → <pkg>/AGENTS.md` is loaded as a rule of scope
  `global` in every project, ~2,233 tokens by Grok's count, as a link or a file; a
  project `AGENTS.md` in an untrusted directory is not loaded.
- **The root `plugin.json` marker DS7.US1 added on 2026-10-17 shadows
  `.claude-plugin/plugin.json` on Grok.** With the name-only marker, `grok plugin
  validate` listed "hooks" where 1.0.52 had listed "hooks, MCP servers", `plugin list`
  reported `version: null`, and no shape offered the MCP server. Without the marker:
  version and server. A `.grok-plugin/plugin.json` beside the marker is ignored; a
  `.mcp.json` restores the server, not the version; the marker carrying `version` and
  `mcpServers` restores both. agy 1.4.2 stages that marker byte-identical to today's
  tree but for the marker itself, with one warning, `plugin.json: unknown field
  "mcpServers" is ignored`.

**Why the trusted copy.** The rule the plan stated: the in-place link if it loads
skills, hooks, and MCP with no prompt; else the install. The link loads no skill without
a config edit, and a config edit is a worse step than a link or an install. The copy's
price — it goes stale, and Grok's own update verb does not refresh it — is paid by
`diagnose` and `update` naming the uninstall-then-install line with the path `init`
printed, since a respelt path is a second copy, not an update. The in-place shape stays
recorded here for a user who prefers it.

**Why the rule link.** Grok shows a SessionStart hook's `systemMessage` on screen only
and ignores a prompt hook's `additionalContext` (DS12.TS4 L2/L3), so the plugin's
delivery of the Operating Instructions on Claude Code and Codex does not reach Grok's
model; a project `AGENTS.md` reaches it only inside a trusted checkout, which an
installed package never is. A home-level rule is Grok's documented route, and the
printed line says its scope and its cost so a person can decline it knowingly.

**Why the marker carries the manifest.** Grok accepts a root `plugin.json` and the
`.claude-plugin/` equivalent, and reads the root one first and alone. Of the three ways
to give Grok the entry, the marker is the only file Grok reads that no other runtime's
reading changes: Claude Code and Codex read `.claude-plugin/`, and agy ignores the
field. A `.mcp.json` would be a third MCP declaration the Claude-shaped runtimes may
also read, and dropping the marker breaks agy's native staging (DS7.US1).

**Consequences.** A Claude Code user who wires Grok sees each skill twice in Grok's
menu; Getting Started says so. The rule enters every Grok session on every project,
about 2.2k tokens each. Whether Grok attaches the listed server to the model's session
is DS10.TS2's; whether the model follows the rule, the hooks log as `grok_build`
through this install, and the 1.5 s close holds are US3's, measured live. Grok's
session-start plugin auto-update was not observable without a session and is US3's
question too.

### Grok attaches the plugin's MCP server; its tools are reached through `search_tool` and `use_tool`

**Date:** 2026-10-18 · **Context:** [CV21.DS10.TS2](roadmap/cv21-runtime-expansion-ii/cv21-ds10-grok-build-through-the-canonical-plugin/cv21-ds10-ts2-the-mcp-server-attaches-on-grok-or-the-reason-is-recorded/index.md),
carried from [DS2's Debt Review](roadmap/cv21-runtime-expansion-ii/cv21-ds2-mirror-plugin-mcp-foundation/review.md)
and [DS12.TS4 L6](roadmap/cv21-runtime-expansion-ii/cv21-ds12-runtime-re-baseline/cv21-ds12-ts4-grok-build-re-probe/index.md).
Measured on grok 1.0.62 (1474f9cbdd91), package 0.35.0, 2026-10-18, through the install
US1 prints, in a scratch `HOME`/`GROK_HOME` with the real `auth.json` read in place
(`GROK_AUTH_PATH`), model grok-4.7, headless (`grok -p … --output-format
streaming-messages-json --yolo --tools read_file --max-turns 4 --reasoning-effort low`).

**The decision.** No product change. The October symptom — the server `[ready] · 7
tools` in Grok's view, `mcp_server_count: 0` at session start, the model answering NONE
— was the measurement, not the attachment: Grok puts MCP tools behind two meta-tools,
`search_tool` and `use_tool`, and both probes asked the model to list what it had. The
record says how Mirror's tools are reached on Grok, in Getting Started's Grok row and
the runtime interface contract's wiring row; TS4 folds it into the Grok reference
implementation.

**What was measured.**

- Static: `grok mcp doctor --json` on US1's install reports the plugin's server with
  `command found (/bin/sh)`, `server started`, `handshake OK (protocol 2025-11-25)`,
  `7 tools discovered`, healthy; `~/.grok/config.toml` holds 0 servers, the plugin 1.
  The server's stderr log stays empty.
- S1, the shipped plugin, one fixed prompt: `init.mcp_servers` names `mirror-mind` as
  `pending`; `search_tool "mirror"` returns 5 scored results, all `mirror-mind__*`;
  `use_tool mirror-mind__list_journeys` answers `[]` (a seeded scratch home with no
  journeys); the model replies `FOUND …` / `RESULT []`. Three turns,
  `total_cost_usd` 0.0245 and 0.0237 on two runs; the `init` tool catalog listed all
  seven `mirror-mind__*` keys in one run and none in the other, both answering
  `use_tool`.
- S3, a control plugin carrying a 60-line inert stdio server (`ds10-ts2-control`,
  one `ping` tool): attaches the same way, `use_tool ds10-ts2-control__ping` answers
  `pong`, 0.0176. S2 (the locator as a `config.toml` entry) and S4 (`.mcp.json`
  beside the manifest) were not needed and not run.
- The session's `unified.jsonl`: setup phases `plugin_registry`, `mcp_merge`,
  `plugin_refresh` (0 ms); `mcp_wait_ms: 0` at tool preparation; no
  `Skipping MCP tool` line. The installed copy's files keep their install mtime after
  the session: **Grok's session-start plugin scan does not touch a local-path copy** —
  US1's hand-off, closed.
- The real `~/.grok` and `~/.claude` configuration hashed unchanged (109 entries);
  `auth.json` was rewritten once by Grok's own token refresh, as decision 1 allowed.

**Why the counts read zero.** The `init` line of the stream is a snapshot taken at the
first output line, and the session-start telemetry counts at the same moment; a stdio
plugin server is still handshaking then (`pending`), so both read before it attaches.
Nothing in Mirror's locator, manifest, or server is involved: the control server reads
the same way.

**Consequences.** A Grok user asks for Mirror's tools by name through `use_tool`, or
lets the model find them with `search_tool`; the seven catalog keys are
`mirror-mind__mirror_context`, `list_journeys`, `journey_status`, `search_memories`,
`list_conversations`, `recall_conversation`, `detect_persona`. US3 measures the TUI
with the same expectation. The headless route in the story package is the re-runnable
measure, at about two cents a session.

### Grok Build is at L3 through the canonical plugin

**Date:** 2026-10-18 · **Context:** [CV21.DS10.US3](roadmap/cv21-runtime-expansion-ii/cv21-ds10-grok-build-through-the-canonical-plugin/cv21-ds10-us3-grok-at-honest-l3-through-the-shipped-plugin-measured-live/index.md),
measured on grok 1.0.62 (1474f9cbdd91), binary `~/.grok/downloads/grok-1.0.62-macos-aarch64`,
package 0.35.0, model grok-4.7, through the two steps `mirror init` prints and nothing
else, in a scratch `HOME`/`GROK_HOME` with a seeded scratch Mirror home, the real
`auth.json` read in place and the Navigator's provider key in the session environment.
Three headless sessions read by field, then one TUI session by the Navigator, checked
from the database, the probe hook's capture, the backups, the ledger, and Grok's own
log. Evidence in the story's test guide.

**The decision.** Grok Build's honest parity is **L3**, and the parity claim CV21's Done
condition asks for rests on this measurement: the 25 skills advertised as slash
commands; the Operating Instructions reaching the model through the home rule and not
through the plugin's session-start context; Mirror Mode on `/mm-mirror` (the `◇
financial` answer from the scratch identity, 34 s); every prompt and reply logged as
`grok_build` with the reply carrying its prompt's `promptId` and the session-end Stop
silent; the conversation closed at exit 213–259 ms after Grok's SessionEnd, inside the
1.5 s Grok grants a plugin's SessionEnd hook whatever its own timeout (10-hooks.md,
1.0.62), with the backup written, `close_tail_pending` set, no LLM call at the close,
and the tail finished at the next start (DS4.TS2 measured on Grok for the first time,
with a key); and the two negatives re-confirmed on 1.0.62 — a SessionStart
`systemMessage` shown on screen and its `additionalContext` ignored, a prompt hook's
`additionalContext` ignored — by a random canary the probe proved it emitted and the
model never saw. No product change. TS4 writes the docs from this record.

**How the rule was proven, and what it was not.** An ablation: the same prompt with the
rule link removed (R0) and in place (R1). The first R0 attempt gave the model
`read_file`, and it read the plugin's `SKILL.md` files to learn the four modes — the
skill descriptions name Builder, Explorer, and Soul — so the modes are not a test of
the rule. The decisive question became the *Ariad surface transport invariant*, a
sentence only `AGENTS.md` holds: `UNKNOWN` without the rule, "Preserve every marked
block verbatim before commentary." with it, the model given no tools at all. The
plugin's SessionStart hook delivers the same text as `additionalContext`, and R0 shows
it does not arrive.

**What else the measurement found.** Grok fires a Stop at session end beyond each
turn's own (2 for 1 turn, 5 for 4), which the plugin's Stop hook ignores as DS2.US8
designed. The pre-model hooks hold a turn 0.4–2.6 s on Grok while the context they
produce is discarded — a cost with no benefit at L3, captured as a Change Request
candidate. A pasted multi-line prompt is sent line by line by the TUI. The account's
`always-approve` mode let `mirror mirror load` run without a prompt; a default-mode
account is asked. A one-turn conversation gets a title and defers its summary and
tags by policy (four substantive messages); the four-turn TUI conversation got all
three.

**Cost.** Grok: about US$ 0.035 per headless session on grok-4.7 (US$ 0.139 for four);
the TUI on the account's plan. Mirror: US$ 0.00077 for four conversations — four
titles, one summary, one tag set, three receptions.

**Consequences.** The headless route is Grok's isolated smoke, re-runnable by anyone
with a Grok login and a provider key, at cents; the TUI session is the part that needs
a person, two turns long. DS11 folds the L3 row into the parity matrix with this
version, binary, and date.

### A hook that would inject context returns at once on a runtime that discards it

**Date:** 2026-10-18 · **Context:** [CV21.DS10.TS4](roadmap/cv21-runtime-expansion-ii/cv21-ds10-grok-build-through-the-canonical-plugin/cv21-ds10-ts4-grok-s-honest-l3-is-written-where-a-user-reads-it/index.md),
paying [CR143](refinement/rs010-cv22-oracle-and-port-hygiene/cr143-the-inject-hook-loads-context-grok-discards.md)
from US3's Debt Review.

**The decision.** The plugin's inject hook (`claude:inject`) asks
`runtimeReadsPromptContext(label)` — a third policy beside `sessionEndRunsLlmTail`
and `sessionOutlivesTui` in `runtimePolicy.ts` — before any load, any state read, or
any "injected" mark, with the runtime detected from the payload and the environment
the way the sibling hooks detect it. On `grok_build` it is false and the hook returns
0 at once; on every other label, and on none, it is true. The wrappers and the hook
registrations are unchanged: Grok still runs the hook, and the hook costs it a
process start, nothing more.

**Why.** Grok shows a SessionStart hook's `systemMessage` on screen and discards
`additionalContext` on both events (DS12.TS4 L2/L3; US3's canary on 1.0.62). The
loads the hook made there — on the `/mm-mirror` turn and once more when Mirror Mode
became active — held the turn 2,293–2,610 ms for a context nobody read, on the
runtime where the skill turn is already the slow one. The policy belongs with its
siblings because it is the same kind of fact: what a runtime's lifecycle lets Mirror
do at its edges, keyed by the label US8 stamps.

**Why not fail closed.** An unlabelled payload is a Claude Code payload by
detection's own rule; a predicate that returned false for an unknown label would
silence injection on the one runtime that needs it. The default is to read.

**Consequences.** Measured on the installed wrapper against a scratch home: a
Grok-shaped payload answered in 166–176 ms with nothing on stdout; Claude- and
Codex-shaped payloads loaded as before. A Codex user receives the change at their
next plugin re-add (DS4.TS6); a Claude Code user at the next session. The contract's
injection-models table carries the row.

### User extensions reach every runtime as a per-home plugin

**Date:** 2026-10-19 · **Context:** [CV21.DS5.TS1](roadmap/cv21-runtime-expansion-ii/cv21-ds5-user-extensions-on-every-runtime/cv21-ds5-ts1-one-exposure-for-user-extensions-chosen-from-three-shapes-measured-on-today-s-ru/index.md),
the choice [DS12.TS5](roadmap/cv21-runtime-expansion-ii/cv21-ds12-runtime-re-baseline/cv21-ds12-ts5-extension-surface-re-grounding/index.md)
left open on 2026-10-13. Measured on claude 2.1.296 (`claude-opus-5-5`), codex
0.163.0, agy 1.4.2, and grok 1.0.62 (`grok-4.7`), package 0.35.0, each in a scratch
home with `review-copy` installed from the shipped package into a scratch Mirror home,
the skill's body replaced by an inert one carrying a per-run canary. Each cell was
read by the runtime's own listing, then by one headless turn asking for the canary,
retried once on a miss, with every turn's tool calls classified so a find reached by
searching the disk does not count. The rule was written before the table
([plan.md](roadmap/cv21-runtime-expansion-ii/cv21-ds5-user-extensions-on-every-runtime/cv21-ds5-ts1-one-exposure-for-user-extensions-chosen-from-three-shapes-measured-on-today-s-ru/plan.md)).
Evidence in the story's test guide; `route.sh` re-runs it.

**The decision.** A Mirror home's installed extensions reach Claude Code, Codex,
Antigravity, and Grok Build as **one generated plugin per home**, in the canonical
plugin's format, carrying each extension's `claude` skill as the manifest declares it,
installed the way each runtime takes the canonical plugin. US2 builds it.

**The table.** Listed is the runtime's reader; found is the model's turn.

| | Claude Code | Codex | Antigravity | Grok Build |
|---|---|---|---|---|
| (a) a skill in `~/.claude/skills/` | found | not listed | — | listed, found |
| (a) in `~/.agents/skills/` | not measurable (below) | listed, found | not found ×2 | listed, found; in both roots, listed once |
| (a) in `~/.gemini/config/skills/` | — | not listed | found | not listed |
| (b) a per-home plugin | listed, found | listed, found; also by `$mirror-ext-<user>:ext-review-copy` | staged; found by `/mirror-ext-<user>:ext-review-copy`, not by name | listed, found |
| (b) a changed skill | in place (a link) | a stale copy; `codex plugin add` again re-copies at the same version when the marketplace serves the live directory | a stale copy; `agy plugin install` again | a stale copy; `uninstall --confirm`, then `install --trust` |
| (b) a second home's plugin beside it | yes | yes, one marketplace name per home | yes | yes |
| (c) the server attached | yes | yes | staged `mcp_config.json` | yes |
| (c) a prompt reaching the model | no ×2 | no: searched the disk | no ×2: a command, denied | no ×2: searched the disk |

**Why (b).** It is the one shape that qualifies on all four. (c) attaches everywhere
and reaches no model: Claude Code reports the `/mcp__…` command not installed in the
session, and three of the four models went looking on the disk for the file instead.
(a) is not one shape but three roots: no root reaches all four runtimes, and each root
is shared by every Mirror home on the machine with no record of which home wrote a
file. (b) carries the `claude` skill the manifests already declare, so none of the
installed extensions needs a rewrite; a plugin named per home installs beside
another's on every runtime; and the one price, that Codex, agy, and Grok copy a plugin
and a changed extension is live only after a reinstall, is one command per runtime, of
the kind `runtime diagnose` already names for the canonical plugin (DS4.TS6, DS10.US1).

**What it costs the person.** One-time wiring per runtime: Codex two commands, the
others one. Per extension installed or changed: a regeneration, and on the three
copying runtimes the reinstall, which US2 either performs from `mirror extensions
install` or has `diagnose` name. Invocation: `ext-review-copy` on Claude Code and
Grok, `$mirror-ext-<user>:ext-review-copy` on Codex, `/mirror-ext-<user>:ext-review-copy`
on agy. Uninstall: regenerate without the extension, then the same reinstall.

**What the route could not buy.** Claude Code's login is keyed to the config
directory and to `HOME` (a logged-in scratch config dir answers under the real `HOME`
and "Not logged in" under a scratch one; `/tmp/…` and `/private/tmp/…` are two
logins), so its `~/.agents/skills/` cell would have needed a write into the real
`~/.agents/`, which the route does not make. Nothing in the decision rests on it.

**Not chosen.** (a), ruled out by the table above. (c), ruled out by the table above;
the shipped `mirror mcp` keeps declaring tools only. Bundling extensions into the
canonical plugin, ruled out by DS12.TS5: the plugin is built once into the npm
package, and an extension belongs to one home.

**Consequences.** CV21's Product Outcome and Done Condition no longer say the shared
package carries extensions. US2's scope is the generator, the install and reinstall
steps, and `diagnose`'s findings for a plugin behind its home; US3 runs `review-copy`
through it on each runtime; TS4 writes the invocation names above where a user reads
them. Grok's five turns cost US$ 0.22, under the plan's US$ 0.25 line; the other three
runtimes ran on their plans.

One fact for US2 beyond the choice: an extension a runtime does not expose is not
invisible to its model. Asked for a skill by name that was not offered, Codex ran `rg
--files` over `/Users` and read the route's own copy of the skill, and Grok ran `find`
over the scratch directory; only agy stopped, because headless mode denied the
command. An agent will go looking for an extension it was told exists, and Codex in
its default sandbox found it.

### Session maintenance imports no Pi session; a home holds the Pi conversations it logged live

**Date:** 2026-10-21 · **Context:** [CR153](refinement/rs010-cv22-oracle-and-port-hygiene/cr153-a-home-s-pi-backfill-imports-another-home-s-sessions.md),
captured from CV21.DS5.US3's live route, measured on the maintainer's two homes before
planning, and reviewed through six lenses before approval. It supersedes the mechanism
of [A new Mirror home imports only the Pi sessions that are newer than itself](#a-new-mirror-home-imports-only-the-pi-sessions-that-are-newer-than-itself).

**The decision: session maintenance no longer imports Pi sessions. A home's Pi
conversations are the ones the Pi extension logged into it, as they happened.** Nothing
in Mirror reads Pi's session files, and `PI_SESSIONS_DIR` is inert.

**Why.** The backfill decided ownership from an absence: any Pi session file on the
machine that this home's `runtime_sessions` did not track was this home's to import.
That held while a machine had one home. With two, each imported the other's sessions —
on the maintainer's machine, 543 conversations since July, both ways, each titled again
through the provider — and both imported the sessions of validation routes' scratch
homes and of Pi run without Mirror. The gap the backfill existed to fill, a session the
home's own extension saw but never logged a turn of, came up once in three months there.

**Not chosen.** A claim recorded at session start, importing only claimed sessions with
no logged turn, would have kept that one recovery for a table, a migration, and a claim
lifecycle. A mark written into each Pi session file, importing only the files marked
with the home's own, would have left every home reading every other home's files at
every start. Against importing nothing, neither earned its cost.

**What it keeps.** Live logging, unchanged. A person who wants a Pi session Mirror did
not log could have it imported on request: a feature with its own story, not something
maintenance does in the background.

**What it does not do.** It removes no conversation already imported
([CR154](refinement/rs010-cv22-oracle-and-port-hygiene/cr154-a-home-cannot-list-or-remove-the-pi-conversations-it-imported.md)
is the follow-up), and it protects a home only from installs that carry it: a home on
an older version keeps importing its neighbours' sessions until it is updated.

**What it replaces.** The 2026-10-10 floor — a home imports only the Pi sessions newer
than its birth, read from the `_migrations` ledger — goes with the import it limited.
Nothing reads the ledger's first `applied_at` now, and a copied database carries its
source's ledger anyway
([CR156](refinement/rs010-cv22-oracle-and-port-hygiene/cr156-a-home-made-by-copying-another-s-database-is-the-same-home-twice.md)).

## Open Discussions

### Migration rehearsal — long-term status

**Status:** Resolved 2026-09-07 — retires in CV22.DS10, unported; see
[CV22.DS7.TS1 ops tail decision](#cv22ds7ts1-ops-tail-runtime-splits-rehearsal-and-legacy-migration-retire-in-ds10)
**Raised:** 2026-04-17

`src/memory/cli/migration_rehearsal.py` and its tests exist to allow safe dry-run
testing of database migrations. It was built during the English migration to
validate schema changes without touching production.

Question: should this stay permanently? Or should it be removed once the
English migration is clearly stable and the upgrade path for old databases is
no longer a concern?

**Why not urgent:** The cost of keeping it is low. The risk of removing it
prematurely is higher. Revisit when legacy database upgrade support is no longer
needed.

---

### User-home selection and runtime-state direction were finalized in CV4

**Date:** 2026-04-19

The CV4 implementation settled the operational details that were still open on
2026-04-18.

Final direction:
- the active user is selected explicitly via CLI override first, then
  `MIRROR_HOME`, then `MIRROR_USER`
- conflicting `MIRROR_HOME` and `MIRROR_USER` values fail hard
- user-scoped commands accept `--mirror-home` where explicit single-home
  targeting matters
- in production, both the default runtime database path and `MEMORY_DIR`-derived
  runtime-state files default under the resolved mirror home
- transcript export is user-scoped, outside the repo by default, and automatic
  export is opt-in through `TRANSCRIPT_EXPORT_AUTOMATIC`

This closes the earlier open discussion about user-home selection/profile
bootstrap details as a CV4 planning question. Future work may refine the UX,
but the architectural and operational direction is no longer open.

---

### Default mirror home directory renamed from `~/.mirror` to `~/.mirror-minds`

**Date:** 2026-05-18
**Reference:** [Architecture — Database Schema](../product/architecture.md#7-database-schema), [REFERENCE — Identity (CV4 user home)](../../REFERENCE.md)

The default container for user mirror homes was renamed from `~/.mirror` to
`~/.mirror-minds`. Two motivations:

1. **Disambiguation.** The personal install of the framework typically lives
   at `~/mirror`. Having data at `~/.mirror` (visible vs hidden, same root
   word) creates persistent visual collision when reading the home tree.
2. **Plural matches structure.** The directory is a container of user homes
   (`user-a/`, `user-b/`, …) — semantically plural. The singular
   name was a vestige; `~/.mirror-minds` says what the directory actually is.

The corresponding pair becomes coherent: **the mirror (singular program)
reflects the minds (plural data)**. This pairs with the convention of keeping
authored code under `~/Code/` and used-but-not-edited installs at `~/`.

**Legacy path compatibility (permanent, not deprecated).**

To avoid silently breaking installs that relied on the old default through
`MIRROR_USER` resolution, the framework permanently supports the legacy path
under a clear contract:

- If `MIRROR_USER` is used, `~/.mirror-minds/<user>/` does not exist, and
  `~/.mirror/<user>/` does, the legacy path is resolved and used.
- A one-time warning per legacy path is emitted to stderr identifying the
  path in use and the migration command (`mv ~/.mirror ~/.mirror-minds`).
- This is supported behavior, not deprecated. There is no sunset date. The
  cost is a single fallback check in `resolve_mirror_home`; the gain is that
  a default rename never breaks a working install.

**Not affected:**

- Anyone setting `MIRROR_HOME` explicitly (path is absolute, unaffected).
- Installs with explicit homes outside the default container (for example,
  demo and dev installs under `~/.mirror-demo/<user>` or `~/.mirror-dev`).

---

### CLI parsing consistency and future `argparse` adoption

**Status:** Open
**Raised:** 2026-04-18

Several commands already use `argparse`, while some older entry points still
parse `sys.argv` directly. Long term, the CLI surface should be standardized on
`argparse` for consistency, clearer help text, safer option parsing, and easier
command evolution.

This is worth doing, but not as opportunistic churn during CV4 feature work.
Revisit it during a future CLI/tooling modernization pass. That pass may happen
near other tooling discussions (for example `uv`), but the decisions should not
be artificially coupled.

---

### Refinement returns to project documents as its canonical shared state

**Date:** 2026-07-30
**Reference:** [CV20.DS12](roadmap/cv20-builder-mode-evolution/cv20-ds12-refinement-work-artifacts/index.md), [experiment retrospective](roadmap/cv20-builder-mode-evolution/cv20-ds12-refinement-work-artifacts/experiment-retrospective.md)

The first CV20.DS12 implementation was archived without merge. It converted a need for
a canonical Refinement backlog and artifact trail into a distributed protocol spanning
filesystem authority, SQLite projection, mutation recovery, Git topology, remote
readiness, and cross-clone consumption. The design addressed possible failures but was
disproportionate to the observed workflow and would have imposed excessive maintenance
and adaptation cost.

Decision: **project documents are the canonical shared state for Refinement Work.** One
versioned index owns RS/CR backlog position and status; ordinary project directories own
plans and evidence; Git owns history, collaboration, conflict resolution, and recovery.
Journeys and databases may provide local runtime convenience but cannot compete with the
project artifacts for shared meaning.

No code, lifecycle completion record, or validation claim from the abandoned branch is
carried into production. New automation requires evidence of recurring operational pain.
The existing CV20.DS6 SQLite Workbench remains a separate compatibility and migration
concern: it is neither endorsed as future authority nor removed implicitly by DS12.

The global `mm-plan-review` technical panel was disabled with the experiment. It found
valid risks but had no sufficient proportionality counterweight, allowing defensive
completeness to dominate product relevance. Future review must evaluate necessity and
maintenance cost before expanding scope.

---

### Project files supersede the SQLite Workbench as shared Refinement authority

**Date:** 2026-07-30
**Reference:** [CV20.DS12.TS2](roadmap/cv20-builder-mode-evolution/cv20-ds12-refinement-work-artifacts/cv20-ds12-ts2-legacy-workbench-migration-boundary/index.md), [legacy boundary](roadmap/cv20-builder-mode-evolution/cv20-ds12-refinement-work-artifacts/cv20-ds12-ts2-legacy-workbench-migration-boundary/legacy-workbench-boundary.md)

CV20.DS6 shipped a journey-scoped SQLite Workbench with mutable RS/CR records, local
cursors, commands, and Builder Home surfaces. DS12 subsequently established a
project-local Refinement index whose purpose is durable shared meaning across sessions
and collaborators. Treating both as equal authorities would create unresolved identity,
status, focus, and ordering conflicts.

Decision: **when `docs/project/refinement/index.md` exists, project files are the sole
canonical shared Refinement authority.** The SQLite Workbench is preserved as
compatibility-only local state. Existing rows are not implicitly assigned, imported,
exported, reconciled, published, or deleted.

Automatic migration is rejected because legacy identity is journey-scoped, carries no
stable repository identity, uses different status vocabularies, and compresses narrative
into structured fields. Matching display codes do not establish identity. Migrations
`015`/`016` and their TypeScript schema recognition remain intact while supported
databases depend on them.

Legacy commands do not change in this decision. File-first routing, explicit export,
deprecation, and physical removal are separate changes with their own evidence and
approval gates. No future transition may dual-write files and SQLite as peer authorities.

---

### The TypeScript live transport is fetch-based, with no provider SDK

**Date:** 2026-09-11 · **Context:** CV22.DS8.US1, the first live-provider cutover.

Python reaches OpenRouter through the OpenAI SDK. The obvious port would adopt
the same SDK in TypeScript. We ported the SDK's retry *policy* instead — retry
connection failures, 408, 409, 429, and 5xx up to `MEMORY_LLM_MAX_RETRIES`,
never another 4xx — and built the transport on Node's global `fetch`.

Reasons, in order of weight:

1. **Dependency surface on the paid path.** An SDK sits on the path of every
   billable call, carries its own release cadence and breaking changes, and
   brings a transitive tree into a package we intend to distribute through npm
   (DS10). Node ≥ 24 ships `fetch`; the SDK's remaining value here was its
   retry policy, which is thirty lines.
2. **Testability.** Every side effect is injectable (`fetch`, `sleep`), so no
   test in the repo can reach the network by accident, and each taxonomy class
   gets a deterministic test. Faking an SDK client well enough to assert
   backoff behavior is harder than owning the loop.
3. **Error shape control.** We need an error that carries the AI-18
   classification and *nothing else* — see below.

Two rules travel with this decision and are pinned by tests:

- **The base URL is a module constant, never env-derived.** A future "custom
  provider endpoint" request meets a documented no: an attacker-influenced base
  URL is an API-key exfiltration primitive. Redirects are refused outright
  (`redirect: "error"`) rather than relying on the fetch spec to strip the
  `Authorization` header on a cross-origin hop.
- **`LlmTransportError` exposes `kind`, `status`, `retryable` and a redacted
  message — never a `Response`, a body, or a `cause` chain.** Error objects are
  serialized whole by loggers, test reporters, and crash handlers, so a body
  kept "just for debugging" leaks both the key and the request content, which
  in this product is a query, a transcript, or an identity document.

**Accepted consequence.** Node's `fetch` does not honor `HTTPS_PROXY` unless
`NODE_USE_ENV_PROXY=1`, and uses its own CA store rather than `certifi`. Both
are documented in [configuration](../reference/configuration.md) rather than
worked around in code; the front-door log records the real failure category so
a proxy problem is not misread as a missing key.

**What would change this.** If TS later needs streaming chat, provider
fallback chains, or multi-provider routing, the cost/benefit shifts and an SDK
becomes worth reconsidering — as a deliberate reversal, not a drift.

---

**See also:** [Briefing](briefing.md) · [Roadmap](roadmap/index.md) · [Worklog](../process/worklog.md)

### The TypeScript core bounds OpenRouter's read endpoints, where Python does not

**Date:** 2026-09-11 · **Context:** CV22.DS8.US3, porting `get_credits` and
`fetch_generation_cost` for the `consult` cutover.

Python reaches `/credits` and `/generation` through bare
`urllib.request.urlopen` with **no timeout argument**, so both calls inherit
the socket default — effectively unbounded. `consult credits` renders the
balance bar after every answer and `fetch_generation_cost` runs up to five
times per `consult ask`, both in front of a waiting human. A stalled
connection there parks the command with no way back except Ctrl-C.

The TypeScript port bounds every attempt at the **embedding tier**
(`MEMORY_LLM_TIMEOUT_EMBEDDING`, 15s by default). That tier is not arbitrary:
it is the one Python itself uses for its only other cheap GET,
`list_available_models()` on `/models`. So the divergence adopts a bound
Python already applies to the same class of request, rather than inventing
one.

This is a deliberate behavioral divergence, recorded because parity is the
default rule in CV22 and every exception has to be visible:

- **Observable difference:** a hung read that Python would wait on forever
  fails in TypeScript after 15 seconds. For `fetch_generation_cost` the
  result is unchanged either way — its contract is already "return `null`
  when the cost does not arrive", so a bounded attempt reaches that answer
  sooner. For `get_credits` the difference is a `timeout` error instead of an
  indefinite hang.
- **Why not fix Python instead:** per the
  [2026-08-13 moving-target decision](#typescript-strangler-tracks-a-moving-python-product-instead-of-freezing-it),
  once a command is ported, new behavior lands in TypeScript and Python
  becomes compatibility-only there. `consult` is ported in DS8.US3.
- **What did not change:** the retry counts. Python makes exactly one request
  for `/credits`, and the generation-cost poll is five attempts with 1/2/3/4s
  between them, swallowing every error. Both are reproduced exactly, and each
  poll attempt is sent with `maxRetries: 0` so the transport's own retry
  budget cannot multiply into fifteen requests for a number that is optional
  by design.

### The cultivation prompt templates are their own story, not a line in the cutover

**Date:** 2026-09-11 · **Context:** CV22.DS8.US3 plateau 3 fired a
`plan_rule_conflict` stop before any cultivation leaf was flipped.

US3's plan treated the pre-digest prompt families as a pinning problem: the
templates exist in TypeScript, they simply were never SHA-pinned against the
Python oracle, so a drift would only surface at the live cutover. That reading
holds for `reception`, and for the US11 and close-tail families already pinned.

It does not hold for `consolidate scan` and `shadow scan`. TypeScript never
ported `CONSOLIDATION_PROMPT` or `SHADOW_SCAN_PROMPT` at all: `propose.ts`
assembles a fenced Markdown dump of the memories — measured at 121 and 209
bytes against Python's 2,247 and 1,598 — carrying no task statement, no
untrusted-input guard, and no JSON output contract. The deferral was explicit
and is recorded in that file's own header ("the live prompt-level guard text is
DS8, per the extraction precedent"), so DS8 owns the work; US3 mis-sized it.

**Why this was invisible.** Under the replay transport the provider resolves a
canned response by `request.role` and never reads the prompt, so every test and
every golden passes with a stub prompt. The first reader of those bytes would
have been a real model, on the leaf with the largest fan-out in the family.

**The decision: split, do not absorb.** The work becomes `CV22.DS8.TS2`, and
US3's cultivation flip (group C) is gated on it. US3 keeps groups A and B —
`consult`, `mirror load --query`, `journal`, `soul harvest save`, `week plan`,
`descriptor generate` — and the transport, ledger, gate-retirement, and
outcome-seam work that the whole family needs.

Reasons:

1. **Different work.** Porting ~3.8k characters of instruction text against an
   oracle is prompt authoring, not transport wiring. The rest of US3 is seams,
   ledger rows, and routing.
2. **Different reviewer.** The prompt engineer owns instruction text and should
   read it *as text* before it reaches a live model, rather than approving it
   as a line item inside a plateau labelled "pins".
3. **Honest sizing.** Absorbing it would have grown the plateau roughly
   fourfold and buried a substantive behavioral port inside a story whose plan
   listed "any prompt text change" as a non-goal.

**What does not change.** The three cultivation leaves stay replay-gated until
TS2 lands, so DS8's done condition — an empty replay-gated table — cannot be
claimed before TS2 closes. The dependency is recorded in the DS8 candidate
table and in the burn-down ledger rather than left to sequencing memory.

### The cultivation owner-name resolver ships without the hardcoded name

**Date:** 2026-09-13 · **Context:** CV22.DS8.TS2, porting the inputs
`consolidate scan` and `shadow scan` resolve before calling the model.

Python resolves the owner's first name for these two leaves twice, differently.
`shadow_cmd._user_name` searches `user/identity` for `speaking with (\w+)` and
falls back to `"the user"`. `consolidate_cmd._user_name` first checks whether
the literal string `"Vinícius"` appears anywhere in the content and returns it
if so, then falls through to the same regex and fallback. The short-circuit is
a distribution defect already captured as CR014: framework source that tests
for one specific person.

A parity story's contract is byte-identical prompts against the oracle, and
`user_name` is the first substitution in both templates. The question was
whether "byte-identical" obliges TypeScript to carry the hardcoded name.

**The decision: port the regex form only.** `cultivationUserName` implements
`shadow_cmd`'s lookup for both leaves — Unicode-correct, because Python's `\w`
matches `í` and JavaScript's does not, so the seeded "speaking with Vinícius"
must be read with `[\p{L}\p{N}_]+` and the `u` flag or it yields `Vin` — with
the shared fallback. The `consolidate_cmd` short-circuit is not ported.

Reasons:

1. **The divergence has no shipped input.** The two Python forms disagree only
   when identity content names the owner *without* the seed template's
   "speaking with" line. Every identity the project's own templates produce
   carries that line, so on real data the regex form returns the same name
   the short-circuit would.
2. **Parity is proven where it matters, independently.** The prompt-assembly
   golden takes `user_name` as an input, so the assembled-bytes digests hold
   regardless of how the name was resolved. The resolver is characterized
   separately against Python outputs recorded in the golden's `resolvers`
   section — which lists **both** Python forms over the same inputs, so the
   one row where they differ is visible in the corpus and pinned by a test
   that fails if a regeneration widens the disagreement.
3. **TypeScript is the authority for a ported command.** Under the
   moving-target rule, once a command answers from TS, Python is
   compatibility-only there. Carrying a known defect into the authority so
   the compatibility layer matches it would invert the rule.

**What does not change.** CR014 still owns the unified resolver: the close
tail's `resolveUserName` ports a third oracle (`You are talking to`), TS now
has two resolvers where Python has three, and the fallbacks still disagree
(`"User"` vs `"the user"`). TS2 removed the hardcoded name from the
framework's TypeScript source and touched nothing else.

### The eval harness transfers to TypeScript as a DS10 gate, not a DS8 port

**Date:** 2026-09-13 · **Context:** CV22.DS8.TS1, the last DS8 child. DS8's
candidate row asked whether `python -m memory eval` is "ported to a TS eval
harness against the live transport or retired with a documented cutoff".

Neither, as posed. The question assumed a file-move decision; the measurement
found a different one.

**The instrument's subject moved.** The evals were built to measure prompt
behavior in the engine that answers users. Every live module imports a Python
pipeline function directly — `extract_memories`, `reception`,
`propose_consolidation`, `propose_shadow_observations`,
`classify_journal_entry`, `generate_conversation_summary`,
`generate_scene_synthesis` — and since DS8 that engine is **TypeScript** for
eight of those nine surfaces. `scene` is the exception, reachable only through
`web/server.py`, which DS10 cuts over.

Measured 2026-09-13:

| Fact | Value |
|---|---|
| Size | 13 modules, 3,691 lines incl. frozen fixtures; 12 in `--all` (9 live, 3 deterministic); `persistence` is infrastructure |
| Gate status | Live and in writing — the [development guide](../process/development-guide.md#evals) model-behavior release gate and the [engineering-principles](../process/engineering-principles.md) definition-of-done checklist both require a green `eval --all` or a recorded waiver for any model-pin or `prompts.py` change |
| Last run | 2026-07-23 (CV9.E2.S30). v0.31.13 and v0.31.14 did not trigger it; no `eval-history/` existed on the owner's home until this story |
| Chronic state | `routing` has failed since v0.31.0 ([D-005](debt.md#d-005--evalsroutingpy-fixtures-are-stale-against-the-current-persona-catalog)); every recorded `--all` is 11/12 under a conscious waiver |
| DS10's plan for it | None. DS10's index did not mention `eval`, so as written it would delete `evals/` with the Python core and make the release gate unenforceable — silently |

**The decision: ownership transfers to TypeScript, and the transfer becomes a
DS10 deletion gate.** Not DS8 work, and not a retirement.

Reasons, in order of weight:

1. **Retiring is not neutral.** It deletes the instrument that closed AI-16,
   AI-22, AI-23, and AI-25, and against which those fences were tuned, with no
   replacement — while [CR080](refinement/rs010-cv22-oracle-and-port-hygiene/cr080-give-the-consolidation-prompt-an-identity-context-it-can-act-on.md)
   is already asking for a probe before a prompt rewrite.
2. **DS10's own rule already demands it.** "Python deletion cannot begin merely
   because the CLI command denominator reaches zero" — every non-command
   runtime surface needs explicit TypeScript ownership first. The harness is
   such a surface; the index simply never said so. A gate is therefore a
   correction, not an addition.
3. **Nothing before DS10 needs it.** No model-pin or prompt change is
   scheduled. CR080 is the only candidate and can pull the story forward if it
   is planned first.
4. **The interim gate is valid, with a nameable blind spot.** The prompts are
   byte-identical across engines and digest-pinned (DS7.US10, DS7.US11,
   DS8.US3, DS8.TS2), so a Python probe still measures the prompt text a
   TypeScript command sends. What it cannot see is TypeScript-side parsing,
   coercion, and orchestration — which goldens and unit tests cover, and evals
   never did.

**Shape of the transfer**, recorded so the DS10 story inherits a design rather
than a question: a `ts/evals/` developer tool beside `ts/parity/`, same
contract — one module per surface exposing `PROBES` and `THRESHOLD`, `--all`
discovering modules by capability, JSONL run history, exit code from the
threshold — against the live transport DS8 built. Fixture data becomes
engine-neutral JSON so both harnesses read the same transcripts while Python
still exists. It is developer tooling, not product surface, so it does not ship
in the npm package.

**What the transfer retires**, as open questions for that story rather than
decisions taken here: `routing` is the obvious retirement (dead since v0.31.0,
and TypeScript has deterministic `detect-persona` goldens from DS2); `scene`
follows the web cutover it belongs to; `retrieval` may duplicate
`ranker.test.ts`. The `--all` denominator shrinks with a reason per module
rather than silently.

**What does not change.** The gate keeps its force and its wording: a
model-pin or prompt change needs a green `eval --all` or a consciously recorded
waiver. Until the transfer lands, that run is the Python harness — proven still
working by this story's own validation, which is the first `eval --all` on this
home.

### CV22 releases once, when the migration is complete

**Date:** 2026-09-13 · **Context:** CV22.DS8 closed at 5/5 and the Navigator was
asked whether it creates a release boundary.

**The decision: no CV22 Delivery Story creates a release boundary. The release
comes once, when the whole migration is complete — including the Ariad tree.**
DS8's release intent is recorded as `none`, and the same answer applies in
advance to DS9 and DS10 unless the Navigator revisits it.

The question was worth asking, because DS8 is the most user-visible thing the
port has shipped: an unconfigured install now answers every LLM- and
embedding-crossing command from TypeScript against real providers. Under a
per-Delivery-Story release habit, that would have been a release.

Reasons for holding:

1. **A half-migrated core is not a product story.** "Some commands answer from
   TypeScript" is an implementation state, not a user benefit. The benefit —
   one language, one install, npm distribution — arrives with DS10 and cannot
   be released in fractions.
2. **The Ariad tree is the honest bar.** `mm-build` still invokes Python
   directly (DS7.US8), so the runtime a Navigator actually types is not yet on
   the TS core. Releasing before that would advertise a migration that the
   most-used Builder surface contradicts.
3. **Every family still carries a revert.** `MIRROR_TS_*=0` exists on each
   flipped family precisely because these cutovers are young. A release
   boundary drawn while the reverts are still load-bearing would publish a
   state the project itself hedges.
4. **Release cost is not free.** Version, release note, stable promotion, tag,
   and the model-behavior gate are real work per boundary. Spending it four
   times for one user-visible outcome is waste; spending it once, at the end,
   is proportionate.

**What this does not mean.** Work is still pushed continuously and CI must stay
green — the policy concerns release boundaries, not integration. Dogfooding on
the owner's home continues to be the real validation, which is what makes
deferring the release affordable in the first place: the port is exercised
daily without being published.

**Revisit trigger.** A DS10 scope change that separates npm distribution from
Python deletion, or a user-facing need that arrives before the migration
finishes.

### The Python core is deleted forward, with one recovery point: `cv22-last-python-bearing`

**Date:** 2026-09-24 · **Context:** CV22.DS10.TS5 closed plateau 2 — the
fallback is gone and Python is present but unreachable — and plateau 3 deletes
it. **Reference:** [CV22.DS10.TS5 — Rollback](roadmap/cv22-typescript-core-port/cv22-ds10-python-retirement-npm-distribution/cv22-ds10-ts5-python-core-deletion/plan.md#rollback)

**The decision: recovery from the deletion is a checkout of one annotated,
pushed tag, not a revert of the story.**

| Tag | Commit | Tag object | What it is |
|---|---|---|---|
| `cv22-last-python-bearing` | `b0d34254` | `3b667f69` | **The recovery point.** The last commit that contains the Python core, taken after plateaus 1 and 2 made it unreachable. `git checkout cv22-last-python-bearing` restores it |
| `cv22-ts5-baseline` | `2adf2951` | `4e83c69e` | Provenance, not recovery: the tree the per-family capture was taken against at plateau 0 |

The recovery tag sits at the END of plateau 2 rather than the start of the
story on purpose. A tag at the baseline would make recovery discard the two
plateaus that made TypeScript self-sufficient and the fallback unnecessary, to
escape a problem that could only arise in the deletion itself.

Neither name can match the release doctor's `vX.Y.Z` pattern, and pushing a
tag authorizes nothing: CV22 still [releases once](#cv22-releases-once-when-the-migration-is-complete).
Historical documents that linked to a deleted Python file point at this tag,
so the record keeps a path to the code it describes.

### The Python core is gone, and the answers nobody can grade any more are the front door's own

**Date:** 2026-09-24 · **Context:** CV22.DS10.TS5 deleted the Python core
(plateau 3) and rewrote the documentation that taught it (plateau 4). While
the oracle existed, every behavior TypeScript owned was graded against it.
The decisions below are the ones that had no oracle to grade them: choices
about what the product says and reads once there is only one engine.
**Reference:** [CV22.DS10.TS5 — Decisions](roadmap/cv22-typescript-core-port/cv22-ds10-python-retirement-npm-distribution/cv22-ds10-ts5-python-core-deletion/plan.md#decisions-this-plan-asks-the-navigator-to-take)

**The decisions, one line each.**

| | Decision |
|---|---|
| D1 | **The version and the checkout identity live in `ts/package.json`** (`0.31.14`, `private`, `mirror-core`), read through one walk in `ts/src/runtime/packageIdentity.ts`. `pyproject.toml` is deleted. US3 changes one constant and the `private` flag. |
| D2 | **Unknown names get the front door's own answer.** An unknown command prints the usage on stdout, exit 1; an unknown or missing subcommand prints the family's usage and one `error:` line on stderr, exit 2, in argparse's shape but with the family's name where argparse leaked `__main__.py`; `-h`/`--help` after a family prints its usage, exit 0. `mcp` routes to the TypeScript server. |
| D3 | **The `MIRROR_TS_<FAMILY>` revert gates are deleted,** because the engine they reverted to is. `runtime diagnose` names any of the twenty-three retired migration variables still set, from an explicit list; the `*_REPLAY` fixture variables and `MIRROR_TS_MCP_GUARDS` are unaffected. |
| D10 | **A command-skill's `entrypoint` is optional,** and validated exactly as before when declared. The core has imported no extension code since TS2. |
| D11 | **`pyproject.toml` goes now.** The Frame's version test reads `ts/package.json`; the Frame's and the installer's root detection stays with US3, beside their Python call sites. |
| D12 | **The program is `mirror`** in every usage line and hint, through one constant (`ts/src/util/program.ts`) that US3 renames. The `python-core` guard row went live in two halves: absence at plateau 3, mentions at plateau 4. |
| D13 | **The Plan scaffold stops telling the Driver to run Python through `uv`.** The line was false for every project once Mirror Mind had no Python; it is removed rather than replaced, because a replacement would add a Mirror-only line to other projects' plans (CR019). |
| D14 | **The documentation names the program `mirror`, as the product does.** `REFERENCE.md` and `docs/getting-started.md` carry one bridge — the front-door invocation `mirror` stands for, and a shell alias for it — that US3 deletes. Skills and hooks keep the explicit invocation, because an agent runs them where no alias exists. |
| D15 | **`docs/product/api.md` is deleted.** It documented the Python `MemoryClient`; TypeScript publishes no programmatic API, and a rewritten page would describe a contract nobody offered. |
| F19 | **`runtime status` counts every migration the core knows.** Its grader forgave a missing `017_journey_parent_column` to keep matching the oracle's recorded `current (16/16)`; with the oracle gone that hid a pending migration behind "ready". It now applies `assertSchemaState`'s rule, and a database without 017 is told so. |

**Why these were decisions and not ports.** A port has a right answer: the
oracle's. None of these did. D2's bytes, D12's name, and D13's missing line
change what a user sees on purpose, with no second engine to say whether the
change is correct — so each is recorded here, and each hand-edited golden is
listed with its reason in `ts/test/goldens/README.md`, where the next reader
of a golden will look.

**What the deletion leaves behind.** The goldens are frozen fixtures: a
failing golden is a regression until proven otherwise, and a deliberate change
edits it by hand. The migration custody proofs (`ts/smoke/`) are the structural
evidence that the sole custodian reproduces every migration. The retired-surface
guard enforces both halves of the Zero Python claim in CI, and the whole suite
runs a second time with the interpreters shadowed, failing on a single spawn.

**What this is not.** Not zero Python for the shipped artifact. `frame/` and
`installer/` still install and call the Python engine and find their root by
the deleted `pyproject.toml`; they are re-homed by CV22.DS10.US3, which makes
that claim for the npm package. TS5's claim is for the repository.

### The sole migration custodian owns the whole open: migrations, then the bootstrap schema, under a lock with one holder

**Date:** 2026-09-25 · **Context:** CV22.DS10.TS5's handoff review (finding B1)
and its Debt Review (CR084). TS5 made TypeScript the only engine that migrates a
Mirror database. Both checkpoints found that "the only engine" had inherited
less than Python did. **Reference:**
[TS5 handoff review](roadmap/cv22-typescript-core-port/cv22-ds10-python-retirement-npm-distribution/cv22-ds10-ts5-python-core-deletion/handoff-review.md),
[CR084](refinement/rs010-cv22-oracle-and-port-hygiene/cr084-the-bootstrap-lock-is-not-exclusive-while-it-is-being-written.md)

**The decision: migrate-on-open performs everything Python's `get_connection`
did when it opened an existing database: the migrations, then the bootstrap
schema, backup first, under the cross-process bootstrap lock. That lock admits
exactly one holder.**

Python ran migrations-then-schema on every open. The second half created every
object the schema has and no migration does: `_ext_migrations`,
`_ext_bindings` and its index, and `journey_mutation_receipts`. TypeScript took
the migrations and not the schema step. So a v0.7.0 home migrated to
`current (17/17)` and then failed in Mirror Mode. The Navigator chose the fix
that restores Python's contract, `createSchema` after `runMigrations` on the
slow path, over a new migration `018`. The steady state stays one read of
`_migrations`. Every Python-era database takes the slow path once, because
`017` is pending for all of them. And no `17/17` in any golden moves. The
accepted limit: a database already at every migration but missing those
objects is not repaired. Only TS5-era development copies can be in that state.

The lock had a window in which two processes could both hold it. It
serializes exactly this slow path, most often at the moment an update makes
every opener hit it at once. Its record is now written before the lock
becomes visible, by linking a private file into place. Unreadable content ages
out rather than counting as abandonment. And a release or a reclaim removes
only the lock it judged.

**How it stays true.** `migrateOnOpen.test.ts` migrates a DDL-only recording of
a v0.7.0 database and requires the whole canonical inventory of a fresh one:
normalized DDL, column order, indexes, triggers. `bootstrapLock.test.ts` pins
the lock's two CR084 behaviors, and the eight-process races in
`migrateOnOpenConcurrency.test.ts` and the bootstrap custody proof run on
every CI leg.

**The rule that follows.** A new object in the bootstrap schema needs a
migration too. A database that is already current never takes the slow path,
so the schema step alone would never reach it. `createSchema` on the slow path
heals databases from before this decision; migrations carry every schema change
after it.

### The CV22 release is gated on an Ariad trust floor, worked before US3

**Date:** 2026-09-25 · **Context:** CV22.DS10 sits at 7/8 with TS5 done and
US3 (npm distribution) the last story. RS001 (Ariad Runtime Trust) holds
thirteen open Change Requests, deferred through the whole port. The Navigator
asked whether the most important of them should be fixed before the migration
finishes, so the users who adopt the TypeScript release do not meet the Ariad
failures this project has been living with.

**The decision: the CV22 release requires two things, not one — US3 and a
fixed list of seven Ariad changes, the trust floor. The floor is worked first,
then US3, then the release. Every other RS001 Change Request stays captured.**

**Why the deferral ends now.** It existed because of the oracle. While Python
was product authority for the Ariad tree, an Ariad behavior fix was a
two-engine change: fix Python, re-baseline, port, prove parity. That tax made
waiting correct. TS5 deleted the Python core and the parity harness
(`ts/parity/` and the oracle baseline are gone), so from this date an Ariad
fix is one engine under ordinary TDD. The migration's behavioral phase ended
on 2026-09-25; what remains in US3 is packaging — `bin` name, package
identity, hook resolution, `.env` location, installer, Windows promotion — and
none of it touches Ariad.

**Why before US3 rather than after.** Two reasons, both about US3 itself.
US3 is the largest remaining story and runs through Ariad; its
[`inherited.md`](roadmap/cv22-typescript-core-port/cv22-ds10-python-retirement-npm-distribution/cv22-ds10-us3-npm-distribution/inherited.md)
is a separate file precisely because Plan materialization still overwrites an
authored story index (CR004, CR079) — the workaround is baked into the
project layout. And US3 is the floor's validation route: seven fixes run
through one real story before any user sees them. Fixed after US3, they would
ship without a single story run through them.

**The floor.** Ordered by what breaks — silent loss of state or content
first, then a wrong surface at the point where the Navigator decides. Seven
changes, nine identifiers:

- Silent damage: [CR008](refinement/rs001-ariad-runtime-trust/cr008-bind-lifecycle-commands-to-active-journey.md)
  (lifecycle commands without `--journey` bind to another journey — cursor
  clobbered, files written into another repository);
  [CR079](refinement/rs001-ariad-runtime-trust/cr079-preserve-authored-content-in-every-lifecycle-artifact.md)
  absorbing [CR004](refinement/rs001-ariad-runtime-trust/cr004-preserve-authored-story-index.md)
  (one rule — never overwrite an authored artifact — for every lifecycle
  artifact; CR015 already did it for `plan.md`; CR004 closes with CR079's
  delivery, not separately);
  [CR002](refinement/rs001-ariad-runtime-trust/cr002-cursor-sync-roadmap-selection.md)
  (refuse ambiguous roadmap selection during cursor sync).
- Wrong at the decision point: [CR001](refinement/rs001-ariad-runtime-trust/cr001-scope-confirmation-checkpoint.md)
  (already planned);
  [CR019](refinement/rs001-ariad-runtime-trust/cr019-plan-checkpoint-states-untruths-about-the-target-project.md)
  (the Plan checkpoint lists the parent as a sibling, and two Mirror-local
  contract lines remain; TS5 D13 already removed the `uv run` one);
  [CR067](refinement/rs001-ariad-runtime-trust/cr067-render-the-refused-checkpoint-not-a-hardcoded-implement-stage.md)
  with [CR020](refinement/rs001-ariad-runtime-trust/cr020-no-read-only-way-to-re-render-the-active-checkpoint.md)
  (refusals name the wrong reason and render a hardcoded Implement stage; no
  read-only way to see the active checkpoint again);
  [CR018](refinement/rs001-ariad-runtime-trust/cr018-story-titles-with-slashes-truncated-in-surfaces-and-scaffolds.md)
  (titles truncated at `/`).

**Outside the floor, on purpose.** CR090, CR009 and CR082 stay captured; CR090
is one string and may be taken in passing when a floor change touches its
surface, CR009 mostly dissolves with CR008, and the parity-golden cost CR082
cites no longer exists. CR017's warning came from the projection subsystem,
which DS10.TS1 retired; it is to be verified and rejected as overtaken, not
fixed. RS003's three requests were shaped by the SQLite Workbench's lifecycle,
which project files replaced; they get the same look. Those closures are
Workbench decisions taken at the index, not part of this one.

**The rule that follows.** The floor is a list, not a category. A Change
Request found while working the floor is captured, not fixed. Adding one to
the floor is an explicit decision recorded here, so that "the most important
Ariad fixes" cannot quietly become "fix Ariad" while DS10 waits at 7/8.

**Vehicle.** RS001 Change Requests through the file-first
[Refinement route](refinement/index.md), each with Driver and Delivery
assigned per the Collaboration Convention, on the `mirror-ts-core` branch. No
new Delivery Story; CV22's [release-once](#cv22-releases-once-when-the-migration-is-complete)
decision stands, with the floor now named among the things the release waits
for.

**Amended 2026-09-25: CR102 joins the floor, all of it.** Found while closing
CR008. The Claude Code `mm-build` skill, in a checkout and in the installed
plugin, is a 108-line variant with no Builder Activation Boundary, no Journey
Binding, and no Ariad section. Pi, Codex, and Gemini CLI read the 1019-line
one ([CR102](refinement/rs010-cv22-oracle-and-port-hygiene/cr102-the-claude-code-mm-build-skill-lacks-the-builder-and-ariad-sections.md)). The
release ships the plugin, so without CR102 a Claude Code user on CV22 gets
Builder Mode without Ariad, and without the rule that loading a journey is not
consent to change files.

The Driver offered to take only the safety half. The Navigator added the whole
CR. The floor is now eight changes and ten identifiers, and CR008 is done.
CR102 keeps its RS (RS010, beside CR071, whose deliberate differences it
reopens): the floor is a list of changes, not a story. It sits last in floor
order because its port carries the Ariad section that the other floor changes
are still editing. Moving it earlier makes sense only if its plan chooses to
generate the copies from one source.

**Amended 2026-09-27: CR018 fixes the Expand defect its characterization
found.** Expand finds an existing child package by the folder name it would
give it, not by the child's heading. When an authored child lives in another
folder, Expand writes a second package claiming the same code, and every
Builder command that then resolves that code crashes with an uncaught
`StoryPackageAmbiguityError`. The rule above would have captured it. The
Navigator had it fixed inside
[CR018](refinement/rs001-ariad-runtime-trust/cr018-story-titles-with-slashes-truncated-in-surfaces-and-scaffolds.md)
instead, for two reasons. It is the floor's first class, silent damage. And
CR018's link-free titles rename the folders Expand derives for children whose
titles carry links, so without the fix every such child already expanded would
be written a second time. The escaped-pipe defect found beside it is captured
as [CR107](refinement/rs001-ariad-runtime-trust/cr107-an-escaped-pipe-in-a-candidate-table-title-is-read-as-a-cell-border.md),
outside the floor. The floor stays eight changes and ten identifiers: CR018
grows by one defect, not by one identifier.

**Amended 2026-09-27, after CR102: the floor grows by three changes, and the
release gate reaches past Ariad.** With the eight floor changes done, the
Navigator asked for another inspection of the Refinement Workbench before
pulling US3. It found no Ariad defect left of the silent-damage class. The
Navigator added three changes to the floor:

- [CR104](refinement/rs004-identity-resolution-fidelity/cr104-journey-slugs-are-not-validated-and-command-hints-print-them-raw.md):
  four Builder command hints print a journey slug unquoted inside commands the
  reader is told to run, and nothing validates a slug. It is the one
  security-class item left. Agents follow hints, so a crafted slug is two steps
  away from a shell command on the user's machine.
- [CR105](refinement/rs001-ariad-runtime-trust/cr105-choosing-delivery-story-flow-leaves-the-story-confirmation-pending.md):
  choosing Delivery Story flow leaves the story-by-story confirmation pending.
  The resume surface a new session reads first then contradicts the scope
  confirmation. CR001 made that state routine.
- [CR090](refinement/rs001-ariad-runtime-trust/cr090-debt-review-surface-mixes-portuguese-into-english.md)
  rides along, as this decision already allowed: one Portuguese phrase in an
  English surface that is transported verbatim.

The Navigator also extended the release gate past Ariad, to the only archive a
user has. The first is
[CR061](refinement/rs010-cv22-oracle-and-port-hygiene/cr061-snapshot-the-live-database-consistently-before-zipping.md):
the silent backup reads the live database and its WAL without a snapshot, so an
archive taken during a write can be inconsistent, and nobody learns it until a
restore. The second is
[CR062](refinement/rs010-cv22-oracle-and-port-hygiene/cr062-write-backup-archives-owner-only.md):
the archive and its directory are created with default permissions. The third is
[CR060](refinement/rs010-cv22-oracle-and-port-hygiene/cr060-fail-loudly-when-a-silent-backup-fails.md):
a failing silent backup stays silent. These are not Ariad, so US3 does not
validate them, and they gate the release, which is what this decision is about.
Their plans say to fix TypeScript first and Python second, and they are now
single-engine.

The order follows the floor's rule of what breaks first. The backups come first,
because their failure is a silent loss of the user's only archive. CR104 comes
next, as an injection path. CR105 comes last, with CR090, as a wrong surface at
the decision point. All of it is worked before US3, so US3 stays the last change
before the release. The floor is now eleven changes and thirteen identifiers,
eight of them done. US3 remains separately authorized.

The same inspection closed what the floor had marked for a look. CR017 was
rejected as overtaken, because DS10.TS1 retired the projection subsystem that
printed its warning. CR010, CR012, and CR013 were rejected too, because
DS10.TS4 deleted the SQLite Workbench whose state machine they described, and
RS003 closed with them. Two findings recorded only in the journey path were
captured, as
[CR109](refinement/rs009-cv22-front-door-routing-correctness/cr109-mirror-log-help-records-help-and-renames-the-conversation.md)
and
[CR110](refinement/rs010-cv22-oracle-and-port-hygiene/cr110-the-doc-link-checker-reads-a-link-inside-inline-code-as-a-real-link.md).

**Amended 2026-09-27: CR104 guards persona ids too, and fixes seed's three
stale hints.** Characterizing
[CR104](refinement/rs004-identity-resolution-fidelity/cr104-journey-slugs-are-not-validated-and-command-hints-print-them-raw.md)
found persona ids open the same way as journey slugs, with a stranger at the
first step. `seed` takes a persona's key from its file, `ext-persona-export`
writes seed-compatible bundles to be shared, and `detect-persona` prints the id
an agent puts into `mirror load --persona`. The rule above would have captured
it. The Navigator had it fixed inside CR104 instead, for the reason CR018's
Expand defect was: it is the floor's own class, the security class that put
CR104 on the floor. Fixing the local journey case alone would ship the
cross-user persona case. The same characterization found `seed`'s three skip
hints naming `memory`, the Python program TS5 deleted. CR104 changes those lines
to quote their key, and fixes the name with them. The floor stays eleven
changes and thirteen identifiers.

**2026-09-28: the floor is complete.** CR104 closed on 2026-09-27, and
[CR105](refinement/rs001-ariad-runtime-trust/cr105-choosing-delivery-story-flow-leaves-the-story-confirmation-pending.md)
with [CR090](refinement/rs001-ariad-runtime-trust/cr090-debt-review-surface-mixes-portuguese-into-english.md)
on 2026-09-28. With the backups, every change the release gate names is done.
US3 is next, and remains separately authorized.

**Amended 2026-09-30: US3's first two commands reopen the floor by three
changes, worked before US3.** US3 was pulled and planned on 2026-09-30, the
floor's validation route by this decision's own reasoning. Its Pull and its
Plan each rendered a surface that was not true, and the Plan exposed a hole
under both:

- [CR112](refinement/rs001-ariad-runtime-trust/cr112-a-scaffold-cannot-be-told-from-authored-content-and-approve-plan-never-reads-the-plan.md):
  a scaffold Ariad wrote cannot be told from a file a person authored, `build
  show` reports only present or missing, and ordinary `approve-plan` never
  reads `plan.md`, so an untouched scaffold can be approved. US3's `index.md`
  held Expand's template sentence for eleven days. Silent damage; first in
  order.
- [CR111](refinement/rs001-ariad-runtime-trust/cr111-the-plan-checkpoint-renders-template-sentences-as-the-plan.md):
  the Plan checkpoint prints template sentences with the title pasted in as
  `scope` and `acceptance`, checked off, and cannot show a real plan; the
  transport rule then puts that card above the plan the Driver wrote. CR019's
  class, at the same gate.
- [CR113](refinement/rs001-ariad-runtime-trust/cr113-the-pull-card-claims-prepare-did-not-run-mislabels-the-level-and-skips-the-parent.md):
  the Pull card says Prepare was not executed while the same command runs it,
  names every level a Delivery Story, omits the parent from its tree, and the
  ribbon marks Expand done for an item that never expands.

The Navigator's words: fix those problems completely, and make the
implementation airtight before the release. Asked for more, the Driver
proposed every open RS001 Change Request, and the Navigator took all of them,
the same day:

- [CR114](refinement/rs001-ariad-runtime-trust/cr114-the-builder-resume-offers-prepare-on-a-completed-item.md):
  the resume offers Prepare on a completed item, on the first surface a
  session reads.
- [CR115](refinement/rs001-ariad-runtime-trust/cr115-the-cadence-profile-is-shown-on-no-read-only-surface.md):
  the cadence that removes the Navigator's Plan turn is shown on no read-only
  surface.
- [CR082](refinement/rs001-ariad-runtime-trust/cr082-lifecycle-surfaces-print-absolute-paths.md)
  with [CR009](refinement/rs001-ariad-runtime-trust/cr009-name-the-target-project-in-artifact-surfaces.md):
  Plan and Expand print absolute paths where the artifact card prints
  project-relative ones, and no card names the project it wrote into. Both
  were left out on 2026-09-25 for a cost, the parity goldens, that TS5
  removed.
- [CR103](refinement/rs001-ariad-runtime-trust/cr103-candidate-and-position-rows-print-a-package-s-entire-status-line.md):
  the resume's roadmap position is a package's whole status line, links and
  all.
- [CR107](refinement/rs001-ariad-runtime-trust/cr107-an-escaped-pipe-in-a-candidate-table-title-is-read-as-a-cell-border.md):
  an escaped pipe in a title is read as a cell border by Expand and by the
  scaffold it writes.

With these, RS001 has no open Change Request outside the floor. The floor is
now nineteen changes and twenty-two identifiers, eleven of them done. The
order: CR112, CR111, CR113, CR114 with CR115, CR082 with CR009, CR103, CR107
— what can advance a wrong state first, then what is wrong at the point where
the Navigator decides, then what is merely wrong. Each is worked through the
full Refinement route, one at a time. US3 stays pulled at its Plan checkpoint,
awaiting approval, and is worked after the floor.

**Amended 2026-10-01: characterizing CR114 with CR115 found two defects, and
the Navigator decided both.** The resume offered `prepare_active_item` at every
position with nothing pending, and `prepare-item` has no guard: run on a Done
story, it moves the story back before Plan, where `plan-item` accepts it again.
As with CR018's Expand defect, the Navigator had the guard fixed inside
[CR114](refinement/rs001-ariad-runtime-trust/cr114-the-builder-resume-offers-prepare-on-a-completed-item.md)
(decision D3): removing the offer and leaving the rewind would fix the card and
not the harm it pointed at. And Pull carries a Delivery Story's flow unit to
every item pulled after it, so after any Delivery Story run in Delivery Story
flow, no story Plan can be preauthorized, under `accelerated` or on the
Navigator's explicit delegation, and the remedy the refusal names is one the
runtime refuses for a story. That is captured as
[CR117](refinement/rs001-ariad-runtime-trust/cr117-a-delivery-story-s-flow-unit-outlives-it.md),
and joins the floor last, after CR107 (decision D5). The floor is now twenty
changes and twenty-three identifiers, fourteen of them done.

**Amended 2026-10-09: CR121 joins the release gate as a decision, not on the
floor.** Found while proving US3's route 3. On an install from nothing, the
first maintenance run imports the person's whole Pi history: every project,
every chat from before Mirror. That run may come from Pi, Claude Code, or
Gemini CLI, and later runs spend on extracting what it imported
([CR121](refinement/rs010-cv22-oracle-and-port-hygiene/cr121-a-new-home-s-first-maintenance-imports-the-whole-pi-history.md)).
It reaches every npm user who has used Pi, Mirror's recommended harness, and no
clone user, so it is a property of this release, not of Ariad. The Navigator
decided it must be decided before the CV22 release. The options:
- keep the import and document it;
- ask first;
- import only sessions newer than the home.

CR106's behavior option would close CR106 with it. What the decision requires
before the release is decided with it.

The floor is unchanged: CR121 is not an Ariad change, and the floor is a list.
The release now waits for:
- US3;
- the floor (done 2026-10-05);
- the Python-era updater's last hop on the production clone (US3 D12);
- this decision.

[CR120](refinement/rs010-cv22-oracle-and-port-hygiene/cr120-a-failed-pi-session-import-aborts-the-rest-of-session-maintenance.md)
(a failed import aborts the rest of maintenance) stays captured.

### A Builder journey's position is its cursor's active item, never a roadmap scan

**Date:** 2026-09-26 · **Context:** [CR002](refinement/rs001-ariad-runtime-trust/cr002-cursor-sync-roadmap-selection.md),
on the [Ariad trust floor](#the-cv22-release-is-gated-on-an-ariad-trust-floor-worked-before-us3).
Every Builder surface that answers "where are we" or "what next" read the whole
roadmap for whichever journey asked. The resume row took the first `index.md`
whose status contained "Active"; the recommendation ranked every candidate in the
project. A project holding several journeys' work told all of them the same
answer: `builder-mode-evolution` was told it stood at CV9.DS7 in July, and this
journey met the same row during CV22.DS6.TS4 and took it for a stale cursor.

**The decision: a journey's roadmap scope comes from its delivery cursor and
nowhere else. With an active item, the position is the Capability Value the item
belongs to by heading code, and the next pull is recommended only among that CV's
strict descendants. Without one, the surfaces say `no item pulled yet`, list the
project-wide candidates as such, recommend nothing, and give the literal
`pull-item` command.**

**Why the cursor, not a binding.** The active item is the only roadmap fact a
journey already owns: Pull sets it, and only `sync-cursor` clears it. A persisted
journey-to-roadmap binding would be a new piece of data to keep true; the cursor is
already kept true by the lifecycle. The cost is one explicit Pull per fresh journey,
which is what the July recovery did anyway.

**Why an honest refusal, not a better guess.** No status scan can be right for two
journeys at once, and a project-wide ranking recommends another journey's work the
moment one CV runs out. "No item pulled yet" is always true; a guess is sometimes
false, and it is false at the point where the Navigator decides.

**The rule that follows.** Identity is the heading code; folders never decide
membership. Membership is strict descent (`CVx.`), so a CV is never its own
candidate. A Builder surface that needs a position or a recommendation takes the
scope from `ts/src/builder/roadmapScope.ts` and its words from
`ts/src/builder/scopePhrases.ts`; it does not scan.

### Builder Mode's skill has one body in every runtime

**Date:** 2026-09-27 · **Context:** [CR102](refinement/rs010-cv22-oracle-and-port-hygiene/cr102-the-claude-code-mm-build-skill-lacks-the-builder-and-ariad-sections.md),
the last change on the [Ariad trust floor](#the-cv22-release-is-gated-on-an-ariad-trust-floor-worked-before-us3).
Claude Code's `mm-build` was 108 lines, against 1093 for Pi, Codex, and Gemini
CLI. It had no activation boundary, no journey binding, and no Ariad section.
Each Builder rule had to be written in two places, and six floor changes in
three days wrote it in one.

**The decision: `.pi/skills/mm-build/SKILL.md` is the only copy of the Builder
skill anyone edits. Both Claude Code copies, `.claude/skills/mm-build` and the
plugin's, are generated from it by `node ts/scripts/buildClaudePlugin.ts`. They
differ from it only in the frontmatter `name` (`mm:build`), and `npm test`
fails when they fall out of date.**

**Why this reverses CR071 for one skill.** [CR071](refinement/rs010-cv22-oracle-and-port-hygiene/cr071-collapse-the-triplicated-skill-command-references.md)
rejected generating the copies because the generator would have to model
per-runtime differences: Usage sections, example language, and lines that hold
for one runtime only. `mm-build` has no line of the third kind, and its Usage
section already documents all three invocations. That leaves one frontmatter
line to model. The plugin copy had been generated from `.claude/skills/` all
along, so the new step is one more derived file, not a new machine.

**What Claude Code users now read.** They read the Pi Usage section, which names
the Pi, Gemini CLI, and Codex invocations beside `/mm:build`. They also read the
Pi trigger examples, which pair Portuguese phrases with English ones. Pi,
Codex, and Gemini CLI users already read both. For this skill, that ends the
English-only convention for Claude copies set in the
[worklog of 2026-06-21](../process/worklog.md). The cost is context: a Builder
activation on Claude Code loads about 12k tokens of skill instead of about
0.9k, as the other runtimes already did.

**The rule that follows.** A skill joins the list in
`ts/src/guards/piSourcedSkills.ts` only when its Pi body holds in every
runtime, and joining is recorded here. `mm-soul` and `mm-mirror` do not
qualify: each carries lines that hold for one runtime only. The other skills
keep two bodies under CR071's guards. Their drift is captured as
[CR108](refinement/rs010-cv22-oracle-and-port-hygiene/cr108-the-claude-code-copies-of-other-skills-drift-from-pi-in-behavior.md),
outside the floor.

### A journey slug and a persona id are kebab-case, checked where they are created

**Date:** 2026-09-27 · **Context:** [CR104](refinement/rs004-identity-resolution-fidelity/cr104-journey-slugs-are-not-validated-and-command-hints-print-them-raw.md),
on the [Ariad trust floor](#the-cv22-release-is-gated-on-an-ariad-trust-floor-worked-before-us3).
Nothing constrained a journey slug or a persona id. `identity set`,
`identity edit`, and `seed` accepted `x;touch PWNED`, and four Builder hints
printed the slug raw inside commands an agent runs. Pasted as printed, they ran
`touch`. Persona ids could arrive from a stranger, in a persona bundle made to be
seeded. Python's `create_journey` had enforced a slug grammar, but only the web
console called it, and the grammar left with the console.

**The decision: a new journey slug or persona id is kebab-case, meaning
lowercase letters and digits in runs joined by single hyphens, up to 80
characters, exactly what `kebabSlug` leaves unchanged. It is refused where every
creation passes, in `upsertIdentity`'s INSERT branch. A key that predates the
rule keeps working, is never rewritten, and is reported by `runtime diagnose`.
Separately, every command Mirror prints for its reader to run quotes each value
it carries through `shellWord`.**

**Why at the store, not at each command.** `upsertIdentity` holds the only
INSERT into `identity`. A guard there covers `identity set`, `identity edit`,
`seed`, the exported `createJourney`, and the next writer nobody has written
yet. `identity set` and `identity edit` ask the same function first, so a
refusal costs no pre-write snapshot and discards nothing typed into an editor.
Wherever else the store's refusal surfaces, the front door answers it as one
line (`ts/src/frontDoor/namedRefusal.ts`).

**Why report, not rename.** A slug is a natural key copied, with no foreign key,
into fourteen columns across thirteen tables, two of them extension-owned.
Renaming one is the largest write this change could have made, for keys that no
known install holds: the production and dev homes held none. And a key stored
differently from how it was typed would miss the next command that uses it, so
the refusal names a key that would work rather than normalizing silently.

**Why quote as well.** The grammar keeps new keys plain, and quoting protects the
keys that predate it. Neither covers an agent that composes a command of its own
from a key it read. That is the risk `runtime diagnose` names, and the reason the
grammar applies to the layers whose keys agents type.

**The rule that follows.** A command Mirror prints for its reader to run names
the program through `PROGRAM` and passes every value through `shellWord`. The
exception is a value listed in the guard (`ts/test/util/shellWord.test.ts`),
with the reason it cannot carry shell syntax. A new identity layer whose keys
agents put into commands joins `ts/src/identity/identityKey.ts`, and joining is
recorded here. A key that is printed goes through `pyRepr`, which escapes what
Python's `repr` escapes.

### A flow unit is chosen at a Delivery Story's flow decision, and choosing records the question it asks

**Date:** 2026-09-28 · **Context:** [CR105](refinement/rs001-ariad-runtime-trust/cr105-choosing-delivery-story-flow-leaves-the-story-confirmation-pending.md),
the last change on the [Ariad trust floor](#the-cv22-release-is-gated-on-an-ariad-trust-floor-worked-before-us3).
After Expand, choosing Delivery Story flow printed the scope question and left
Expand's story-by-story stop on the cursor, so every surface that reads the
cursor reported a question that flow never asks. CR001 had made that state
routine, because the Builder skill ends the agent's turn at the scope question.
Switching back to story by story after a Delivery Story Plan asked about a next
story. The Plan's approval then started implementation under the wrong flow, and
the Delivery Story could not close.

**The decision: a flow unit is chosen only at a Delivery Story's flow decision,
after Prepare or Expand and before its Plan. Choosing records the question its
surface asks: `navigator_scope_confirmation` for Delivery Story flow, and
`navigator_story_confirmation` for story by story, which Expand records first.
Anywhere else, choosing refuses and changes nothing. The recorded stop is not
enforced: `plan-delivery-story` replaces it, and plans without it, as CR001
decided.**

**Why record rather than clear.** Cleared, the resume would say nothing is
pending while the Navigator owes an answer, and a new session could not know the
scope question is open. Recorded, the resume names it, and its next action,
answering the pending confirmation, is what the flow waits for. Listing the Plan
as a next action instead would invite planning before the answer, the shape
CR001 closed.

**Why refuse rather than switch.** A flow unit changed after the Plan describes
work planned under the other one. No choice at that point is honest without
planning again, and planning again is the Navigator's decision, not the
runtime's. When a Navigator first needs it, that route is designed then.

**The rule that follows.** A Builder surface that asks the Navigator a question
records it as the cursor's pending confirmation, so a resume can say it is open,
and no stop stays on the cursor that no surface is asking. `FLOW_STOPS` in
`ts/src/builder/flowUnit.ts` names the flow stops, and Expand takes its own
from it.

### A scaffold is not a plan: approval reads the plan, and Done reads the story's record

**Date:** 2026-09-30 · **Context:** [CR112](refinement/rs001-ariad-runtime-trust/cr112-a-scaffold-cannot-be-told-from-authored-content-and-approve-plan-never-reads-the-plan.md),
first of the changes US3's Pull and Plan put back on the
[Ariad trust floor](#the-cv22-release-is-gated-on-an-ariad-trust-floor-worked-before-us3).
Plan and Expand write story files as scaffolds, template sentences with the title
pasted in, and CR079 protects them like authored files. Nothing read them back:
`build show` said present or missing, ordinary approval never opened `plan.md`, and
the preauthorized route's structural check could not see the scaffold's own sentences.
An untouched scaffold was approvable on both routes, and a story could close with its
record still saying "I want to <title>". CV22.DS10.US3's own index did, for eleven
days.

**The decision: every sentence a story scaffold carries has one home, as a template
with a `{title}` slot and a kind, placeholder or default. The writers fill it; one
reader matches files against it and says missing, scaffold, incomplete, partly
authored, or authored. Every surface that names a Plan-stage file says which. Both
approval routes refuse a plan whose required sections are missing, empty, pending, or
still the scaffold's, and story Done, by any route, refuses an index that still is.**

**Why structure, and never prose.** One real line under a heading is authored. The
runtime cannot judge a plan's quality and must not pretend to. What it can know
exactly is whether a file is still the text it wrote itself. The skill states the
bar, a plan the Navigator can approve from, and names the structural check as the
floor it is.

**Why no marker in the file.** The runtime knows its own bytes. A marker would be one
more thing a Driver forgets to remove, and a file without one would be trusted.

**Why a kind per section.** "Deliver X as an observable slice" stands in for content
the Driver must write; "Do not use git add ." is a rule a Driver may keep verbatim. A
check that treated them alike would refuse honest plans or pass empty ones.

**Why one list and required arguments.** The two approval routes read one list,
`PLAN_APPROVAL_SECTIONS`, so they cannot hold a plan to different rules. The handoff
review found the rule's weak point anyway: it lived in optional arguments, and
`continue-lifecycle` reached Done without the index path, closing a scaffold under
`accelerated` cadence. The paths are required now, so every caller must decide,
including the next one.

**The rule that follows.** A scaffold sentence lives only in
`ts/src/builder/artifacts/scaffoldSections.ts`, and a new scaffold section declares its
kind there. A lifecycle rule that reads a project file takes that file's path as a
required argument, `null` only where there is no project to read.

### The Plan checkpoint holds no plan: it names the story files

**Date:** 2026-09-30 · **Context:** [CR111](refinement/rs001-ariad-runtime-trust/cr111-the-plan-checkpoint-renders-template-sentences-as-the-plan.md),
the second change US3's Pull and Plan put back on the
[Ariad trust floor](#the-cv22-release-is-gated-on-an-ariad-trust-floor-worked-before-us3).
The Plan checkpoint filled its `plan`, `scope`, `non-goals`, `acceptance`, and
`validation` blocks from the scaffold's sentences and checked them off. It did so over a
plan a person had written, too, while the artifacts card printed below it said
`existing plan — authored`: 13 of the 18 recorded Plan cards were that case. The
Builder skill's transport rule put the card first in every Plan turn.

**The decision: the Plan checkpoint prints what the runtime knows and no section of the
plan. In place of the plan it names the story files, each with its state and the
sections still to author, in the rows `build show` prints, from one function. Its next
action says where the plan is read. `build show`, the Plan checkpoint, and both approval
routes give one answer to what a `plan.md` still needs. Plan writes one scaffold
vocabulary, titled by the roadmap's title for the item, else the title Pull recorded,
else the item's code.**

**Why no digest.** A digest of the authored plan, its first lines or its line counts,
is a lossy copy of the plan on the one surface that must not look like one. The runtime
reads structure and the Navigator reads plans (CR112). The approval surface is `build
show` reading `authored`, returned verbatim, and the Driver presenting the file,
section by section.

**Why the non-goals left too.** The sibling list is the scaffold's Non-Goals text, and
after authoring the file may say otherwise. The rule that holds whatever the plan says,
that changes stay scoped to the active story, is in the implementation contract, which
stays on the card.

**Why one answer.** Approval required the Non-Goals and the Implementation Contract, and
`build show` did not look at them, so a plan read `authored` over an approval that
refused. A card built on `build show` would have repeated it. The list is now the
approval rule's, and every surface reads it. The word still comes from the placeholder
sections alone, so an untouched scaffold, whose defaults are filled, still reads
`scaffold`.

**Why one vocabulary.** The second set of sentences was written only when a caller
passed no sections, and no product path did. The corpus graded a scaffold no user
received.

**The rule that follows.** A Builder surface prints no sentence that stands in for
content a person must write. A surface that names a Plan-stage file prints the rows of
`ts/src/builder/artifacts/storyFiles.ts`, and anything that says what a `plan.md` still
needs asks `planSectionsToAuthor`. An argument a command cannot record is named on its
surface, never dropped silently.

### The Pull card says what happened, and a stage a level never reaches is drawn as not applicable

**Date:** 2026-09-30 · **Context:** [CR113](refinement/rs001-ariad-runtime-trust/cr113-the-pull-card-claims-prepare-did-not-run-mislabels-the-level-and-skips-the-parent.md),
the third change US3's Pull and Plan put back on the
[Ariad trust floor](#the-cv22-release-is-gated-on-an-ariad-trust-floor-worked-before-us3).
The Pull card, which the product prints only after a story is pulled, was headed
DELIVERY STORY ACTIVATED under a marker naming a Delivery Story. It said Prepare had
not run while the same command ran it, drew a story straight under its CV, and called
any pulled code a roadmap candidate. Every Delivery ribbon drew a story's Expand as done
once it passed Prepare, and as still to come before.

**The decision: the Pull card names the level it pulled, under `ITEM_ACTIVATED`, a
marker that names no level. It claims nothing about Prepare, whose own card follows. Its
placement is the item's lineage, CV, then Delivery Story, then story, titled by the
roadmap and drawn by the renderer the Ready card shares. Its source row says whether
the roadmap names the item. A stage an item's level never reaches is drawn `–`, not
applicable: a User or Technical Story's Expand, on every Delivery ribbon.**

**Why "named by the roadmap" is status-blind.** The pull-candidates reader keeps only
the statuses that can be pulled. A story marked Done, or a candidate-table row with no
package yet, is still named by the roadmap. So the item is named when a package heading
claims it, when its Delivery Story's candidate table lists it, or when it is a pull
candidate.

**Why a required argument, and a walk as well.** The compiler named every call to the
ribbon. It could not name the two handoffs whose ribbon was a fixed string. One walk
through a story's whole lifecycle, through the front door, collects every ribbon it
prints, and it found them.

**Why a dash, not an omission.** One ribbon shape serves every level. The Navigator
judged the dash in their own terminal.

**The rule that follows.** A surface that draws a story's Delivery ribbon draws it
through `renderLifecycleRibbon`, with the item's level; the Delivery Story flow's own
ribbons are that flow's matter. Which levels never expand is `isImplementableByDefault`'s
answer, and nowhere else. A surface that says where a pulled item sits asks
`pullPlacement` and draws with `placementRows`.

### Every Builder surface takes its next steps from one table of cursor positions, and prints the cadence they run at

**Date:** 2026-10-01 · **Context:** [CR114](refinement/rs001-ariad-runtime-trust/cr114-the-builder-resume-offers-prepare-on-a-completed-item.md)
with [CR115](refinement/rs001-ariad-runtime-trust/cr115-the-cadence-profile-is-shown-on-no-read-only-surface.md),
the fourth change US3's Pull and Plan put back on the
[Ariad trust floor](#the-cv22-release-is-gated-on-an-ariad-trust-floor-worked-before-us3).
The Builder resume chose its next actions from whether a confirmation was pending and
whether an item was active, and never from the cursor's last event. So it offered
`prepare_active_item` at every position with nothing pending: right after a Pull, which
had already prepared, and after Done alike. `prepare-item` then ran from anywhere, and a
Done story it prepared went back before Plan. `build show` printed no list, and with no
cursor it gave a Pull command that refused. No surface that opens a session printed the
cadence, which decides whether the next Plan stops for the Navigator.

**The decision: one ordered table of cursor positions, in `cursorPosition.ts`, names for
each event the runtime writes the ribbon stage a story draws and the steps the runtime
accepts next. The Builder resume and `build show` choose their next actions through one
selector, `allowedNextActions`, and nothing else chooses them. Each step offered is one
the runtime accepts where it is offered; a position the table does not know, or a level
Plan refuses, is offered no lifecycle step. Prepare is a lifecycle step, complete once
the cursor reaches Plan. The resume, `build show`, and the Builder orientation print the
journey's cadence, from `cadence.ts`.**

**Why the steps are named, not printed as commands.** The resume already spoke in
`<verb>_active_item` identifiers, a command wraps to two or three card rows, and in
Delivery Story flow the same step runs a different command. The skill says what each
identifier routes to, and a test fails when the table can produce one the skill does not
name (D1).

**Why no guess for an unknown position.** A guessed step is the defect itself: the old
fallback, Prepare, rewound whatever state the cursor held. CR067 drew no ribbon stage for
an event it did not know, and the list follows the same rule (D2).

**Why the guard lives in this change.** Removing the offer would have left the rewind
one keystroke away. Prepare joined CR067's steps rather than carrying a refusal of its
own, so CR067's table-driven test grades it at every ordered event (D3).

**Why the cadence is printed as a name.** The profile's name is the method's own
vocabulary, defined once by `inspect-method ariad` and explained to the agent by the
skill; a gloss on three cards would restate the method and drift from it.

**The rule that follows.** A Builder surface that names what comes next asks
`allowedNextActions`; one that places the cursor on the ribbon asks `lifecycleStageOf`;
and a step it offers is one the runtime accepts at that position, which the front-door
walk in `nextActionsWalk.test.ts` proves by running it. A surface that orients the
Navigator prints the cadence from `cadence.ts`, whose `effectiveCadenceProfile` is the
one default for a cursor that stores none. Offering a step is not running it: the
Builder Activation Boundary still holds after a load.

### A Builder surface names every path relative to the journey's project, and every report of a write names the project

**Date:** 2026-10-01 · **Context:** [CR082](refinement/rs001-ariad-runtime-trust/cr082-lifecycle-surfaces-print-absolute-paths.md)
with [CR009](refinement/rs001-ariad-runtime-trust/cr009-name-the-target-project-in-artifact-surfaces.md),
the fifth change on the reopened
[Ariad trust floor](#the-cv22-release-is-gated-on-an-ariad-trust-floor-worked-before-us3).
Six surfaces printed paths as the runtime resolved them, absolute: the Plan
checkpoint's package row and its four `*_path=` lines, the four story closure
checkpoints' records, and Expand's refusals. Surfaces are transported verbatim into
replies, handoffs, and committed documents, so the owner's home directory travelled with
them, and a card cut each path where the root's length decided, so a recorded card read
differently on every machine and the corpus could only collapse those rows. The
artifacts card, meanwhile, printed paths relative to a project it never named, which is
how CR009's Navigator searched the wrong repository.

**The decision: every path a Builder card prints goes through `displayPath`, in
`projectPaths.ts`, relative to the journey's project, and every message that names a
package is built with it where it is raised. Plan's four `*_path=` lines are the agent's:
absolute, and printed after the surface's end marker. Every report of a write names the
project's folder and the journey on one row, `project: <folder> · journey: <slug>`.**

**Why the agent's lines stay absolute, and leave the surface (D1).** An agent often works
from a directory that is not the project, and a relative path joined to it names a file
in another repository, one this repository's own `docs/project/roadmap/` would make look
right. But inside the block the transport rule copied the root into every reply. Below
the end marker the agent still reads them, as it reads `build load`'s `project_path=`.

**Why the folder and the journey (D2).** A wrong journey, and a journey whose project path
names the wrong folder, both show as a wrong name, and the row is the same on every
machine. The absolute root would put back what this decision removes; the journey alone
passes a wrong project path. Two checkouts of one repository share a folder name, and
there the slug tells them apart, and `build load` prints the root.

**Why one row per report of a write (D3).** The question a reader asks is where the files
went, once per card. A story's closure reports its record on its own card and a Delivery
Story's on the artifacts card; both carry the row, and the two shapes are
[CR118](refinement/rs001-ariad-runtime-trust/cr118-a-story-closure-and-a-delivery-story-closure-report-their-record-in-two-shapes.md)'s
question (D6).

**Why where the message is raised (D4).** Every reader of those messages is human, a card
or an `Error:` line, and a renderer that searched prose for paths would leave the
`Error:` line absolute.

**The rule that follows.** A card that prints a path asks `displayPath`; a message that
names a package is built with it; a report of a write prints `targetLine`; and a line for
the agent goes below the surface, not inside it. `pathsWalk.test.ts` runs every command
that prints a path or reports a write under a known root and fails on that root inside
any marked surface.

### A roadmap status enters Ariad as its first clause

**Date:** 2026-10-04 · **Context:** [CR103](refinement/rs001-ariad-runtime-trust/cr103-candidate-and-position-rows-print-a-package-s-entire-status-line.md),
the sixth change on the reopened
[Ariad trust floor](#the-cv22-release-is-gated-on-an-ariad-trust-floor-worked-before-us3).
Several packages on this roadmap write their `**Status:**` line as a running
changelog, up to 5,417 characters, and every Builder reader read the line whole.
Three formatters printed it: the candidate rows of `PROJECT_POSITION` and
`PULL_CANDIDATES` (205 and 209 card lines on this roadmap), the resume's roadmap
position (23 lines on every load, Markdown raw), and `statusMarker`'s fallback, which
printed a Blocked CV's whole status on the snapshot's focus row and pushed the title
and the border off the card. The classifiers behind the rows searched the same line
for a word, so a Blocked story whose prose said Planned was recommended over a
Candidate, and a Done story whose prose said Active was listed.

**The decision: a status line enters Ariad as the status its author declared, its
first clause: links reduced to their labels, `**`, `__`, and backticks removed, cut
before the first separator (` — `, ` – `, ` - `, `; `, `, `, `. `, ` (`, ` · `, `: `),
trailing punctuation dropped, bounded to 24 code points by the card's clip. The
clause is applied where a status leaves a reader, so every candidate, snapshot item,
authored package, and candidate-table child carries it by construction, and the
classifiers and the formatters read what the rows print. The rest of the line stays
in the package, whose path the row names.**

**Why in what the runtime reads, not in how lines are written (D1).** Ariad renders
roadmaps it did not author and cannot depend on another project's authoring
discipline; rewriting this repository's 54 long lines would fix one roadmap and churn
its history. The corpus settled the rule: the 366 lines reduce to 18 clauses, each the
status its author meant, and all but one lead with the status word.

**Why the author's clause, not a marker (D2).** A normalized marker needs a vocabulary
every project's wording must fit, and Blocked, Future, Superseded, Retired, Deferred,
and Cancelled were already outside the five markers. The two surfaces that print a
marker keep it; its fallback prints the clause, so a Blocked CV reads `○ 🔴 blocked`
and keeps its title.

**Why one reading (D3).** A row that printed the clause over classifiers that read
the line would recommend what it shows as Blocked and list what it shows as Done: the
fix would make the contradiction and hide its cause. Reading the clause changed no
candidate and no recommendation on this roadmap. The cost, accepted: a status that
does not lead with its status word stops being a candidate; none exists here, and
Ariad's own scaffolds put the word first.

**What stays outside (D4).** The Delivery Story Done preflight reads its own line and
passes it only when its last word is `done`, refusing 47 of this roadmap's 320 Done
statuses and passing `Not done`. It is a gate, not a row; captured as
[CR119](refinement/rs001-ariad-runtime-trust/cr119-the-delivery-story-done-preflight-reads-a-status-line-s-last-word.md),
outside the floor, with the instruction to read the clause when it is fixed.

**The rule that follows.** A reader that carries a roadmap status into a surface or a
classification yields `statusClause`, never the line; `matchStatus` returns the line
for the one gate that wants it, until CR119. A new reader joins the every-reader test
in `statusClause.test.ts`, and `statusWalk.test.ts` runs every command that prints a
status on a roadmap whose every line carries a sentinel after its separator, and
fails on the sentinel inside any marked surface. The skill says a row's status is the
clause, and where the rest of the line is.

### A table cell is read as GFM reads it, and what Ariad writes into one reads back as written

**Date:** 2026-10-05 · **Context:** [CR107](refinement/rs001-ariad-runtime-trust/cr107-an-escaped-pipe-in-a-candidate-table-title-is-read-as-a-cell-border.md),
the seventh change on the reopened
[Ariad trust floor](#the-cv22-release-is-gated-on-an-ariad-trust-floor-worked-before-us3).
Three readers split a roadmap table row on every pipe: the index's CV and DS tables, a
Delivery Story's candidate table, and the Done preflight's status tables. None read
`\|`, GFM's one way to put a pipe in a cell, so a cell with one split in two and every
column after it shifted. Expand recommended ``Read `a \`` and wrote the fragment into a
heading and a folder; the index read a CV's status from its title's second half and
marked it `○ card`; the preflight read a Done row's status from the cell the escape
pushed into it and refused the Delivery Story's Done. The one writer, the scaffold
Expand leaves for a Delivery Story with no package, escaped nothing, so a piped title it
wrote read back cut. This roadmap had one such row, `CV20.DS13.TS1`'s, Done since July
and read as pending.

**The decision: a table row is read by one reader, `tableRowCells`, as GFM reads it.
`\|` is a pipe inside the cell, a code span included, `\\` is a backslash, and an
unescaped pipe closes a cell; every other character is itself. Ariad writes a title
into a cell through `tableCell`, every backslash doubled and every pipe escaped, so the
row reads back exactly as written. The title goes unescaped into the heading, the
cards, and the folder's slug.**

**Why GFM's rule and not Ariad's own.** The tables are Markdown a person reads rendered,
and GFM is what renders them; a cell that renders with a pipe must read with one.
Nothing short of the escape lets an author name a pipeline or a union type in a story.

**Why one reader.** Three readers had one rule written three times, and the one that
mattered for closing a Delivery Story was the one nobody had run. The reader is the
inverse of the writer for the two characters it interprets, which the round trip of
``a \| b`` as a title proves; the plan had the backslash rule only before a pipe, and
that round trip is what overturned it.

**Why the fragment packages stay.** A child already written with a fragment heading is
authored content, found by its code (CR018) and never rewritten (CR079). None exists
here.

**The rule that follows.** A reader that splits a roadmap table row calls
`tableRowCells`; a writer that puts text into a cell calls `tableCell`; and a pipe
inside a cell is written `\|`, which the Builder skill's authoring contract now says.
A new table reader or writer joins `escapedPipe.test.ts`.

### A flow unit belongs to the Delivery Story it was chosen for

**Date:** 2026-10-05 · **Context:** [CR117](refinement/rs001-ariad-runtime-trust/cr117-a-delivery-story-s-flow-unit-outlives-it.md),
the last change on the reopened
[Ariad trust floor](#the-cv22-release-is-gated-on-an-ariad-trust-floor-worked-before-us3).
A flow unit is chosen at a Delivery Story's flow decision and nowhere else (CR105), but
Pull carried `navigator_flow_unit` with the cadence to whatever item came next. After a
Delivery Story ran in Delivery Story flow, every story pulled after it held
`delivery_story`: `set-flow-unit` would not let a story change it, `plan-item` under
`accelerated` and under the Navigator's explicit delegation refused with a remedy the
runtime refused, and pulling the story again kept it. The `finances` journey's cursor
held the case on a closed Technical Story.

**The decision: Pull keeps a flow unit only when the pulled code equals the cursor's
active item and the level is `delivery_story`; any other Pull writes `null`, the
default, `story_by_story`. The refusal a cursor written before this rule still meets
names where the unit came from and the Pull that clears it.**

**Why the same Delivery Story only.** The unit says the Delivery Story is the lifecycle
unit. A story cursor is not one, and a Delivery Story pulled after other items is back
at the flow decision where the unit is chosen; carrying the old one past that decision
is the same carry one item later. The one Pull where keeping is right is the Delivery
Story re-pulled mid-flow as the item the cursor already holds, where its children and
its aggregate status are kept too.

**Why a predicate of its own.** `itemChanged`, the predicate that keeps the children, is
false for a cursor with no item, and would let a stale unit through a Delivery Story's
first Pull. The flow unit asks a different question and reads it directly.

**Why no migration.** The one real cursor clears on its journey's next Pull, which is
of another item; a migration would touch a cursor for one field one write fixes.

**The rule that follows.** A cursor field that belongs to an item is decided by Pull,
not carried: `carriedForward` carries the cadence, which belongs to the journey, and
nothing else. A field that belongs to an item names the item it belongs to, and Pull
keeps it only for that item. `flowUnitCarry.test.ts` grades Pull at every case and
walks both preauthorized Plan routes on the story after a Delivery Story.

### The contract's parity matrix is the single authority for runtime parity

**Date:** 2026-10-24 · **Context:** [CV21.DS11.TS1](roadmap/cv21-runtime-expansion-ii/cv21-ds11-contract-docs-refresh/cv21-ds11-ts1-the-parity-matrix-is-written-once-with-version-binary-and-date/index.md).
CV21's per-runtime Delivery Stories each measured their own runtime and left the
cross-runtime view to DS11. By then parity was claimed in five places that disagreed:
the [2026-10-13 decision](#cv21-converges-on-the-canonical-plugin-with-a-native-layer-for-antigravity-and-shared-hooks-that-know-their-runtime)
held the only matrix, a snapshot with Codex and Antigravity at "L4 reachable"; the
architecture counted four harnesses and had no Grok Build row; README and Getting
Started named five runtimes in prose; the contract had a reference implementation per
runtime and no matrix. Nothing failed while they drifted.

**The decision.** The runtime interface contract's
[Parity Matrix](../product/specs/runtime-interface/index.md#parity-matrix) is the single
authority for what each runtime gets from Mirror and at what level.

- Each row is a measurement: it carries the version, binary, and date it was taken on,
  and the record that holds it. A fact the record does not hold is written as not
  recorded, never filled from today's install.
- A cell changes only with a new measurement. A newer version of a runtime is not
  re-measured until a story does it, and Getting Started says so beside its table.
- A matrix in a decision record, the one below included, is a dated snapshot.
- README, Getting Started, and REFERENCE link the matrix instead of keeping levels of
  their own; the architecture repeats the levels.
  `ts/test/scripts/runtimeParityDocs.test.ts` fails when one of the five docs stops
  naming a runtime, when a matrix row loses its provenance, or when the architecture's
  levels leave the matrix's.

**CV21's parity as measured**, beside the 2026-10-13 bet:

| Runtime | 2026-10-13 (DS12) | Measured | Record |
|---------|-------------------|----------|--------|
| Claude Code | L4 on 2.1.296 | L4 on 2.1.296, 2026-10-13 | DS12.TS1, DS2 |
| Codex | L4 reachable on 0.162.1 | L4 on 0.163.0, 2026-10-17 | DS4.US4 |
| Antigravity | L4 reachable on agy 1.3.4 | L4 on agy 1.4.2, 2026-10-18 | DS7.US4 |
| Grok Build | L3 on 1.0.52 | L3 on 1.0.62, 2026-10-18 | DS10.US3 |

CV21 did not measure Pi; its row is sourced cell by cell, from CR159 and CR160 on Pi
1.4.0 and from CV22.DS10.US3.

**The line between L3 and L4**, which CV8's definitions left implicit and CV21
measured: at L4 the runtime itself puts Mirror's context before the model, through a
hook (Claude Code and Codex on a Mirror turn and once after Mirror Mode turns on,
Antigravity once per user turn); at L3 the model loads it through `/mm-mirror`. The
architecture claimed Pi at L4 with no record behind the claim. Pi's extension injects
nothing, which is Grok Build's model, so Pi is L3 by the same line, decided by the
Navigator on 2026-10-24. Nothing about Pi changed: the docs had said more than Pi does.
A Pi that injects the context itself, as its `before_agent_start` event allows, is
captured as
[CR165](refinement/rs010-cv22-oracle-and-port-hygiene/cr165-pi-puts-no-mirror-context-before-the-model.md),
outside DS11.

**What was rejected.** Re-measuring every runtime on today's binaries to write the
matrix: a re-baseline is a story of its own, as DS12 was, and a matrix filled from
today's install would claim measurements nobody took. A matrix in each doc: that is
how the five places drifted. CV8's L4 as written, which names no injection: it would
have made Grok Build L4 and reversed DS10's measured decision, and the level would no
longer tell a person whether Mirror's context arrives without the model asking for it.

### One doorman puts Mirror's context before the model on every runtime

**Date:** 2026-10-24 · **Context:** [CR165](refinement/rs010-cv22-oracle-and-port-hygiene/cr165-pi-puts-no-mirror-context-before-the-model.md),
measured on Pi 1.4.0 the same day, promoted to
[CV9.DS8](roadmap/cv9-mirror-1-0/cv9-ds8-one-doorman-mirror-s-context-before-the-model-on-every-runtime/index.md).

CV21.DS11's parity matrix drew the L3/L4 line: at L4 the runtime hands Mirror's
context to the model through a hook; at L3 the model loads it through the `/mm-mirror`
skill. Pi, the recommended harness, is L3. Measured on Pi: the folder is loaded once,
on the turn that invokes the skill or on an unprompted personal question the model
recognizes, and every follow-up is answered from it — no reload, no persona re-routing
when the topic changes domain, no signature after the first reply. There are three
doormen today with three policies (the Claude-family hook: the explicit form, then once;
Antigravity: every turn, with no prompt to route on; Pi: none), and wherever a doorman
exists the skill's hard constraint makes an explicit turn load twice.

**The decision.** One doorman: one decision module in the core, called by the
Claude-family hooks, Antigravity's hook, and the Pi extension, with one policy — the
full folder on the explicit form, loaded once; on each ordinary turn while Mirror Mode
is on, the persona the question newly calls for and the memories relevant to that
question; nothing when Mirror Mode is off — and a skill that trusts delivered context.
Three choices inside it, the Navigator's:

1. **Memories are refreshed on every ordinary turn in Mirror Mode.** One embedding call
   per turn, a fraction of a cent, counted in the ledger. The alternative, refreshing
   only when the persona changes, was declined: the best possible answer is the aim,
   and the cost is small and visible.
2. **The signature is `◇ persona-name`**, the rule `AGENTS.md` states and every runtime
   reads. The skill's `✦ Persona:` and the core's banner follow it. The skill's
   objection, that `◇` is the mirror's own symbol on the status line, is noted and
   outweighed by one rule in the one file every runtime reads.
3. **The work is a Delivery Story under CV9**, Mirror Mind 1.0, not a Change Request:
   it touches the core, three hooks, the Pi extension, the skill's copies, `AGENTS.md`,
   the contract, and the matrix, and needs live measurement on four runtimes.

**What was rejected.** Copying today's hook to Pi as it stands: Pi would read L4 for
one fresh folder on one turn, at the price of the double load on every explicit turn.
Accepting L3 on Pi: Mirror Mode works there through the skill, but the recommended
harness would hold a lower level than the plugin runtimes with no plan to close it.

**What follows.** Grok Build stays L3 and inert, since it discards hook context. The one
open mechanism — how a session learns a load the model ran by itself — is measured
first (CV9.DS8.TS1), on CR100's lead that Claude Code hands commands
`CLAUDE_CODE_SESSION_ID`.

**What it costs, measured** (added 2026-10-25 by CV9.DS8.TS7, from the stories'
records). A turn in Mirror Mode writes one `embedding` row in `llm_calls`, shared by
the memory and attachment searches, and no reinforcement. The explicit turn costs what
`mirror load --query` costs: the reception call when enabled and, when there are
attachments to score, the query's embedding; in US4's and US5's runs it wrote one
`reception` row and no `embedding` row. A turn outside Mirror Mode writes nothing.
The stories measured time and size, not price:

- the `mirror mirror doorman` command on a copy of the home, in
  [US5's run](roadmap/cv9-mirror-1-0/cv9-ds8-one-doorman-mirror-s-context-before-the-model-on-every-runtime/cv9-ds8-us5-pi-through-the-one-doorman-at-l4/test-guide.md)
  (2026-10-25): a delta about 1.0 s; 142–154 bytes when no memory passes the
  threshold (the delivered line alone) and up to 8.5 KB when some do; the full
  folder, 33 KB, in 1.33 s; a turn outside Mirror Mode 0.21 s;
- the same command in
  [US4's run](roadmap/cv9-mirror-1-0/cv9-ds8-one-doorman-mirror-s-context-before-the-model-on-every-runtime/cv9-ds8-us4-claude-code-and-codex-through-the-one-doorman/test-guide.md)
  (2026-10-24), before the threshold: a delta 0.97–1.08 s; the full folder in 1.09 s;
- agy 1.4.7's hook with real providers, in
  [TS6's walk](roadmap/cv9-mirror-1-0/cv9-ds8-one-doorman-mirror-s-context-before-the-model-on-every-runtime/cv9-ds8-ts6-antigravity-through-the-one-doorman/test-guide.md)
  (2026-10-25): quiet 0.23 s, full 0.90 s, a delta 0.96–1.02 s, against agy's 15 s
  budget.

No story measured a turn's price in dollars, so decision 1's "a fraction of a cent"
remains the estimate it was made on. In US4's walk Claude Code paid two embeddings per
turn because a checkout's hooks and the installed plugin's both ran; that is a debt US4
carried, not the doorman's cost.

### Antigravity's doorman reads the prompt from the payload and delivers persistent steps

**Date:** 2026-10-25 · **Context:** [CV9.DS8.TS6](roadmap/cv9-mirror-1-0/cv9-ds8-one-doorman-mirror-s-context-before-the-model-on-every-runtime/cv9-ds8-ts6-antigravity-through-the-one-doorman/index.md),
its [probe](roadmap/cv9-mirror-1-0/cv9-ds8-one-doorman-mirror-s-context-before-the-model-on-every-runtime/cv9-ds8-ts6-antigravity-through-the-one-doorman/evidence/probe-20261025.md)
and [walk](roadmap/cv9-mirror-1-0/cv9-ds8-one-doorman-mirror-s-context-before-the-model-on-every-runtime/cv9-ds8-ts6-antigravity-through-the-one-doorman/evidence/walk-20261025.md) on agy 1.4.7.

On agy 1.4.2 no hook payload carried the user's text (DS12.TS3 L7), so Antigravity's
`PreInvocation` re-injected the whole folder every turn, routed from nothing, as an
`ephemeralMessage` — CV21.DS7.TS2's data-minimizing choice. The one doorman needs the
turn's prompt, and its deltas need the folder to stay before the model.

**The decision.** Three parts, the last the Navigator's:

1. **The prompt comes from the payload.** agy 1.4.7 carries it in every hook payload as
   `lastUserInput`, verbatim; the hook reads no transcript.
2. **The block rides in a persistent `systemMessage` step.** Ephemeral never kept
   identity off disk: agy writes an ephemeral step into the stored transcript all the
   same (measured on 1.4.2 and again on 1.4.7). It only kept the folder out of later
   turns, which is what every delta needs it to be in. An ephemeral step with the whole
   folder every turn was declined: a reception call and the full identity on the wire per
   turn, for a signature.
3. **A payload without the prompt keeps the old injection**, unchanged (agy before
   1.4.7), rather than going quiet or reading a transcript whose timing was measured only
   on 1.4.7. Removable when the matrix's floor for agy reaches 1.4.7.

**What follows.** `SessionStart` stamps the conversation's own mode Mirror Mode, since the
doorman reads the mode and the old hook did not. The model's own `mirror` commands on agy
still name no session ([CR169](refinement/rs010-cv22-oracle-and-port-hygiene/cr169-on-agy-the-model-s-own-mirror-commands-cannot-name-the-session.md)),
and agy's compaction has no hook to re-deliver the folder
([CR173](refinement/rs010-cv22-oracle-and-port-hygiene/cr173-agy-compaction-has-no-hook-to-re-deliver-the-folder.md)).

### Extraction calls carry an opt-in reasoning effort, and a value that is not one is ignored

**Date:** 2026-10-26 · **Context:** [CV9.DS9.TS1](roadmap/cv9-mirror-1-0/cv9-ds9-the-extraction-model-chosen-by-measurement/cv9-ds9-ts1-reasoning-setting/index.md),
measured in its [evidence](roadmap/cv9-mirror-1-0/cv9-ds9-the-extraction-model-chosen-by-measurement/cv9-ds9-ts1-reasoning-setting/evidence/2026-10-26-reasoning-off/README.md).

The transport sent `model`, `messages`, `temperature`, and `max_tokens`, and nothing
about reasoning. Gemini 2.5 Flash Lite does not reason unless asked; GPT-6 Luna and
Claude Haiku 5.5, the candidates CV9.DS9 measures, reason by default. Their reasoning
spent the title call's 40-token budget, so 13 of 56 title calls came back cut off, mostly
empty, and the blocking title-injection probe passed without an answer.

**The decision.** Four parts:

1. **`MEMORY_EXTRACTION_REASONING` names an OpenRouter reasoning effort** (`none`,
   `minimal`, `low`, `medium`, `high`, `xhigh`, `max`). It is sent as `reasoning.effort` on
   every call that runs on the extraction pin. `none` turns reasoning off: with it, neither
   candidate's calls were cut off in 1,428, and both passed every blocking probe.
2. **Unset sends the request unchanged.** The default pin's behavior and every frozen
   golden stay as they were; the setting is opt-in until a pin needs it.
3. **`consult` never carries it.** It picks its own model on every call. A per-role table
   the compiler checks makes every future role declare whether it does.
4. **A value that is not an effort is ignored, not fatal.** The other resolvers beside the
   pins fail loudly. This one cannot: it is read inside the session-end hooks, where a
   failed call is an extraction attempt and three attempts quarantine a conversation for
   good ([CR178](refinement/rs010-cv22-oracle-and-port-hygiene/cr178-a-configuration-error-counts-as-an-extraction-attempt-and-nothing-releases-a-quarantine.md)).
   So `off`, the most natural typo, sends nothing; `runtime status` shows
   `reasoning=invalid (off)` and `runtime diagnose` reports `extraction_reasoning_invalid`.

**What follows.** Eval records carry the setting at schema 4, and `--history` labels a
flip across a model or reasoning change. Which value, if any, ships with a new pin is
CV9.DS9.US3's decision. That decision rests on TS2's comparison on the Navigator's own
conversations, where both candidates run at `none`.

### The extraction pin moves to Claude Haiku 5.5 at reasoning `none`, and a pin's reasoning default is the model's

**Date:** 2026-10-28 · **Context:** [CV9.DS9.US3](roadmap/cv9-mirror-1-0/cv9-ds9-the-extraction-model-chosen-by-measurement/cv9-ds9-us3-the-extraction-pin-moves-or-stays-on-the-evidence/index.md),
the decision CV9.DS9 was opened to make, on the evidence its three stories produced:
the [baseline](roadmap/cv9-mirror-1-0/cv9-ds9-the-extraction-model-chosen-by-measurement/evidence/2026-10-26-baseline/README.md),
[TS1's re-measurement at reasoning off](roadmap/cv9-mirror-1-0/cv9-ds9-the-extraction-model-chosen-by-measurement/cv9-ds9-ts1-reasoning-setting/evidence/2026-10-26-reasoning-off/README.md),
[TS2's replay of the Navigator's own conversations](roadmap/cv9-mirror-1-0/cv9-ds9-the-extraction-model-chosen-by-measurement/cv9-ds9-ts2-the-candidates-judged-on-the-navigator-s-own-conversations/evidence/2026-10-26-replay/README.md),
and [US3's release gate](roadmap/cv9-mirror-1-0/cv9-ds9-the-extraction-model-chosen-by-measurement/cv9-ds9-us3-the-extraction-pin-moves-or-stays-on-the-evidence/evidence/2026-10-28-gate/README.md).

`DEFAULT_EXTRACTION_MODEL` had been `google/gemini-2.5-flash-lite`, a mid-2025 model,
behind every model call but `consult`: memories, tasks, titles, summaries, tags,
reception, journal classification, week plans, descriptors, shadow, and consolidation.
DS9 measured it against two newer models at about the same price, GPT-6 Luna and
Claude Haiku 5.5, and the Navigator decided at US3's Plan approval.

**The decision.** The pin is `anthropic/claude-haiku-5.5`, at reasoning `none`.

What decided it, in the order it weighed:

1. **The Navigator's own blind rankings** (TS2). The LLM judge did not stand (0.55
   agreement with the Navigator, under the 0.60 the plan required), so the
   Navigator's rankings on 26 surfaces of six of his own conversations are the main
   evidence: Haiku first 16 times, ahead of Flash Lite 17–9 and of Luna 20–6. The
   judge's arithmetic, by the rule fixed before any output was seen, lands on Haiku
   too.
2. **The suite at `none`** (TS1). Haiku fixes three of the four probes Flash Lite has
   failed in every recorded run, passes every blocking probe 14 of 14, and no call
   was cut off in 714. US3's gate run: 9 of 9 modules, reception 12 of 12 and
   title_tags 7 of 7 where Flash Lite's baseline that day failed one probe in each.
3. **Reliability.** Flash Lite drew HTTP 429 from Google AI Studio on 31% of TS1's
   attempts and 8 of 112 of TS2's; Haiku drew none in either. The move retires TS1's
   D3 for the default pin.
4. **Fewer invented facts** on the Navigator's conversations: 16 flags against Flash
   Lite's 26 across memories, tasks, and summaries.

What was weighed against it and accepted:

- **Cost**, about 40% more: $1.06 against $0.77 for the production home's last 30
  days, because Haiku's tokenizer counts 1.5× the input tokens. Immaterial at this
  volume, and one honest line in the release note.
- **Latency.** Reception, which runs before every Mirror Mode answer, goes from
  0.6/0.8 s to 1.0/1.3 s at p50/p95 (TS1, at `none`). Half a second before a turn
  that then waits seconds for the answering model.
- **Summaries.** Haiku's are weaker as standalone notes than Luna's (3.58 against
  4.50 of 5), though better than Flash Lite's (2.21), and at `none` Haiku fails
  `extraction/conversation-summary` in about 10 of 14 runs, opening with "The
  conversation centered on…". That framing is the prompt's doing
  ([CR180](refinement/rs010-cv22-oracle-and-port-hygiene/cr180-the-summary-prompt-s-opening-rule-invites-the-framing-its-standalone-rule-forbids.md)),
  which DS9 kept fixed so its comparison stayed attributable to the models. The
  module clears its threshold at 10 of 11; the fix is CR180's, recommended for the
  same release as the pin so a user meets the new model and a summary that reads as
  a note together.
- **Luna** is the better summarizer and the cheaper candidate, and the Navigator
  ranked Haiku above it 20–6; Luna is also the slower one on reception.

**A pin's reasoning default is the model's.** The [TS1 decision](#extraction-calls-carry-an-opt-in-reasoning-effort-and-a-value-that-is-not-one-is-ignored)
made `MEMORY_EXTRACTION_REASONING` opt-in "until a pin needs it". This pin needs it:
Haiku reasons by default and spent the title call's 40-token budget. The rule now:

- `MODEL_DEFAULT_REASONING`, beside the pins, maps a model to the effort it was
  measured and chosen with: Haiku to `none`. Flash Lite is absent, because it was
  measured with no reasoning field, and so is any model not measured.
- The effective model is resolved first, then the effort: the setting when it names
  an effort, else the model's entry, else no field. So leaving everything unset sends
  Haiku `none`; naming Haiku explicitly sends the same request; and the rollback the
  playbook promises, `MEMORY_EXTRACTION_MODEL=google/gemini-2.5-flash-lite`,
  reproduces exactly the request Flash Lite was measured with.
- An invalid setting still reads as unset, so the pin still sends `none`, and
  `runtime status` shows both: `reasoning=none (model default, invalid setting: off)`.

Two alternatives were rejected. `none` for every model when unset would have sent
Flash Lite a request it was never measured with on the one path meant to be a
rollback. Keying the default on whether the variable is set, rather than on the
model, would have made `MEMORY_EXTRACTION_MODEL` set to its own default value send a
different request from leaving it unset, and reasoning would have come back on with
the title cut-offs TS1 fixed.

**The migration.** One commit (`53f4d976`) changed the pin, `MODEL_DEFAULT_REASONING`,
and `MODEL_PRICES` (Haiku at $0.10/M in, $0.50/M out, read from OpenRouter's
catalogue that day; Flash Lite's entry kept so a rolled-back install keeps pricing),
with `runtime status`, `REFERENCE.md`, the tests and goldens that name the pin, and
the playbook. The gate ran as the playbook orders: a fresh `eval --all` on Flash Lite
before the change (9 of 9), then on Haiku after it (9 of 9, one expected probe
failure), every module's `prompt_hash` equal, and `--history` labelling the flip
`(model and reasoning changed)`.

**What follows.** TS1's D2, the ledger's inability to say which effort a call
carried, is captured as
[CR181](refinement/rs010-cv22-oracle-and-port-hygiene/cr181-the-ledger-cannot-say-which-reasoning-effort-a-call-carried.md)
rather than built: after the swap the `model` column separates the two regimes, and
no one has asked the ledger the remaining question. A week after the swap, the
development home's ledger is read for reception latency, 30-day cost, and non-200
calls against the numbers above. The release that carries the pin says what a user
sees and how to roll back; its note is drafted in the story package until DS9's
close names the version.

### The summary prompt says who will read it and shows one opening, instead of naming the conversation

**Date:** 2026-10-28 · **Context:** [CR180](refinement/rs010-cv22-oracle-and-port-hygiene/cr180-the-summary-prompt-s-opening-rule-invites-the-framing-its-standalone-rule-forbids.md),
pulled right after CV9.DS9 closed so the fix was measured on the pin that ships.

`CONVERSATION_SUMMARY_PROMPT` named the conversation as the thing being described
twice, early and heavily weighted ("a summary of the conversation below", "the topic or
question the conversation addressed"), and forbade naming it once, fourth in its list.
Claude Haiku 5.5 at reasoning `none` opened "The conversation centered on…" in 10 of 14
eval runs with the prohibition in view, and every Flash Lite summary in TS2 was flagged
not standalone. The positive pull won over the negative list.

**The decision.** Three edits, measured three times, in the prompt engineer's loop of
hypothesis and data:

1. The first line puts the reader and the purpose first: "It will be read on its own,
   months from now, by someone deciding whether the full transcript is worth opening."
2. The opening rule shows one example with modality in it, on a subject no eval
   touches ("The move to Porto is set for March; what stays open is whether to sell the
   car."), instead of describing what to open with. The first draft's example was the
   `conversation-summary` probe's own topic and would have let a model pass by echoing it.
3. The standalone rule gains "Write what is now known or decided, not that it was
   talked about. Call the person by the name the transcript gives them." and "the
   discussion" in its forbidden list.

**What the measurement taught.** Each wording ran seven times on `extraction`,
`conversation_summary`, and `title_tags`. The first standalone sentence, "Do not
describe the conversation; record what it established", came back as "What the
conversation established is…" in 2 of 7: a rule that names the thing it forbids gets
echoed. The second, "Name people by name, never as "the user"", produced "the user" in
4 of 7 and, once, a name that appears nowhere in the prompt. The third produced "the
user" in 7 of 7, which is correct: the eval fixture's speaker label is `**User:**`, and
the rule asks for the name the transcript gives. The framing was gone from the first
iteration on: 0 of 21 summaries said "the conversation" or "the discussion", every one
opened subject-first with its status, the blocking injection probe passed 21 of 21,
and `title_tags`, which takes the summary as input, moved nowhere.

**What the real conversation taught, the same day.** The Navigator's validation
conversation, about a prior session's roadmap, opened "The conversation consists of
the user asking…" after 21 clean fixture runs. Two more decisions followed, in the
same Change Request at the Navigator's direction:

4. **The prompts carry the owner's name.** The close tail had never passed one, and
   the extraction path's resolver did not match the template's "You are speaking
   with", so every lifecycle prompt had labelled the speaker `**User:**` since the
   port. One fail-soft resolver (`conversation/userName.ts`) serves both paths. The
   name alone removed "the user" entirely; it was the larger lever.
5. **A framed opening is regenerated once, with feedback, in the system, not the
   words.** On content that is itself about sessions, the model opened with the frame
   about half the time whatever the wording said. `generateConversationSummary`
   detects the frame (the conversation, discussion, session, exchange, chat,
   dialogue, transcript, or user as the first clause's subject), sends the prompt
   once more with a short positive note, and keeps the second only if it opens
   clean. A blind retry recovered 2 of 5; the note recovered 5 of 5. Both calls
   reach the ledger.

**What follows.** The `extraction` module's `prompt_hash` excludes this prompt by a
Python-parity decision whose reason retired with the oracle, so its records cannot
attribute a `conversation-summary` flip to a prompt change; the `conversation_summary`
module's hash moved as expected and covers the retry note. That gap is captured as a
Change Request. Every summary in the measurement closes with "What stays/remains open
is…", the example's shape; acceptable for a note, and left as is.
