[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR222 · A journey slug of one or two characters passes the identity grammar and is refused by the journey calls

## Problem

Two rules decide whether a new journey may take a slug, and they disagree at the short
end:

- **The identity grammar** ([CR104](../rs004-identity-resolution-fidelity/cr104-journey-slugs-are-not-validated-and-command-hints-print-them-raw.md)):
  `isKebabSlug` in `ts/src/util/slug.ts` accepts lowercase letters, digits, and single
  hyphens, from 1 to 80 characters. `identity set`, `identity edit`, and `seed` ask it
  before they create a journey.
- **The journey calls** (CV24.DS8): `addJourney` in `ts/src/journey/journeyCalls.ts`
  also requires `^[a-z0-9][a-z0-9-]{1,78}[a-z0-9]$`, which is 3 to 80 characters. It is
  Python's `_validate_slug` pattern, kept so a host's requests mean what they meant.

So `ab` is a journey slug by the first rule and not by the second. `mirror journey
create` (CV9.DS11.US1) asks the first, then calls the second:

```text
$ mirror journey create ab --description "A journey with a two-letter slug."
Error: no journey was created: 'ab' is already a journey, or is not a slug a journey can take. A slug has 3 to 80 characters: lowercase letters, digits, and single hyphens.
```

The call answers one reason, `invalid_or_duplicate_slug`, for a taken slug and for one
outside its pattern. The CLI reads the journey tree first and gives a taken slug its own
line, so this combined line is what is left for a slug the call's pattern refuses. It
names two causes when only one is possible.

## Expected Behavior

- One rule says what a new journey slug is, wherever the journey is created: the CLI,
  `identity set`, `seed`, and a host's call agree on `ab`.
- A refusal names the one rule that was broken.
- Which bound wins, 1 or 3, is for the plan. A journey that already has a short slug
  keeps working either way, as CR104 decided for keys from before its grammar.

## Impact

Low. A one- or two-character journey slug is rare, and nothing is written when it is
refused. The cost is a message that offers a cause that cannot be true, and two creators
that disagree about the same slug.

## Plan Or Decision

Captured, unassigned, 2026-12-01, at the Navigator's direction, from
[CV9.DS11.US1](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us1-a-journey-can-be-reshaped-without-losing-a-record/index.md)'s
Debt Review. Current Focus unchanged.

Not planned.

## Evidence

2026-12-01, `mirror` 0.44.2 from this checkout:

- `ts/test/frontDoor/journeyCreateMoveCli.test.ts`, "a journey that cannot be created is
  refused in one line, and nothing is written": `journey create ab` answers the line
  above, exit 1, with no row and no file in `backups/` changed.
- `ts/src/util/slug.ts`: `KEBAB_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u`, at most 80
  characters.
- `ts/src/journey/journeyCalls.ts`: `SLUG = /^[a-z0-9][a-z0-9-]{1,78}[a-z0-9]$/`, checked
  with `isKebabSlug` before anything is opened.
- `ts/src/frontDoor/render/journeyRefusal.ts`: the two lines for
  `invalid_or_duplicate_slug`.

Read from code, not run: that `identity set journey ab` creates the journey.

## Outcome

Open.
