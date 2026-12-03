[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR231 · `runtime diagnose` tells a person to recreate a journey whose key is outside the grammar, which a rename now does without losing a record

## Problem

`mirror runtime diagnose` reports `identity_key_outside_grammar` for a journey or persona
whose key predates the slug grammar
([CR104](../rs004-identity-resolution-fidelity/cr104-journey-slugs-are-not-validated-and-command-hints-print-them-raw.md)).
Its recommendation is:

```text
an agent may put this key into a shell command unquoted; recreate it under a kebab-case key (lowercase letters, digits, and single hyphens)
```

For a journey, recreating means creating another journey and moving every record to it
by hand. Since CV9.DS11.US2, `mirror journey rename <key> <new-slug>` does that in one
transaction, with every place that names the journey. REFERENCE now says so, but the
finding does not.

## Expected Behavior

- For a journey key, the recommendation names `mirror journey rename`. The key is printed
  whole through `shellWord`, and named `<slug>` only when it would break the line: the
  rule the story set for printed slugs.
- A persona key keeps its advice until a persona can be renamed from the CLI.

## Impact

Low. The finding is rare: the development home has none. When it appears, its advice is
the expensive way to do what one command now does.

## Plan Or Decision

Captured, unassigned, 2026-12-03, at the Navigator's direction, from
[CV9.DS11.US2](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us2-a-journey-can-be-renamed-without-losing-a-record/index.md)'s
Debt Review. Current Focus unchanged.

Not planned.

## Evidence

Read on 2026-12-03, at `5a904685`. Not reproduced:

- `ts/src/runtime/diagnose.ts`, `identityKeyFindings`: the recommendation above, with
  `repair_route: "manual review"`.
- No frozen golden holds the recommendation's text. `ts/test/runtime/diagnose.test.ts`
  checks the finding's code and its first render line.
- `REFERENCE.md`, Journey slugs and persona ids: "A journey's slug can be changed to one
  that follows the rule", linking to Renaming a journey.

## Outcome

Open.
