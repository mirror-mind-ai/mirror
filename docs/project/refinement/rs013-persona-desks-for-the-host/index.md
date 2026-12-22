[< Refinement Workbench](../index.md)

# RS013 · Persona Desks for the Host

## Framing

A persona now holds a Conversation of its own (RS012). Nautilus for Mirror gives that
Conversation a desk: a folder outside the Mirror home where the persona's turns run, and
a briefing that says how the desk works, read only there. The briefing lives in the Core,
as a Journey's does, and the Core records each desk's path, as it records a Journey's
`project_path`, so a rehearsal home or a development build never sets up the desks of
another home. The request is CV-015.DS-002, TS-1, from the app's Journey (C5 and C6).

## Outcome

A host can read and write a persona's briefing whole, the turn held to that persona
carries it after the persona's own section and again only when revised, and a host can
record where the persona's desk is and read it back with the persona. Deleting the
persona takes the briefing and the desk path with it and never touches the folder.

## Boundaries

- Additive: every existing call keeps its meaning and `DESKTOP_API_VERSION` stays 1.
- No migration: a new identity layer and a new metadata key need no schema change.
- The legacy metadata `briefing` some older personas hold is neither read nor migrated.
- No default desk is computed here: the host proposes the folder, the Core records it.
- Both writes go through `openLiveWriteDatabase`, which CR233 reshaped; its driver is
  told, with the notice about CR236 still unsent.
- No release here: the host reaches the branch through a development pin.
- Keep document backlog status in the canonical [Workbench index](../index.md).

## Change Requests

- [CR238 · A persona has no briefing of its own](cr238-a-persona-has-no-briefing-of-its-own.md)
- [CR239 · A persona has no desk the Core records](cr239-a-persona-has-no-desk-the-core-records.md)
