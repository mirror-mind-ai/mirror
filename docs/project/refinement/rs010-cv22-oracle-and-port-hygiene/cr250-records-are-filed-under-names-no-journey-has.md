[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR250 · Records are filed under names no journey has, and nothing shows them or sets them right

## Problem

A memory, a task, and a conversation each name their journey by its slug, in a column no
foreign key guards. In a long-lived home many of them name a journey that does not exist.

[CV9.DS11.US2](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us2-a-journey-can-be-renamed-without-losing-a-record/index.md)
stopped new ones: a command that files a record refuses a journey that does not exist, and
a journey a model names is used only when a journey has it. That is on `main` and in the
0.45.0 previews, and not yet in a stable release. The rows already there were left as they
are, and nothing deals with them:

- **No journey shows them.** A read by journey answers only for a slug someone names, and
  nobody would name these.
- **Nothing says they exist.** `runtime diagnose`'s `orphaned_journey_reference` covers an
  extension's binding and a routing descriptor, and no other row.
- **A new journey of that name takes them without a word.** `journey create` looks at the
  journeys there are, and not at what already carries the name. It is what
  [CR202](cr202-a-deleted-journey-leaves-its-extension-bindings-behind.md) found for
  bindings.
- **A rename to that name is refused**, naming what holds it. That is right, and it leaves
  the person with no way to clear it.
- **Some names can never be a journey's.** They are outside the slug grammar, so not even
  creating the journey would reach their rows. One is `slug or null`, the words the
  extraction prompt itself uses to say what to put in that field.

## Expected Behavior

- A person can see which names carry records and have no journey, with how many of each kind.
- For each name they can file its records under a journey they choose, or under none. The
  change is shown before it is made, and is made behind an archive, as the home's other
  repairs are.
- Nothing is refiled on Mirror's own judgment.
- `journey create` says so when the name it is given already carries records.
- Decided when this is planned: where the list is shown, a `diagnose` finding, a note, or
  a command of its own; and whether a memory is offered the journey of the conversation it
  came from, when that journey exists.

## Impact

Medium. Nothing is lost: a search with no journey still finds a stray memory. But the
journey it is about does not show it, its deletion does not take it, and its rename does
not move it.

The Navigator's reorganization of his home, which validates CV9.DS11, meets this: it
creates and renames journeys, and one of the names it needs already carries stray
memories.

## Plan Or Decision

Captured, unassigned, 2026-12-28, at the Navigator's direction. Found while
[CR226](cr226-a-deleted-journeys-memories-stay-cited-and-distilled-in-consolidations.md)'s
counts were checked against his production home: two of the names its consolidations cite
have no journey. Current Focus unchanged.

Selected as Current Focus on 2026-12-28, at the Navigator's direction. The reorganization
that validates CV9.DS11 waits for a stable release with `journey rename`, and this has to
be in it. Plan written, reviewed and approved the same day. Driver `@viniciusteles`,
Delivery [PR #89](https://github.com/mirror-mind-ai/mirror/pull/89), from the branch
`cr250-refile`.

### Decision required at approval

As it was put to the Navigator. His answer follows, and from The rules on, the plan is
written for what he approved.

**What `mirror journey create` does with a name that already carries records.**

- *Recommended:* it stops, says what is filed under the name, and gives the two ways on:
  `--take-records` creates the journey with them, and `mirror journey refile` files them
  elsewhere first. Nothing can separate them afterwards. And a journey created by mistake
  and then deleted takes them with it: today, on a scratch home, the deletion of a journey
  created over an old name lists that name's old memory among what it deletes. `rename`
  already refuses for the same reason.
- *Alternative:* it creates the journey and says afterwards what it took, which is all
  Expected Behavior asks. One step fewer when the records are wanted, and no way back when
  they are not. There is no `--take-records`, and nothing is refused.

Capture left two more questions to this plan. They were settled in it, for him to strike:

- **Where the list is shown:** in a command of its own, `mirror journey refile`.
  `runtime diagnose` says in a note that there is something to list. A note and not a
  finding, by the rule CR227 set: nothing is wrong that a person has to repair, and a
  finding would hold a home at "attention needed" until its last old name was dealt with.
- **The journey of the conversation a memory came from:** the list shows it, and nothing
  applies it. It says where a memory came from, not what it is about.

### Decisions Taken At Approval

1. **Navigator, 2026-12-28.** The alternative: `journey create` creates the journey and says
   afterwards what it took.
2. **Navigator.** The rest of the plan as reviewed, both settled questions included. Driver,
   branch, and the push of the branch with a pull request, as the authority boundaries say.

### The rules

1. **A name's records go together, to one place.** All of them move in one transaction, or
   none does. What stayed behind would file new records under the name again: a
   conversation files its memories and tasks there (`journeyToFile`), a merge files its
   memory where its first source is (`applyMerge`), and a Mirror load starts a
   conversation under its session's journey (`getOrCreateConversation`).
2. **Only where a record is filed changes.** Nothing is deleted or rewritten, no timestamp
   moves, and words keep the name, as in a rename.
3. **What only a journey can have goes only to a journey, and only where it does not clash.**
   Those are a journey path, a scene orientation, an identity integration, an attachment,
   an Explorer story, and Refinement work. Under no journey they are refused. So is a
   destination that already has its own: a journey path, say, or an attachment of the same
   name.
4. **An extension's binding does not move.** Moving one would put a mailbox or a drive into
   the destination's context. A name that holds one is refused, with the `unbind` command.
   A routing descriptor, or a child journey that names it as its parent, refuses it too.
   Neither of the Navigator's homes has any of the three.
5. **The person chooses, and Mirror never does.** An agent shows, stops, and files only on
   the person's word, to the journey the person named.

### Scope

1. **`mirror journey refile`**, with no name, lists. It reads only. Each line has the name,
   what is filed under it, and the title of its newest record, because a name and a count
   are not enough to recognize a thing by. Names whose memories all came from one journey's
   conversations are together, with the command that files them there:

   ```text
   20 records are filed under 4 names no journey has. No journey shows them.

   Their memories came from conversations of 'kobana':
     'billing-api'  6 memories, 2 tasks  "Webhook retries on the billing API"
     'invoices'     3 memories           "Invoice numbers restart each year"
     To file them there:  mirror journey refile billing-api invoices --to kobana

   Their memories came from conversations of more than one journey:
     'old-site'     7 memories           "The landing page needs one call to action"
                    from 'kobana' (5) and 'mirror' (2)

   Nothing says where these came from:
     'printer'      2 tasks              "Buy toner"

   To file a name's records elsewhere:  mirror journey refile <name>... --to <slug>
   To file them under no journey:       mirror journey refile <name>... --to-none
   Each shows what it would change, and changes nothing until you add --apply.
   ```

2. **`mirror journey refile <name>... (--to <slug> | --to-none)`** shows what would change,
   by name and by kind, and prints the command that does it. It says that the records
   cannot be told apart from the destination's own afterwards. It takes many names, so that
   one run, and one archive, covers all that go to one place.
3. **`--apply`** decides on a read, so a refusal writes nothing and makes no archive. It then
   makes the dated archive, verifies it, decides again inside the transaction, and refuses
   if the home changed in between: the shape `conversations imported remove` has (CR154).
   Before the commit it counts every place again: none under the name, and at the
   destination what it had and what came. The receipt names the archive and says how many
   names are left.
4. **Names are printed and read as they are.** A model wrote many of them. They are printed
   escaped, and quoted in every command. One in the production home is `--help`, left from
   when a help flag after a subcommand ran the subcommand (CR215). So the shared parser
   learns the `--` that ends the options, a printed command uses it when a name needs it,
   and the front door does not answer a `--help` that comes after it.
5. **The inventory gains a third decision.** Each place in `JOURNEY_INVENTORY` says what a
   refile does there: *moves*, *moves to a journey only*, *refused*, or *kept*. A place
   without one does not compile, and a test holds that the places a refile moves or refuses
   are the ones that follow a rename.
6. **The rename's statements get a module of their own,** which the rename, the refile and
   `create` read. Each gains one read, the names a place holds with their counts, so the
   list asks each place once.
7. **`journey create`** says afterwards what it took: "It took what was already filed under
   that name: 6 memories and 2 tasks." The command reads it before it creates, so
   `addJourney` and its answer to a host are as they were, and `DESKTOP_API_VERSION` stays 1.
8. **`journey rename`**'s refusal of a slug that only old records hold ends with the way
   out: "Choose another slug, or file them elsewhere first with `mirror journey refile
   billing --to <slug>`."
9. **`runtime diagnose`** prints one note, `records_under_unknown_journeys`, with the two
   counts and the command. It never prints a name: people paste that report into issues.
10. **The `mm-journey` skill,** in its three copies: list, show, stop, and file only on the
    person's word. The agent may say where memories came from, and never picks the
    destination.
11. **Docs.** REFERENCE gains a section beside the rename's, with the two steps a
    reorganization needs when the slug it wants is taken: file the old records under the
    journey, then rename it. A decision entry records the rules.

### Sequence

In a worktree of its own, on the branch `cr250-refile`, because the development home runs
this checkout and CR233's soak is on it. Tests first in each commit:

1. this plan, with its approval;
2. the statements in their own module, with no change in behavior;
3. the inventory's decision, the list, and the refile;
4. the command and the skill;
5. `create`, `rename` and `diagnose`;
6. the docs, and the Navigator's route.

### Affected files

- `ts/src/journey/`: `journeyInventory.ts`, `journeyRename.ts`, `journeyCalls.ts`, and two
  new modules, the places' statements and the refile.
- `ts/src/frontDoor/`: `journeyCallsRoute.ts`, `cli.ts`, `routing.ts`, `commandHelp.ts`,
  `usage.ts`, `render/journeyRefusal.ts`, `render/journeyChange.ts`, and a new renderer.
- `ts/src/util/strictArgs.ts`, `ts/src/runtime/diagnose.ts`, and
  `ts/src/frontDoor/runtimeRoute.ts`.
- The tests of each, with `ts/test/helpers/journeyResidue.ts` and
  `ts/test/scripts/journeySkillContract.test.ts`.
- `REFERENCE.md`, `docs/project/decisions.md`, and the `mm-journey` skill with its copies.

### Acceptance

1. The list names every name that a place which follows a rename holds and no journey has,
   with its counts by kind. On a copy of each of the Navigator's homes it agrees with the
   same count done apart from it, in plain JavaScript.
2. A name whose memories all came from one journey's conversations is listed under that
   journey, and the command printed there, pasted into a shell, runs.
3. Without `--apply`, every row of every table is as it was, and no archive is made.
4. With it, nothing is filed under the names any more, and the destination holds what it had
   and what came, at every place. No row is gained or lost, and no other column changes.
   The memory search index is whole.
5. With every place of the inventory written for one name, a refile to a journey leaves the
   name only where the inventory keeps it. An id left anywhere else fails the test.
6. Refused, in one `Error:` line, with nothing written and no archive made: a name that is a
   journey, a name nothing is filed under, a destination that is not a journey, and each
   case of rules 3 and 4, saying what stands in the way.
7. The archive is made and verified before the first write. If either fails, or the home
   changed while it was made, nothing changes.
8. A name with a space, a quote, or a dash in front, `--help` among them, is listed, shown
   and filed by the commands as printed.
9. `journey create` with a name that carries records creates the journey and says what it
   took, by kind. For any other name its output is what it was.
10. After a refile, `journey rename` to that name succeeds. Before it, the refusal names the
    command that clears it.
11. `runtime diagnose` prints the note with the counts and no name, and its findings, status
    and exit code are the same with it and without it. A home with no such name gets the
    report it got before, byte for byte.
12. Each copy of the skill shows, stops, and runs `--apply` only on a later turn in which
    the person confirms, and a test holds it, as CR224's does for the deletion.
13. Typecheck, lint, the repository checks, the full suite with nothing left behind, the
    smokes, and CI are clean.

### Validation

The Driver runs everything that can be run, and reports each command with its result: the
suite, and a route on a scratch home that goes from the note to the list, a refile, the
rename it unblocks, a `create` that takes records and says so, and the restore of the
archive by the troubleshooting guide's steps.

**What needs the Navigator's eyes** is the list, with his names in it. A script unpacks his
newest production archive into a scratch home, so the live database is never opened, and
leaves a shell where `mirror` reads the copy. He reads the list and files one group.

- *Pass:* for most names, the line is enough to say where the records belong, and what the
  preview showed is what happened.
- *Fail:* he has to open a name to know what it is, more often than not; a count is not what
  he finds; or a line reads as Mirror's advice about where something belongs.

The script then removes the copy. No real home is written, and no call is paid for.

### Exclusions

- **The production home is not refiled here.** That is the Navigator's, in the
  reorganization, once a release holds this.
- **A journey's own records do not move to another journey.** Refile takes only names no
  journey has. Merging two journeys stays refused.
- **One record does not move alone.** Rule 1, and nothing asked for it.
- **Where a task came from is not said.** A task records no conversation. The time it was
  made would suggest one for 74 of production's 158, and that is a guess.
- **`seed`, `identity set journey`, and a host's `addJourney` still take a name's records
  without a word.** Mirror Desktop's maintainer is told at handoff.
- **What `create` took cannot be given back** (the Navigator's decision). Deleting that
  journey deletes the records too, as its preview says.
- **Two tasks that say the same thing stay two** after they meet in one journey.
- **An Explorer story goes only to a journey with no Explorer record of its own.** One name
  in production has a story, and 33 of its 39 journeys could take it.
- **`memories.persona`** has the same defect, and is
  [CR230](cr230-a-memorys-persona-is-taken-from-a-models-answer-unchecked.md).

### Authority boundaries

Approval covers the Driver, `@viniciusteles`; the branch and its worktree; local commits on
it; and pushing it with a pull request, because CI runs on a branch only through one. It
does not cover the merge, which follows the Navigator's acceptance, or the release. No
command of this work writes to either of his homes.

### Decisions taken during implementation

The Driver's, for the Navigator to change at validation.

1. **The list has only names a record is filed under** (amends acceptance 1). A journey's
   deletion leaves the name in its closed sessions' modes, as history, on purpose. Listed,
   every deleted journey would come back as something to place. Such a name can still be
   given to `refile`, which a rename to it needs.
2. **`create` does not count that history as something it took,** for the same reason.
3. **After `--`, `--help` is a name for `journey refile` alone.** Every other command still
   answers it as help, wherever it is, because no other command reads `--`.
4. **A rename's refusal offers the refile only when it would work:** not when a binding, a
   descriptor or a child journey holds the slug too.
5. **A name with a character a terminal obeys is not printed into a command.** Quoting stops
   a shell, and not an escape or a mark that turns text around. It is shown escaped, and the
   command says `<name>`. Neither home has one.
6. **What the list looks like, after seeing it with 48 real names:** names printed whole,
   because the command needs them; titles cut to 60 characters; no column for the counts,
   which pushed 25 lines past 120 characters. A receipt over more than five names counts
   them.
7. **`create` reads what it will take in the command, and not in `addJourney`,** which the
   Navigator's decision made enough: there is nothing to refuse inside the transaction.
8. **The skill's description and its line in `AGENTS.md`** say that it files these records.

### Release note draft

> **Records filed under a name no journey has can be found, and filed where they belong**
> (CR250). Earlier versions filed a memory or a task under whatever journey the model named,
> even one that did not exist, and no journey showed it. `mirror journey refile` lists those
> names, what is filed under each, and which journey's conversations the memories came from.
> You choose where they go: `--to` a journey, or `--to-none`. It shows what would change
> first, and with `--apply` it makes an archive and files them. `mirror journey create` now
> says when the journey it made took records already filed under its name, and `mirror
> runtime diagnose` says when a home has some.

### Review, 2026-12-28

Through seven lenses, against the code at `9487a061` and copies or read-only views of the
Navigator's two homes. The first draft moved everything a rename moves, printed names and
counts, had `create` say afterwards what it took, and had a switch that sent each memory to
its conversation's journey. The numbers in parentheses are the plan's as it stood then;
the Navigator's decision put `create` back as the draft had it.

1. **Database architect.** A name's records move together (rule 1): the switch split them,
   and what it left behind would have filed new records under the name. It is gone. What
   only a journey can have is refused in words (rule 3): six tables take no row without a
   journey, and seven have a key the destination may already hold, so the draft would have
   answered with SQLite's own error. The count before the commit covers the destination too
   (scope 3).
2. **Security engineer.** Bindings do not move (rule 4). `diagnose` prints no name (scope
   9). Names are text a model wrote, so they are escaped and quoted (scope 4).
3. **Quality assurance.** A name in production begins with a dash (it is `--help`, as
   building this showed), and the shared parser reads it as an option nobody declared
   (scope 4, acceptance 8). The list is checked
   against a count made apart from it, on both homes (acceptance 1).
4. **Product designer.** One title on each line (scope 1): 27 of production's 48 names have
   nothing that says where they came from. `create` stops instead of telling afterwards (the
   decision above). A view of one name's detail was cut: the title and the commands that
   already read by name do its work.
5. **Engineer.** The statements leave the rename's module, in a commit that changes no
   behavior, and each place is read once: the draft asked each place about each name, about
   a thousand queries in production (scope 6). `create`'s check is in the call, not only in the
   CLI, so one behavior keeps one implementation (scope 7).
6. **Devops engineer.** One archive a run and many names a run (scope 2): an archive of the
   production home is 35 MB, and its `backups/` is a synced folder. Built apart from the
   checkout the development home runs (Sequence).
7. **AI engineer.** The list says where memories *came from*, never where they belong: in
   one home, 956 memories came from a conversation of another journey. The agent does not
   pick the destination (rule 5, scope 10). Filing a conversation under a journey causes no
   model call that was not due already: extraction takes any conversation with a journey,
   real or not, and in both homes none of these is waiting.

## Evidence

Read on 2026-12-28 at `1404a202`. The two homes were opened read-only (`immutable=1`), and
only counts and the shape of the names were read.

| Filed under a name no journey has | Production | Development |
|---|---|---|
| Memories | 262 of 2,785, under 21 names | 189 of 1,275, under 11 |
| Tasks | 155 of 2,280, under 30 names | 115 of 963, under 17 |
| Conversations | 33 of 2,224, under 3 names | 32 of 976, under 2 |
| Runtime sessions | 3 | 1 |
| Explorer stories | 1 | 0 |
| Attachments, journey paths, descriptors, bindings | 0 | 0 |

- **In production,** 5 of the 21 names are outside the slug grammar and hold 51 memories.
  The newest stray memory is from 2026-12-03. That home runs 0.44.2, which files a memory
  under whatever journey the model names.
- **Where the 262 came from:** 151 from a conversation filed under a journey that exists,
  78 from one filed under the same stray name, and 33 from neither.
- `ts/src/extraction/prompts.ts`: `"journey": "slug or null"` in the shape the model is
  asked to answer in. Three production memories are filed under `slug or null`.
- **Reproduced on a scratch home,** with one memory filed under `ghost`:
  - `mirror journey rename other ghost`: "no journey was renamed: 'ghost' is already in
    use, though no journey has it: held by 1 memory. Choose another slug."
  - `mirror runtime diagnose` does not name it.
  - `mirror journey create ghost` answers "Created journey 'ghost'", and
    `mirror memories --journey ghost` then lists the memory.

Not read: how each name came to be. A journey removed by hand, a slug typed into a
command, and a name a model made up all leave the same row.

### Planning reads, 2026-12-28

Read at `9487a061`, both homes opened read-only (`immutable=1`), counts and shapes only. The
places are the ones a rename counts, so this sees two that capture did not: scene
orientations and an Explorer story's session.

| | Production | Development |
|---|---|---|
| Names no journey has, over every place | 48 | 23 |
| Rows under them | 459 | 338 |
| Memories | 262, under 21 | 189, under 11 |
| Tasks | 158, under 31 | 115, under 17 |
| Conversations | 33, under 3 | 32, under 2 |
| Sessions | 3, under 3 | 1 |
| Explorer stories, with their session | 1 | 0 |
| Scene orientations | 1 | 1 |
| Bindings, descriptors, children, modes, extension rows | 0 | 0 |
| Names outside the slug grammar | 10 | 7 |
| Names that need quoting, and that begin with a dash | 3 and 1 | 4 and 0 |

Tasks are three more, under one name more, than capture counted the same day. Production
runs 0.44.2, which still files them.

Where the memories came from, by name:

| | Production | Development |
|---|---|---|
| All from one journey's conversations | 18 names, 8 journeys | 8 names, 3 journeys |
| From several journeys' | 2 | 2 |
| Partly from no journey that exists | 1 | 1 |
| No memories, so nothing says | 27, holding 59 open tasks | 12, holding 30 open tasks |

- **Nothing in either home would file a new record under these names today:** no session
  under one is open, no conversation under one is waiting for extraction, and no pending
  merge has one as its first source.
- **A trial on a copy,** unpacked from that day's production archive and removed after. The
  rename's own statements filed 21 names under the journey most of their memories came
  from, and four plain updates filed 26 under none. The 48th holds an Explorer story, which
  cannot be under none.
  No row was gained or lost, no foreign key broke, the search index was whole, every count
  added up, and the slowest name took 55 ms.
- **On a scratch home:** `memories`, `tasks` and `conversations` with `--journey` read any
  name, one with spaces included. `journey rename --all <new-slug>` answers `unrecognized
  arguments`. `journey create ghost` over an old memory says nothing of it, and `journey
  delete ghost` then lists that memory among what it would delete.
- The schema, read from a new database: `attachments`, `exploratory_stories`,
  `builder_refinement_stories`, `builder_change_requests`, `identity` and
  `identity_integrations` take no row without a key. `builder_refinement_cursors` would take
  one, because SQLite lets a text primary key be null, so the refile refuses it itself.

### Implementation, 2026-12-28

Built on the branch `cr250-refile`, in a worktree of its own, from `9487a061`. Tests were
written before the code they hold.

- **The places' statements,** `ts/src/journey/journeyPlaces.ts`: moved out of the rename
  first, in a commit that changes no behavior. Each then gained the names it holds, and,
  where they apply, how a row is left under no journey and what clashes at a destination.
- **The refile,** `ts/src/journey/journeyRefile.ts`: the list, the preview, and the act.
- **The command,** `ts/src/frontDoor/journeyRefileRoute.ts`, with its renderer, and
  `verifiedArchive.ts`: an archive is relied on once it was read back.
- **Deliberate breaks.** 36 rules were broken one at a time, and a test caught each. One was
  missed at first: an archive that did not verify was trusted. It has a test now, and a
  module of its own to be tested in.

**On copies of the Navigator's homes,** unpacked from their newest archives and removed after:

- The list agrees with a count made apart from it, in plain JavaScript, name by name: 48
  names and 458 records in production, 23 and 338 in development. Planning counted 459 rows
  in production: an Explorer story's session is one row that two places name.
- In production, the eight commands the list printed ran as printed, and so did the ones
  their previews printed. The rest went under a journey or under none. At the end no name
  was left, and the note was gone.
- Compared cell by cell with the copy as it was: 459 cells differ, each at the place and in
  the number counted before. No row was gained or lost, no foreign key broke, and the
  search index is whole.
- A run that files takes the time of its archive. The refile itself, with the front door's
  snapshot, took 0.6 s.
- The name `--help` was refused under none, refused under a journey with an Explorer record,
  and filed under one without.

**Checks,** on the Driver's machine, Node 26.13.1:

- The suite, 4,256 tests, 4,253 passed and 3 skipped, three times: as CI runs it, with
  nothing left behind; on a `PATH` with no `mirror`; and with `MEMORY_ENV=test` and the
  interpreters shadowed, with none spawned.
- Typecheck clean. Lint with the one warning `main` has.
- The retired-surface, pack-contents, doc-link, skill-parity, temp-home and plugin checks,
  clean.
- The two custody proofs, the four end-to-end smokes, the MCP smoke, and the npm package
  smoke (112 checks), passed.
- `smoke_claude_plugin.sh` fails its missing-hook step, on `main` too:
  [CR172](cr172-the-claude-plugin-smoke-fails-beside-a-global-mirror-hook.md).
- [`cr250-route.sh`](cr250-route.sh), 25 checks on a scratch home, all ok, under bash 3.2.
  Run on the code before this change, 17 are not.

Every run had the Navigator's homes out of reach.

### Debt found, for the Navigator's decision

1. **Three routes make an archive and verify it, each in its own words:**
   `conversations imported`, `conversations skill-turns`, and this one, whose module the
   other two could use. Proposed: **defer.** Trigger: the next change to either.
2. **`seed`, `identity set journey` and Mirror Desktop's `addJourney` still take a name's
   records without a word.** Proposed: **tell Mirror Desktop's maintainer**, and nothing for
   the other two, which a person seldom uses to make a journey in an old home.
3. **A name can hold what nobody wants, and nothing removes it.** Production's `--help` is
   one Explorer story that a bug left. It can be filed under a journey with no Explorer
   record, and not deleted. Proposed: **no action**: one name, in one home.
4. **A run that files says nothing while it makes the archive,** 3 to 4 seconds on the
   production home. Proposed: **no action**: the two routes of item 1 are the same, and the
   receipt says what the time went to.

Proportionality: about 1,050 lines of source, net, for something a home needs once or
twice. What a smaller version would drop is the third decision in the inventory, and with it
the proof that no place is forgotten, or the refusals in words.

**Navigator decision, 2026-12-29:** every proposal accepted. Finding 1 waits for the next
change to either of the other two routes. For finding 2, Mirror Desktop's maintainer was
told on 2026-12-30, at the Navigator's word,
[on PR #88](https://github.com/mirror-mind-ai/mirror/pull/88#issuecomment-8223755450). No
action on findings 3 and 4.

### Validation, 2026-12-29

**Accepted by the Navigator on 2026-12-29.** What he was given is the second part of
[`cr250-route.sh`](cr250-route.sh): the list with his own names in it, on a copy of his
production home's newest archive. He changed none of the Driver's eight decisions above.

The Driver ran the rest before sending it. `main` had moved since the branch was cut, and
CR252 had changed what a new home starts with, so the branch was merged with `main` at
`29cb277b` in a scratch clone, without a conflict, and checked there, on Node 26.15.1:

- the suite, 4,272 tests, 4,269 passed and 3 skipped, with nothing left behind;
- typecheck, lint, the repository and docs checks, the two custody proofs, and the
  migration, lifecycle, extension, MCP, npm package and updater smokes, all passed;
- the route's first part, 25 of 25, on the branch and on the merged code.

The second part's four steps were rehearsed on that day's production archive, reading only
counts: 458 records under 48 names, and 433 under 43 once the first group was filed. The
copy was removed.

Not run again on this machine: `smoke_claude_plugin.sh`, for
[CR172](cr172-the-claude-plugin-smoke-fails-beside-a-global-mirror-hook.md)'s reason, and
the suite with the interpreters shadowed. CI runs both.

## Outcome

Done on 2026-12-29, delivered by [PR #89](https://github.com/mirror-mind-ai/mirror/pull/89).
Not released.
