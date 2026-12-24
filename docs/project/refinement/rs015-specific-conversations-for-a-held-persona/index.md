[< Refinement Workbench](../index.md)

# RS015 · Specific Conversations for a Held Persona

## Framing

A persona holds a Conversation of its own (RS012), works at a desk (RS013) and knows the
territory (RS014). Nautilus for Mirror now lets the person open more than one Conversation
with a persona, delete one behind the Core's backup, and carry one into a Journey. Two
host calls still know only Journeys: `deleteConversation` takes a `journeyId`, and
`inspectConversation` cannot say which persona holds a Conversation. The request is
CV-015.DS-005, TS-1, from the app's Journey (C10). Of the four calls the CV named,
`listJourneyConversations` and `renameConversation` are not needed and do not change.

## Outcome

A host can delete a Conversation held to a persona by naming that persona, with the
backup and the session closing a Journey's deletion has, and can read from
`inspectConversation` which persona holds a Conversation.

## Boundaries

- Additive: a Journey's deletion and every existing field answer as today;
  `DESKTOP_API_VERSION` stays 1; no migration.
- The deletion goes through `openLiveWriteDatabase`, as CR234's already did; CR233's
  driver is told with the notice about CR236 and its successors, still unsent.
- No release here: the host reaches the branch through a development pin.
- Keep document backlog status in the canonical [Workbench index](../index.md).

## A finding beside the request

Recorded, not taken up: in the Navigator's home the `persona` column of `memories` holds
values that name no persona the Mirror keeps (an older id of a persona, `Espelho`,
`mirror`, the text `null`, a signature with its `◇`), written by older extractions. The
app's persona Memory reads the exact id and shows none of them. Whether to reconcile them
is for a Change Request of its own; CR230 (a memory's persona taken from the model
unchecked) is where such values come from.

## Change Requests

- [CR242 · A host cannot delete a Conversation held to a persona](cr242-a-host-cannot-delete-a-conversation-held-to-a-persona.md)
- [CR243 · A host cannot read which persona holds a Conversation](cr243-a-host-cannot-read-which-persona-holds-a-conversation.md)
