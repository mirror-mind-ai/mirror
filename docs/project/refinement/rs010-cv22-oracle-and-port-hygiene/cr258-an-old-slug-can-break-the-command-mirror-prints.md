[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR258 · A journey slug from before the grammar can break the command that deletes or renames it

## Problem

REFERENCE says that every command Mirror prints quotes the key it carries, so an old key still
arrives as one argument. For a journey key made before the grammar
([CR104](../rs004-identity-resolution-fidelity/cr104-journey-slugs-are-not-validated-and-command-hints-print-them-raw.md)),
three kinds do not:

- **A dash in front.** `-rf` is quoted and still read as an option. The commands that
  `journey delete` and `journey rename --dry-run` print for it are refused when they are pasted.
- **A line break.** The deletion's command comes out on two lines. The rename prints `<slug>`
  instead.
- **A terminal escape.** Both print it raw into the command, and a terminal obeys it.

[CR250](cr250-records-are-filed-under-names-no-journey-has.md) solved all three for
`journey refile`, in that command's own module: names that would read as options go after `--`,
and a name a terminal would obey is not printed into a command.

## Expected Behavior

- The three commands share one rule, and what each prints runs as printed, or says `<slug>`.

## Impact

Low. A new journey cannot have such a key, and none of the development home's 21 journeys does.
Quoting already keeps a shell from running what a key holds.

## Plan Or Decision

Captured, unassigned, 2026-12-30, at the Navigator's direction, from the review of CV9.DS11 he
asked for before v0.45.0. Not in the batch that v0.45.0 waits for.

Revisit trigger: the next change to a command `journey delete` or `journey rename` prints, or a
home found with such a key.

Not planned.

## Evidence

Reproduced on 2026-12-30 at `70961d72`, on a scratch home, with the keys written directly:

- `-rf`: both printed commands answer `unrecognized arguments: -rf`.
- A key with a line break: the deletion's command is printed on two lines.
- A key with an escape: the raw byte is in both printed commands.
- `ts/src/frontDoor/journeyRefileRoute.ts`: `command` and `OBEYED`.

## Outcome

Open.
