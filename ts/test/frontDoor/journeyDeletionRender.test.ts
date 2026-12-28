// CV9.DS11.US1: what `mirror journey delete` prints.
//
// The preview is read by a person before they confirm, so it says in words what
// goes, what stays and stops pointing at something deleted, and what is cleared.
// The receipt says the same of what was done, and names the backup once.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  renderJourneyDeletionPreview,
  renderJourneyDeletionReceipt,
} from "#frontDoor/render/journeyDeletion.ts";
import type { JourneyDeletionPreview } from "#journey/journeyDeletion.ts";

const DIGEST = "ab".repeat(32);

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

test("the preview says what goes, what stays, what is cleared, and the command that does exactly that", () => {
  assert.equal(
    renderJourneyDeletionPreview(FULL, {
      command: `mirror journey delete billing --confirm ${DIGEST}`,
      backupsDir: "/home/ana/.mirror-minds/ana/backups",
    }),
    `Journey 'billing': nothing has changed. Deleting it would change this.

${FULL_CHANGES}
The whole database is copied to /home/ana/.mirror-minds/ana/backups first. Mirror never removes that copy.

To delete exactly this, run:
  mirror journey delete billing --confirm ${DIGEST}
`,
  );
});

test("an empty journey's preview lists the journey alone", () => {
  assert.equal(
    renderJourneyDeletionPreview(preview(), {
      command: `mirror journey delete billing --confirm ${DIGEST}`,
      backupsDir: "/b",
    }),
    `Journey 'billing': nothing has changed. Deleting it would change this.

Deleted:
  the journey 'billing'

The whole database is copied to /b first. Mirror never removes that copy.

To delete exactly this, run:
  mirror journey delete billing --confirm ${DIGEST}
`,
  );
});

test("the receipt says what was deleted and names the backup once", () => {
  const text = renderJourneyDeletionReceipt({
    journeyId: "billing",
    tree: { roots: [] } as never,
    deleted: FULL,
    backup: {
      path: "/b/pre-journey-deletion-billing-20261130T120000Z-0123456789ab.db",
      sha256: "0".repeat(64),
      sizeBytes: 3 * 1024 * 1024 + 512 * 1024,
    },
  });
  assert.equal(
    text,
    `Deleted journey 'billing'.

${FULL_CHANGES}
Backup: /b/pre-journey-deletion-billing-20261130T120000Z-0123456789ab.db (3.5 MB)
It is the whole database as it was before the deletion. Mirror never removes it: delete the file when you no longer need it.
`,
  );
  assert.equal(text.match(/never removes/gu)?.length, 1);
});

test("every kind of kept record has its own words, singular and plural", () => {
  const kept = (detached: JourneyDeletionPreview["detached"]) =>
    renderJourneyDeletionPreview(preview({ detached }), { command: "c", backupsDir: "/b" })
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
    { command: "c", backupsDir: "/b" },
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
    { command: "c", backupsDir: "/b" },
  );
  assert.ok(text.includes("Journey 'a\\nDeleted:\\n  nothing': nothing has changed."), text);
  assert.ok(text.includes("  extension 'x\\ny': 1 row in 'ext_t\\nu'"), text);
  assert.ok(text.includes("  extension 'e\\nf': the binding of capability 'c\\nd'"), text);
});
