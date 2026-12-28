[< RS018](index.md) · [Canonical status](../index.md#change-requests)

# CR252 · A new Mirror starts in Personal Growth, with no guide and in no language

## Problem

`createHome({ homePath, userName })` (`ts/src/init/createHome.ts`) copies
`templates/identity/` into the home and seeds from the copy. The only Journey template is
`personal-growth.yaml`; none of the twelve personas knows the Mirror itself, so a person who
has just made a Mirror has nowhere to ask what it is or how to set it up. A Journey can name
its persona (`default_persona` in its metadata, read by `journeyDefaultPersona`), but the seed
writes Journey rows with no metadata, so a template cannot name it. And `createHome` has no
language, so the first Journey cannot reach the person in theirs.

## Expected Behavior

- **My Mirror replaces Personal Growth in the templates.** Id `my-mirror` in every language;
  its description and briefing say what it is for: the place to ask the Mirror about the
  Mirror, now and later, answered by the Mirror Guide.
- **The Mirror Guide persona.** Id `mirror-guide`, name "Mirror Guide" in every language,
  `inherits_from: ego`, with a description and a short list of routing keywords about setting
  up the Mirror, so it does not take turns from other Journeys. No default model: the field
  only labels, and a fixed name ages. Its text is in English and:
  - cares for the person's Mirror and guides a person who does not know it yet: what a
    Journey is, what a persona is, how to make a first Journey, and that My Mirror is there
    at any time;
  - acts with the CLI only on the person's word naming the exact target, one at a time, with
    `mirror backup` first; reads with the CLI, never the live database; says what it read and
    what it did not check; sends to the app what the CLI does not do;
  - answers in the person's language, confirms it once in its first answer and says, in one
    sentence, where it changes: in the app's settings, or in the Journey's briefing;
  - leaves a persona's text to the Prompt Engineer;
  - after making a Journey, tells the person to open it in the app and use Start and set up;
  - leaves defects and feature requests outside its subject, pointing to the issues of the
    app (`mirror-mind-ai/nautilus-app`) and of the Mirror (`mirror-mind-ai/mirror`), since the
    organization's page lists eleven repositories and leads to neither;
  - names no persona the templates lack.
- **A Journey template names its default persona.** `default_persona` in a Journey's YAML is
  written to the Journey's metadata, merged into what the metadata already holds (a forced
  seed keeps a `project_path`). A name that is not a persona of the home after the personas
  are seeded is a seed error and the Journey is not written, so `createHome` refuses
  `seed_failed` and a home never holds a Journey pointing at no one. My Mirror names
  `mirror-guide`.
- **`createHome` takes an optional `language`.** `"en"` and `"pt-BR"` are carried, exactly;
  any other string, or none, seeds English. A value that is not a string is refused
  `invalid_language` before anything is written. The answer carries `language`, the one
  seeded. The Brazilian Portuguese My Mirror lives in `templates/locales/pt-BR/identity/`,
  copied over the English file only at creation, so the home holds one file, in its
  language, and a later `mirror seed` reads the same text.
- `mirror init` takes no language and seeds English.

## Impact

A person who has just made a Mirror has no place, and no voice, to learn it.

## Plan Or Decision

Captured 2026-12-28 at the Navigator's word, from Nautilus for Mirror's request C14 (its
RS034, CR404 and CR420). Decided with the Navigator: the default persona is checked against
the home's personas, not only the templates'; a forced seed merges `default_persona` into the
metadata; the language comes back in the answer; the two texts live in a locale overlay; the
Guide names no default model and keeps a short keyword list; `mirror init` stays English;
tests that build their own tree keep `personal-growth` as a fixture. The Guide's text is
written by the agent following the prompt-engineer's method, from the Navigator's own guide
with what is theirs taken out, and the Navigator reads it before any preview.

Tests first: `ts/test/init/createHome.test.ts`, `ts/test/init/init.test.ts`,
`ts/test/seed/seed.test.ts`, `ts/test/seed/seedYaml.test.ts`.

## Evidence

- Built test first on `cr252-a-new-mirror-starts-in-my-mirror`, cut from `main` at
  `9487a061`. New `ts/test/init/newMirrorFirstJourney.test.ts` (8 tests, the request's
  acceptance), four seed tests in `ts/test/seed/seed.test.ts`, one in
  `ts/test/seed/seedYaml.test.ts`, three in `ts/test/init/init.test.ts`: 15 failing before the
  change.
- Code: `loadJourneyContent` reads `default_persona`; `seedJourneys` refuses a persona the home
  lacks and merges the name into the Journey's metadata; `initUserHome` takes `language` and
  copies `templates/locales/<language>/identity` over the tree; `createHome` takes `language`,
  refuses `invalid_language`, and answers `language`.
- Templates: `journeys/personal-growth.yaml` removed; `journeys/my-mirror.yaml`,
  `personas/mirror-guide.yaml` and `locales/pt-BR/identity/journeys/my-mirror.yaml` added;
  the templates' README and `docs/getting-started.md` follow.
- Tests that create a home from the shipped templates follow it to `my-mirror`; the two
  helpers that need a Journey with no default persona (`deliverContext.test.ts`,
  `personaRouter.test.ts`) remove it, citing this CR. Tests that build their own tree keep
  `personal-growth`.
- Mutations, each failing the tests: no merge of the metadata (1), no check of the persona (2),
  no locale overlay (2).
- Reading changes (see Outcome) rerun the init and seed tests: green.
- Suites in a clean environment: typecheck clean, lint with the standing warning, 4,212 tests,
  4,208 pass, 3 skipped, 1 fail (`diagnose.test.ts:323`, the standing failure). The pack
  contents guard is clean (562 files).

## Outcome

Closed on the Navigator's word, 2026-12-28: merged into `main` with `--no-ff` as `fb605018`; the suites ran on the merged result (4,212 tests, 4,208 pass, 3 skipped, 1 fail: `diagnose.test.ts:323`, the standing failure). Not pushed, not released. Before the closing: built, not merged. The Navigator read the Guide's and My Mirror's
texts and asked four changes, made: Start and set up after a Journey is made, the language
sentence names the app's Settings and the terminal, no `briefing` or `backup` among the
routing keywords, and the issues pages named directly. Ready to validate.
