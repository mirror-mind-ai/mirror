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

Open.
