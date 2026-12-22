[< RS013](index.md) · [Canonical status](../index.md#change-requests)

# CR239 · A persona has no desk the Core records

## Problem

A Journey records where its work happens (`project_path`, `setJourneyProjectPath`); a
persona records nothing of the kind. A host that keeps a desk's path itself would carry
it across homes: a rehearsal home or a development build would set up the desks of
production. `readPersona` answers id, name, description, prompt, keywords, default model,
inheritance and `updatedAt`; `updatePersona` keeps every metadata key it does not write.

## Expected Behavior

- A metadata key `desk_path` on the persona's row.
- `setPersonaDesk(dbPath, { persona, deskPath, expectedUpdatedAt })` records it, after
  checking an absolute path to an existing folder, not the Mirror home nor inside it, and
  not the desk of another persona of the same home. A stale read is refused
  `persona_changed`. Nothing is written on a refusal.
- `readPersona` answers `deskPath` (null when none), and `listPersonas` answers it for
  each persona. `updatePersona` keeps the key.
- The key goes with the row when the persona is deleted; the folder is never touched.
- No default is computed: the host proposes the folder and the Core records it.

## Impact

The app cannot keep a desk per home, so it would either put desks inside the home or name
one folder for every home on the machine.

## Plan Or Decision

Captured 2026-12-21 at the Navigator's word (CV-015.DS-002, TS-1, C6). Driver:
@alissonvale. Delivery: `rs013-persona-desks`. The CV line's "home-relative default" is
read as the app's plan asks: the host proposes the default, per home. The write goes
through `openLiveWriteDatabase` (CR233); its driver is told.

### Acceptance

- The request's cases: recorded and read back by `readPersona` and `listPersonas`, kept
  by `updatePersona`; a relative path, a missing folder, the home or a folder inside it,
  and another persona's desk refused with nothing written; deleted with the persona, the
  folder left in place.
- Every existing persona suite passes unchanged.

## Evidence

Read on 2026-12-21 against `main` (`074072bb`): `persona/personaCalls.ts`,
`persona/personaDeletion.ts`, `journey/journeyCalls.ts` (`canonicalDirectory`,
`setJourneyProjectPath`), `lib/desktop.js`.
