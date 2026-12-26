[< RS017](index.md) · [Canonical status](../index.md#change-requests)

# CR248 · A persona's id cannot be changed

## Problem

A persona's name can be edited (`updatePersona`); its id cannot. The persona calls
(`lib/desktop.js`) create, read, update and delete, and none changes an id. A persona whose
id is wrong can only be made again and deleted, which leaves its history under an id the
list no longer shows and starts the new persona with none.

## Expected Behavior

- `previewPersonaRename(persona, newPersona, name?)` reads and answers what would move, the
  heirs, the Journeys whose default persona follows, and a digest.
- `renamePersona(persona, newPersona, name?, expectedDigest)` refuses with `persona_changed`
  when the home no longer matches the digest; takes a verified backup and answers its path;
  and under one immediate transaction moves every place that names the persona by id: its
  `identity` row, briefing, descriptor, integrations and extension bindings, the
  Conversations' `persona` and held marker, the memories, the runtime sessions (the global
  sticky default included), the Journeys' `default_persona` and the heirs' `inherits_from`.
  The name changes in the same transaction when asked. It changes nothing, or everything.
- Refusals, each with its own reason: an id that is not a valid persona id
  (`invalid_persona_id`, the reserved prefix included), an id a persona holds
  (`persona_exists`), an id only history holds (`persona_id_in_use`), the persona's own id
  (`persona_id_unchanged`), a persona the home does not keep (`unknown_persona`),
  `persona_changed`.
- Words stay: messages, titles, summaries and memory text keep the old id. The doorman's
  per-session maps of delivered sections are not rewritten, so the first turn under the new
  id delivers the section again under its new header. `desk_path` moves with the row,
  unchanged; the folder is the host's. `ext_*` tables are not searched, as for deletion.

## Impact

A wrong persona id cannot be corrected without losing the persona's history.

## Plan Or Decision

Captured 2026-12-26 at the Navigator's word, from the app's request C13. Decided with it:
heirs follow the rename (this call is the one writer of `inherits_from` besides creation);
no merge, and an id that any place that follows holds, history included, is refused, as a
Journey's rename does, so a deleted persona's history is never folded into another's; the
desk folder is the host's.

Known limit, as for deletion: a home that seeds personas from YAML recreates the old id on
the next `mirror seed`.

### Acceptance

The request's seven scenarios: a preview that answers counts, heirs and a digest; a rename
that leaves the persona, briefing, Conversations, memories, sessions, descriptors,
integrations and bindings under the new id and under no other, with a verified backup;
`listPersonas` and `readPersona` showing it once with its fields unchanged; each refusal with
its own reason and nothing written, the backup included; `persona_changed`; an interruption
after the backup and before the commit leaving the old persona as it was; and a Journey's
data unchanged except a `default_persona` that named the persona.

## Evidence

Read on 2026-12-26 against `main` at `d23919cc`: `persona/personaDeletion.ts`,
`persona/personaCalls.ts`, `journey/journeyRename.ts`, `mirror/doorman.ts`,
`mirror/runtimeSession.ts`, `conversation/personaSubject.ts`.

## Outcome

Implemented on `rs017-calling-and-renaming-personas`. Closed: merged into `main`, not released.

- **The calls.** `previewPersonaRename` and `renamePersona` (`ts/src/persona/personaRename.ts`),
  exported by `lib/desktop.js`; `DESKTOP_API_VERSION` stays 1. The request is `{ persona,
  newPersona, name? }` and, for the act, `expectedDigest`; the digest covers the new id and
  the name, so a preview does not pass for another destination.
- **The places.** Twelve, each with one count and one statement, held against the inventory
  and the schema by test: the persona's row (key, `persona_id`, `name` when asked, a fresh
  `updated_at`) and its briefing, descriptors, integrations, extension bindings, the
  Conversations' `persona` and held marker, memories, runtime sessions, the global sticky
  default, Journeys' `default_persona` and heirs' `inherits_from`. Metadata is rewritten in
  the format it was written in (`ts/src/util/encodedLike.ts`, extracted from the Journey
  rename, behaviour unchanged).
- **The refusals.** `invalid_request`, `invalid_persona_id` (the grammar, so the reserved
  prefix included), `invalid_name`, `unknown_persona`, `persona_id_unchanged`,
  `persona_exists`, `persona_id_in_use` (history or a reference alone holds the id; it names
  the places), `persona_changed`, `backup_failed`. Each refuses before any write and before
  any backup.
- **The act.** One immediate transaction: re-read, digest check, backup (shared with the
  deletion through `takeVerifiedPersonaBackup`, `backups/pre-persona-rename-...`), moves,
  every place counted again (old id nowhere, new id holds what the old held), commit. A
  failure before the commit rolls back and removes the backup.
- **Answers to the app's three questions.** The desk is the persona's `desk_path`, which moves
  with the row unchanged. The doorman's per-session maps are keyed by id and are not
  rewritten: the first turn under the new id delivers the section and the briefing again
  under their new headers (tested). No `ext_*` column is searched, as for deletion.
- **Tests.** `ts/test/persona/personaRename.test.ts` (12): preview writes nothing; the act
  with backup; words and maps stay; list and read after, desk and briefing with it; the name
  in the same act; each refusal with its reason, no write and no backup; `persona_changed`;
  an interruption after the backup (a trigger aborts a memory update) leaves the home as it
  was and removes the backup; Journeys' own data unchanged but one `default_persona`; a held
  turn after the rename; a home not `current`; the inventory against the schema. Checked by
  mutation: dropping the heirs' statement fails two tests.
- **Gates.** Clean environment, Node 24.6.0: typecheck clean, lint one existing warning,
  `npm test` 4,176 tests, 4,172 pass, 3 skipped, 1 fail: `ts/test/runtime/diagnose.test.ts:320`,
  the standing failure.
- Closed on the Navigator's word, 2026-12-26: merged into `main` with `--no-ff` as `26f81314`; the suites ran on the merged result (4,176 tests, 4,172 pass, 3 skipped, 1 fail: `diagnose.test.ts:320`, the standing failure). Not pushed, not released.
