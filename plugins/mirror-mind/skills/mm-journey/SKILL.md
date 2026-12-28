---
name: "mm:journey"
description: Shows a journey's status, updates its journey path, creates, moves, renames, or deletes a journey, and files records left under a name no journey has
user-invocable: true
---

# Journey

Use `/mm:journey` or `/mm:journey reflexo` to inspect journey status.

## 1. Load Status

```bash
mirror journey [JOURNEY]
```

If `$ARGUMENTS` was passed, use it as the journey name. Otherwise the script loads all journeys.

The script prints identity, journey path, recent memories, and recent conversations for each journey.

## 2. Synthesize

Combine the script output into a clear view of current progress.

## 3. Suggest Updates

If the journey path appears outdated relative to recent conversations and memories, suggest an update. After user confirmation:

```bash
mirror journey update JOURNEY "UPDATED_CONTENT"
```

For anything longer than a line, write it to a file and pass `--file`: Mirror
reads it as bytes, untouched by the shell (on Windows PowerShell 5.1 the pipe
is ASCII by default, and this is the only safe route):

```bash
mirror journey update JOURNEY --file PATH
```

A one-liner can go through stdin:

```bash
echo "CONTENT" | mirror journey update JOURNEY -
```

## 4. Create or Move a Journey

```bash
mirror journey create JOURNEY --description "DESCRIPTION" [--name "NAME"] [--parent PARENT] [--path DIR]
mirror journey move JOURNEY --parent PARENT
mirror journey move JOURNEY --root
```

- The slug is kebab-case: lowercase letters, digits, and single hyphens. The
  description is required and has at least 20 characters. Without `--name`,
  the journey is named from its slug.
- `--path` is the journey's project folder: an existing directory.
- A created or moved journey goes last among its new siblings. A journey moves
  with its child journeys and its records.
- Present the output, including the next step `create` prints. When the name
  already carried records, `create` says what the journey took: relay that line.
- A refusal is one `Error:` line that says what to do, and nothing was written.
  Relay it. Do not retry with a value the user did not give.

## 5. Rename a Journey

```bash
mirror journey rename JOURNEY NEW_SLUG
```

To see what it would change, changing nothing:

```bash
mirror journey rename JOURNEY NEW_SLUG --dry-run
```

- Run a rename only when the user gave both slugs. Never choose the new slug
  yourself, and never retry a refused rename with another one.
- The rename runs in one step: it deletes nothing, and renaming back restores
  every reference. Use `--dry-run` when the user asks what a rename would change.
- Present the whole output: what followed, what still names the old slug, the
  extensions whose own data may still name it, and the name, which does not
  change.
- From then on, use the new slug in every command: the old one names no
  journey. If this session loaded the journey, the new slug is its journey now.
- The output names a seed file that would create the old slug again, with the
  edit that stops it. The file is the user's: change it only when they ask.
- A refusal is one `Error:` line that says what to do, and nothing was written.
  Relay it. A slug that is in use is refused, naming what holds it: the user
  decides what to do about that.

## 6. File Records Left Under a Name No Journey Has

An older Mirror could file a memory or a task under a name no journey has. No
journey shows those records, a journey created with the name takes them, and a
rename to it is refused. Filing them takes a list, then two commands with a stop
between them.

**1. List the names.** This changes nothing:

```bash
mirror journey refile
```

Present the whole list. For each name it says what is filed under it, the title
of its newest record, and, when that is known, which journeys' conversations its
memories came from. Ask the user where the records go.

**2. Show what filing them would change, and stop.** With the names and the
journey the user gave, or `--to-none` when they belong to no journey:

```bash
mirror journey refile NAME... --to JOURNEY
mirror journey refile NAME... --to-none
```

Present the whole output and end the turn. Do not run the printed command in the
same turn, even when the user's request already named the journey: afterwards
nothing tells the records apart from the journey's own. Run it only on a later
turn in which the user confirms.

**3. On the user's confirmation, run the command the output printed, as
printed:**

```bash
mirror journey refile NAME... --to JOURNEY --apply
```

Present the output: what was filed, the archive that is the way back, and how
many names are left.

- Never choose where a name's records go. Where its memories came from is where
  they came from, not where they belong: say it as the list does, and ask.
- Give the names that go to one place in one command: each run that files makes
  an archive of the whole home.
- Copy a name as Mirror's own command quotes it. Some have spaces, quotes, or a
  dash in front.
- A refusal is one `Error:` line that says what is in the way, and nothing was
  changed. Relay it.
- A rename refused because old records hold the new slug is cleared here: when
  the user wants it, file them under the journey being renamed, then rename it.

## 7. Delete a Journey

Deleting takes two commands, with a stop between them.

**1. Show what the deletion will change.** This changes nothing:

```bash
mirror journey delete JOURNEY
```

It prints everything that will be deleted, what stays, what stops naming the
journey, and the exact command that deletes it.

**2. Stop.** The preview is a stop for the user. Present the whole preview and
end the turn. Do not run the printed command in the same turn, even when the
user's request already asked for the deletion: they asked before seeing what it
takes. Run it only on a later turn in which the user confirms.

**3. On the user's confirmation, run the command the preview printed, as
printed:**

```bash
mirror journey delete JOURNEY --confirm DIGEST
```

Present the output: what was deleted, the path of the snapshot, and the archives
that hold the journey too. Mirror takes the snapshot of the whole database before
deleting, and never removes it.

- Never write a digest yourself, and never look for a flag that skips the
  preview: there is none.
- If the command refuses because the home changed since the preview, run step 1
  again, present the new preview, and stop again.
- A journey with child journeys is refused, naming them. Move or delete them
  first, each on the user's word.
