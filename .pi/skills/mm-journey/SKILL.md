---
name: "mm-journey"
description: Shows a journey's status, updates its journey path, and creates, moves, renames, or deletes a journey
user-invocable: true
---

# Journey

When receiving `/mm-journey [slug]`: answered by the TS core (CV22.DS7.US1).

```bash
mirror journey [slug]
```

When receiving `/mm-journey update <slug> <content>`: answered by the TS core (CV22.DS7.US1).

```bash
mirror journey update <slug> "<content>"
# longer than a line: write it to a file, read as bytes, untouched by the shell
mirror journey update <slug> --file <path>
# a one-liner through stdin (not on Windows PowerShell 5.1, whose pipe is ASCII):
echo "<content>" | mirror journey update <slug> -
```

Present the output to the user.

## Create or move a journey

```bash
mirror journey create <slug> --description "<what the journey is for>" [--name "<name>"] [--parent <slug>] [--path <dir>]
mirror journey move <slug> --parent <slug>
mirror journey move <slug> --root
```

- The slug is kebab-case: lowercase letters, digits, and single hyphens. The
  description is required and has at least 20 characters. Without `--name`,
  the journey is named from its slug.
- `--path` is the journey's project folder: an existing directory.
- A created or moved journey goes last among its new siblings. A journey moves
  with its child journeys and its records.
- Present the output, including the next step `create` prints.
- A refusal is one `Error:` line that says what to do, and nothing was written.
  Relay it. Do not retry with a value the user did not give.

## Rename a journey

```bash
mirror journey rename <slug> <new-slug>
# what it would change, changing nothing:
mirror journey rename <slug> <new-slug> --dry-run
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

## Delete a journey

Deleting takes two commands, with a stop between them.

**1. Show what the deletion will change.** This changes nothing:

```bash
mirror journey delete <slug>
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
mirror journey delete <slug> --confirm <digest>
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
