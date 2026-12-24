[< RS012](index.md) · [Canonical status](../index.md#change-requests)

# CR245 · No test holds the reserved persona prefix out of every path that creates a Journey

## Problem

Nautilus for Mirror keys a persona subject as `persona--<id>` in its own files and
relies on the Core never accepting that key as a Journey slug, so a seam that forgets to
branch cannot land on a Journey. The Core refuses it today by accident of grammar: a
double hyphen fails `isKebabSlug` (`ts/src/util/slug.ts`). Nothing pins the refusal on the
paths that can create or rename a Journey, so a grammar change could open it silently.

## Expected Behavior

A Journey slug beginning with `persona--` is refused, and nothing is written, on every
path that creates or renames a Journey: the host's `addJourney` and rename calls, the
terminal's `journey create` and rename, `identity set journey`, and `seed`.

## Impact

Without the tests, the app's fence rests on a property no one has written down.

## Plan Or Decision

Captured 2026-12-21 at the Navigator's word, from Nautilus for Mirror (CV-015.DS-001,
C4). Driver: @alissonvale. Delivery: `rs012-persona-conversations`. Tests only: the code
already refuses, through `assertNewIdentityKey` in `upsertIdentity`'s INSERT branch
(`identity set`, `seed` via `setIdentity`) and `isKebabSlug` in `journeyCalls.ts`.
Importing conversations creates no Journey, so it is not a path here.

### Acceptance

- Each path above refuses `persona--estrategista`, and the identity table has no such
  row afterwards.

## Evidence

Read on 2026-12-21 against `main` (`96496287`): `identity/identityStore.ts:49` calls
`assertNewIdentityKey` for a new row; `seed/seed.ts` writes through `setIdentity`;
`journey/journeyCalls.ts:91` checks `SLUG` and `isKebabSlug`. A key written before
CR104 stays writable and `runtime diagnose` reports it.

## Outcome

Implemented on `rs012-persona-conversations` (`b6f61bc6`), merged into `main` with
`--no-ff` (`18db7eb5`). Closed `done`. Not pushed and not released: it reaches users
with the next release.

- **The tests.** `ts/test/journey/reservedPersonaPrefix.test.ts` holds the refusal on the
  host's `addJourney` and `renameJourney`, the terminal's `journey create` and `journey
  rename`, and `identity set journey`; `ts/test/seed/seed.test.ts` holds `seed`. Each
  asserts the refusal and that nothing is written. Checked by relaxing `isKebabSlug` to
  admit `persona--x` and watching all six fail, then restoring it.
- **Gates.** On the branch and again on the merged `main`, in a clean environment
  (`env -i`, throwaway `HOME`): `npm run typecheck` clean, `npm run lint` one existing
  warning, `git diff --check` clean, `npm test` 4,099 tests, 4,095 pass, 3 skipped, 1 fail
  (`ts/test/runtime/diagnose.test.ts:320`, the standing failure on Node 24.6.0 recorded
  in CR234).

## Renumbered

Captured and delivered as CR235. The Core's `origin/main` registered another CR235 (RS010) before this one was published, so on 2026-12-24 this one became CR245, at the Navigator's word. Its code comments and tests say CR245.
