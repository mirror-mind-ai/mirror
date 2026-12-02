[< CV9.DS11.US2](../index.md)

# Note for Mirror Desktop: what CV9.DS11.US2 changed in the calls, 2026-12-02

For the `mirror-desktop` Journey. Nothing here breaks Desktop 0.3: no exported name was
removed and none changed meaning, so `DESKTOP_API_VERSION` stays 1. Two calls are new,
and three Conversation calls refuse one thing they used to accept.

## `previewJourneyRename` and `renameJourney` are new

A Journey's slug can change. Every place that names the Journey by its slug follows, in
one transaction: its records, its child Journeys' parent, its sessions and every
session's mode, its Builder and Explorer records, its routing descriptor, its extension
bindings, and an extension's rows in a column named `journey_id` or `journey`. Text that
mentions the slug stays as written. The name does not change; `updateJourney` changes it.

```ts
previewJourneyRename(dbPath, { journeyId, newJourneyId }): JourneyRenamePreview
renameJourney(dbPath, { journeyId, newJourneyId }): JourneyRenameReceipt
```

| Field | Type | What it is |
|-------|------|------------|
| `journeyId`, `newJourneyId` | string | The slug, and the one it would take. |
| `unchanged` | boolean | The new slug is the one it has. `renameJourney` then writes nothing. |
| `children` | string[] | Child Journeys, by slug. Each keeps its own slug, and its parent follows. |
| `records` | `JourneyOwnRecords` | The Journey's own records by kind, the kinds the deletion preview counts. Each follows. |
| `extensions` | `{ extension, table, rows }[]` | Extension rows that name it, by table. `extension` is null when no installed extension owns the table. |
| `bindings` | `{ extension, capability }[]` | The extension capabilities bound to it. Each follows. |
| `modes` | `{ default_journey: boolean, operating_mode: boolean, open_sessions: number, closed_sessions: number }` | The live choices and the sessions' modes that name it. Each follows, and the default persona stays. |
| `pending_preauthorization` | boolean | A pending Plan preauthorization names it. The preauthorization stays as written and stops applying: the Plan needs the person's approval again. |

`renameJourney` answers `{ journeyId, tree, renamed }`: the new slug, the Journey tree
after the rename, and the preview of what followed.

There is no digest. A rename deletes nothing, and renaming back restores every
reference, so it is one call. `renameJourney` takes the preview again itself, and counts
every place again before it commits. A rename that does not add up rolls back.

Refusals are `JourneyCallRejectedError`s:

| Reason | When | `populated` |
|--------|------|-------------|
| `invalid_request` | a slug that is not a non-empty string | — |
| `unknown_journey` | no Journey has the slug | — |
| `invalid_or_duplicate_slug` | the new slug is outside the grammar | — |
| `journey_slug_in_use` | a Journey has the new slug, or a place that would follow already holds it, a closed session's mode included. A rename never merges | `<place>=<rows>` for each place, `journey=1` when a Journey has it |
| `extension_rows_refused` | an extension table's own constraint refused the new slug | the table |
| `rename_incomplete` | a place did not add up before the commit, and nothing changed | the places |

A database that is not current is refused with `DatabaseNotCurrentError`, as the other
Journey calls refuse it. A refusal the preview can see writes nothing, not even the
front door's snapshot.

**What Desktop may want to do.**

- Offer the rename where it offers a move, and show the preview first. The CLI's
  wording is in `ts/src/frontDoor/render/journeyRename.ts`, and
  `render/journeyRefusal.ts` turns `journey_slug_in_use`'s places into words.
- After a rename, use the new slug wherever Desktop holds the old one. The old slug
  names no Journey, so the next section's calls refuse it.

## Three Conversation calls refuse a Journey that does not exist

`ensureConversation`, `renameConversation`, and `rebindConversationJourney` took any
`journeyId`, and filed the Conversation under it whether or not a Journey had it. After a
rename, a window that still held the old slug would have filed its Conversation under a
slug that names no Journey, where the renamed Journey cannot see it and where it makes
the rename back refuse. Each call now throws `ConversationCallRejectedError` with reason
`unknown_journey`, and writes nothing. `ConversationCallRejection` gains that reason.

**What Desktop may want to do.** On `unknown_journey`, read the tree again
(`readJourneyTree`) and use the slug the Journey has now, or say that it is gone.

## Unchanged

- `previewJourneyDeletion`, `deleteJourneyWithRecords`, and `deleteJourney` answer as
  they did, field for field. The inventory the deletion and the rename both read moved
  into a module of its own. It is not exported.
- `addJourney`, `moveJourney`, and `updateJourney`.
