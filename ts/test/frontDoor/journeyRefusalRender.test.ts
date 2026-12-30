// CV9.DS11.US1: one renderer for every refusal of a Journey call.
//
// `mirror journey create`, `move`, and `delete` run the calls Mirror Desktop
// runs, and a call refuses with a reason code. A person, or an agent deciding
// its next move, needs one line that says what did not happen and what to do.
// Tested here once, for every reason, and used by all three verbs.

import assert from "node:assert/strict";
import { test } from "node:test";
import { renderJourneyRefusal } from "#frontDoor/render/journeyRefusal.ts";
import { JourneyCallRejectedError, type JourneyCallRejection } from "#journey/journeyCalls.ts";
import { PLACE_STATEMENTS } from "#journey/journeyPlaces.ts";

const EVERY_REASON: readonly JourneyCallRejection[] = [
  "invalid_request",
  "invalid_or_duplicate_slug",
  "invalid_name",
  "invalid_description",
  "invalid_status",
  "invalid_path",
  "invalid_position",
  "invalid_parent",
  "unknown_parent",
  "unknown_journey",
  "journey_changed",
  "journey_not_empty",
  "journey_has_children",
  "extension_rows_held",
  "backup_failed",
  // CV9.DS11.US2: the rename's.
  "journey_slug_in_use",
  "extension_rows_refused",
  "rename_incomplete",
  // CR250: the refile's.
  "name_is_a_journey",
  "nothing_filed",
  "name_not_refiled",
  "needs_a_journey",
  "journey_has_its_own",
  "records_changed",
  "refile_incomplete",
];

test("every reason is one line that leads with what did not happen", () => {
  for (const reason of EVERY_REASON) {
    for (const verb of ["created", "moved", "deleted", "renamed"] as const) {
      const line = renderJourneyRefusal(new JourneyCallRejectedError(reason, ["x"]), {
        verb,
        slug: "kia",
        parent: "kobana",
      });
      assert.match(line, new RegExp(`^Error: no journey was ${verb}: .+\\.$`, "u"), reason);
      assert.doesNotMatch(line, /\n/u, reason);
      // The reason code is the call's, for a host. A person gets words.
      assert.ok(!line.includes(reason), `${reason} is printed as a code`);
    }
  }
});

function deleted(reason: JourneyCallRejection, populated: string[] = [], slug = "kia"): string {
  return renderJourneyRefusal(new JourneyCallRejectedError(reason, populated), {
    verb: "deleted",
    slug,
  });
}

test("a deletion's refusals say what to do", () => {
  assert.equal(
    deleted("unknown_journey"),
    "Error: no journey was deleted: there is no journey 'kia'. Run `mirror journeys` to list this home's.",
  );
  assert.equal(
    deleted("journey_changed"),
    "Error: no journey was deleted: 'kia' no longer matches that preview. " +
      "Run `mirror journey delete kia` again and use the command it prints.",
  );
  assert.equal(
    deleted("journey_has_children", ["kia-backend", "kia-desktop"]),
    "Error: no journey was deleted: 'kia' has child journeys ('kia-backend', 'kia-desktop'). " +
      "Move or delete them first.",
  );
  assert.equal(
    deleted("extension_rows_held", ["ext_maestro_notes"]),
    "Error: no journey was deleted: an extension's rows in 'ext_maestro_notes' still point at what would go. " +
      "That extension has to release them first.",
  );
  assert.equal(
    deleted("backup_failed"),
    "Error: no journey was deleted: the backup of the database could not be taken or verified. " +
      "Check the free space and the permissions of the home's backups folder.",
  );
});

test("the refusals of create and move name the rule that was broken", () => {
  const refuse = (reason: JourneyCallRejection, verb: "created" | "moved") =>
    renderJourneyRefusal(new JourneyCallRejectedError(reason), {
      verb,
      slug: "kia",
      parent: "kobana",
    });
  assert.equal(
    refuse("invalid_description", "created"),
    "Error: no journey was created: a description has at least 20 characters, and at most 4000.",
  );
  assert.equal(
    refuse("invalid_name", "created"),
    "Error: no journey was created: a name has at least 1 character, and at most 160.",
  );
  assert.equal(
    refuse("invalid_or_duplicate_slug", "created"),
    "Error: no journey was created: 'kia' is already a journey, or is not a slug a journey can take. " +
      "A slug has 3 to 80 characters: lowercase letters, digits, and single hyphens.",
  );
  assert.equal(
    refuse("invalid_path", "created"),
    "Error: no journey was created: the path has to be an existing directory, and not a symbolic link.",
  );
  assert.equal(
    refuse("unknown_parent", "moved"),
    "Error: no journey was moved: there is no journey 'kobana' to put it under. " +
      "Run `mirror journeys` to list this home's.",
  );
  assert.equal(
    refuse("invalid_parent", "moved"),
    "Error: no journey was moved: 'kia' cannot go under 'kobana'. " +
      "A journey cannot be under itself or under one of its descendants.",
  );
});

test("a key from before the grammar is printed escaped, and never put into a command", () => {
  const line = deleted("journey_changed", [], "x;touch PWNED\n");
  assert.equal(
    line,
    "Error: no journey was deleted: 'x;touch PWNED\\n' no longer matches that preview. " +
      "Run `mirror journey delete <slug>` again and use the command it prints.",
  );
});

function renamed(reason: JourneyCallRejection, populated: string[] = []): string {
  return renderJourneyRefusal(new JourneyCallRejectedError(reason, populated), {
    verb: "renamed",
    slug: "kia",
    newSlug: "billing",
  });
}

test("a rename's refusals name the new slug, and say what holds it in words (CV9.DS11.US2)", () => {
  assert.equal(
    renamed("invalid_or_duplicate_slug"),
    "Error: no journey was renamed: 'billing' is not a slug a journey can take. " +
      "A slug has 3 to 80 characters: lowercase letters, digits, and single hyphens.",
  );
  assert.equal(
    renamed("journey_slug_in_use", ["journey=1", "conversations=4"]),
    "Error: no journey was renamed: 'billing' is already a journey. Choose another slug.",
  );
  // A child's parent is counted in its metadata and in its projection: one child.
  // The default journey is the one there is; an extension's rows name its table.
  assert.equal(
    renamed("journey_slug_in_use", [
      "children=1",
      "children_column=1",
      "tasks=1",
      "default_journey=1",
      "closed_session_modes=66",
      "ext_session_export_log.journey=2",
    ]),
    "Error: no journey was renamed: 'billing' is already in use, though no journey has it: " +
      "held by 1 child journey, 1 task, the default journey, 66 closed sessions' modes, " +
      "and 2 rows of extension table 'ext_session_export_log'. Choose another slug.",
  );
  // What a refile can clear says so. A child's parent, above and below, it cannot.
  assert.equal(
    renamed("journey_slug_in_use", ["memories=1", "ext_probe_notes.journey=1"]),
    "Error: no journey was renamed: 'billing' is already in use, though no journey has it: " +
      "held by 1 memory and 1 row of extension table 'ext_probe_notes'. Choose another slug, " +
      "or file them elsewhere first with `mirror journey refile billing --to <slug>`.",
  );
  assert.equal(
    renamed("journey_slug_in_use", ["children_column=2"]),
    "Error: no journey was renamed: 'billing' is already in use, though no journey has it: " +
      "held by 2 child journeys. Choose another slug.",
  );
  assert.equal(
    renamed("extension_rows_refused", ["ext_probe_strict"]),
    "Error: no journey was renamed: the extension that owns 'ext_probe_strict' refused the change " +
      "to its rows. That extension has to allow it first.",
  );
});

function refiled(reason: JourneyCallRejection, populated: string[] = [], slug = "kobana"): string {
  return renderJourneyRefusal(new JourneyCallRejectedError(reason, populated), {
    verb: "refiled",
    slug,
  });
}

test("a refile's refusals lead with nothing refiled, and say what is in the way (CR250)", () => {
  assert.equal(
    refiled("unknown_journey", ["kobana"]),
    "Error: nothing was refiled: there is no journey 'kobana'. Run `mirror journeys` to list this home's.",
  );
  assert.equal(
    refiled("name_is_a_journey", ["kia"]),
    "Error: nothing was refiled: 'kia' is a journey, and its records stay with it. " +
      "Run `mirror journey refile` to list the names no journey has.",
  );
  assert.equal(
    refiled("nothing_filed", ["slug or null"]),
    "Error: nothing was refiled: nothing is filed under 'slug or null'. " +
      "Run `mirror journey refile` to list the names that hold records.",
  );
  assert.equal(
    refiled("needs_a_journey", ["--help", "explorer_stories=1"]),
    "Error: nothing was refiled: '--help' holds 1 explorer story, which only a journey can have. " +
      "File it under one with --to.",
  );
  assert.equal(
    refiled("records_changed"),
    "Error: nothing was refiled: what is filed under these names changed while the archive was made. " +
      "Run the command again.",
  );
  assert.equal(
    refiled("refile_incomplete", ["tasks"]),
    "Error: nothing was refiled: the refile did not add up at tasks, so nothing was changed. " +
      "This is a defect in Mirror: report it.",
  );
});

test("a refile refused by what does not move says how to clear it (CR250)", () => {
  assert.equal(
    refiled("name_not_refiled", ["billing", "bindings=2"]),
    "Error: nothing was refiled: 'billing' holds 2 extension bindings, which a refile does not move. " +
      "`mirror runtime diagnose` says what to do about it.",
  );
  assert.equal(
    refiled("name_not_refiled", ["billing", "children=1", "children_column=1"]),
    "Error: nothing was refiled: 'billing' holds 1 child journey, which a refile does not move. " +
      "Move the child journey first, with `mirror journey move <child> --parent <slug>`.",
  );
});

test("a refile refused by what a journey has one of names both, and what (CR250)", () => {
  assert.equal(
    refiled("journey_has_its_own", ["billing", "kobana", "journey_paths=1"]),
    "Error: nothing was refiled: 'billing' and 'kobana' each have a journey path, " +
      "and a journey cannot have two. File 'billing' under another journey.",
  );
  // Every place whose key says so has its words, and none is left to its id.
  const places = PLACE_STATEMENTS.filter((statement) => statement.clash !== undefined).map(
    (statement) => statement.place,
  );
  for (const place of places) {
    const line = refiled("journey_has_its_own", ["billing", "kobana", `${place}=1`]);
    assert.match(line, / each have an? [a-z]/iu, place);
    assert.ok(!line.includes(place), `${place} is printed as a code`);
  }
});
