[< Refinement Workbench](../index.md)

# RS014 · The Territory for a Held Persona

## Framing

A persona holds a Conversation of its own (RS012) and works at a desk with a briefing
(RS013). Inside a Journey the agent knows much about one thing; a persona at its desk
should know a little of everything the person carries. Today a held turn's context has
no view of the Journeys, and a held Conversation is never learned from, so nothing said
at the desk returns to the Journey it concerns. The request is CV-015.DS-003, TS-1, from
the app's Journey (C7 and C9); C8, the persona per turn in message metadata, left that
story for lack of a reader.

## Outcome

A turn held to a persona carries a panorama of the Journeys in motion, after the
persona's briefing, again on a delta only when it changed. The host's learning pass
learns from a held Conversation too, and files each memory and task under the Journey in
motion the model names, else under none, always with the held persona.

## Boundaries

- No call is added and none changes its shape: `deliverMirrorContext` and
  `learnFromConversations` keep their requests and answers; `DESKTOP_API_VERSION` stays 1.
- No migration: a new session metadata key and a new selection need no schema change.
- A Journey turn's context, a Journey Conversation's extraction prompts (bytes
  included), and the terminal's `runConversationExtraction` do not change.
- Learning goes through `openLiveWriteDatabase`, as it already did; CR233's driver is
  told with the notice about CR236, CR238 and CR239, still unsent.
- No release here: the host reaches the branch through a development pin.
- Keep document backlog status in the canonical [Workbench index](../index.md).

## Change Requests

- [CR240 · A held persona sees none of the Journeys](cr240-a-held-persona-sees-none-of-the-journeys.md)
- [CR241 · A held persona's Conversation is never learned from](cr241-a-held-personas-conversation-is-never-learned-from.md)
