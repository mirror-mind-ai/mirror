[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR249 · Where the ledger is set to keep prompts, a deleted journey's words stay in the calls that name no conversation

## Problem

`llm_calls` holds one row for each provider call. By default it keeps no text:
`MEMORY_LOG_LLM_CALLS` is `metadata`, and the prompt and the response are stored empty.
Set to `full`, which a person does to debug, it keeps both whole.

Deleting a journey deletes the provider calls of its conversations, found by
`conversation_id`, "because their prompts are the Journey's own words"
(`ts/src/journey/journeyDeletion.ts`, rule 2). A call that names no conversation is found
by nothing, and stays. Under `full` these can hold what the deleted journey said:

- `consolidate scan` and `shadow scan`: the text of every memory they read, and the
  journey's name beside each memory of a cluster;
- `descriptor generate`: the journey's own document;
- `mirror load` with a query: reception's prompt, which holds the query;
- `journal`: the entry; `week plan`: the plan; `consult`: the question and its context;
- an embedding: the text embedded, a turn's, a search's, or a merged memory's.

The deletion's preview counts the provider calls it deletes and does not say that others
may hold the journey's words.

## Expected Behavior

- In a home whose ledger keeps prompts, deleting a journey leaves none of its words in a
  stored prompt or response, or the preview says what stays and how a person removes it.
- Decided when this is planned, among: linking a call to the journeys whose text it holds;
  deleting stored text from every unlinked call when a journey goes; a command that clears
  stored text; or saying it in REFERENCE beside the setting, and in the preview.

## Impact

Low. It needs `full`, which no one gets without asking for it, and neither of the
Navigator's homes holds one stored prompt. Where it is on, the text is the most sensitive
the home holds, and nothing says it outlives the deletion.

## Plan Or Decision

Captured, unassigned, 2026-12-25, at the Navigator's direction, from the security
engineer's finding in the review of
[CR226 and CR227's plan](cr227-full-copies-of-the-database-land-wherever-backups-leads.md#review-2026-12-03).
Current Focus unchanged.

Captured first as CR247, and renumbered CR249 on 2026-12-28 before its first commit:
RS017's CR247, "A persona cannot be named for a turn of another persona's Conversation",
had reached `main` first, on 2026-12-26. CR249 was the next number unused on every branch.

The finding, and the Driver's question that led to this capture, said that a scan logs the
memories it reads word for word. That is true only under `full`. Reading the ledger while
capturing it showed so, and showed that a scan is one of several calls this holds for.

Not planned.

Revisit trigger: a home kept with `MEMORY_LOG_LLM_CALLS=full`, or the planning of
[CR219](cr219-a-memory-cannot-be-forgotten.md), since forgetting one memory meets the same
rows.

## Evidence

Read on 2026-12-25, at `d23919cc`. Not reproduced:

- `ts/src/providers/config.ts`, `resolveLogLlmCallsMode`: unset is `metadata`; `full`, or
  the older `1`, keeps bodies. `ts/src/observability/llmCalls.ts`, `logLlmCall`: outside
  `full`, `prompt` and `response` are written as empty strings.
- **Calls logged with no conversation:** `consolidation` and `shadow_scan` in
  `ts/src/frontDoor/cli.ts`; `journal_classification`, `week_plan` and `descriptor` in
  `ts/src/frontDoor/contentTailRoute.ts`; `reception` in `ts/src/mirror/orchestration.ts`;
  `consult` in `ts/src/consult/core.ts`; and the embeddings of the doorman, a search, a
  merge, a journal entry, Soul Mode, and the MCP server. Persona routing also names none,
  and stores no text in any mode.
- `ts/src/cultivation/propose.ts`: `formatCluster` writes each memory's journey, title,
  content and context into the prompt, and `formatShadowMemories` its id, title, content
  and context.
- **The two homes,** opened read-only (`immutable=1`), counts only: no row of `llm_calls`
  holds a prompt, in either.

## Outcome

Open.
