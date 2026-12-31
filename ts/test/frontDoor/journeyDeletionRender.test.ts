// CV9.DS11.US1: what `mirror journey delete` prints.
//
// The preview is read by a person before they confirm, so it says in words what
// goes, what stays and stops pointing at something deleted, and what is cleared.
// The receipt says the same of what was done, and names the snapshot once. Both say
// where the copies that still hold the journey are (CR227).

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  renderJourneyDeletionPreview,
  renderJourneyDeletionReceipt,
} from "#frontDoor/render/journeyDeletion.ts";
import type { JourneyDeletionCopies, JourneyDeletionPreview } from "#journey/journeyDeletion.ts";

const DIGEST = "ab".repeat(32);

/** A home whose `backups/` is its own folder, with no archive of the journey's time. */
const OWN_FOLDER: JourneyDeletionCopies = { folder: "/b", outsideHome: false, archives: 0 };

function preview(changes: Partial<JourneyDeletionPreview> = {}): JourneyDeletionPreview {
  return {
    journeyId: "billing",
    children: [],
    records: {
      journey_paths: 0,
      scene_orientations: 0,
      identity_integrations: 0,
      conversations: 0,
      memories: 0,
      tasks: 0,
      attachments: 0,
      runtime_sessions: 0,
      explorer_stories: 0,
      refinement_stories: 0,
      change_requests: 0,
      refinement_cursors: 0,
      descriptors: 0,
    },
    contents: {
      messages: 0,
      conversation_embeddings: 0,
      llm_calls: 0,
      memory_access_log: 0,
      consolidations: 0,
    },
    detached: {
      memories: 0,
      runtime_sessions: 0,
      identity_integrations: 0,
      change_requests: 0,
      refinement_cursors: 0,
    },
    extensions: [],
    bindings: [],
    cleared: { default_journey: false, operating_mode: false, session_modes: 0 },
    kept: { consolidation_changes: 0 },
    digest: DIGEST,
    ...changes,
  };
}

const FULL = preview({
  records: {
    journey_paths: 1,
    scene_orientations: 0,
    identity_integrations: 0,
    conversations: 3,
    memories: 1,
    tasks: 2,
    attachments: 0,
    runtime_sessions: 4,
    explorer_stories: 1,
    refinement_stories: 0,
    change_requests: 0,
    refinement_cursors: 0,
    descriptors: 1,
  },
  contents: {
    messages: 41,
    conversation_embeddings: 1,
    llm_calls: 0,
    memory_access_log: 7,
    consolidations: 5,
  },
  detached: {
    memories: 2,
    runtime_sessions: 1,
    identity_integrations: 0,
    change_requests: 0,
    refinement_cursors: 0,
  },
  extensions: [
    { extension: "maestro", table: "ext_maestro_overlays", rows: 2 },
    { extension: null, table: "ext_stray_rows", rows: 1 },
  ],
  bindings: [{ extension: "maestro", capability: "context" }],
  cleared: { default_journey: true, operating_mode: true, session_modes: 2 },
  kept: { consolidation_changes: 2 },
});

const FULL_CHANGES = `Deleted:
  the journey 'billing'
  1 journey path
  3 conversations
  1 memory
  2 tasks
  4 sessions
  1 explorer story
  1 routing descriptor
  41 messages
  1 conversation summary embedding
  7 memory access log entries
  5 consolidations drawn from its memories

Deleted from extensions:
  extension 'maestro': 2 rows in 'ext_maestro_overlays'
  no installed extension: 1 row in 'ext_stray_rows'
  extension 'maestro': the binding of capability 'context'

Kept:
  2 memories of other journeys came from these conversations; they stay, and stop pointing at the deleted conversation
  1 session of another journey used one of these conversations; it stays, and stops pointing at the deleted conversation
  2 accepted consolidations already changed your identity or other journeys' memories. Those changes stay.

No longer naming the journey:
  the default journey (the default persona stays)
  the operating mode (the mode stays, with no journey)
  the modes of 2 open sessions
`;

/** What the receipt can count and the preview did not (CR260). */
const GOING_ON =
  "If this conversation is one of the journey's, it is deleted too, with whatever is added to it before then. " +
  "So more messages can be deleted than are counted here.";

/** The same, where the larger count is read. */
const COUNTED_SINCE = "This counts what was added to its conversations after the preview.";

test("the preview says what goes, what stays, what is cleared, and the command that does exactly that", () => {
  assert.equal(
    renderJourneyDeletionPreview(FULL, {
      command: `mirror journey delete billing --confirm ${DIGEST}`,
      copies: { folder: "/home/ana/Dropbox/ana/backups", outsideHome: true, archives: 7 },
    }),
    `Journey 'billing': nothing has changed. Deleting it would change this.

${FULL_CHANGES}
${GOING_ON}

Mirror first takes a snapshot of the whole database, in /home/ana/Dropbox/ana/backups, and never removes it.
That folder is outside this home: its backups/ leads there.
7 archives made there since this journey began hold it too. Each is removed 30 days after it was made.

If you are an agent, stop here: show this to the person, and run the command only when they confirm.

To delete exactly this, run:
  mirror journey delete billing --confirm ${DIGEST}
`,
  );
});

test("one conversation is enough to say that it may still go on, and a journey's other records are not", () => {
  const shown = (conversations: number) =>
    renderJourneyDeletionPreview(
      preview({ records: { ...FULL.records, conversations }, contents: FULL.contents }),
      { command: "c", copies: OWN_FOLDER },
    );
  assert.equal(shown(1).split(GOING_ON).length - 1, 1);
  assert.equal(shown(0).includes(GOING_ON), false);
});

test("what may still go on is said of whoever reads, in no word an agent can take as its own yes", () => {
  // The stop is the control (CR256), and this stands just above it.
  assert.doesNotMatch(GOING_ON, /\byou\b|confirm/i);
});

test("an empty journey's preview lists the journey alone", () => {
  assert.equal(
    renderJourneyDeletionPreview(preview(), {
      command: `mirror journey delete billing --confirm ${DIGEST}`,
      copies: OWN_FOLDER,
    }),
    `Journey 'billing': nothing has changed. Deleting it would change this.

Deleted:
  the journey 'billing'

Mirror first takes a snapshot of the whole database, in /b, and never removes it.
No archive there holds this journey.

If you are an agent, stop here: show this to the person, and run the command only when they confirm.

To delete exactly this, run:
  mirror journey delete billing --confirm ${DIGEST}
`,
  );
});

test("the receipt says what was deleted, and names the snapshot once, where it really is", () => {
  const text = renderJourneyDeletionReceipt({
    journeyId: "billing",
    tree: { roots: [] } as never,
    deleted: FULL,
    // The path the core wrote to goes through the home's link; the folder it leads to is named.
    backup: {
      path: "/home/ana/.mirror-minds/ana/backups/pre-journey-deletion-billing-20261130T120000Z-0123456789ab.db",
      sha256: "0".repeat(64),
      sizeBytes: 3 * 1024 * 1024 + 512 * 1024,
    },
    copies: { folder: "/home/ana/Dropbox/ana/backups", outsideHome: true, archives: 1 },
  });
  assert.equal(
    text,
    `Deleted journey 'billing'.

${FULL_CHANGES}
${COUNTED_SINCE}

Snapshot: /home/ana/Dropbox/ana/backups/pre-journey-deletion-billing-20261130T120000Z-0123456789ab.db (3.5 MB)
It is the whole database as it was before the deletion. Mirror never removes it: delete the file when you no longer need it.
1 archive made there since this journey began holds it too. It is removed 30 days after it was made.
`,
  );
  assert.equal(text.match(/never removes/gu)?.length, 1);
});

test("a receipt with no conversation says nothing of what one gained", () => {
  const receipt = (conversations: number) =>
    renderJourneyDeletionReceipt({
      journeyId: "billing",
      tree: { roots: [] } as never,
      deleted: preview({ records: { ...FULL.records, conversations }, contents: FULL.contents }),
      backup: { path: "/b/x.db", sha256: "0".repeat(64), sizeBytes: 1 },
      copies: OWN_FOLDER,
    });
  assert.equal(receipt(1).split(COUNTED_SINCE).length - 1, 1);
  assert.equal(receipt(0).includes(COUNTED_SINCE), false);
});

test("every kind of kept record has its own words, singular and plural", () => {
  const kept = (detached: JourneyDeletionPreview["detached"]) =>
    renderJourneyDeletionPreview(preview({ detached }), { command: "c", copies: OWN_FOLDER })
      .split("\n")
      .filter((line) => line.includes(" stay"));
  assert.deepEqual(
    kept({
      memories: 1,
      runtime_sessions: 2,
      identity_integrations: 1,
      change_requests: 1,
      refinement_cursors: 1,
    }),
    [
      "  1 memory of another journey came from these conversations; it stays, and stops pointing at the deleted conversation",
      "  2 sessions of other journeys used these conversations; they stay, and stop pointing at the deleted conversation",
      "  1 identity integration cites one of these conversations or memories; it stays, and stops pointing at it",
      "  1 change request of another journey belongs to one of these refinement stories; it stays, with no story",
      "  1 refinement cursor of another journey is focused on one of these stories or change requests; it stays, with no focus",
    ],
  );
  assert.deepEqual(
    kept({
      memories: 0,
      runtime_sessions: 0,
      identity_integrations: 3,
      change_requests: 2,
      refinement_cursors: 2,
    }),
    [
      "  3 identity integrations cite these conversations or memories; they stay, and stop pointing at them",
      "  2 change requests of other journeys belong to these refinement stories; they stay, with no story",
      "  2 refinement cursors of other journeys are focused on these stories or change requests; they stay, with no focus",
    ],
  );
});

test("one consolidation, and one change that stays, are said in the singular", () => {
  const text = renderJourneyDeletionPreview(
    preview({
      contents: { ...preview().contents, consolidations: 1 },
      kept: { consolidation_changes: 1 },
    }),
    { command: "c", copies: OWN_FOLDER },
  );
  const lines = text.split("\n");
  assert.ok(lines.includes("  1 consolidation drawn from its memories"), text);
  assert.ok(
    lines.includes(
      "  1 accepted consolidation already changed your identity or another journey's memories. That change stays.",
    ),
    text,
  );
});

test("what the database holds is printed escaped, so it cannot forge a line of the preview", () => {
  const text = renderJourneyDeletionPreview(
    preview({
      journeyId: "a\nDeleted:\n  nothing",
      extensions: [{ extension: "x\ny", table: "ext_t\nu", rows: 1 }],
      bindings: [{ extension: "e\nf", capability: "c\nd" }],
    }),
    { command: "c", copies: OWN_FOLDER },
  );
  assert.ok(text.includes("Journey 'a\\nDeleted:\\n  nothing': nothing has changed."), text);
  assert.ok(text.includes("  extension 'x\\ny': 1 row in 'ext_t\\nu'"), text);
  assert.ok(text.includes("  extension 'e\\nf': the binding of capability 'c\\nd'"), text);
});
