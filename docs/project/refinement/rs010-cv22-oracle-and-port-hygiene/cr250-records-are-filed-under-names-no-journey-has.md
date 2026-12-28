[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR250 · Records are filed under names no journey has, and nothing shows them or sets them right

## Problem

A memory, a task, and a conversation each name their journey by its slug, in a column no
foreign key guards. In a long-lived home many of them name a journey that does not exist.

[CV9.DS11.US2](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us2-a-journey-can-be-renamed-without-losing-a-record/index.md)
stopped new ones: a command that files a record refuses a journey that does not exist, and
a journey a model names is used only when a journey has it. That is on `main` and in the
0.45.0 previews, and not yet in a stable release. The rows already there were left as they
are, and nothing deals with them:

- **No journey shows them.** A read by journey answers only for a slug someone names, and
  nobody would name these.
- **Nothing says they exist.** `runtime diagnose`'s `orphaned_journey_reference` covers an
  extension's binding and a routing descriptor, and no other row.
- **A new journey of that name takes them without a word.** `journey create` looks at the
  journeys there are, and not at what already carries the name. It is what
  [CR202](cr202-a-deleted-journey-leaves-its-extension-bindings-behind.md) found for
  bindings.
- **A rename to that name is refused**, naming what holds it. That is right, and it leaves
  the person with no way to clear it.
- **Some names can never be a journey's.** They are outside the slug grammar, so not even
  creating the journey would reach their rows. One is `slug or null`, the words the
  extraction prompt itself uses to say what to put in that field.

## Expected Behavior

- A person can see which names carry records and have no journey, with how many of each kind.
- For each name they can file its records under a journey they choose, or under none. The
  change is shown before it is made, and is made behind an archive, as the home's other
  repairs are.
- Nothing is refiled on Mirror's own judgment.
- `journey create` says so when the name it is given already carries records.
- Decided when this is planned: where the list is shown, a `diagnose` finding, a note, or
  a command of its own; and whether a memory is offered the journey of the conversation it
  came from, when that journey exists.

## Impact

Medium. Nothing is lost: a search with no journey still finds a stray memory. But the
journey it is about does not show it, its deletion does not take it, and its rename does
not move it.

The Navigator's reorganization of his home, which validates CV9.DS11, meets this: it
creates and renames journeys, and one of the names it needs already carries stray
memories.

## Plan Or Decision

Captured, unassigned, 2026-12-28, at the Navigator's direction. Found while
[CR226](cr226-a-deleted-journeys-memories-stay-cited-and-distilled-in-consolidations.md)'s
counts were checked against his production home: two of the names its consolidations cite
have no journey. Current Focus unchanged.

Not planned.

Revisit trigger: the reorganization of the Navigator's home, or a home updated to a stable
release that holds CV9.DS11.

## Evidence

Read on 2026-12-28 at `1404a202`. The two homes were opened read-only (`immutable=1`), and
only counts and the shape of the names were read.

| Filed under a name no journey has | Production | Development |
|---|---|---|
| Memories | 262 of 2,785, under 21 names | 189 of 1,275, under 11 |
| Tasks | 155 of 2,280, under 30 names | 115 of 963, under 17 |
| Conversations | 33 of 2,224, under 3 names | 32 of 976, under 2 |
| Runtime sessions | 3 | 1 |
| Explorer stories | 1 | 0 |
| Attachments, journey paths, descriptors, bindings | 0 | 0 |

- **In production,** 5 of the 21 names are outside the slug grammar and hold 51 memories.
  The newest stray memory is from 2026-12-03. That home runs 0.44.2, which files a memory
  under whatever journey the model names.
- **Where the 262 came from:** 151 from a conversation filed under a journey that exists,
  78 from one filed under the same stray name, and 33 from neither.
- `ts/src/extraction/prompts.ts`: `"journey": "slug or null"` in the shape the model is
  asked to answer in. Three production memories are filed under `slug or null`.
- **Reproduced on a scratch home,** with one memory filed under `ghost`:
  - `mirror journey rename other ghost`: "no journey was renamed: 'ghost' is already in
    use, though no journey has it: held by 1 memory. Choose another slug."
  - `mirror runtime diagnose` does not name it.
  - `mirror journey create ghost` answers "Created journey 'ghost'", and
    `mirror memories --journey ghost` then lists the memory.

Not read: how each name came to be. A journey removed by hand, a slug typed into a
command, and a name a model made up all leave the same row.

## Outcome

Open.
