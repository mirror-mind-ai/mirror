[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR254 · Seven writers still file under a journey that does not exist, `journey update` and Desktop's learning pass among them

## Problem

[CV9.DS11.US2](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us2-a-journey-can-be-renamed-without-losing-a-record/index.md)
promised that a record is filed under a journey only when that journey exists. It gave
the check to the writers it knew of. Each writer asks for itself, nothing lists them, and
these do not ask, or ask too early:

1. **`mirror journey update <slug>`** writes the journey path of a journey that does not
   exist and answers "Journey path 'x' updated." US2's plan records it as already
   refusing. It does not, and a test holds that it does not.
2. **`mirror explore story`**, the actions `open`, `update`, `thicken`, `attractors` and
   `experiment`, each file a story and answer as if it had worked. `archive` and `clear` leave a
   session row.
3. **Mirror Desktop's learning pass** (`learnFromConversations`) files a memory under
   whatever journey the model names. The terminal's extraction has had the check since US2.
4. **Desktop's `deliverMirrorContext`** takes a journey that does not exist and makes it the
   default journey, the operating mode's, and the session's.
5. **`mirror identity set journey_path <slug>`** writes the row `journey update` writes.
6. **`mirror week save`** files a task under the journey its plan named, however long ago.
7. **Extraction, in flight.** The terminal's extraction reads the conversation's journey,
   waits on the model, and files under what it read. A rename in between leaves the
   memory and the tasks under the old slug. A deletion leaves the tasks.

After a rename, the first two lose work without a word. A session that loaded the journey
still holds the old slug. Its next status update, or its next insight, goes under a name no
journey has, and the command says it worked. The rename has just told the person that the
open session "follows it".

Neither documented way back works for them. The rename back is refused, because the old
slug is in use. `journey refile` to the renamed journey is refused, because a journey has
one path and one active story. The stray can only be filed under a third journey.

## Expected Behavior

- No command, host call, or model answer files a record under a journey that does not
  exist when the record is written.
- After a rename, a command that uses the old slug says so and writes nothing.
- A command or a host call added later that takes a journey fails a test until someone
  decides what it does with one that does not exist.

## Impact

High for two of them. `journey update` is how an agent records where a journey stands. The
learning pass files memories with nobody watching, and makes the kind of name
[CR250](cr250-records-are-filed-under-names-no-journey-has.md) found in the Navigator's production
home, where three memories are under `slug or null`. Medium for the others. Nothing is deleted,
and `runtime diagnose` notes the strays.

## Plan Or Decision

Captured, unassigned, 2026-12-30, at the Navigator's direction, from the review of CV9.DS11
he asked for before v0.45.0. The review reported 2, 4, 5, 6 and 7. The review of the plan
found 1 and 3, which the first had missed.

Batched with [CR253](cr253-a-journeys-deletion-is-confirmed-by-counts.md), CR255, CR256 and
CR257: one branch and one plan, recorded in
[CR253's Plan Or Decision](cr253-a-journeys-deletion-is-confirmed-by-counts.md#plan-or-decision).

## Evidence

Measured on 2026-12-30 at `70961d72`, on scratch homes, with Node 26.15.1.

- **The sweep.** 35 commands that take a journey and 12 Desktop calls, each run with a slug no
  journey has, and every table searched for the slug afterwards. Left something: the seven
  `explore story` actions above, `journey update`, `identity set journey_path`,
  `identity set scene_orientation` (a display cache no code writes or reads), and
  `deliverMirrorContext` on a turn that delivers the whole context. `identity set journey`
  creates the journey, as it should. The rest left nothing.
- **`journey update` after a rename.** `zq-status` renamed to `zq-status-new`, then
  `mirror journey update zq-status "…"`: exit 0, "updated", and the renamed journey still
  shows its old path. The rename back is refused ("held by 1 journey path"), and so is the
  refile ("a journey cannot have two").
- **Explorer after a rename.** `explore story thicken` with the old slug: exit 0, the card
  `STORY THICKENED`, and a second active story under the old slug.
- **The learning pass.** With a model stub that names `slug or null` for a memory and
  `ghost-journey` for a task: the memory is filed under `slug or null`, and the task under the
  conversation's journey, because tasks go through the check and memories do not.
- **Extraction in flight,** with the real command run while the stub was being asked. Rename:
  the memory and the task are under the old slug, and the conversation under the new one.
  Deletion: the task is under the deleted journey's slug.
- **How long the wait is.** In a copy of the development home, extraction's model calls add up
  to a median of 7.1 s a conversation, and 12.3 s at the 90th percentile, over 106 of them.
- `ts/test/frontDoor/journeyUpdateCli.test.ts`: "does not require the journey slug to already
  exist".
- The development home holds no journey path and no Explorer story without a journey.

### Implementation, 2026-12-30

- **The list,** `ts/test/frontDoor/journeyTakers.test.ts`: 35 command
  lines, every Builder subcommand, and 18 calls of `lib/desktop.js`. Each is run with a slug no journey
  has, and every table is searched for the slug afterwards. Two more commands are listed and not run,
  each with why it can file nothing. A line or a call without an entry fails.
- **Where a record goes,** `ts/test/conversation/filedAsWritten.test.ts`: a rename, a move and a
  deletion while a stub stands for the model, for the terminal's extraction and for the learning pass.
  A conversation deleted meanwhile gets nothing, and counts no failed attempt.
- **What the tests had been leaning on.** One test held the defect itself, `journey update` on a slug
  that does not exist. The others wrote for journeys their fixtures never made, and make them now.

## Outcome

Done on 2026-12-30, delivered by [PR #91](https://github.com/mirror-mind-ai/mirror/pull/91) and validated with
[CR253](cr253-a-journeys-deletion-is-confirmed-by-counts.md#validation-2026-12-30). Not released.
