[< Refinement Workbench](../index.md)

# RS017 · Calling and Renaming Personas

## Framing

A host that shows personas beside Journeys asks two more things of the Core. In a persona's
own Conversation the person wants to call another persona for one message, with the
Conversation in front of it; the Core refuses `namedPersona` beside `personaId` (CR244 wrote
that refusal so a held turn routes nothing), and the doorman puts the held persona before the
named one. And a persona whose id is wrong can only be made again and deleted, which leaves
its history under an id the list no longer shows; no call changes an id.

## Outcome

A host names the persona that answers one turn of a persona's Conversation, which stays held
to its own persona; and a host changes a persona's id, and its name when asked, in one act
that moves every record that names it, behind a verified backup.

## Boundaries

- Additive: a request without `namedPersona` is answered and written exactly as today;
  `DESKTOP_API_VERSION` stays 1; no migration.
- The persona briefing and the panorama stay a held turn's (CR238, CR240), and are not
  repeated when the Conversation already holds them (CR203, CR206).
- The Core records no source of a turn's persona (CR244); a named turn's trace is the absent
  `persona_routing` row and the session's persona.
- A persona's rename never merges: an id any place already holds is refused. Words stay:
  messages, titles, summaries and memory text keep the old id.
- A persona's desk folder is the host's; the Core moves only the recorded `desk_path`'s
  owner, never the path.
- Keep document backlog status in the canonical [Workbench index](../index.md).

## Change Requests

- [CR247 · A persona cannot be named for a turn of another persona's Conversation](cr247-a-persona-cannot-be-named-for-a-turn-of-another-personas-conversation.md)
- [CR248 · A persona's id cannot be changed](cr248-a-personas-id-cannot-be-changed.md)
