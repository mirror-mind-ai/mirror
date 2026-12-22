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

## Outcome

Implemented on `rs013-persona-desks`, in the commit after CR238's. Awaiting the
Navigator's close.

- **The call.** `setPersonaDesk(dbPath, { persona, deskPath, expectedUpdatedAt })`
  answers the persona whole, as `readPersona` does. The path is recorded as its real
  path. Refusals are `PersonaCallRejectedError`s: `invalid_desk_path` (not absolute,
  missing, a file or a link), `desk_in_mirror_home` (the home, the database's folder,
  or inside it), `desk_taken` (another persona's desk; `personas` names it),
  `persona_changed` (a stale read), `unknown_persona`, `metadata_unreadable`,
  `invalid_request`. Setting the desk the persona already has writes nothing.
- **The reads.** `readPersona` and every `listPersonas` entry answer `deskPath`, null
  when none. `updatePersona` keeps `desk_path` as it keeps every key it does not
  write. The deletion takes it with the row and never touches the folder.
- **Tests.** `ts/test/persona/personaDesk.test.ts` (8). Two existing exact-shape
  assertions in `personaCalls.test.ts` gain `deskPath: null`, and the desktop export
  list gains `setPersonaDesk`. Checked by mutation: without the home check and the
  holder check, their two tests fail.
- **Seen, not done.** A desk that contains the home (a folder above it) is accepted,
  as the request asks only for the home and inside it. And `desk_path` is a machine
  path in identity metadata, like a Journey's `project_path`: the multi-device work
  will have to keep it from travelling.
- **Gates.** In a clean environment (`env -i`, throwaway `HOME`), Node 24.6.0 (the `node` on the clean `PATH`):
  `npm run typecheck` clean, `npm run lint` one existing warning
  (`ts/test/scripts/testTempHomes.test.ts`), `git diff --check` clean, `npm test`
  4,123 tests, 4,119 pass, 3 skipped, 1 fail: `ts/test/runtime/diagnose.test.ts:320`,
  the standing failure recorded in CR234, still the only one.
- **The notice to the CR233 driver.** The write goes through `openLiveWriteDatabase`,
  which CR233 reshaped. The notice about CR236 is still unsent and now covers this CR
  too; it stays with the Navigator.
- Not merged, not pushed, not released: the branch merges with `--no-ff` when the
  Navigator closes it, and goes out in the one release after C10.
