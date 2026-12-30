// CV9.DS11.US2: what `mirror journey rename` prints, at the edges the CLI tests do
// not reach. Those run one extension and one session; a list of several reads the
// way the rest of Mirror's prose does, with a comma before its last item.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  type RenameNotes,
  renderJourneyRenamePreview,
  renderJourneyRenameReceipt,
} from "#frontDoor/render/journeyRename.ts";
import type { JourneyRenamePreview, JourneyRenameReceipt } from "#journey/journeyRename.ts";

function preview(extensions: readonly string[]): JourneyRenamePreview {
  return {
    journeyId: "billing",
    newJourneyId: "kobana-billing",
    unchanged: false,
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
    extensions: [],
    bindings: extensions.map((extension) => ({ extension, capability: "context" })),
    modes: { default_journey: false, operating_mode: false, open_sessions: 0, closed_sessions: 0 },
    pending_preauthorization: false,
  };
}

const NOTES: RenameNotes = {
  seedFile: null,
  mentions: { journey: 0, journey_path: 0 },
  name: "Billing",
};

/** The line that names the extensions whose own data may still name the old slug. */
function outsideReach(extensions: readonly string[]): string | undefined {
  return renderJourneyRenamePreview(preview(extensions), NOTES, "mirror journey rename …")
    .split("\n")
    .find((line) => line.startsWith("It may also be named by"));
}

test("the extensions that may still name the old slug are listed as prose lists them", () => {
  assert.equal(
    outsideReach(["probe"]),
    "It may also be named by extension 'probe', in its own files or in a column other than journey and journey_id.",
  );
  assert.equal(
    outsideReach(["alpha", "beta"]),
    "It may also be named by extensions 'alpha' and 'beta', in their own files or in a column other than journey and journey_id.",
  );
  assert.equal(
    outsideReach(["alpha", "beta", "gamma"]),
    "It may also be named by extensions 'alpha', 'beta', and 'gamma', in their own files or in a column other than journey and journey_id.",
  );
  assert.equal(outsideReach([]), undefined);
});

test("the open sessions are told apart from the agents in them, one or several, done or not (CR254)", () => {
  const line = (open: number, done: boolean): string | undefined => {
    const shown = { ...preview([]), modes: { ...preview([]).modes, open_sessions: open } };
    const text = done
      ? renderJourneyRenameReceipt({ journeyId: "kobana-billing", tree, renamed: shown }, NOTES)
      : renderJourneyRenamePreview(shown, NOTES, "mirror journey rename …");
    return text.split("\n").find((candidate) => candidate.includes("loaded it"));
  };
  const tree = { roots: [] } as unknown as JourneyRenameReceipt["tree"];
  assert.equal(
    line(1, false),
    "1 open session loaded it. What it holds would follow, but an agent there would still have the old slug: tell it the new one.",
  );
  assert.equal(
    line(2, true),
    "2 open sessions loaded it. What they hold follows, but an agent there still has the old slug: tell it the new one.",
  );
  assert.equal(line(0, true), undefined);
});

test("the words that keep the old slug are one list, with a comma before its last item", () => {
  const lines = renderJourneyRenamePreview(preview([]), NOTES, "mirror journey rename …").split(
    "\n",
  );
  assert.ok(
    lines.includes("  messages, titles, summaries, themes, and logs, as they were written"),
  );
});
