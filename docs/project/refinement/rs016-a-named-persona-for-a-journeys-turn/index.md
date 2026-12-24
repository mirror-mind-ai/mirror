[< Refinement Workbench](../index.md)

# RS016 · A Named Persona for a Journey's Turn

## Framing

In a Journey's Conversation the persona of a turn is routed by its subject (CR203): the
router's answer, else the Journey's default, else none. Nautilus for Mirror now lets the
person choose which persona answers, for the whole Conversation or for one message. The
choice is the person's word, not an inference, and it must reach the turn with the
Journey's context kept. A host's turn cannot carry it today: `deliverMirrorContext`
takes `journeyId` or `personaId`, and `personaId` is for a Conversation held to that
persona (CR237), which drops the Journey. The request is CV-015.DS-007, TS-1, from the
app's Journey (C11).

## Outcome

A host names the persona that answers one turn of a Journey's Conversation, and the
turn's context is the Journey's with that persona, routed by no one.

## Boundaries

- Additive: a request without `namedPersona` is answered and written exactly as today;
  `DESKTOP_API_VERSION` stays 1; no migration.
- The persona briefing and the panorama stay a held turn's (CR238, CR240).
- Built on RS015 (`rs015-specific-conversations`, `34716907`), which the app's dev pin
  carries and which is not merged yet; merged after it.
- The turn writes through the turn writer, as every delivery does; CR233's driver is told
  with the notice about CR236 and its successors, still unsent.
- Keep document backlog status in the canonical [Workbench index](../index.md).

## Change Requests

- [CR244 · A host cannot name the persona of a Journey's turn](cr244-a-host-cannot-name-the-persona-of-a-journeys-turn.md)
