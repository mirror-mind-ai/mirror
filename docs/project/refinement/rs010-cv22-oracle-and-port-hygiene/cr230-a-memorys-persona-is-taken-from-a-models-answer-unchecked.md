[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR230 · A memory's persona is taken from a model's answer without checking that a persona has it

## Problem

When extraction files the memories of a conversation, the model's answer may name each
memory's persona. `toExtractedMemory` (`ts/src/extraction/conversation.ts`) keeps any
string the model writes there, and the memory is filed under it.

CV9.DS11.US2 closed the same gap for the journey (its decision 8, in
`docs/project/decisions.md`). A journey a model names is used only when a journey has it,
and otherwise the memory takes the conversation's journey. The persona has no such
check.

The development home holds 61 memories whose persona no persona has. The values are
`Vinícius` and `Mirror`: the owner's name and the product's, which the model wrote where
a persona belongs.

## Expected Behavior

- A persona a model names is kept only when a persona has it. Otherwise the memory takes
  the conversation's persona, or none, as the journey does.
- Whether existing rows are repaired, and how, is for the plan.

## Impact

Low to medium. A memory filed under a persona that does not exist belongs to no persona:
nothing that reads memories by their persona finds it. It grows with every extraction.

## Plan Or Decision

Captured, unassigned, 2026-12-03, at the Navigator's direction, from
[CV9.DS11.US2](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us2-a-journey-can-be-renamed-without-losing-a-record/index.md)'s
Debt Review. Current Focus unchanged.

Taken up on 2026-12-30 by the Navigator's decision, when its trigger came: the next change to
extraction is [CR254](cr254-seven-writers-still-file-under-a-journey-that-does-not-exist.md)'s. It is a
commit of its own in the batch planned in
[CR253](cr253-a-journeys-deletion-is-confirmed-by-counts.md#plan-or-decision). Driver `@viniciusteles`,
Delivery the branch `cr253-cr257`. This CR's part of the plan:

- A persona a model names for a memory is kept only when a persona has it. Otherwise the memory takes
  the conversation's persona, or none.
- Extraction and Desktop's learning pass ask when they write the memory, by one function.
- The memories already filed under a name no persona has stay as they are.

## Evidence

Read on 2026-12-03, at `5a904685`. Not reproduced in a test:

- `ts/src/extraction/conversation.ts`, `toExtractedMemory`: `persona` is the model's string
  when it is one, else the default.
- `ts/src/conversation/extraction.ts`: the memory row is written with that persona.
- `ts/src/conversation/extraction.ts`, `journeyToFile`: the journey's check, which the
  persona lacks.
- The development home, opened read-only: 61 memories whose `persona` has no row in the
  `persona` layer, with the values `Vinícius` and `Mirror`.

### Implementation, 2026-12-30

Built with [CR254](cr254-seven-writers-still-file-under-a-journey-that-does-not-exist.md), by the function
that answers for the journey: the model's persona when a persona has that name, else the conversation's
at the moment the record is written. `ts/test/conversation/filedAsWritten.test.ts` holds it for the
terminal's extraction and for the learning pass, a persona renamed meanwhile included. The 61 memories
stay as they are.

## Outcome

Done on 2026-12-30, delivered by [PR #91](https://github.com/mirror-mind-ai/mirror/pull/91) and validated with
[CR253](cr253-a-journeys-deletion-is-confirmed-by-counts.md#validation-2026-12-30). Not released.
