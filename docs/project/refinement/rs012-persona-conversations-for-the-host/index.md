[< Refinement Workbench](../index.md)

# RS012 · Persona Conversations for the Host

## Framing

Nautilus for Mirror lets a person talk with a persona in a Conversation held to that
persona and to no Journey. The calls a host makes through `mirror-mind/desktop`
(CV24) know one subject only: `ensureConversation` refuses a Conversation without a
Journey, the append contract requires `journeyId`, and `deliverMirrorContext` routes the
turn's persona by its subject and resolves a Journey even when the host names none. The
app proved the rest of its side with a fixture Journey standing in for the persona; this
story replaces that fixture with a first class row.

## Outcome

A host can provision, feed and deliver a Conversation whose subject is a persona: the
row has no Journey, the persona it is held to is recorded apart from the persona that
last answered, every Journey path refuses it, and a turn in it keeps its persona and
loads no Journey. A seam that forgets to branch is refused by the Core, never filed under
a Journey.

## Boundaries

- Additive: every Journey call, request and receipt stays as it is, and
  `DESKTOP_API_VERSION` stays 1.
- No migration: `conversations.journey` and `conversations.persona` already allow null.
- Not memory routing, the persona briefing, the per turn persona, or listing, renaming
  and deleting a persona Conversation; those calls stay Journey bound and refuse it.
- No release here: the host reaches the branch through a development pin.
- Keep document backlog status in the canonical [Workbench index](../index.md).

## Change Requests

- [CR235 · No test holds the reserved persona prefix out of every path that creates a Journey](cr235-no-test-holds-the-reserved-persona-prefix-out-of-journey-slugs.md)
- [CR236 · A host cannot hold a Conversation to a persona](cr236-a-host-cannot-hold-a-conversation-to-a-persona.md)
- [CR237 · A host's turn cannot keep its persona, and a turn with no Journey still loads one](cr237-a-hosts-turn-cannot-keep-its-persona.md)
