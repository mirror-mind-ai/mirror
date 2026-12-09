[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR234 · Let the host delete a Conversation

## Problem

Nautilus for Mirror offers "Delete Conversation" and refuses it with "Deleting
Conversations is not available in Nautilus yet.", because `mirror-mind/desktop`
(`lib/desktop.js`) exposes no deletion. It exports `ensureConversation`,
`appendConversationMessages`, `renameConversation`, `rebindConversationJourney` and the
reads, and nothing that removes a Conversation.

The routine exists. `deleteConversation(db, conversationId)`
(`ts/src/conversation/conversationDeletion.ts`) is what `discard-current`, the removal of
imported Pi conversations (CR154) and the Journey deletion use. It deletes the
Conversation's messages and summary embedding, keeps its memories, provider calls,
session rows and identity integrations with their link cleared, and opens no transaction
of its own.

Two things stand between the routine and a host's call:

- **The host's writer cannot delete.** Every Conversation call writes through
  `openDatabaseForConversationWrites`, and that handle refuses any `DELETE` by design
  ([decision](../../decisions.md#a-hosts-conversation-writes-are-narrowed-not-snapshotted)):
  "What this decision gives up is the per-write undo, for writes that cannot destroy
  anything." The decision also says a further narrowed writer is a new decision.
- **A deleted Conversation's session stays open and unmarked.** The routine clears
  `runtime_sessions.conversation_id` and leaves `active = 1`. CR216 keeps a guessed
  session off a host's by the mark on the host's Conversation; with the Conversation
  gone, `guessRuntimeSessionId` accepts the session (`conversation_id IS NULL`), and a
  terminal's `mirror load` and `mirror log` that name no session could land in it again.
  `discard-current` closes its session after the same deletion, for the same reason.

## Expected Behavior

- `deleteConversation(dbPath, { conversationId, journeyId })` in `mirror-mind/desktop`,
  sibling of `renameConversation` and `rebindConversationJourney`, answering
  `{ conversationId, journeyId, backup: { path, sha256, sizeBytes } }`.
- Opens only a `current` database and never migrates: `DatabaseNotCurrentError`
  otherwise.
- An invalid request, a Journey that does not exist, a Conversation that does not exist,
  and a Conversation of another Journey are refused with `ConversationCallRejectedError`
  and change nothing. A second deletion of the same Conversation is refused as one that
  does not exist.
- The deletion is the routine's, unchanged, and permanent: no trash, no mark.
- The whole database is copied first, to a backup named for the Conversation and never
  reused, checked to read as the Conversation about to go, and never removed by the core.
  A copy that fails or does not verify refuses the deletion with `backup_failed`.
- Everything moves in one transaction: a failure part way leaves the home as it was.
- A session bound to the deleted Conversation is left closed, as `discard-current` leaves
  its own, so no guess lands on it. The host's next `ensureConversation` for that session
  starts a new Conversation and reopens it.

## Impact

A person cannot remove a Conversation from Nautilus; the only routes are
`discard-current` for the one a terminal session is in, or deleting the whole Journey.

## Plan Or Decision

Captured 2026-12-09 at the Navigator's word, from Nautilus for Mirror. Driver:
@alissonvale. Delivery: `cr234-let-the-host-delete-a-conversation`. The Nautilus side
(calling the new function from `host.mjs`, the new Core pin, removing the refusal,
the dialog's text) is a CR of the app's.

Decided by the Navigator on 2026-12-09, after two options were laid out (a narrowed
deletion writer with no copy, or a copy before each deletion):

- **A copy before each deletion.** The call does not use the narrowed handle, which keeps
  refusing every `DELETE`. It opens as the persona and Journey deletions do, through
  `openLiveWriteDatabase`, behind the pre-write snapshot. Inside one immediate transaction
  it checks the request, takes the named backup
  (`backups/pre-conversation-deletion-<id>-<UTC stamp>-<random>.db`, 0600), checks that
  the backup reads as the live Conversation (its row and the count of each referencing
  table), and only then deletes. A deletion that fails after the copy removes it; one that
  commits keeps it. Recorded as an amendment to the host-writes decision.
- **Close the bound session.** In the same transaction, each session bound to the
  Conversation (the two global ones aside) is written `active = false` with a `closed_at`
  through `upsertRuntimeSession`, as `discard-current` does.

The cost, accepted: about a second and a file the size of the database per deletion, kept
until the person removes it.

### Non-goals

- Changing `deleteConversation`, the schema, `discard-current`, or the CLI.
- A preview and digest, as the Journey and persona deletions take: a Conversation's
  deletion removes no machinery and no other record, and keeps what outlives it. The host
  confirms in its own dialog.
- The Nautilus side.

### Acceptance

- A Conversation of the named Journey is deleted: it leaves `listJourneyConversations`,
  its messages and embedding are gone, and a memory extracted from it stays with
  `conversation_id` null.
- A Conversation of another Journey is refused, and nothing changes.
- A Conversation that does not exist, or was already deleted, is refused.
- A database that is not `current` raises `DatabaseNotCurrentError`, and is not migrated.
- A failure part way through rolls everything back.
- The test that reads the schema's foreign keys and demands a decision per table still
  passes.
- A host session bound to the deleted Conversation is closed, and a load naming no
  session does not land on it.
- The backup is owner-only, reads as the home before the deletion, and stays; a refused
  or failed deletion keeps none; a backup that does not verify refuses with
  `backup_failed`.

## Evidence

Read on 2026-12-09 against `origin/main` (`a4dd8874`, v0.44.2 plus 36 commits):

- `lib/desktop.js`: the Conversation exports end at `rebindConversationJourney`.
- `ts/src/conversation/hostCalls.ts`: `withConversationWrites` checks the migration report
  and opens `openDatabaseForConversationWrites`; `exactConversation` refuses an unknown id
  with `conversation_unavailable`; `renameConversation` refuses another Journey's
  Conversation the same way; `rebindConversationJourney` does not check the Journey it
  moves from. Neither treats any Conversation as special.
- `ts/src/db/database.ts`, `assertConversationStatement`: a `SELECT`, three whole
  `INSERT … VALUES`, the two session upserts, an `UPDATE conversations` of four columns;
  no `DELETE`.
- `ts/src/conversation/logger.ts`, `getOrCreateSessionConversation`: a session whose
  `conversation_id` is null gets a new Conversation. `discardCurrentConversation`
  deletes, then writes its session `active: false`.
- `ts/src/mirror/runtimeSession.ts`, `guessRuntimeSessionId`: accepts an active session
  with `conversation_id IS NULL`.
- The Core has no Conversation a Journey depends on: nothing names one as a Journey's
  root. `exploratory_stories.source_conversations_json` lists Conversations by id, as
  text; it is history and keeps the id, as it does after `discard-current`.

## Outcome

Implemented on `cr234-let-the-host-delete-a-conversation` (`85d75ce8`), validated by the
Navigator on 2026-12-09 and merged into `main` with `--no-ff` (`79ce2fd9`). Closed `done`.
Not pushed and not released: it reaches users with the next release.

- **The call.** `deleteConversation` (`ts/src/conversation/hostCalls.ts`, exported by
  `lib/desktop.js`) opens through `openLiveWriteDatabase`, takes the named backup, checks
  it against the live Conversation's row and reference counts, runs
  `conversationDeletion.ts` unchanged, and closes each bound session, all in one immediate
  transaction. The narrowed Conversation handle still refuses every `DELETE`.
- **The decision.** A copy before each deletion, chosen by the Navigator over a narrowed
  deletion writer; recorded as an amendment to the host-writes decision in `decisions.md`.
  `REFERENCE.md` names the new backup beside the Journey's and the persona's.
- **Tests.** Seven new in `ts/test/conversation/hostCalls.test.ts`, plus the new call in
  its custody lists and in `desktopEntry.test.ts`; seen failing against a stub that threw.
  The rollback test was tightened after it passed against the stub.
- **Gates**, in a clean environment (`env -i`, throwaway `HOME`), on the branch and again
  on the merged `main`: `tsc` and `git diff --check` clean; Biome with one warning, already
  present; `npm test` 4,083 tests, 4,079 pass, 3 skipped, 1 fail; the five repository
  checks and the three smokes clean. The one failure,
  `ts/test/runtime/diagnose.test.ts:320` ("the two cores describe a broken index with the
  same driver text"), also fails on the unchanged `main` at `1ef84c67` and is not from
  this change. On Node 24.6.0 with SQLite 3.50.4, `node:sqlite` lets a write into the FTS
  shadow table through, which the test expects it to refuse. CI, on current Node 24, is
  green. Not confirmed as the cause: no run on a newer Node.
- **Validation route.** Seven steps through `mirror-mind/desktop` on a throwaway home: the
  four refusals, the deletion, the backup, a second deletion, and `ensureConversation` on
  the closed session. All passed; the production home was unchanged throughout. The route
  does not exercise Nautilus.

Left to the app's own CR: calling `deleteConversation` from `host.mjs`, the new Core pin,
removing the refusal, and the dialog's text.
