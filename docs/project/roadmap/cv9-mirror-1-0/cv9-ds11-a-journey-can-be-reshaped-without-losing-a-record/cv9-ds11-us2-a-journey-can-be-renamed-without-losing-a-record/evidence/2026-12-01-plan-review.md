[< CV9.DS11.US2](../index.md)

# Plan Review: CV9.DS11.US2, 2026-12-01

The plan reviewed is [plan.md](../plan.md) as authored on 2026-12-01, before approval.
Seven personas reviewed it, each for the failure it owns:

- the database architect, for a key rewritten across the schema;
- the engineer, for the inventory, the calls, and the seam;
- quality assurance, for the tests and the route;
- the devops engineer, for the sessions and hosts that are running while a journey is
  renamed;
- the AI engineer, for the agents and models that hold a slug in their context;
- the security engineer, for what a freed slug can still reach;
- the product designer, for what a rename is to the person and what it leaves to them.

The writer, the prompt engineer, and the experience designer were left out: the plan
writes no prose and no skill text yet, and it has no interface.

Nothing here ran against a person's data. The facts below were read from code at
`d4208fad` (Mirror 0.44.2) and from the development home, opened read-only.

## What the Driver checked before the review

- **`identity.parent_journey` is a TypeScript-only column.** `ts/src/db/schemaTsDivergence.ts`
  lists it, and the frozen `schemaInventorySnapshot.ts` does not. US1's check that each
  inventory decision is true of its table's columns reads the snapshot alone, so it
  cannot see this column.
- **A delivery cursor can name its journey inside its JSON.** A Plan preauthorization
  receipt stores `journey`, and its scope fingerprint hashes it. A receipt whose journey
  differs from the cursor's is refused as `journey_changed`
  (`ts/src/builder/planPreauthorization.ts`). US1's residue home seeds no receipt.
- **A child's metadata writer moves the child's `updated_at`.** `updateIdentityMetadata`
  sets it on every write (`ts/src/identity/identityStore.ts`), as `move` does for each
  sibling it renumbers.
- **The mode writer re-encodes every stored mode byte for byte.** In the development
  home, 272 sessions name a journey in their mode: 6 open and 266 closed. Each was
  decoded and written back with `pythonJsonDumps`, and all 272 came back as the stored
  bytes.
- **Columns that are not journey references hold values equal to a journey's slug.**
  `memories.persona` is `mirror` in 11 rows and `mirror-ts-core` in 4, and `tasks.stage`
  is `mirror` in 2. An extension and a journey are both called `admin`.
- **Writers take a journey from outside and do not check that it exists:**
  - `mirror load --journey <slug>` uses the slug as given (`ts/src/mirror/defaultResolution.ts:48`)
    and makes it the default journey (`ts/src/mirror/orchestration.ts:130`);
  - reception takes the model's `journey` when it is a string
    (`ts/src/mirror/reception.ts:123`, `defaultResolution.ts:82`);
  - extraction takes the model's `journey` for a memory and for a task when it is a
    string (`ts/src/extraction/conversation.ts:220`, `:230`);
  - three host calls check only that the journey is not empty: `ensureConversation`,
    `renameConversation`, and `rebindConversationJourney`
    (`ts/src/conversation/hostCalls.ts`);
  - a search of `ts/src/builder` and the tasks route found no such check. `build load`
    does refuse an unknown journey (`ts/src/builder/load.ts:212`).
- **The development home already holds records under values that name no journey:** 32
  conversations, 189 memories, 115 tasks, and 1 session. Many look like nothing a person
  created as a journey: roadmap codes and titles (`cv9-mirror-1-0` on 19 memories and 10
  tasks, `DS10 — Python Retirement & npm Distribution` on 10 tasks), a persona's name
  (`traveler`), and ids (`74381d41`). The largest is `mirrormind`: 31 conversations, 116
  memories, and 55 tasks.
- **Hooks read the session's journey from the database on every turn**
  (`ts/src/hooks/mirrorState.ts`), so a hook follows a rename.
- **Every connection waits up to 30 seconds for a lock** (`busy_timeout=30000`,
  `ts/src/db/database.ts`).
- **Both real homes' `backups` folders are links into Dropbox.** A deletion's named
  backup, a full copy of the database that the core never removes, is written there.
- **No CLI command changes a journey's name.** The tree shows `display_name` first
  (`ts/src/journey/journeyTree.ts`), `journey create` sets it, and no CLI path writes it.
  `journey update` changes the document's heading, which the tree shows only when there
  is no `display_name`.

## The panel

### database-architect

- **"In use" is every place that follows, and nothing is matched by value.** Decision 3
  is right. Scope 7's wording, "any place the inventory lists", is wrong in both
  directions:
  - It blocks too much: a kept place would block a slug that is only a word there, in a
    message or a tag, or a row of `journey_mutation_receipts`.
  - Read as "journeys and records", it blocks too little: a closed session's mode follows
    under decision 4. A closed session that names the new slug would fold another
    journey's history into this one, and a rename back could not separate the two.

  The refusal runs the rename's own per-place counts on the new slug and refuses when any
  is above zero. The development home shows why nothing may be matched by value:
  `memories.persona` holds `mirror`, `tasks.stage` holds `mirror`, and an extension and
  a journey share the name `admin`.
- **The column check cannot see `identity.parent_journey`.** It reads the frozen Python
  snapshot, and the column is in `schemaTsDivergence.ts`. Have the check read the
  columns of a freshly created database, so it sees every column TypeScript added.
  Against today's inventory it then fails on `identity.parent_journey`: Scope 2's failing
  test, found by the check instead of by reading.
- **A pending Plan preauthorization names the journey and hashes it.** Rewriting the
  receipt's `journey` would leave a fingerprint computed over the old slug, so the
  receipt cannot follow. Keep it. After a rename it is refused as `journey_changed`, and
  the Plan goes back to ordinary approval, which is the safe direction. The inventory
  lists the place as kept, the residue home seeds a pending receipt, and the dry run says
  that a pending preauthorization will not apply.
- **Timestamps.** "It moves no timestamp but the journey's own" is not what the plan's
  own contract produces. A child's metadata is written through `updateIdentityMetadata`,
  which moves the child's `updated_at`. That is right: the child's row changed, and
  `move` does the same. Say so, and let the there-and-back test exclude exactly the
  journey's and its children's `updated_at`.
- **Decision 4 holds.** A rename keeps the journey, so its history follows. A deletion
  keeps history as written because the journey is gone. `journey_mutation_receipts`
  stays: each row carries a digest of its request as it was made.
- **CR063 has a second half.** Its Problem also says the scan treats `memories.layer` and
  `tasks.status`, which are enumerations, as free text. The plan is silent on it. Either
  it is in scope, or CR063 closes with the slug half and the enumeration half becomes its
  own Change Request at Debt Review. Also state the case the plan's rule keeps: a cell
  whose repaired value is a journey's key is still repaired, because that re-attaches
  records instead of detaching them.

### engineer

- **Choose "checked against".** "Derived from, or checked against, the inventory" leaves
  the main design choice open. The inventory's `rows` field is prose ("layer = 'journey'
  or 'journey_path'"), so generating SQL from it means turning prose into predicates, and
  deletion would change with it. Write each statement by hand and register it under the
  place it serves. A test asserts that the registered places equal the places that
  follow. One per-place count function serves the preview, the in-use refusal, and the
  check before the commit, so the three cannot disagree.
- **The compile guard needs proof.** The inventory's tables are cast with
  `as Record<…>`, and a type assertion can accept an entry that lacks a required
  property. The `session_id` entry is written inline today. Use `satisfies`, give the
  helpers no default for the rename decision, and hold the claim with a type test: an
  entry without a decision is a `@ts-expect-error`.
- **The JSON contract holds on real data.** The mode writer re-encodes all 272 stored
  modes byte for byte, so writing them through their own writer keeps the there-and-back
  comparison exact. No change. Route 2 checks the same on the production copy.
- **The exports become a promise.** DS17 will name `mirror-mind/desktop` under
  `DESKTOP_API_VERSION` as what 1.x keeps, so two new calls enter that promise. Settle
  their names, request, answer, and refusal reasons in this story. Have the preview
  answer with the kinds that deletion's preview uses, so Desktop can render both the same
  way.
- **The seam and the renderers stay as US1 set them.** The calls sit beside the deletion
  calls, the renderer beside `render/journeyDeletion.ts`, and each new refusal reason
  gets its line in `renderJourneyRefusal`'s table, which does not compile until it has
  one.

### quality-assurance

- **The neighbor test is where a prefix bug shows.** Give `kia` and `kia-backend` every
  kind of place, including the pseudo-session ids (`__builder_delivery_cursor__:kia` is a
  prefix of the `kia-backend` id), the scene orientations, the JSON modes, the bindings,
  the descriptors, and extension rows. A rename of `kia` that matches with `LIKE`,
  `instr`, or a prefix fails there and nowhere else.
- **A symmetric check is cheap and strong.** The dry run of `old → new` before the rename
  equals the dry run of `new → old` after it, kind by kind. Run it in the tests and in
  route 2.
- **Check route 2's undo row by row, not by counts.** Counts would pass a rename back
  that left one JSON field naming the new slug. After the rename back, compare a hash of
  each table's rows with the baseline, excluding only the timestamps the database
  architect lists. The production copy is where old encodings live.
- **A refused pair is the most useful thing route 2 can show.** It tells the Navigator
  which real renames the production home will refuse, and why, before he runs them. List
  the refused pairs and their lines in the route's summary, not only as notes inside the
  steps.
- **The stale-slug measurement belongs in the route.** Scope 12 measures before the code
  is written. Make it a step of `route.sh`, so the Navigator sees the same evidence, and
  name the exact command that logs a turn as an open session.

### devops-engineer

- **The writers that keep the old slug are known.** Hooks follow a rename, because they
  read the session row on every turn. Explicit slugs do not: `mirror load --journey`,
  Builder commands with `--journey`, and three host calls take a slug without checking
  that a journey has it. A Desktop window left open during a CLI rename files its next
  conversation under the old slug.
- **A stale write blocks the undo.** The plan's undo is renaming back. Decision 3
  refuses a slug that anything names, so a single conversation filed under the old slug
  by a stale session makes the rename back refuse. The undo then fails in the one case
  where it is needed. The stale-slug measurement decides whether the undo holds, and its
  stop needs options:
  - check the explicit-slug writers in this story;
  - or capture them as a Change Request, and have REFERENCE and the output say to close
    the sessions and Desktop windows that loaded the journey before renaming;
  - or have the old slug refuse by name ("renamed to `billing`"). That needs a record of
    the rename, which is close to the alias the plan excludes.
- **Measure the lock.** Every connection waits up to 30 seconds for it. Route 2 records
  how long each rename holds the write lock on the production copy, the largest journey
  included, beside that limit.
- **The operating guidance goes in REFERENCE.** Before a batch of renames, run
  `mirror backup` and close what loaded the journeys. Rename. Then run
  `mirror runtime diagnose`. DS11's reorganization of the production home is such a
  batch.
- **No named backup.** Decision 2 is right: the undo is the rename back, for as long as
  it holds.

### ai-engineer

- **The Builder skill tells agents to keep the old slug.** `mm-build`'s Journey Binding
  says every command carries the slug the session's `build load` activated. An agent
  that renames its own journey mid-session keeps passing the old slug. The rename's
  output ends with one line meant for an agent, such as "Use `billing` in every later
  command: `kobana-billing` names no journey." The Journey Binding gains one sentence:
  after a rename, the new slug replaces the session's slug. `mm-build` is edited in its
  Pi copy and regenerated.
- **Two writers file records under any journey a model returns.** Reception and
  extraction take the model's answer without checking that a journey has it. The
  development home shows the result: roadmap codes and titles, a persona's name, and ids
  filed as journeys, and journey slugs filed as personas. After a rename, the old slug
  lives on in exactly the words those models read (messages, summaries, tags, memories),
  so it can come back as a key. This is a measured defect, not a hypothesis. Capture it as
  a Change Request now, with this evidence. Whether its fix enters this story is the
  Navigator's call at Scope 12's stop. The fix is small: keep a model's journey only when
  a journey has it.
- **The skill never chooses a slug.** `mm-journey` runs a rename only when the person
  gave both slugs. It never picks the new slug, and never retries a refused one with
  another.

### security-engineer

- **Inside the database, the plan closes CR202's class for the old slug.** Bindings, the
  descriptor, the cursor, and extension rows in a `journey` or `journey_id` column
  follow, so a journey created later under the old slug inherits nothing the core can
  see. Outside the core's sight it still can. An extension that keys its own data by the
  slug, in another column or in its files, would serve that data to the next journey
  with the old slug, and that data can be a mailbox. The core cannot follow it, but it
  can name it. The output lists each installed extension that had a binding or rows for
  the journey as one whose own data may still name the old slug. The extension contract
  says that only `journey` and `journey_id` columns follow a rename or a deletion.
- **A slug from before the grammar gets printed in a command.** `repair-encoding`'s
  report prints the rename that repairs a mojibake slug. Quote it through `shellWord`,
  keep the report to one line per hit, and use the rule `render/journeyRefusal.ts`
  already has for a slug that cannot be printed on one line.
- **The agent controls are the ones the AI engineer names.** One run is proportionate,
  because a rename is reversible inside the database. What must not happen is an agent
  choosing the new slug.
- **Not this story, but found on the way.** Both real homes' `backups` folders are links
  into Dropbox, so each deletion's named backup, a full copy of the database that the
  core never removes, is synced to a cloud service. "A deletion leaves nothing behind"
  holds for the database, not for that folder. The setup is the Navigator's own, and it
  argues against giving rename a named backup. Whether REFERENCE's Data at rest should
  say so is a separate decision.

### product-designer

- **Decision 1 is right, and it leaves the name stranded.** The slug is what the person
  types. In the plan's own example, `kobana-billing` under `kobana`, the prefix repeats
  the parent. But a journey made with `journey create` shows its `display_name`, and no
  CLI command can change it. `journey update` changes the heading, which the tree ignores
  while a `display_name` exists. After `kobana-billing → billing`, the tree still says
  "Kobana Billing", and the CLI cannot fix it. Either `rename` takes an optional
  `--name`, setting the name as Desktop's `updateJourney` does, or the output says that
  the name is unchanged and only Desktop changes it. That is the Navigator's call.
- **Order the output for the next thing the person does:**
  1. one line that says what happened;
  2. what followed, by kind;
  3. what still names `kobana-billing`: the seed file with the exact edit, the
     extensions the security engineer names, the journey's own document if it mentions
     the old slug, and the name;
  4. the open sessions, with the line for an agent.
- **Say "in use" in words.** For example: "`billing` is already in use: 3 tasks and 1
  conversation are filed under it, though no journey has it. Choose another slug." Not a
  list of tables.
- **Decisions 2, 5, 6, and 7 hold.** Acting by default matches `move`, and `--dry-run`
  matches `runtime update --dry-run`. On decision 8, pay CR224 here: it is the same
  skill, the trigger has fired, and it is one test.

## What the Driver would change

If the Navigator agrees, the plan changes as follows:

1. **"In use" means every place that follows.** Scope 7 refuses a new slug that is held
   by any place whose rename decision is "follows", closed sessions' modes included,
   counted by the rename's own per-place function. A kept place never blocks, and
   nothing is matched by value. The refusal says, in words and with counts, what holds
   the slug.
2. **The column check reads the live schema.** The inventory test reads the columns of a
   freshly created database, so it fails first on `identity.parent_journey`.
3. **A pending Plan preauthorization is a kept place.** After a rename it is refused as
   `journey_changed`. The residue home seeds one, and the dry run and the output say
   that it will not apply.
4. **Timestamps.** The journey's row and each child's row move their `updated_at`, and
   nothing else does. The there-and-back test excludes exactly those.
5. **Statements are checked against the inventory, not generated from it.** Each
   statement is registered under its place. A test asserts that the registered places
   equal the places that follow. One per-place count function serves the preview, the
   refusal, and the check before the commit. The inventory uses `satisfies`, and a type
   test shows that an entry without a rename decision does not compile.
6. **The neighbor and symmetry tests.** `kia` and `kia-backend` each hold every kind of
   place. The dry run of `old → new` before the rename equals the dry run of `new → old`
   after it, in the tests and in route 2.
7. **Route 2.** The rename back is checked by a hash of every table's rows against the
   baseline, excluding only amendment 4's timestamps. The route records how long each
   rename holds the lock, and ends with the refused pairs and their reasons.
8. **The stale-slug measurement covers more, and it is a route step.** It covers
   `mirror load --journey <old>`, `build show` and one Builder write with
   `--journey <old>`, `rebindConversationJourney` with the old slug, and a logged turn of
   an open session. For each, it records whether a row is left under the old slug. Its
   stop puts the devops engineer's three options to the Navigator, because a stale write
   blocks the undo.
9. **The output and the skills.** The output follows the product designer's order,
   names the extensions that had a binding or rows for the journey, and ends with one
   line for an agent. `mm-build`'s Journey Binding gains one sentence, edited in its Pi
   copy and regenerated. `mm-journey` never chooses a slug and never retries a refused
   one. Every printed slug from before the grammar goes through `shellWord` and the
   one-line rule.
10. **REFERENCE says how to run a rename.** Back up before a batch, close the sessions
    and Desktop windows that loaded the journey, rename, then run `runtime diagnose`. The
    undo is renaming back, and it works only while nothing has been filed under the old
    slug.
11. **Two Change Requests.** The defect of journeys taken from a model's answer is
    captured now, in RS010, with the evidence above. CR063 closes with its slug half, and
    its enumeration half becomes its own Change Request at Debt Review.

## Questions for the Navigator

1. The eight decisions. The panel holds decisions 1 to 7, with decision 3 sharpened by
   amendment 1, and leans to paying CR224 in this story (decision 8).
2. The name: an optional `--name` on `rename`, or the name left to Desktop and said in
   the output?
3. The defect of journeys taken from a model's answer: captured now and decided at
   Scope 12's stop, as amendment 11 says, or fixed in this story from the start?
4. The deletion backups that sync to Dropbox: leave it, or capture a Change Request about
   what REFERENCE's Data at rest says?
