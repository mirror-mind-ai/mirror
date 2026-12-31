# Mirror Mind — Command Reference

Command reference, configuration, and legacy migration workflow.

- **Commands:** this document
- **System architecture, schema, and runtime model:** [docs/product/architecture.md](docs/product/architecture.md)
- **Extensions:** [docs/product/extensions/](docs/product/extensions/index.md)

---

## Running a command

Every command in this document runs through the front door, the one entry into
Mirror Mind's core. `npm install -g mirror-mind` puts it on your `PATH` as
`mirror`, the name it gives itself in its own usage lines:

```bash
mirror runtime status
```

The skills say the same thing, so what an agent runs is what you run. Two
install kinds provide the name, and `runtime status` reports which one you
have:

- **`package`** — a global npm install. The package holds the runtime subset of
  this repository with the same paths, under `$(npm root -g)/mirror-mind`;
  `npm install -g mirror-mind@<version>` and `mirror runtime update` both
  replace it in place.
- **`clone`** — a git checkout, after `npm link` once at its root. That is how
  the repository's own developers run it; the
  [development guide](docs/process/development-guide.md) has the setup.

A second command, `mirror-hook`, is installed beside it for the runtimes' hooks;
you never run it yourself. Repository tooling — tests, smokes, CI — calls
`node ts/src/frontDoor/cli.ts` directly, which is a statement about scripts, not
about what anyone is told to type.

### Help and version

`-h` or `--help` anywhere after a command prints its usage on stdout, exits 0,
and runs nothing: no database is opened, no stdin is read, no model is called.
`mirror tasks delete <id> --help` names the arguments and deletes nothing. A
subcommand that changes data, spends money, or moves the operating mode prints
its own line; one that only reads prints its family's, which lists the
subcommands. `mirror --help` alone prints every command, and `mirror --version`
(or `-V`) prints the running version.

A few commands keep their arguments as given. `mirror doorman` and the
`conversation-logger` subcommands the hooks call carry the user's own text, so
a prompt that is exactly `--help` stays a prompt; `welcome --status-line` and
`conversations append` are machine calls too. `ext <id>` hands its arguments to
the extension. `conversations imported` and `conversations skill-turns` print
their own usage.

Through v0.44.0, a help flag after a subcommand could run it. On such an
install, ask `mirror <command> --help`, with the help flag in the subcommand's
place.

## Commands

What each runtime gets from Mirror, and how well, with the version and date it was
measured on, is the [parity matrix](docs/product/specs/runtime-interface/index.md#parity-matrix).
Claude Code uses the `/mm:` prefix, Grok Build and Pi the `/mm-` prefix, and
Codex the `$mm-` prefix. In Pi, typing `/mm-` opens its command menu, which lists
each skill as `skill:mm-<skill>`: pick it there. All runtimes call the same core. A **plugin**
install (the npm package's wiring for Claude Code and Antigravity) prefixes the
plugin's name: `/mirror-mind:mm:<skill>` in the slash menu,
`mirror-mind:mm-<skill>` as the skill's own name; Grok's plugin install keeps
the bare `/mm-<skill>` and qualifies a skill only when two share a name; the
`/mm:` column below is the checkout's form.

| Pi | Codex | Claude Code | Purpose | Main Arguments |
|---------|-------|-------------|---------|----------------|
| `/mm-mirror` | `$mm-mirror` | `/mm:mirror` | Loads identity, persona, journey, and attachments for Mirror Mode | `load [--persona P] [--journey J] [--query Q] [--org]`, `log "summary"`, `journeys` |
| `mirror mirror doorman` | — | — | Internal: the one doorman — what a runtime puts before the model on a turn ([The doorman](#the-doorman)) | `--prompt "<text>" [--session-id ID]`, `--forget [--session-id ID]` |
| `/mm-build` | `$mm-build` | `/mm:build` | Builder Mode for a journey — loads context and project docs | `<slug>` |
| `/mm-explore` | `$mm-explore` | `/mm:explore` | Explorer Mode for a journey, with explicit deactivation, in-session story surfaces, and Builder handoff artifacts — preserves uncertainty before construction | `<slug>`, `deactivate`, `story show|update|clear|open|thicken|snapshot|attractors|experiment|handoff|promote` |
| `/mm-soul` | `$mm-soul` | `/mm:soul` | Soul Mode ritual entry and possible-listenings surface for inner-life listening | `[slug]` |
| `mirror mode` | — | — | Internal explicit Mirror operating mode lifecycle used by runtime skills and status bars | `activate <mode> [--journey J]`, `deactivate`, `status` |
| `/mm-identity` | `$mm-identity` | `/mm:identity` | Read and update identity directly in the database | `list [--layer L]`, `get <layer> <key>`, `set <layer> <key> [--content TEXT \| --file PATH]`, `edit <layer> <key>` |
| `/mm-consult` | `$mm-consult` | `/mm:consult` | Asks other LLMs through OpenRouter with Mirror context | `<family> [tier] "prompt"`, `credits` |
| `/mm-journeys` | `$mm-journeys` | `/mm:journeys` | Lists journeys with status | no arguments |
| `/mm-journey` | `$mm-journey` | `/mm:journey` | Shows detailed journey identity, journey path, memories, and conversations; creates, moves, renames, and deletes a journey, and files the records left under a name no journey has, stopping for your confirmation at the preview of either of the last two ([Creating, moving, renaming, and deleting a journey](#creating-moving-renaming-and-deleting-a-journey)) | `[journey]`, `update <journey> <content \| - \| --file PATH>`, `create <journey>`, `move <journey>`, `rename <journey> <new-slug>`, `refile`, `delete <journey>` |
| `/mm-memories` | `$mm-memories` | `/mm:memories` | Lists or searches memories by type, layer, and journey | `--type T`, `--layer L`, `--journey J`, `--search "Q"`, `--limit N` |
| `/mm-tasks` | `$mm-tasks` | `/mm:tasks` | Manages tasks by journey | `list`, `add "title"`, `done <id>`, `doing <id>`, `block <id>`, `delete <id>`, `import`, `sync` |
| `/mm-week` | `$mm-week` | `/mm:week` | Weekly planning | `view`, `plan "text"`, `save` |
| `/mm-journal` | `$mm-journal` | `/mm:journal` | Records a personal journal entry | `[--journey J] "text"` |
| `/mm-recall` | `$mm-recall` | `/mm:recall` | Loads a previous conversation into context | `<conversation_id> [--limit N]` |
| `/mm-conversations` | `$mm-conversations` | `/mm:conversations` | Lists recent conversations | `--limit N`, `--journey J`, `--persona P` |
| `mirror conversations append` | — | — | Atomically appends an explicit bounded user/assistant batch to one exact conversation | `--mirror-home PATH --format json`, JSON stdin |
| `mirror conversations imported` | — | — | Lists the Pi conversations an earlier version imported rather than logged, by folder, and removes the ones you name after a verified backup | `[--project TEXT]`, `remove (ID... \| --all [--project FOLDER]) [--apply]`, `--mirror-home PATH`, `--db-path PATH` |
| `mirror conversations skill-turns` | — | — | Shows the Pi user turns an earlier version stored as a skill's body, and repairs them after a verified backup | `[--apply]`, `--mirror-home PATH`, `--db-path PATH` |
| `/mm-backup` | `$mm-backup` | `/mm:backup` | Backs up the memory database | no arguments |
| `/mm-seed` | `$mm-seed` | `/mm:seed` | Seeds identity files from the active user home into the database | no arguments |
| `/mm-mute` | `$mm-mute` | `/mm:mute` | Toggles conversation logging | no arguments |
| `/mm-new` | `$mm-new` | `/mm:new` | Starts a new conversation | no arguments |
| `/mm-discard` | `$mm-discard` | `/mm:discard` | Discards the current runtime conversation from the database before quitting | no arguments |
| `/mm-consolidate` | `$mm-consolidate` | `/mm:consolidate` | Scan memories for patterns and propose consolidation | `scan`, `apply <id>`, `reject <id>`, `list` |
| `/mm-shadow` | `$mm-shadow` | `/mm:shadow` | Surface and promote shadow-layer observations | `scan`, `apply`, `reject`, `list`, `show` |
| `/mm-welcome` | `$mm-welcome` | `/mm:welcome` | Renders the state-aware welcome card on demand | no arguments |
| `/mm-release-notes` | `$mm-release-notes` | `/mm:release-notes` | Shows Mirror Mind release notes | `[latest|vX.Y.Z]`, `pending` |
| `/mm-update` | `$mm-update` | `/mm:update` | Updates the local Mirror runtime through the safe updater | no arguments |
| `/mm-help` | `$mm-help` | `/mm:help` | Lists available commands | no arguments |
| `mirror runtime` | — | — | Inspects Mirror runtime status, version, drift, backups, release notes, release promotion readiness, plans updates, and executes safe updates | `status [--mirror-home PATH] [--channel stable|main]`, `version [--start PATH] [--channel stable|main]`, `diagnose [--mirror-home PATH]`, `backup [--mirror-home PATH]`, `backup --verify PATH`, `release-notes [latest|vX.Y.Z]`, `release-notes pending [--from vX.Y.Z] [--ref REF] [--no-fetch]`, `migrate [--mirror-home PATH]`, `update --dry-run [--mirror-home PATH] [--channel stable|main]`, `update --check [--channel stable|main]`, `update [--no-fetch] [--skip-migrations] [--mirror-home PATH] [--channel stable|main]`, `update --repair-updater [--no-fetch] [--mirror-home PATH] [--channel stable|main]`, `channel [stable|main]` |
| `mirror journey` | — | — | Reads a journey, and creates, moves, renames, re-points, updates, or deletes one ([Creating, moving, renaming, and deleting a journey](#creating-moving-renaming-and-deleting-a-journey)); files the records left under a name no journey has ([Records filed under a name no journey has](#records-filed-under-a-name-no-journey-has)) | `[status] [<slug>]`, `create <slug> --description TEXT [--name NAME] [--parent SLUG] [--path DIR]`, `move <slug> (--parent SLUG \| --root)`, `rename <slug> <new-slug> [--dry-run]`, `set-path <slug> <path>`, `update <slug> (<content> \| - \| --file PATH)`, `delete <slug> [--confirm DIGEST]`, `refile [<name>... (--to SLUG \| --to-none) [--apply]]`; each `[--mirror-home PATH]` |
| `mirror conversation-logger` | — | — | Runtime conversation logging and repair utilities | `discard-current [--interface pi] [--session-id ID]`, `repair-journeys [--limit N] [--apply]`, `session-start --fast --welcome --format json [--session-id ID]` (extension-internal, see below) |
| `mirror extensions` | — | — | Lists, validates, installs, and removes a home's extensions; `install`, `uninstall`, and `sync` regenerate the home's extensions plugin, `mirror-ext-<user>`, and print the step each runtime on the `PATH` still needs ([each runtime](docs/product/specs/runtime-interface/index.md#how-an-installed-extension-reaches-each-runtime)) | `list`, `validate`, `install <id> [--extensions-root PATH] [--runtime NAME]`, `uninstall <id> [--runtime NAME]`, `sync --runtime NAME --target-root PATH`, `expose-claude --target-root PATH`, `clean-claude --target-root PATH`; each `[--mirror-home PATH]` |
| `mirror ext` | — | — | Runs an installed extension's subcommands; alone with an id, lists them and the extension's installation settings; binds its Mirror Mode context providers | `list`, `<id> [--help]`, `<id> <subcommand> [args...]`, `<id> bind <capability> (--persona <id> \| --journey <id> \| --global)`, `<id> unbind <capability> (--persona <id> \| --journey <id> \| --global)`, `<id> bindings`, `<id> migrate` |
| `/ext-review-copy` | `$mirror-ext-<user>:ext-review-copy` | `/ext-review-copy` | The reference extension, a multi-LLM copy review. After `mirror extensions install`, wire each runtime once with the step the install prints; Antigravity types `/mirror-ext-<user>:ext-review-copy`, Grok Build `/ext-review-copy` ([each runtime](docs/product/specs/runtime-interface/index.md#how-an-installed-extension-reaches-each-runtime)) | `<file> <model1> [model2] ...` |

### Journey slugs and persona ids

A new journey slug, persona id, or user name must be kebab-case: lowercase
letters, digits, and single hyphens, up to 80 characters, such as
`product-launch`. Agents put these keys into shell commands (`--journey <slug>`,
`--persona <id>`, `MIRROR_USER=<user>`), and a kebab-case key is one plain word
that a shell cannot split, substitute, or read as an option. `journey create`,
`identity set`, `identity edit`, `seed`, and `init` refuse any other new key,
write nothing for it, and name one that would work:

```text
Error: no journey was created: 'My Trip' is not a journey slug. Use lowercase letters, digits, and single hyphens, up to 80 characters, for example 'my-trip'.
```

A new journey path needs its journey, and a new persona briefing its persona:
`journey update`, `identity set`, and `identity edit` refuse one whose journey or persona
is not there.

Nothing is renamed for you: a key stored differently from how it was typed would
miss the next command that uses it. A key created before this rule keeps working
and is never rewritten. A journey's slug can be changed to one that follows the
rule, with everything that names it ([Renaming a journey](#renaming-a-journey)). Every command Mirror prints for you to run quotes the key
it carries, so such a key still arrives as one argument. An agent writing a
command of its own may not quote it, so `mirror runtime diagnose` reports each
such key as `identity_key_outside_grammar`
([CR104](docs/project/refinement/rs004-identity-resolution-fidelity/cr104-journey-slugs-are-not-validated-and-command-hints-print-them-raw.md)).

### A persona's briefing

A persona may have a briefing of its own, the identity row `persona_briefing/<id>`
keyed by the persona's id: how the persona's desk works. It is carried only on a
turn held to that persona (a host's persona Conversation), right after the
persona's section on a full load and again on a delta only when it is new or
revised. A Journey turn, a turn with no subject, and a persona the turn is routed
to never carry it. `mirror identity set persona_briefing <id>` writes it, and
refuses an id no persona has; deleting the persona deletes it
([CR238](docs/project/refinement/rs013-persona-desks-for-the-host/cr238-a-persona-has-no-briefing-of-its-own.md)).

### What a held persona sees of the journeys

The same held turn carries a `panorama` right after the persona's briefing (or
after its section, when it has none): the journeys in motion drawn as the journey
tree, each with its name, its id in backticks, its stage (up to 160 characters) and
its description (up to 120). In motion means a `**Status:**` of `active`, or no
Status line at all; a journey whose parent is not in motion is drawn as a root. A
full load always carries it; a delta carries it again, as a revision, only when a
journey in it changed. A Journey turn, a turn with no subject, a routed persona and
the terminal never carry it
([CR240](docs/project/refinement/rs014-the-territory-for-a-held-persona/cr240-a-held-persona-sees-none-of-the-journeys.md)).

### What a held persona's conversation teaches

A host's learning pass (`learnFromConversations`) learns from a conversation held
to a persona as it learns from a Journey's, once it has been quiet past the idle
rule. Its extraction is given the journeys in motion, and each memory and task is
filed under the one the model names only when it is in that list, else under no
journey; every memory carries the held persona. A conversation with neither a
journey nor a held persona is never learned from, and a Journey conversation's
extraction is unchanged
([CR241](docs/project/refinement/rs014-the-territory-for-a-held-persona/cr241-a-held-personas-conversation-is-never-learned-from.md)).

### Creating, moving, renaming, and deleting a journey

`mirror journey create`, `move`, `rename`, and `delete` run the calls Mirror Desktop
runs, so the journey tree is the same from either.

```bash
mirror journey create kobana --description "Parent journey for the Kobana products."
mirror journey create billing --description "Billing product of Kobana." --parent kobana --path ~/Code/billing
mirror journey move kia --parent kobana
mirror journey move kia --root
```

- **Create.** The description is required and has 20 to 4000 characters. Without
  `--name`, the journey is named from its slug: `kobana-mcp` becomes `Kobana Mcp`.
  `--path` takes `~` and a relative path, and must name an existing directory that
  is not a symbolic link. The command prints the next step: how to give the journey
  a project folder, or how to load it when it has one. A slug that already carried
  records gives them to the journey, and the output says so: `It took what was
  already filed under that name: 2 memories.` Nothing separates them from the
  journey's own afterwards
  ([Records filed under a name no journey has](#records-filed-under-a-name-no-journey-has)).
- **Move.** A journey moves with its child journeys, and every conversation, memory,
  task, and attachment stays filed under the journey it was. A move to where the
  journey already is says so and changes nothing.
- **Order.** A created or moved journey goes last among its new siblings. Arranging
  siblings is Mirror Desktop's.
- **Refusals.** One `Error:` line on stderr, exit 1, and nothing written: a slug that
  is taken, a journey or parent that is not there, a move under itself or under one
  of its descendants, a description too short. A command missing an argument is a
  usage error, exit 2.

`mirror journey status <slug>` reads a journey whose slug is `create`, `move`,
`rename`, `refile`, or `delete`.

#### Renaming a journey

A rename changes a journey's slug, and everything that names the journey by its
slug follows, in one transaction. It runs in one step, because it deletes nothing
and renaming back restores every reference. `--dry-run` shows the same list and
changes nothing:

```bash
mirror journey rename billing kobana-billing --dry-run
mirror journey rename billing kobana-billing
```

```text
Renamed journey 'billing' to 'kobana-billing'.

Followed:
  3 conversations
  3 memories
  1 task
  1 session
  1 child journey: 'billing-api'
  extension 'probe': the binding of capability 'context'
  the default journey (the default persona stays)
  the operating mode's journey
  1 open session's mode

Still naming 'billing':
  the seed file /Users/ana/.mirror-minds/ana/identity/journeys/billing.yaml: change its journey_id to kobana-billing, or `mirror seed` creates 'billing' again
  its document (2 mentions): edit it with mirror identity edit journey kobana-billing
  messages, titles, summaries, themes, and logs, as they were written

It may also be named by extension 'probe', in its own files or in a column other than journey and journey_id.
Its name is still 'Billing'. Mirror Desktop changes a journey's name.
1 open session loaded it. What it holds follows, but an agent there still has the old slug: tell it the new one.
Use 'kobana-billing' in every later command: 'billing' names no journey.
```

What a rename does:

- **Follows:** the journey and its journey path; its child journeys' parent; its
  conversations, memories, tasks, attachments, and sessions; its Builder and
  Explorer records; its routing descriptor and extension bindings; the default
  journey, the operating mode's journey, and every session's mode, open or closed;
  and an extension's rows that name it in a column called `journey_id` or `journey`.
  A child journey keeps its own slug.
- **Stays as written:** text that mentions the slug, such as messages, titles,
  summaries, themes, and logs, and the record of earlier journey changes. The
  journey's own document is text too: the output counts its mentions of the old
  slug and gives the command that edits it.
- **Stops applying:** a pending Plan preauthorization. It stays as written, and the
  Plan needs your approval again.
- **Unchanged:** the journey's name, which Mirror Desktop changes, and everything
  outside the database. A seed file in the home's `identity/journeys/` that names the
  old slug would make `mirror seed` create it again: the output names the file and
  the edit. An extension may keep the slug in its own files or in another column:
  the output names each extension that had a binding or rows for the journey.
- **Refused,** with one `Error:` line, exit 1, and nothing written: a journey that
  is not there; a new slug outside the [grammar](#journey-slugs-and-persona-ids); a
  new slug that is a journey; and a new slug that anything that would follow already
  holds, a closed session's mode included. A rename never merges two journeys, so
  the refusal says what holds the slug, and how to clear it when only
  [old records](#records-filed-under-a-name-no-journey-has) do:

  ```text
  Error: no journey was renamed: 'billing' is already in use, though no journey has it: held by 3 memories and 1 task. Choose another slug, or file them elsewhere first with `mirror journey refile billing --to <slug>`.
  ```

- **The same slug** says so, exits 0, and changes nothing.

After a rename the old slug names no journey, and nothing is filed under it again
([CR254](docs/project/refinement/rs010-cv22-oracle-and-port-hygiene/cr254-seven-writers-still-file-under-a-journey-that-does-not-exist.md)).
A command given the old slug refuses in one line and writes nothing: `mirror load`,
`mode activate`, `journey update`, `explore story`, `tasks add`, `journal`, and the
soul harvest's save, as Builder's commands do, and so does a call from Mirror Desktop.
A journey a model names in its answer is used only when a journey has that slug, and
what the model learned is filed where its conversation is when it answers, so a rename
in between is followed. A week's plan saved after its journey is gone keeps the task,
under no journey, and says so.

```text
Error: journey 'billing' not found.
```

Before renaming several journeys, take `mirror backup`. An agent in a session or a
Mirror Desktop window that loaded one still has the old slug: tell it the new one, or
close it. The undo is renaming back. It works while nothing is filed under the old
slug. A command that was running at the moment of the rename can leave something there,
and so can an older Mirror on the same home: `mirror runtime diagnose` notes it, and
`mirror journey refile` files it.

#### Records filed under a name no journey has

Up to v0.44, a memory or a task was filed under whatever journey the model named,
and a command filed under whatever slug it was given, whether or not a journey had
it. A home that is a year old can hold hundreds of such records. No journey shows
them, though a search with no journey still finds them; a journey created under one
of the names takes them; and a rename to one is refused. `mirror runtime diagnose`
says when a home has some.

`mirror journey refile` lists the names, and changes nothing:

```text
8 records are filed under 4 names no journey has. No journey shows them.

Their memories came from conversations of 'kobana':
  'billing'     3 memories, 1 task  "Invoice numbers restart each year"
  'kobana-api'  1 memory  "Webhook retries back off"
  To file them there:  mirror journey refile billing kobana-api --to kobana

Its memories came from more than one place:
  'old-site'    2 memories  "The landing page needs one call to action"
                from conversations of 'kobana' (1) and 'mirror' (1)

Nothing says where this came from:
  'printer'     1 task  "Buy toner"

To file a name's records elsewhere:  mirror journey refile <name>... --to <slug>
To file them under no journey:       mirror journey refile <name>... --to-none
Each shows what it would change, and changes nothing until you add --apply.
```

Beside each name are its counts and the title of its newest record. The groups say
which journey's conversations the memories came from. That is where they came from,
and not always what they are about, so nothing is filed by it: you choose. A task
does not record its conversation, so a name with only tasks says nothing.

With names and a destination, it shows what would change and prints the command that
does it, the same with `--apply`:

```bash
mirror journey refile billing --to kobana-billing
mirror journey refile billing --to kobana-billing --apply
```

```text
Filed under 'kobana-billing': 3 memories and 1 task.
Nothing is filed under 'billing' any more.
Archive: /Users/ana/.mirror-minds/ana/backups/memory_20261228_182713.zip (verified)
3 names no journey has are left. To list them, run: mirror journey refile
```

- **Together.** Everything under a name goes to one place, in one transaction: its
  memories, conversations, tasks and sessions, and an extension's rows in a column
  called `journey_id` or `journey`. What stayed behind would file new records under
  the name again.
- **Only where a record is filed changes.** No record is deleted or rewritten, and
  text that mentions the name keeps it.
- **`--to-none`** leaves the records under no journey, where a search still finds
  them. A conversation left under none is not learned from.
- **The way back is the archive.** It is made and verified before anything changes.
  Afterwards nothing tells the records apart from the journey's own. Each run that
  files makes one, so give the names that go to one place in one command.
- **Refused,** with one `Error:` line, exit 1, nothing changed and no archive made: a
  name that is a journey, or that nothing is filed under; a destination that is no
  journey; what only a journey can have, such as an explorer story or an attachment,
  under `--to-none` or where the journey already has its own; and a name that holds an
  extension's binding, a routing descriptor, or a child journey, which do not move.
- **Any name can be given.** Mirror quotes it in the commands it prints. One that
  begins with a dash goes after `--`:
  `mirror journey refile --to kobana -- --help`.

When the slug you want for a journey is one of these names, file its records under
that journey first, and then rename it:

```bash
mirror journey refile billing --to kobana-billing --apply
mirror journey rename kobana-billing billing
```

In an agent session, the `mm-journey` skill shows the list, shows what a choice of
yours would change, stops, and files only on your confirmation. It does not choose
for you ([CR250](docs/project/refinement/rs010-cv22-oracle-and-port-hygiene/cr250-records-are-filed-under-names-no-journey-has.md)).

#### Deleting a journey

Deletion takes two runs. The first changes nothing:

```bash
mirror journey delete billing
```

```text
Journey 'billing': nothing has changed. Deleting it would change this.

Deleted:
  the journey 'billing'
  1 conversation
  3 memories
  1 task
  1 message
  2 consolidations drawn from its memories

Deleted from extensions:
  extension 'probe': the binding of capability 'context'

Kept:
  1 memory of another journey came from these conversations; it stays, and stops pointing at the deleted conversation
  1 accepted consolidation already changed your identity or another journey's memories. That change stays.

No longer naming the journey:
  the default journey (the default persona stays)

If this conversation is one of the journey's, it is deleted too, with whatever is added to it before then. So more messages can be deleted than are counted here.

Mirror first takes a snapshot of the whole database, in /Users/ana/Dropbox/ana/backups, and never removes it.
That folder is outside this home: its backups/ leads there.
7 archives made there since this journey began hold it too. Each is removed 30 days after it was made.

If you are an agent, stop here: show this to the person, and run the command only when they confirm.

To delete exactly this, run:
  mirror journey delete billing --confirm b17bb6399fbb6cd72b18609f1ff30215b42573df20b3dded95760af32fb03dda
```

The second run is the command the first one printed. It carries a digest of the records
that were shown, so it deletes those and nothing else: if one was added, removed, or
changed since, it refuses, deletes nothing, and asks for the preview again. No flag skips
the preview. In an agent session, the preview tells the agent to stop, and the
`mm-journey` skill runs the command only on your confirmation.

A conversation may go on in between. It is still the same conversation, and it goes with
what was added to it since, so the receipt can count more messages than the preview did.
Both say so ([CR260](docs/project/refinement/rs010-cv22-oracle-and-port-hygiene/cr260-a-deletions-receipt-counts-more-than-its-preview.md)).
So a journey can be deleted from a session that has it loaded, and the session goes on
with no journey
([CR253](docs/project/refinement/rs010-cv22-oracle-and-port-hygiene/cr253-a-journeys-deletion-is-confirmed-by-counts.md)).

What a deletion does:

- **Deleted:** the journey and its journey path; its conversations with their
  messages and provider calls; its memories, tasks, attachments, and sessions; every
  consolidation drawn from one of its memories, pending, accepted, or rejected; its
  Explorer and Refinement work; its routing descriptor; its extension bindings; and
  an extension's rows that name it in a column called `journey_id` or `journey`.
- **Kept:** another journey's record that pointed at something deleted. It stays and
  stops pointing at it. A memory filed under another journey that came from a
  deleted conversation is one. What an accepted consolidation had already changed
  stays too, when it changed your identity or another journey's memories. A merged
  memory filed under the deleted journey is that journey's own, and goes with it.
- **Cleared:** the default journey, the operating mode's journey, and an open
  session's mode stop naming it. The default persona and the mode stay.
- **Kept as history:** a closed session's mode, and any text that mentions the slug.
- **Untouched:** the journey's project folder, and every other file on disk.
- **Refused:** a journey with child journeys. Move or delete them first.

Before it deletes, Mirror takes a snapshot of the whole database in the home's
`backups/` folder, and the receipt names the file. Mirror never removes it. So the
journey is still in that snapshot, and in the archives made while it existed, until you
remove the one and the others are 30 days old. Both runs name the folder these copies
are really in. In the example `backups/` is a link into a synced folder, so the first
run also says that the folder is outside the home
([Data at rest](#data-at-rest)).

Outside those copies, the words go with the records
([CR255](docs/project/refinement/rs010-cv22-oracle-and-port-hygiene/cr255-a-deleted-journeys-words-stay-in-the-database-file.md)).
Mirror overwrites what it deletes in the database file, and builds the memories' search
index again from the ones that stay, so a copy made afterwards does not hold them. Two
things can stay for a while. When another window is in the middle of a read, the file is
overwritten at Mirror's next write. And a fragment that an earlier version left in the
file's free space is there until SQLite writes over it.

A journey created later under the same slug starts clean: it takes no binding and no
descriptor from the deleted one
([CR202](docs/project/refinement/rs010-cv22-oracle-and-port-hygiene/cr202-a-deleted-journey-leaves-its-extension-bindings-behind.md)).
A binding or descriptor left by a deletion made before this is reported by
`mirror runtime diagnose` as `orphaned_journey_reference`.

### Session open envelope (extension-internal)

```bash
mirror conversation-logger session-start --fast --welcome --format json [--session-id ID]
```

One process for what the Pi `mirror-logger` extension used to do in three:
unmute and reset session orientation (`session-start --fast`), then render the
welcome card and the status line that read that orientation. Stdout is one
JSON line:

```json
{"schemaVersion":"1.0.0","sessionStart":"Conversation logging ACTIVE. Maintenance deferred.","welcome":"…","statusLine":"…"}
```

`welcome` and `statusLine` are byte-identical to `mirror welcome` and
`mirror welcome --status-line` minus the trailing newline, and `""` when
`MIRROR_WELCOME=off`. A render failure after the write still emits the
envelope with the failed field empty; the unmute is never lost. `--welcome`
requires `--fast` and `--format json` (exit 2 otherwise).

**This envelope is for the extension, not for skills.** No `SKILL.md` may
name it; `checkSkillCommandParity.ts` refuses it. A skill wanting the card
runs `mirror welcome`. (CV9.E2.S32)

## Explicit Conversation Append

```bash
mirror conversations append \
  --mirror-home <home> --format json < payload.json
```

The request is a strict JSON object with `schemaVersion: "1.0.0"`, one complete
`conversationId`, its exact `journeyId`, a bounded ASCII `sourceInterface`, and
1–20 externally identified user/assistant messages. Each message supplies
`id`, `role`, non-empty `content`, timezone-aware RFC 3339 `createdAt`, and an
optional caller-owned metadata object. Message IDs match exactly
`[A-Za-z0-9][A-Za-z0-9._:-]{0,127}`. The CLI reads at most 262,145 bytes for a
262,144-byte payload limit; content is limited to 51,200 UTF-8 bytes per message
and the complete persisted metadata envelope to 4,096 UTF-8 bytes.

Mirror resolves only the complete conversation ID and checks exact Journey
equality. It does not inspect or mutate runtime sessions, infer an active
conversation, reopen an ended conversation, or run extraction and other semantic
refreshes. One storage-owned `BEGIN IMMEDIATE` transaction classifies all IDs,
rejects every conflict, inserts only missing rows, and commits once. Identical
retries return `existing`; divergent or cross-conversation ID reuse rejects the
whole batch.

Idempotency compares caller metadata by **JSON value, not by stored bytes**.
JSON has a single number type, so `1` and `1.0` are the same value and a retry
carrying either is `existing` rather than `idempotency_conflict`. Booleans are
never equal to numbers: `true` and `1` remain a conflict. A retry only
classifies; it never rewrites the metadata already stored. Any other difference
in role, content, timestamp, target conversation, or metadata value still
rejects the whole batch.

Success and expected failure are compact bounded JSON. Success receipts contain
only conversation/Journey identity, counts, and validated message IDs with
`inserted` or `existing` state. Failure reasons are
`malformed_request`, `unsupported_schema_version`, `limit_exceeded`,
`conversation_not_found`, `journey_mismatch`,
`duplicate_request_message_id`, `idempotency_conflict`, and
`persistence_failure`. Receipts never echo message content, caller metadata,
private paths, environment values, or raw exceptions.

## Imported Pi Conversations

```bash
mirror conversations imported [--project TEXT]
mirror conversations imported remove (ID ... | --all [--project FOLDER]) [--apply]
```

Until v0.36.1, session maintenance copied Pi session files into the home and
imported each as a closed conversation; on a machine with more than one home,
each home took the others' sessions. Since v0.36.1 nothing is imported (CR153).
This command shows what an earlier version imported, and removes what you name
(CR154).

An import is a Pi conversation that started at or after its own last message: the
import stamped `started_at` when it copied the session and `ended_at` from the
session's last message. Both timestamps must carry a zone; a conversation with a
zone-less timestamp is never treated as an import.

The listing is read-only. It gives the totals and one line per folder, the
directory the session file lived in (from the path the home stored, with Pi's
wrapping dashes removed; no Pi file is read), with how many conversations were
imported from it and how many Pi sessions this home logged live from it. Imports
from a folder where the home logged nothing live are most likely another home's;
in a home made by copying another, the copied rows count as its own and blur that
number. Imports with no session row are listed as `(unknown)`. `--project TEXT`
narrows the listing to the folders whose name contains TEXT and lists their
conversations, newest import first.

`remove` names conversations by id (the full id, or a prefix of at least eight
characters that matches exactly one conversation), or `--all`, optionally narrowed
to one folder by `--project FOLDER`, written exactly as the listing prints it. A
live conversation, an unknown id, an ambiguous or too-short prefix, or a folder
with no imports refuses the whole command (exit 1), and nothing is removed. Every
option is declared: an unrecognized one is refused with the usage (exit 2) before
the database opens.

Without `--apply`, `remove` is a dry run: it prints what it would remove and the
exact command that applies it, to the same home. With `--apply` it takes the
dated archive in `<mirror home>/backups/`, verifies it, and refuses if either
fails; then, in one transaction, it decides the set again (refusing if it changed)
and removes each import with its messages and its session row. Memories and
provider-call records that named a removed conversation are kept, unlinked. The
report names the backups that still hold copies: the dated archives made since the
earliest removed import (removed after 30 days) and the front door's pre-write
backup (replaced by the next write). Nothing deletes them but you.


## Pi Skill Turns

```bash
mirror conversations skill-turns [--apply]
```

Pi expands a skill into its body before Mirror's extension sees the prompt, and until
CR160 the extension logged that: a skill picked from Pi's menu, or typed as
`/skill:<name>`, was stored as `<skill name="…" location="…">` and the skill's body,
as if you had said it. Since CR160 a skill invocation is not recorded, and a Mirror
question is recorded as the question. This command repairs what an earlier version
stored.

It finds Pi's whole skill wrapper in the user turns of Pi conversations only, and the
same wrapper where the old logger cut it at 50,000 characters. It applies the rule
Mirror logs by: a Mirror question keeps its question; any other skill turn is
removed, its arguments with it; a conversation left with no user turn is deleted, its
memories and provider-call records kept, unlinked; a title that came from a block is
rebuilt from the first remaining user turn that is not a command, provisional.
Replies, summaries, and embeddings stay.

Without `--apply` it is a dry run: by skill, how many rows keep their question and
how many go; each conversation it would delete, with its message count; how many
titles it would rebuild; and the command that applies it. With `--apply` it takes the
dated archive in `<mirror home>/backups/`, verifies it, and refuses if either fails;
then, in one transaction, it decides again (refusing if anything changed) and
repairs. Run it once every Pi session on the home has restarted on a version that
carries CR160: a session that has not keeps writing skill bodies, and running the
command again repairs those too. Every option is declared: an unrecognized one is
refused with the usage (exit 2) before the database opens.
## Operating Mode Lifecycle

```bash
mirror mode [--session-id ID] activate "Builder Mode" --journey <slug>
mirror mode [--session-id ID] status
mirror mode [--session-id ID] deactivate
```

Operating mode lifecycle is a small runtime state surface used by Mirror skills
and status bars. It records the currently active operating lens, such as Builder
Mode or Explorer Mode, plus the active journey when present. When a runtime
session id is available, operating mode is session-scoped so simultaneous Pi
sessions do not overwrite each other's footer state. CLI-only calls retain a
global fallback. Mode activation and deactivation are semantic operations.
Rendering the Pi status line and clearing stale UI are internal effects of that
lifecycle.

Operating mode is what the status line and `mode status` show. Builder lifecycle
commands do not use it to choose a journey. Each takes `--journey <slug>`, or
binds to the Builder Mode of an active session named with `--session-id` or
`MIRROR_SESSION_ID`. With neither, it refuses with `requires a journey` before
reading a cursor or writing a file. An agent shell names no session, so the
Builder skill passes `--journey` on every command. See
[Troubleshooting](docs/process/troubleshooting.md#a-builder-command-refuses-with-requires-a-journey).

The user-facing mode skills are `/mm-mirror`, `/mm-build`, `/mm-explore`, and
`/mm-soul`. The internal lifecycle command exists so Mirror can activate and
leave explicit lenses through contained operations. Users are never in "no
mode": when an explicit lens is deactivated, Mirror returns to Mirror Mode,
preserving journey context when one remains active.

`mirror mirror load` activates `◌ Mirror Mode`. `mirror build load <slug>`
activates `■ Builder Mode` for the selected journey. `mirror soul load [slug]`
activates `☾ Soul Mode` and renders the ritual entry surface without opening a
rite or writing to the journal. `mirror soul listen` renders situated Possible
Listenings; `mirror soul rite self|shadow` renders listening-lens surfaces;
`mirror soul fruit set|show|clear` manages one Fruit In Maturation; `mirror soul
harvest set|show|save|decline` closes and optionally saves one harvested fruit;
and `mirror soul prompt self` composes Self Voice with the user's `self/soul`
identity layer. `mirror explore load <slug>` activates `△ Explorer Mode` for the selected journey and resumes the active
durable Exploratory Story when one exists. `mirror explore story show|update|clear
<slug>` manages the current Exploratory Story; `clear` archives the active story
so it is no longer current but remains historical evidence. `mirror explore story
list|archive <slug>` shows durable Explorer Story visibility and archives the
active story explicitly. `mirror explore story open|thicken|snapshot <slug>`
renders the first visible Explorer story surfaces while persisting durable state.
`mirror explore story attractors|experiment <slug>` records visible attractors and
small experiment proposals inside the current durable story state without
activating Builder. `mirror explore story handoff <slug>` writes the Builder
transfer document set under `docs/project/explorations/<exploratory-story-slug>/`
when the journey has a project path, including `index.md`,
`exploratory-story.md`, `handoff-info.md`, and `product-design-proposal.md`. It can
attach reviewed source conversations with `--source-conversation <id>` or
`--source-conversation <id>:<role>`, and can write a privacy-obfuscated
`full-conversation.md` only when `--include-full-conversation` is passed.
`mirror explore story promote <slug>` marks the durable story promoted and enters
Builder only after an explicit handoff exists. Required Explorer story surfaces
are wrapped with `[[MIRROR_REQUIRED_SURFACE_BEGIN:<surface-id>]]` and
`[[MIRROR_REQUIRED_SURFACE_END:<surface-id>]]` markers so runtimes can distinguish
product surfaces from ordinary command output; the marker lines are not
user-facing copy. `mirror explore deactivate` is the Explorer-specific exit
operation and returns the runtime to Mirror Mode semantics
while preserving sticky journey context. Deactivation clears only the explicit
active mode state; it does not erase sticky persona/journey defaults or rewrite
conversation history.

`mirror welcome --status-line [--session-id ID]` includes active mode context when present.
Pi renders it through its extension. On Claude Code the user wires it once, since a
plugin cannot carry a status line: this command, as `statusLine.command` in
`~/.claude/settings.json`
([Getting Started](docs/getting-started.md#mirrors-status-line-in-claude-code); Claude
Code 2.1.310, CV21.DS11.US2):

```bash
mirror welcome --status-line --session-id $CLAUDE_CODE_SESSION_ID
```

Without `--session-id` the line shows no Claude Code session's mode, because a mode is
bound to its session. With a mode active:

```text
◇ alisson-vale · Explorer Mode on ■ Builder Mode · ✓
```

When Builder Mode is deactivated while journey context remains active, the
status line returns to Mirror Mode:

```text
◇ alisson-vale · Explorer Mode on ◌ Mirror Mode · ✓
```

When no journey context is active it still shows the default mode:

```text
◇ alisson-vale · ◌ Mirror Mode · ✓
```

## The doorman

```bash
mirror mirror doorman --prompt "<the turn's prompt>" [--session-id ID]
mirror mirror doorman --forget [--session-id ID]
```

One decision in the core (`ts/src/mirror/doorman.ts`, CV9.DS8), called by every
runtime that can carry context to the model before it answers: in process by Claude
Code's and Codex's inject hook and by Antigravity's `PreInvocation`, and as this
command by the Pi extension. Given the prompt and the session's state it prints
nothing, the full folder, or a delta, by one policy:

1. **The explicit Mirror form** opens the prompt (`/mm-mirror …`, `/mm:mirror …`, and
   the plugin spellings): the full folder `mirror mirror load --query` builds, under
   the delivered line; the session is marked active by its id.
2. **Mirror Mode active, an ordinary turn:** the turn's persona is routed by its
   subject (below), and a turn may have none; a persona whose section the
   conversation does not hold yet has it delivered. Up to five memories scoring at
   least 0.4 on the semantic score, not delivered earlier in the session, and the
   attachments above 0.4 follow. The identity layers are not repeated.
3. **Mirror Mode not active:** nothing — no provider call, no write, no database
   snapshot.

Mirror Mode is active for a session when its `mirror_active` flag is set and its
operating mode (the session's own, else the global one) is Mirror Mode
(CV9.DS8.US4). `mirror mirror deactivate`, which `/mm-new` runs, clears the flag;
switching to Builder, Explorer, or Soul Mode changes the mode, so those turns get
nothing while the flag stays set. A skill invocation other than the Mirror form gets
nothing even in Mirror Mode: it is a command, not a question (CV9.DS8.US5).
`--forget`, which the Pi extension runs when Pi compacts the session, makes the next
ordinary turn in Mirror Mode full again, since the folder in the transcript is now a
summary, and starts the list of delivered memories over (CV9.DS8.US5). Without an
embedding (no provider, or the call failed) the memory search falls back to the
lexical index, with no threshold, and the attachments are skipped.

Every turn Mirror Mode is active opens with one line the model reads, even when
nothing follows it; it carries the persona and the signature rule across the
conversation:

```text
=== mirror context delivered by the runtime for this turn: full — answer as the mirror; sign ◇ cfo ===
=== mirror context delivered by the runtime for this turn: delta (persona: writer · journey: mirror) — answer as the mirror; sign ◇ writer ===
```

The session is the one named: `--session-id`, else `MIRROR_SESSION_ID`, else
`CLAUDE_CODE_SESSION_ID`, else `CODEX_SESSION_ID` — the same reader `mirror mirror
load` uses, so on Pi, Claude Code, and Codex a load the model runs by itself marks the
session the runtime's hooks write (CV9.DS8.TS1). On Antigravity the model's own
commands cannot name the session yet (CR169). The doorman never guesses a session.

What a turn costs, and where it is counted:

| Turn | Doorman | Model calls | `llm_calls` |
|------|---------|-------------|-------------|
| Mirror Mode off, ordinary | nothing | none | — |
| explicit form | full folder | reception (when `MEMORY_RECEPTION` is on), one persona-routing call and, when there are attachments to score, the query's embedding, as `mirror load --query` | as `mirror load` writes them |
| Mirror Mode on, ordinary | delta | one embedding, shared by the memory and attachment searches, and one persona-routing call made beside it | one row `role = embedding`, one row `role = persona_routing` |

A turn's persona is routed by its subject (CR203): a Decisions model chooses among the
personas and says whether the subject belongs to any of them, and its choice is taken only
at or above a threshold. Otherwise the turn takes the persona its Journey names as
`default_persona` in the Journey's metadata, or none. A turn never inherits the session's
persona, and any routing failure (no key, a timeout, a malformed answer) is a turn with no
persona, whose delivered line tells the model not to sign. A persona named with
`mirror load --persona` is not routed.

The delta's memory search writes no reinforcement (`memory_access_log`): the doorman
searches on the system's behalf on every turn, and a turn's injection must not raise a
memory's rank for the next. Every ranked memory's scores go to `front-door.log` as numbers
(`doorman memory_scores=… memory_semantic=…`), content-free, the ones under the
threshold included; US5 set the threshold from them.

## Runtime Self-Update

The `runtime` subcommands operate in three layers: inspection (read-only), backup (preparatory), and update (planning and execution). They were designed to be composed in this order before any code or database mutation happens. See [Runtime Repair Policy](docs/process/runtime-repair-policy.md) for the rules that govern safe repairs.

### Recommended flow

```bash
# 1. Confirm the runtime is healthy
mirror runtime status

# 2. Classify any drift the status surfaces
mirror runtime diagnose

# 3. Check whether a new version is available
mirror runtime update --check

# 4. Plan the update locally
mirror runtime update --dry-run

# 5. Execute the update through the safe pipeline
mirror runtime update
```

Each command exits non-zero when state is not safe enough for the next step.

**A package install of v0.45.0 or earlier cannot update itself on npm 12.** `runtime update` stops with `no dist-tag 'stable'`, and the welcome card never announces a version, because that updater reads only npm 11's answers. Update it once with npm itself:

```bash
mirror runtime backup --verify
npm install -g mirror-mind@latest
```

### Inspection

#### `runtime status`

```bash
mirror runtime status [--mirror-home PATH] [--channel stable|main]
```

Reports version, how Mirror is installed (`Install: clone (<path>)`, or `Install: package (mirror-mind@<version>)` with its `Install root:`), repository and git state for a clone (`Repository: none (package install)` for a package, which is not graded as a git tree), mirror home, database, core migration health, installed extensions, extension health, the home's generated extensions plugin when it has one (`Extensions plugin: mirror-ext-<user> <version> (<n> skills)`, CV21.DS5.US2), clone role, update channel, Node version, and environment. Exits `attention needed` when the git tree is dirty, the mirror home is not configured, core migrations are missing or unknown, or installed extension migrations are pending, drifted, or unknown. The install kind is read from where the front door lives, with nothing spawned: a checkout by its `.git`, a package by the global layout (`<prefix>/lib/node_modules/mirror-mind` with `<prefix>/bin/mirror` linked into it). When neither is found, `Install: unknown (<reason>; looked up from <path>)` names the front door path the detector walked up from, so a path that is spelled wrong is visible in the report.

It answers for the install that is running, from any directory. A clone's repository, git state, clone role, and update channel are its own checkout's, and the channel is the one `runtime channel` reports. A package reports `Clone role: none (package install)`. An install that cannot be identified inspects no repository, and its git rows say why. Git runs only in the install's own checkout, never in the current directory, whose `.git/config` could name a command for git to run.

#### `runtime version`

```bash
mirror runtime version [--start PATH] [--channel stable|main]
```

Reports the installed version, the install (as `runtime status` does), repository, branch, commit, clone role, and update channel. Local and offline. Without `--start`, the repository rows are the install's own, as in `runtime status`, from any directory. `--start PATH` inspects the repository at PATH instead, its branch, commit, clone role, and channel markers included. It is the one way these commands run git in a repository the install does not own, by explicit request. The install line is where the front door lives regardless of `--start`.

#### `runtime diagnose`

```bash
mirror runtime diagnose [--mirror-home PATH]
```

Classifies attention-needed drift into stable finding codes (`git_dirty`, `core_migration_pending`, `core_migration_unknown`, `extension_migration_pending`, `extension_migration_unknown`, `extension_migration_checksum_drift`, `extension_manifest_invalid`, `database_missing`, `mirror_home_missing`, `identity_key_outside_grammar`, `orphaned_journey_reference`, `archive_overdue`; for the home's extensions plugin, `ext_plugin_codex_cache_stale`, `ext_plugin_agy_copy_stale`, `ext_plugin_grok_copy_stale`, `ext_plugin_claude_link_dangling`, `ext_plugin_grok_copies_duplicated`, each naming the one command that brings the runtime level). Each finding carries severity, subject, recommendation, and a repair route. Read-only. It grades the install's own checkout: run inside another project, it reports none of that project's files.

It also knows the plugin wiring (CV21.DS4.TS6). Codex copies the plugin into a versioned cache (`$CODEX_HOME/plugins/cache/mirror-mind/mirror-mind/<version>`, default `~/.codex`), so an npm update changes the install but not that copy: when the newest cached version is behind the installed one, diagnose reports `codex_plugin_cache_behind` (severity: warning) naming both versions and the level-up command — `codex plugin add mirror-mind@mirror-mind`, the re-add, because Codex 0.163.0 has no plugin-update verb. Claude Code links the plugin in place (`~/.claude/skills/mirror-mind`); a link whose target no longer reads is `claude_plugin_link_dangling` (severity: warning) with a relink route. Grok Build copies the plugin too, under `$GROK_HOME/installed-plugins/` (default `~/.grok`), keyed by the install path's spelling, and `grok plugin update` leaves a local copy as it is (CV21.DS10.US1, grok 1.0.62): a copy behind the installed version is `grok_plugin_copy_behind` (severity: warning), repaired by `grok plugin uninstall mirror-mind --confirm && grok plugin install "<pkg>/plugins/mirror-mind" --trust` with the install's own path; two copies — a plugin installed again from a differently spelt path — are `grok_plugin_copies_duplicated` (severity: warning), uninstalled until one remains and then reinstalled; the rule link `~/.grok/rules/mirror-mind.md` whose target no longer reads is `grok_rules_link_dangling` (severity: warning), relinked or removed. Antigravity stages a copy as well, under `~/.gemini/config/plugins/mirror-mind/`, and an update leaves it as it was (CV21.DS11.TS4, agy 1.4.7): a copy behind the installed version is `agy_plugin_copy_behind` (severity: warning), repaired by `agy plugin install "<pkg>/plugins/mirror-mind"` with the install's own path, the line `mirror init` prints; installing again replaces the copy. Absence is not drift: a machine with no Codex cache, no Claude link, no agy copy, and no Grok copy or rule reports none of them.

Beside its findings it prints notes: something true of the home and worth knowing that nobody has to repair. A note is not counted, and neither the status nor the exit code turns on it. There are two. `backups_outside_home`: the home's `backups/` leads outside the home, and it names the folder every copy of the database goes to ([Data at rest](#data-at-rest)). `records_under_unknown_journeys`: how many records are filed under names no journey has, and under how many names, which it never prints ([Records filed under a name no journey has](#records-filed-under-a-name-no-journey-has)).

### Backup

```bash
mirror runtime backup [--mirror-home PATH]
mirror runtime backup --verify PATH_TO_BACKUP.zip
```

A backup archive holds one member, `memory.db`: a consistent snapshot of the database as committed, in WAL mode, taken with `VACUUM INTO` and checked before it is written. The snapshot is staged in a private directory under the OS temp dir, never in the backups directory, so a backup needs free temp space about the size of the database; `TMPDIR` moves it, and a backup that cannot stage it fails with `backup: no archive was written:` and the reason. Archives written before CR061 may also carry `memory.db-wal` and `memory.db-shm`. Verification checks that the zip is readable, holds `memory.db` and nothing but SQLite's own files, and has no unsafe archive paths, then extracts `memory.db` and runs `PRAGMA quick_check` on it. Recovery is manual in this version: stop active runtime sessions, move current database files aside, extract the backup into the Mirror home, and rerun `runtime status`. The [troubleshooting guide](docs/process/troubleshooting.md#recovery--restore-a-dated-archive) has the commands.

Mirror also makes this archive on its own, before a command writes, once the newest one is more than 20 hours old ([Data at rest](#data-at-rest)).

### Update planning

#### `runtime update --check`

```bash
mirror runtime update --check [--channel stable|main]
```

For a clone, queries the configured upstream branch through `git ls-remote`. May contact the network, but does not fetch, pull, change refs, back up, migrate, or modify files. Reports `up_to_date`, `update_available`, `local_ahead`, `diverged`, `no_upstream`, or `unknown`.

On the `stable` channel, this check remains intentionally conservative: it can know a remote commit is available, but it does not fetch release-note files. When release details are not already available from local refs, the output says so and points to the preview and update commands.

For a package, asks the registry for the package's dist-tags (`npm view mirror-mind dist-tags`) and reports the installed version, the channel's version, and the availability: `up_to_date`, `update_available`, `channel_behind` (the channel's version is lower than the installed one — a downgrade, which `runtime update` refuses because migrations do not run backwards; the check names the channel that carries the installed version), or `unresolved` (no registry, no such tag, a tag whose value is not a plain version, or an answer from npm with no tag in it). Nothing is installed.

#### `runtime update --dry-run`

```bash
mirror runtime update --dry-run [--channel stable|main]
```

Plans an update from local refs only. Reuses `runtime status` as the safety gate. Reports whether a real update would be a no-op, pull known remote commits, or require manual reconciliation because the branch is ahead, diverged, dirty, or missing an upstream. Does not contact the network.

When the channel is `stable` and the local upstream ref contains release notes newer than the installed version, the dry-run shows a release-aware notice with version, title, digest, and the concrete preview/update commands. If release notes are unavailable locally, the dry-run falls back to commit-oriented wording.

#### `runtime channel`

```bash
mirror runtime channel
mirror runtime channel stable|main
```

Shows the channel this install follows, with its source, or sets it. The file is the install kind's own: a clone's `.mirror-update-channel` at the checkout root (gitignored, so the tree stays clean), a package's `update-channel` beside the user's config file (`${XDG_CONFIG_HOME:-~/.config}/mirror/`, created `0700` if `init` has not run). Anything other than `stable` or `main` is refused with exit 2 and nothing is written; an install the updater cannot identify has nowhere to keep a channel and says so with exit 1. Setting the channel does not update: it decides what the next `runtime update` follows.

### Release notes

```bash
mirror runtime release-notes [latest|vX.Y.Z]
mirror runtime release-notes pending [--from vX.Y.Z] [--ref <git ref>] [--no-fetch]
```

Reads narrative release notes. `latest` and explicit versions read `docs/releases/` in the running install's own tree, whatever the current directory.

`pending` lists every release newer than the installed version, for the install that is running and never for the current directory's project:

- **A clone** reads `docs/releases` at its channel's ref in its own checkout, `origin/<channel>` for the channel `runtime channel` shows, after fetching that ref. The fetch updates only remote-tracking refs; it does not merge, check out, migrate, or modify the working tree. `--no-fetch` reads the ref as last fetched. `--ref` names another ref, such as `HEAD` for a local check before a release is published; a ref that begins with `-` is refused.
- **A package** asks the npm registry which version its channel's dist-tag points to, as `runtime update --check` does. When that version is newer, it fetches that version's tarball with `npm pack --ignore-scripts`, reads the notes from it in memory, and removes it; otherwise nothing is downloaded. A package keeps no copy of its channel, so `--no-fetch` cannot answer, and `--ref` is refused with exit 2.

When no source answers (a failed fetch, a ref or dist-tag that does not resolve, an unreachable registry, an install that cannot be identified), it prints `Pending releases: unknown` with a `Reason:` line and exits 1. `Pending releases: none` means a source answered and holds nothing newer. Use `--from` to simulate an older installed version or support a user report without mutating package metadata.

Examples:

```bash
mirror runtime release-notes latest
mirror runtime release-notes v0.10.5
mirror runtime release-notes pending
mirror runtime release-notes pending --from 0.9.0
mirror runtime release-notes pending --from 0.9.0 --ref HEAD --no-fetch
```

### Release promotion doctor

**Moved out of the product command surface (CV22.DS10.US2).** `runtime release-doctor`
no longer exists as a Mirror command: it needs a git checkout, a clean tree, and local
tags, which an installed user does not have. It is maintainer tooling now, and the front
door answers the old name with its [cutoff](docs/releases/pending-cutoffs.md#release-tooling-leaves-the-product-command-surface).

```bash
npm run release:doctor -- --target vX.Y.Z [--stable origin/stable]
```

Runs a read-only preflight before stable promotion. The doctor checks repository availability, clean git state, package version, release-note file and heading, release index link, release tag state, and stable ref relationship. It prints `pass`, `warn`, and `fail` checks. Warnings keep the command exit code at zero because a pre-promotion state may legitimately lack a tag or stable fast-forward; failures exit non-zero. The command does not fetch, tag, merge, push, edit files, back up, migrate, or modify refs.

### Stable release promotion

**Moved out of the product command surface (CV22.DS10.US2)**, with `release-doctor` and
for the same reason: it needs tags, a `stable` branch, and push rights. The front door
answers the old name with its cutoff, *before dispatch*, so a stray `--push` reaches
nothing.

```bash
npm run release:promote -- --target vX.Y.Z --dry-run
npm run release:promote -- --target vX.Y.Z
npm run release:promote -- --target vX.Y.Z --push
```

Promotes a release to the stable channel through a controlled path. The command runs the release doctor first and blocks on failures, then runs `npm publish --dry-run --tag stable` **before the tag**: it packs the tree and reports what would be published, and publishes nothing. With npm 11 it also reads the registry, and refuses a version already published. A tarball that cannot be built stops the promotion before a tag exists for it. Dry-run prints planned stages without creating tags, moving branches, pushing, or running npm at all. Local promotion creates the missing target tag at `HEAD` or reuses an existing tag already at `HEAD`, then creates or fast-forwards the local `stable` branch to `HEAD`. Remote publication happens only with `--push`, which pushes the tag and stable branch to `origin` with git's 120-second network timeout. A failed push shows git's message under its step. Its recovery says what is at `HEAD` locally and what reached the remote, and that a push that timed out may have landed anyway, while a rejected one fails again until its cause is resolved. It then gives two ways to finish: the re-run with the failed run's own `--remote` and `--stable`, which ends with the publication steps, or the pushes that are left. The last two steps are always a printed plan for the npm publication, which the command never runs: publication is a separate gate. `publish` names the trusted publisher's route: dispatch `.github/workflows/publish.yml` on the tag with `dist_tag=stable`, approve the `release` environment, then `npm stage approve <id>` with 2FA. For a version already on the registry, it names `npm dist-tag add mirror-mind@<version> stable` instead. `latest dist-tag` makes the release what `npm install -g mirror-mind` installs. Once the version is public under `stable`, run `npm dist-tag add mirror-mind@<version> latest` with 2FA, then `npm view mirror-mind dist-tags`, which must show `latest` and `stable` at the version. Under any other `--stable` channel, the step says `latest` stays where it is. The workflow refuses any `dist_tag` other than `stable` (a release) or `next` (a rehearsal), and its run summary prints the remaining steps with the version filled in. The command does not fetch, force-push, rewrite existing tags, bump versions, write release notes, create GitHub Releases, publish to npm, back up, migrate, or update production clones.

After `npm run release:promote -- --push` succeeds and CI is green, publish the matching GitHub Release on the same tag:

```bash
gh release create vX.Y.Z \
  --title "vX.Y.Z — Release Title" \
  --notes-file /tmp/mirror-release-notes.md \
  --latest
```

Use `gh release edit vX.Y.Z ... --latest` if the GitHub Release already exists. The notes body should come from `docs/releases/vX.Y.Z.md` with the YAML frontmatter removed.

### Update execution

```bash
mirror runtime update [--no-fetch] [--skip-migrations] [--mirror-home PATH] [--channel stable|main]
mirror runtime update --repair-updater [--no-fetch] [--mirror-home PATH] [--channel stable|main]
```

Executes the safe update pipeline. Stages run in order and the first failure stops execution:

The updater first identifies **how Mirror is installed**, from where the front door
itself lives — never from configuration. A `clone` (a git checkout) fast-forwards against
`origin/<channel>`; a `package` (an install under `npm root -g`) installs the version its
channel's dist-tag resolves to. Anything else is `unknown` and is refused with the reason
printed, rather than updated on a guess. A project-local `node_modules` is deliberately
*not* a package install: `npm install -g` would update a different tree from the one
running. No npm command the updater runs (`root -g`, `view`, `install -g`) runs in the
directory the command was typed in: npm reads the `.npmrc` of the directory it runs in,
and a project's could name another registry or prefix. `root -g` and `view` run in the
install's own directory. `install -g` runs from the parent of `node_modules`, still the
install's own tree: npm renames the package's directory aside before laying down the new
version, and Windows refuses to rename a directory a process is running in.
The user's own `~/.npmrc` and `npm_config_*` variables still apply.

1. **status gate** — normally requires status to be ready. If the only remaining blocker is core migration drift that the target version may resolve, the updater proceeds through the backup-gated path and still requires post-update status to be ready. If the gate *crashes*, the repair lane runs automatically — an updater that cannot evaluate its own status is exactly what that lane is for.
2. **capture** — records where to go back to, before anything moves: the current commit for a clone, the installed version for a package. The recovery block prints the pasteable route with that value in it.
3. **fetch** — mutates only remote-tracking refs, with git's 120-second network timeout in both lanes. Skipped with `--no-fetch`.
4. **plan** — accepts already-up-to-date and pull. Blocks ahead, diverged, and other unsafe states. A clone ahead of its channel only by commits the other channel already has, such as a `stable` clone fast-forwarded to `origin/main`, is blocked the way a package is blocked on a channel behind the installed version: the plan says `'stable' is behind this checkout`, and the recovery offers `runtime channel main` or staying until the next release, never a push or a reset. Commits on no remote keep the push-or-reset advice. Plan and fetch are read-only and run *before* the backup, so an update with nothing to do never archives the database.
5. **backup** — writes the dated archive.
6. **verify backup** — extracts `memory.db` and runs `PRAGMA quick_check` against it. Verifying entry names alone would accept an archive that cannot be opened.
7. **apply** — `git merge --ff-only` for a clone, `npm install -g <name>@<resolved version>` for a package. Never a merge, a rebase, or a bare dist-tag.
8. **migrate** — spawns `runtime migrate` in a **fresh process**, so the code that migrates is the code that was just installed, and prints the `_migrations` ledger before and after. Skipped with `--skip-migrations`.
9. **post-update status** — reruns `runtime status` in a fresh process and expects `ready`.

Failures print a recovery block with the backup path and previous commit when relevant. For a package, `plan` also refuses a channel whose version is **lower** than the installed one: migrations do not run backwards, so a downgrade is not an update, and the refusal names the channel that carries the installed version (`runtime channel main`). When `plan` cannot resolve a package's channel, the recovery also names the route that needs no updater: `runtime backup --verify`, then `npm install -g` on that channel. After a successful clone update, when `mirror` does not resolve on the `PATH`, one last line names `npm link` at the repository root: every skill says `mirror`, and a checkout provides it only after that. After any successful update, when a Codex plugin cache is behind the version just landed, one more line names `codex plugin add mirror-mind@mirror-mind` (CV21.DS4.TS6): Codex runs the copy it cached at install, and the comparison reads the landed version from the updated tree — never this process's own, which is the old version's at exactly that moment. A Grok copy behind the landed version earns the same line with Grok's uninstall-then-install command (CV21.DS10.US1), and an Antigravity copy with agy's install command (CV21.DS11.TS4). Successful installs that move to a new commit include an `Installed changes` summary generated from `git log <previous>..<new>`. On the `stable` channel, successful installs also include an `Installed release` block when the new checkout contains narrative release notes. The pipeline does not roll back automatically: recovery is documented manual work. A successful update, outside `--dry-run`, records `up_to_date` in the home's update-awareness cache (`<mirror-home>/runtime/update-check.json`), so the welcome card and the status line stop announcing the version just installed.

If the status gate crashes before update planning, `runtime update` automatically falls back to updater self-repair. The repair lane uses a minimal safety gate — readable checkout, clean tree, configured upstream, optional fetch — applies a fast-forward-only code update, and skips migrations, which the next ordinary update owns. It then asks the user to rerun `runtime update` with the repaired updater. The same lane can be invoked explicitly with `runtime update --repair-updater`. Older production clones whose updater is blocked before they receive the latest recovery behavior may need this explicit repair lane once.

### Builder Refinement authority

Builder selects Refinement behavior from one explicit project-relative path:

```text
docs/project/refinement/index.md
```

When the file exists, it is the sole shared authority for Refinement focus, ordering,
and current RS/CR status. Builder reads that index and its linked project documents; it
does not inspect, compare, synchronize, or mutate personal SQLite Workbench rows. Builder
entry surfaces point to the canonical index rather than rendering SQLite state. An
unreadable or ambiguous canonical document never causes a silent fallback to SQLite.

When asked to inspect or show file-first Refinement Work, Builder renders a compact
agent-composed `Refinement Workbench` view from those documents. The view names its
canonical source, shows current focus, RS status, ordered open CRs, terminal history,
the next safe action, and a read-only boundary; it also states that SQLite was not
consulted. When the canonical index assigns a CR, the view also shows its human Driver
and pull-request or branch Delivery reference; unassigned rows omit those details.
This is an agent presentation contract, not a runtime Markdown parser or a deterministic
Ariad surface. Builder preserves canonical ordering and status, reports invalid
document structure instead of recovering from legacy state, and makes no mutation
during inspection.

Driver and Delivery are explicit project facts. Builder never infers them from the
current checkout, latest committer, active journey, conversation, or SQLite. Projects
may require both fields before `in_progress`, `blocked`, or `validated`; reassignment
and stale-work disposition remain explicit Navigator decisions. Git and pull requests
remain authoritative for diffs, collaboration, conflicts, and history.

The project-owned
[Collaborative Refinement Protocol](docs/project/refinement/rs002-collaborative-refinement-work/collaboration-protocol.md)
defines the default contributor route: inspect, capture without changing focus, select,
plan, assign and start, record implementation evidence, validate with the Navigator,
review, reach a terminal state, and return a compact handoff. Capture allocates the next
unused project-wide ID from the complete index and requires an explicit RS target under
the current artifact layout. Git surfaces concurrent ID and semantic edits; Builder
never silently renumbers, overwrites, merges narratives, or consults SQLite to resolve
them. The protocol deliberately adds no ID service, lock, watcher, parser,
synchronization layer, or custom Git command.

Read-only requests remain read-only. During an already-authorized mutable operation,
Builder may repair and report a structural defect without another confirmation only when
the repair is deterministic, local, non-destructive, reversible, meaning-preserving, and
contained in the original request. A repair that chooses status, priority, focus,
identity, deletion, or conflict meaning stops with a concrete recommendation for the
Navigator. This repair policy never authorizes a commit, push, publication, release,
configuration change, or legacy data mutation.

**The SQLite Workbench is removed.** Until CV22.DS10.TS4, an Ariad-adopted
journey whose project had no canonical index fell back to twenty
compatibility-only `build refinement-story` / `build change-request` commands
backed by SQLite. Those commands no longer exist, and the front door answers
each of them with its
[cutoff](docs/releases/pending-cutoffs.md#the-sqlite-refinement-workbench).
Refinement Work lives in project files, for every journey, with no second
authority to fall back to.

### Builder lifecycle artifacts

Every file a Builder lifecycle command writes into a project falls under one of
two rules:

- **Scaffolds are written only where no file exists.** These are the story and
  Delivery Story Plan packages (`index.md`, `plan.md`, `test-guide.md`),
  the story indexes Expand creates, and the method templates. From then on they
  belong to the Driver, and no command rewrites them.
- **A scaffold is not a plan.** Ariad reads a story's files back through the
  same template sentences it writes, so it can tell its own scaffold from an
  authored file
  ([CR112](docs/project/refinement/rs001-ariad-runtime-trust/cr112-a-scaffold-cannot-be-told-from-authored-content-and-approve-plan-never-reads-the-plan.md)).
  `build show` lists `index.md`, `plan.md`, and `test-guide.md` as
  `authored`, `partly authored`, `scaffold`, `incomplete` (written by a person
  without the sections the Plan contract requires), or `missing`, and under
  any not authored, the sections still to write. For `plan.md` that list is
  exactly what `approve-plan` would refuse on. The artifacts card says the
  same of a file it left alone. The Plan checkpoint names the same three files
  in the same rows and prints none of the plan's sections: the plan is read in
  `plan.md`
  ([CR111](docs/project/refinement/rs001-ariad-runtime-trust/cr111-the-plan-checkpoint-renders-template-sentences-as-the-plan.md)).
  Plan writes one scaffold for every item, titled by the roadmap's title for
  it, else the title Pull recorded, else the item's code.
  - `approve-plan`, on either route, refuses a `plan.md` whose Objective,
    Scope, Acceptance Behavior, or Validation Route is missing, empty,
    pending, or still the scaffold's, or whose Non-Goals or Implementation
    Contract is empty.
  - `done-item` refuses a story whose `index.md` still carries the scaffold's
    statement, Outcome, or acceptance block.
  - A journey with no project has no file to read, and neither check applies.
    See [Troubleshooting](docs/process/troubleshooting.md#approve-plan-or-done-item-refuses-with-still-to-author).
- **Records carry a seal.** These are `validation.md`, `review.md`,
  `coherence.md`, and `done.md`, at story and Delivery Story level. Each
  ends with `<!-- ariad-seal sha256:… -->`, the hash of everything above it.
  - A closure command rewrites a record only while its seal still matches.
    That is how a validation recorded as pending and later accepted updates its
    file.
  - Any other record is left exactly as it is: one written or edited by hand,
    one written before seals existed, or one whose seal was removed. The
    checkpoint surface then says `preserved`, and that checkpoint's fields are
    in the surface, not in the file.
  - To let Ariad write such a record again, a person moves their notes
    elsewhere and deletes the file. The Builder skill never does that on its
    own.

Every artifact path must resolve inside the journey's project, or nothing is
written.

### Clone role

Each Mirror Mind clone declares its role through a `.mirror-clone-role` file at the repository root. Valid values are `production` and `dev`. The file is local to each clone and ignored by git. When the file is missing, unreadable, or contains an unknown value, the role defaults to `production`.

- `runtime status` and `runtime version` report the clone role of the install's own checkout, from any directory; a package reports `none (package install)`.
- `mirror build load <slug>` applies the clone-role guard only when the journey `project_path` points at a Mirror Mind source checkout. In that case it refuses `production` clones unless `--ignore-production-role` is passed. Non-Mirror journey projects are not blocked by missing `.mirror-clone-role`. When no `project_path` is configured, Builder falls back to inspecting the current directory.
- Production clones receive code through `runtime update`, not by direct development edits.

See [Runtime Repair Policy](docs/process/runtime-repair-policy.md) and [Decisions](docs/project/decisions.md#mirror-mind-clones-declare-a-role) for the boundary and rationale.

### Update channel

Each install declares its update channel: a clone through `.mirror-update-channel` at the checkout root, a package through `update-channel` beside the user's config file. `mirror runtime channel [stable|main]` shows or sets it for either kind. Valid values are `stable` and `main`; missing, unreadable, or unknown values default to `stable`.

- `stable` is the user-facing release channel.
- `main` is the integration/dogfooding channel.
- A push to `main` is not a release.
- `stable` advances only through release promotion after versioning, release notes, CI, smoke validation, tagging, fast-forward, and GitHub Release publication.

Change to stable releases:

```bash
mirror runtime channel stable
mirror runtime update --check
```

Change to dogfooding/main:

```bash
mirror runtime channel main
mirror runtime update --check
```

Remove the file (`rm .mirror-update-channel` in a clone) to return to the safe default (`stable`). A package install that switches from `main` to `stable` before `stable` has caught up sees `channel_behind` on `--check`, and `runtime update` refuses the downgrade.

The local git branch and the update channel are related but not identical. A checkout may report `Git branch: main` and `Update channel: stable`. In that state, `runtime update` still compares and fast-forwards against `origin/stable`; the channel controls the update target even if the local branch name remains `main`.

For common channel problems, see [Troubleshooting](docs/process/troubleshooting.md#runtime-update-channel-stable-is-not-fetched-or-unavailable).

To list the active personas for the current user:

```bash
mirror list personas --verbose
```

The database is the source of truth for personas. There is no authoritative
static table; `list personas --verbose` reflects the current seeded state.

---

## Configuration

Mirror reads its configuration itself, on every command, from every entry (the
front door, the hooks, the MCP server). Nothing passes a flag. Two files, one
order, and nothing is overridden: a value set in your shell wins over both
files, and the first file to set a variable keeps it.

1. the real environment;
2. `<clone>/.env` — only for a clone, located from the running front door's
   own tree, never from the working directory. A package install ships no
   `.env` and reads none;
3. `${XDG_CONFIG_HOME:-~/.config}/mirror/env` — the OS user's Mirror
   configuration. `mirror init <user>` creates it with `MIRROR_USER=<user>`
   when no other source configured a user, readable by you only (`0600` in a
   `0700` directory; `runtime diagnose` grades the mode), and tells you to add
   `OPENROUTER_API_KEY` to it by hand. The key is never read from the command
   line. It does so for a new home and for one that already exists under
   `~/.mirror-minds`, which `init` uses as it is, changing nothing in it
   (CR185). With no home configured, every command that needs one stops with
   one line naming the homes it finds there and the `mirror init <name>` that
   selects one.

A second mirror on the same machine runs with `MIRROR_USER=<other>` set in the
shell, as before. The per-install update channel lives beside the configuration
for a package (`~/.config/mirror/update-channel`) and in the tree for a clone
(`.mirror-update-channel`); `mirror runtime channel` reads and writes it.

Two starter files live at the repository root, for a clone's `.env`:

- `.env.example` — minimal template (identity + API keys)
- `.env.example.advanced` — canonical reference with every variable documented

### Platform envelope

Mirror Mind's core is one TypeScript package, run by **Node.js ≥ 24**, required for
`node:sqlite` and direct `.ts` execution). There is no build step and no other
runtime: the Python engine was deleted in CV22.DS10.TS5. `runtime status`
reports the Node version; the front door refuses to run on Node below 24 with
an actionable message.

**Supported today: POSIX (macOS, Linux).** The hook wrappers and the plugin's MCP
entry (a `/bin/sh` command) are POSIX shell, CI runs on Linux, and the
data-at-rest posture below is POSIX file modes. **This repository ships no
Windows product.** The PowerShell installer and the Windows Frame were retired by CV22.DS10.US3
(decision D4): they installed and called the Python engine, and they still do at
`v0.31.14`, as their [cutoff](docs/releases/pending-cutoffs.md#the-windows-frame-and-installer)
says. A per-user Windows installer over the npm package now lives in its own
repository, [mirror-mind-ai/mirror-installer](https://github.com/mirror-mind-ai/mirror-installer):
it pins the core version it tests against and follows releases through its own
contract check, outside this package and its CI, and it changes nothing in this
envelope. A Windows story in the core — invocation, path handling, an
ACL-based data-at-rest posture, a snapshot promotion that survives an open
database, and Windows CI — is its own story, and none is promised while nobody
asks for it.

### Data at rest

A mirror home holds a person's identity, memories, and conversations. The
expected filesystem posture is **owner-only**: directories `0700`, data files
`0600` (POSIX; Windows ACLs are currently out of scope).

- **Enforced at creation points:** the database bootstrap
  (`ts/src/db/bootstrap.ts`) applies the posture to a directory it creates and
  to the database file and its `-wal`/`-shm` sidecars; the front door creates
  `backups/` at `0700` and its snapshot at `0600`; `mirror backup` writes each
  dated archive `0600` from its first byte and tightens Mirror's older
  `memory_*.zip` archives to `0600`, since they are its own files. Pre-existing
  directories are never mutated — a
  user-chosen location like `~/Documents` stays as the user set it.
- **Reported on drift:** `mirror runtime diagnose` emits a
  `loose_permissions` finding (severity: attention) when the mirror home or
  database is group/other-accessible, including the exact `chmod` to run.
- **Pre-write snapshot:** a front-door write that can replace or delete what the
  home holds first snapshots the database (WAL-safe `VACUUM INTO`) to
  `<mirror home>/backups/` `frontdoor-pre-write-backup.db`: an identity edit,
  a deletion, a session's start and end, and every other write but a turn's.
  The name is fixed and overwritten per write: it is an undo of the most
  recent such write, not an archive — the dated archive, below, is. Restoring
  it returns the home to that moment, so the turns logged since go with the
  write being undone; the
  [troubleshooting guide](docs/process/troubleshooting.md#recovery--restore-the-pre-write-snapshot)
  has the commands, which keep what they replace. Each write
  snapshots into a staging file
  of its own and promotes it with an atomic rename, so concurrent writes —
  Claude Code's parallel prompt hooks, Pi's session maintenance and its
  opening prompt — never collide, and the fixed file is never half-written.
  A staging file left by a writer that was killed mid-snapshot is removed by
  the next write that takes a snapshot, once its process is gone and it is ten
  minutes old. A logged turn takes none, so it removes none.
- **A turn's writes take no copy (CR233):** logging a prompt, logging its
  reply, and delivering Mirror's context open the database through a connection
  that can form a turn's statements and no other. Until CR233 each of them
  copied the whole database first: about a second on a 100 MB home, on every
  prompt and every reply.
  - What that connection can do: add a conversation, a message, and a ledger
    row; write a session's row; give a new conversation its provisional title;
    and note which turn a queued prompt ran as.
  - What it cannot: delete a row, or change identity, a memory, a task, an
    attachment, or a message's words. So there is nothing for a copy to undo.
  - What it is not: a wall. It guards against a mistake in Mirror's own code,
    not against other code running as you. It also governs statements, not
    rows: a session's row and the named state kept beside sessions (the default
    journey, the operating mode, a journey's Builder cursor) are written the
    same way.
  - A statement it refuses costs that turn its log, and is an error line in
    `front-door.log` that `mirror runtime diagnose` counts
    ([troubleshooting](docs/process/troubleshooting.md#a-prompt-or-a-reply-is-missing-and-front-doorlog-says-refused)).
- **Dated archive:** before a command writes, Mirror archives the home to
  `<mirror home>/backups/memory_<stamp>.zip` when the newest such archive is
  more than 20 hours old, or when there is none (CR233). So a home in use is
  archived about once a day, on every runtime, however long a session stays
  open. The write waits for the archive: 3 to 4 seconds on the two homes it
  was measured on, with databases of 64 and 105 MB. `front-door.log` names each
  one with the command that was about to write and the seconds it took.
  - The age is the archive's modification time, not the local time in its
    name, so a change of time zone does not move it.
  - A command that only reads makes none. Neither does one that is refused
    before it writes, or a call from Mirror Desktop.
  - A session's end makes none either, even when one is due. Some runtimes
    give that moment about a second, and the archive takes longer, so it is
    left to the next write.
  - An archive that cannot be written never stops the write. It is one
    `archive_failed` line a day in `front-door.log`, logged as information and
    not as an error, and `mirror runtime diagnose` reports `archive_overdue`
    once the database has been written after an archive more than two days
    old.
  - Archives are removed 30 days after the date in their name, when the next
    one is made. `mirror backup` makes one whenever you ask.
- **What is deleted is overwritten** in `memory.db` (CR255). SQLite by itself leaves the
  text of a deleted row in the file until something else is written there. Every
  connection Mirror opens sets `secure_delete`, so it does not. A copy made before the
  deletion holds what it held.
- **Deletion snapshot:** deleting a journey with its records, from
  `mirror journey delete` or from Mirror Desktop, first copies the whole
  database to `<mirror home>/backups/`
  `pre-journey-deletion-<slug>-<UTC stamp>-<random>.db`, mode `0600`, and
  checks that the copy reads as what was about to be deleted. Mirror Desktop's
  persona deletion keeps one the same way, named `pre-persona-deletion-…`, and
  so does a host's deletion of one Conversation, named
  `pre-conversation-deletion-<id>-…` (CR234). The name is never reused and
  Mirror never removes the file: each deletion leaves one complete copy of the
  database, what was deleted included, until you delete it yourself. A persona's
  rename from Mirror Desktop leaves one too, named `pre-persona-rename-…` (CR248).
- **Migration snapshot:** a version that has to migrate the database first copies it
  to `<mirror home>/backups/` `frontdoor-pre-migration-backup.db`, which the next
  migration replaces. A migration that Mirror Desktop asks for keeps a copy of its
  own instead, named `pre-migration-<id>-…`, and Mirror never removes that one.
- **Where every copy goes:** the archives, and every snapshot, before a write, a
  migration, a deletion, or a persona's rename, go into `<mirror home>/backups/`. If
  you make that folder a link, to keep your archives in a synced folder for one,
  every copy follows it (CR227).
  - What that means for a deletion: the journey, persona, or Conversation you
    deleted is still in the folder the link leads to. It is in the deletion's
    snapshot until you remove the file, in the pre-write snapshot until the next
    write that takes one, and in the archives made while it existed until they are
    30 days old. A sync service may keep a file you removed for a while longer.
  - Mirror says where that is. `mirror journey delete` names the folder before you
    confirm, and `mirror runtime diagnose` names it, as a note, for any home whose
    `backups/` leads outside it.

### Identity (CV4 user home)

| Variable | Default | Role |
|----------|---------|------|
| `MIRROR_HOME` | (unset) | Explicit path to the user's mirror home. Takes precedence over `MIRROR_USER`. |
| `MIRROR_USER` | (unset) | Short user name; resolves to `~/.mirror-minds/<user>`. |

In production, one of the two must be set. Setting both is only valid when
they agree (`MIRROR_HOME` ends with the same user name).

**Legacy path compatibility.** The default container was renamed from
`~/.mirror` to `~/.mirror-minds` in 2026-05. When `MIRROR_USER` resolution
is used and `~/.mirror-minds/<user>` does not exist but `~/.mirror/<user>`
does, the legacy path is resolved and a one-time warning is emitted. This
is permanent supported behavior. To stop the warning, run
`mv ~/.mirror ~/.mirror-minds` once.

### API Keys

| Variable | Role |
|----------|------|
| `OPENROUTER_API_KEY` | Embeddings and every model call through OpenRouter: extraction and the other calls on the extraction model (see [Model Pins](#model-pins)), and the multi-LLM `consult` command. Without it, the commands that cannot work refuse in one line before touching the database, naming the file to add it to; search degrades and says so; `runtime status` and `runtime diagnose` report it. A key OpenRouter refuses is named in one line too. |

### Intelligence Flags

The four flags that determine what the mirror does and costs on every
conversation. Their 1.0 posture and full reasoning are recorded in
[Decisions](docs/project/decisions.md).

| Variable | Default | Effect, cost, and trade-off |
|----------|---------|------------------------------|
| `MEMORY_RECEPTION` | `1` (on) | One classification call per full Mirror load before the mirror answers: the Journey and whether the turn touches identity or the shadow (10s timeout). It no longer chooses the persona (CR203). Set `0` to disable — saves one interactive call per full load, loses turn-aware response shaping. |
| `MEMORY_TWO_PASS` | unset (off) | Second-pass curation that dedups and refines new memories against history at write time: a query embedding per candidate plus one curation call. Set `1` to enable — fewer near-duplicate memories, at added per-conversation cost (not yet in the `llm_calls` ledger, debt D-003) and a risk of over-merging distinct memories. Off for 1.0; revisit when embedding spend is measurable. |
| `MEMORY_SUMMARIZE` | unset (off) | LLM-written conversation summary instead of the free mechanical one. Set `1` to enable — marginal summary-quality gain for one call per conversation. |
| `MEMORY_LOG_LLM_CALLS` | `metadata` | `off`, `metadata`, or `full`. `metadata` records role/model/tokens/latency/estimated-cost with no bodies; `full` adds prompt/response bodies; `off` disables logging. Legacy `1` maps to `full`. |

### Model Pins

The models Mirror calls, and how the extraction model reasons. They are read like
every setting in this section: the real environment, the clone's `.env`, then
`~/.config/mirror/env`. A variable exported in one shell reaches only the runtimes
started from that shell, so put a lasting value in a file. `mirror runtime status`
prints the values in force.

| Variable | Default | Role |
|----------|---------|------|
| `MEMORY_EXTRACTION_MODEL` | `anthropic/claude-haiku-5.5` | The OpenRouter model behind every model call except `consult` and persona routing: memory and task extraction, curation, conversation titles, tags, and summaries, reception, journal classification, week plans, persona descriptors, shadow, and consolidation. Setting it repoints an install without a release, and unsetting it returns to the pin. The pin moved from `google/gemini-2.5-flash-lite` to Claude Haiku 5.5 on 2026-10-28, chosen by measurement (CV9.DS9); to roll back, put `MEMORY_EXTRACTION_MODEL=google/gemini-2.5-flash-lite` in `${XDG_CONFIG_HOME:-~/.config}/mirror/env` (a clone may use its `.env`), and confirm with `mirror runtime status`, whose models line then names Flash Lite with no reasoning clause: the request Flash Lite was measured with. Rolling back restores Flash Lite's upstream rate limits (HTTP 429), which the move retired. A model change is a migration: see the development guide's model upgrade playbook. |
| `MEMORY_EMBEDDING_MODEL` | `openai/text-embedding-3-small` | The embedding model for memory and attachment search. |
| `MEMORY_PERSONA_ROUTER_MODEL` | `liquid/d1-ultra` | The Decisions model that routes a Mirror Mode turn's persona through OpenRouter's Decisions API (CR203), chosen by an eval of 100 labelled turns. One attempt per turn, bounded by `MEMORY_LLM_TIMEOUT_RECEPTION`. Measure a replacement on a labelled set before setting it. |
| `MEMORY_PERSONA_ROUTER_THRESHOLD` | `0.6` | The score, from 0 to 1, at or above which the router's choice is taken; below it the turn has the Journey's default persona or none. Higher means fewer personas and fewer wrong ones. A value outside 0 to 1, or not a number, reads as unset. |
| `MEMORY_EXTRACTION_REASONING` | unset: the model's own default | The reasoning effort those calls ask for, sent as OpenRouter's `reasoning.effort`: `none` (reasoning off), `minimal`, `low`, `medium`, `high`, `xhigh`, or `max`. Unset, each model sends the effort it was measured with: Claude Haiku 5.5, the pin, sends `none`, because it reasons by default and spends a short call's token budget before it answers; Gemini 2.5 Flash Lite and any other model send no reasoning field and reason as their provider defaults (Flash Lite not at all; on Flash Lite, any effort but `none` turns its thinking on). Set, the value wins on any model. A value that is not an effort reads as unset rather than failing the calls: `runtime status` shows it beside the effort actually sent, `reasoning=none (model default, invalid setting: <value>)`, and `runtime diagnose` reports it. `consult` never carries it. |

### Environment Selection

| Variable | Default | Role |
|----------|---------|------|
| `MEMORY_ENV` | `production` | One of `production`, `development`, `test`. Selects the database **name** only (`memory.db`, `memory_dev.db`, `memory_test.db`) — never the directory — and gates `MemoryClient.reset`. |

### Path Overrides

All of these derive from the resolved mirror home in **every** environment
(CV9.E2.S6 — runtime state home containment). Set them only to override the
default layout. When no mirror home is resolvable and no override is set,
database-touching commands fail with an actionable error instead of writing
to the homes root (`~/.mirror-minds`).

| Variable | Default | Role |
|----------|---------|------|
| `MEMORY_DIR` | resolved mirror home | Runtime working dir for the database, `mute`, and `.bootstrap.lock`. |
| `MEMORY_PROD_DIR` | `MEMORY_DIR` | Production-only override. |
| `DB_PATH` | `<mirror home>/<env db name>` | Full SQLite path. |
| `DB_BACKUP_PATH` | `<DB_PATH parent>/backups` | Global backup default used only when no mirror home is in scope. |
| `BACKUP_DIR` | — | **Deprecated.** No longer redirects backups. `mirror backup` now writes to `<mirror_home>/backups`; if this variable is set, the command warns and ignores it. Use `--backup-dir <path>` for an intentional, per-invocation destination. |
| `EXPORT_DIR` | `<MIRROR_HOME>/exports` | Markdown export root. |
| `TRANSCRIPT_EXPORT_DIR` | `<EXPORT_DIR>/transcripts` | Full-transcript export dir. |

### Runtime Integrations

| Variable | Default | Role |
|----------|---------|------|
| `MIRROR_SESSION_ID` | (unset) | Session id for CLIs called without `--session-id`: the conversation logger's fallback when no hook payload is present, and a named session for Builder lifecycle commands, which otherwise require `--journey` and never guess one. Do not set it in a shared `.env`: every window would then name the same session, and a Builder command without `--journey` would follow whichever window loaded last. Rarely set by humans. |
| `MIRROR_STALE_ORPHAN_MINUTES` | `30` | How long an open conversation may sit idle before session maintenance closes it as an orphan, with its runtime session deactivated. On Codex 0.163.0, whose sessions outlive the TUI and whose SessionEnd fires only when the daemon reaps the idle thread, this is the fallback close (CV21.DS4.US4). A route sets it to `0` to prove the close now. |
| `MIRROR_WELCOME` | (unset) | Set to `off`, `0`, `false`, or `no` to suppress the welcome card emitted by `mirror welcome`. See `docs/product/specs/welcome/index.md`. |
| `MIRROR_TS_MCP_GUARDS` | (unset) | Set to `0` to remove the MCP wallet and abuse guards (rate limit, spend ceiling, argument caps). See [Configuration](docs/reference/configuration.md#mcp-wallet-and-abuse-guards-cv22ds9ts1). |
| `MIRROR_NODE` | (unset) | The `node` binary the hook wrappers, the plugin's MCP entry, and the Pi extension run, when the runtime's `PATH` does not hold one (a GUI launch). Used only as an absolute path to an executable file, POSIX or Windows (`C:\Program Files\nodejs\node.exe`); any other value is refused with its reason, and the search goes on without it ([the rule](docs/reference/configuration.md#hook-node-resolution)). Searched after it: `PATH`, the directory the Mirror entry was found in (for the Pi extension, the `bin/` of the prefix the package is installed under), `~/.nvm/current/bin`, `/opt/homebrew/bin`, `/usr/local/bin`. |
| `MIRROR_BIN` | (unset) | The directory holding `mirror` and `mirror-hook` (`$(npm prefix -g)/bin`), for the plugin's hook wrappers and MCP entry, which run from a runtime's plugin cache and cannot reach the tree by a relative path. Used only as an absolute path to a directory holding the bin its reader needs as an executable file, POSIX or Windows (`C:/Users/<you>/.mirror/bin`); any other value is refused with its reason, and the search goes on without it ([the rule](docs/reference/configuration.md#hook-bin-resolution)). Searched after it: `PATH`, `~/.nvm/current/bin`, `/opt/homebrew/bin`, `/usr/local/bin`. Same trust class as `MIRROR_NODE`: whoever sets it chooses what runs. |

The plugin manifest's MCP entry is `/bin/sh -c <locator>`: it finds the
installed `mirror` and `node` (as above) and `exec`s `mirror mcp`. It names no
file of the plugin's and no `${CLAUDE_PLUGIN_ROOT}`, which Codex does not
expand in an MCP command, so Claude Code, Codex, and Grok start it as written
(CV21.DS2.US6). An entry that finds neither `mirror` nor `node` says so in one
line on stderr, the MCP client's log, and exits 1. Codex copies a plugin into
its cache at a version: a Codex user re-installs the plugin to receive a
changed entry, where Claude Code's `@skills-dir` link reads it in place. The `MIRROR_TS_*` revert variables of the
migration, `MIRROR_TS_MCP` among them, are inert since CV22.DS10.TS5: nothing
reads them, and `runtime diagnose` names any still set.

### Set by External Runtimes (do not set manually)

- `CLAUDE_PROJECT_DIR` — injected by Claude Code when it invokes hooks.
- `CLAUDE_CODE_SESSION_ID` (Claude Code 2.1.310) and `CODEX_SESSION_ID` (Codex 0.164.0)
  — undocumented, measured 2026-10-24 (CV9.DS8.TS1): the session id, in the model's
  shell and in the hooks' own. `mirror mirror load` and `mirror mirror doorman` read them
  when `MIRROR_SESSION_ID` is absent.
- Claude Code hook payloads carry `session_id` on stdin.
- Pi's extension passes the session file path to the logger CLI.

### Relocating Legacy Root Runtime State

Before CV9.E2.S6, development/test databases, the Pi `mirror-logger.log`,
bootstrap locks, and a `backups/` directory could land directly in the homes
root (`~/.mirror-minds/`) instead of inside a mirror home. `mirror runtime
diagnose` reports such artifacts as `legacy_root_runtime_state`.

Relocation is deliberately manual — histories are never merged automatically:

1. Stop running Pi/agent sessions that may still hold the old paths.
2. For each reported database, decide which mirror home owns it, then move it:
   `mv ~/.mirror-minds/memory_dev.db ~/.mirror-minds/<user>/memory_dev.db`.
   If the destination already has a database of the same name, keep both
   files and choose one as the survivor — merging is out of scope; the
   non-survivor can be archived elsewhere.
3. `*.bootstrap.lock`, `*.db-wal`, and `*.db-shm` sidecars belong next to
   their database; move them with it (or delete lock files when no process
   is running). So does a `*.bootstrap.lock.*.tmp` record file, which a lock
   attempt writes and removes within the same call. It is left behind only if
   the process was killed mid-attempt.
4. `mirror-logger.log` in the root can be deleted or archived; new sessions
   write to `<mirror home>/mirror-logger.log`.
5. Re-run `mirror runtime diagnose` and confirm no
   `legacy_root_runtime_state` findings remain.

The Pi logger still falls back to `~/.mirror-minds/mirror-logger.log` when no
mirror home is resolvable — that file reappearing is itself a signal that a
workspace is running without `MIRROR_USER`/`MIRROR_HOME`.

---

## Legacy Migration Workflow

**Removed in the CV22 migration.** The Portuguese-era database conversion
(`memoria.db` → a user home, pre-CV0) was retired rather than ported to the
TypeScript core — see the
[cutoff](docs/releases/pending-cutoffs.md#legacy-migration) for what to do
instead and what still works.

In one line: if you still hold a Portuguese-era database, convert it with the
last Python-bearing release, once; a home that was already converted keeps
working, and nothing about it changed.

---

**See also:** [Getting Started](docs/getting-started.md) ·
[Architecture](docs/product/architecture.md)
