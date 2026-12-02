// CR063 (CV9.DS11.US2): `repair-encoding` reports a journey's slug, and the
// repair is a rename, end to end through the front door.
//
// A record's journey is a join key to the journey's own row, and the scan does
// not touch that row's key. Repairing the record's cell alone would file it under
// a slug no journey has. So the scan lists the journey's slug apart, with the
// `mirror journey rename` that changes the key and every record together, and
// `--apply` leaves it. The new slug is the person's to choose: a repaired slug
// keeps its accents, which a slug cannot have.

import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { everyRow } from "#helpers/everyRow.ts";
import {
  addJourneyTo as add,
  journeyCliWorld,
  sql,
  type JourneyCliWorld as World,
} from "#helpers/journeyCli.ts";
import { shellWord } from "#util/shellWord.ts";

const NOW = "2026-12-02T12:00:00.000000Z";
/** "jornada-épica", its UTF-8 bytes read as Latin-1. */
const SLUG = "jornada-\u00c3\u00a9pica";

function world(): World {
  return journeyCliWorld("mirror-repair-journey-slug-");
}

/** A journey whose slug holds mojibake, with a record of three kinds under it. */
function epica(w: World): void {
  add(w, "jornada-epica-0");
  sql(w, "UPDATE identity SET key = ? WHERE layer = 'journey' AND key = 'jornada-epica-0'", SLUG);
  sql(
    w,
    "INSERT INTO conversations (id, started_at, interface, journey) VALUES ('c-1', ?, 'test', ?)",
    NOW,
    SLUG,
  );
  sql(
    w,
    "INSERT INTO memories (id, memory_type, title, content, journey, created_at) VALUES ('m-1', 'note', 'x', 'x', ?, ?)",
    SLUG,
    NOW,
  );
  sql(
    w,
    "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES ('t-1', ?, 'x', ?, ?)",
    SLUG,
    NOW,
    NOW,
  );
}

/** Where each record is filed, and whether a journey has that slug. */
function filed(w: World): string[] {
  const db = new DatabaseSync(w.dbPath, { readOnly: true });
  try {
    return ["conversations", "memories", "tasks"].map((table) => {
      const row = db
        .prepare(
          `SELECT r.journey AS journey, i.key IS NOT NULL AS joined FROM "${table}" r ` +
            "LEFT JOIN identity i ON i.layer = 'journey' AND i.key = r.journey",
        )
        .get() as { journey: string; joined: number };
      return `${table}: ${row.journey}${row.joined === 1 ? "" : " (no journey)"}`;
    });
  } finally {
    db.close();
  }
}

/** The slug's section of the report, for a scan given this home. */
function slugSection(w: World): string[] {
  return [
    "Journey slugs with mojibake, which --apply does not repair: 1",
    `- '${SLUG}' -> 'jornada-\u00e9pica', on 1 conversation, 1 memory, and 1 task: ` +
      `mirror journey rename '${SLUG}' <new-slug> --mirror-home ${shellWord(w.homePath)}`,
    "Repairing only the records would file them under a slug no journey has. " +
      "A rename changes the journey's slug and its records together, to a slug you choose.",
  ];
}

test("repair-encoding lists a journey's slug apart, with its rename, and --apply leaves every record under the journey", () => {
  const w = world();
  epica(w);

  const dryRun = w.run("repair-encoding");
  assert.equal(dryRun.stderr, "");
  assert.equal(dryRun.status, 0);
  assert.equal(
    dryRun.stdout,
    [
      `Database: ${w.dbPath}`,
      "Repairable mojibake hits: 0",
      ...slugSection(w),
      "Dry-run only. Re-run with --apply to modify the database.",
      "",
    ].join("\n"),
  );

  const before = everyRow(w.dbPath);
  const applied = w.run("repair-encoding", "--apply");
  assert.equal(applied.stderr, "");
  assert.equal(applied.status, 0);
  assert.equal(
    applied.stdout,
    [
      `Database: ${w.dbPath}`,
      "Repairable mojibake hits: 0",
      ...slugSection(w),
      "Applied repairs: 0",
      "",
    ].join("\n"),
  );
  assert.equal(everyRow(w.dbPath), before, "--apply wrote nothing");
  assert.deepEqual(filed(w), [`conversations: ${SLUG}`, `memories: ${SLUG}`, `tasks: ${SLUG}`]);
});

test("the rename it prints, given a slug, repairs the journey's slug and its records together", () => {
  const w = world();
  epica(w);
  const report = w.run("repair-encoding").stdout.split("\n");
  const line = report.find((entry) => entry.startsWith(`- '${SLUG}'`)) ?? "";
  const printed = line.slice(line.indexOf(": mirror ") + 2).replace("<new-slug>", "jornada-epica");

  // The rename's own dry run prints the old slug whole, so its command pastes too.
  const preview = w.paste(`${printed} --dry-run`);
  assert.equal(preview.stderr, "");
  assert.equal(preview.status, 0);
  const command = preview.stdout.trimEnd().split("\n").at(-1)?.trim() ?? "";
  assert.equal(
    command,
    `mirror journey rename '${SLUG}' jornada-epica --mirror-home ${shellWord(w.homePath)}`,
  );

  const renamed = w.paste(command);
  assert.equal(renamed.stderr, "");
  assert.equal(renamed.status, 0);
  assert.ok(renamed.stdout.startsWith(`Renamed journey '${SLUG}' to 'jornada-epica'.\n`));
  assert.deepEqual(filed(w), [
    "conversations: jornada-epica",
    "memories: jornada-epica",
    "tasks: jornada-epica",
  ]);
  assert.equal(
    w.run("repair-encoding").stdout,
    [
      `Database: ${w.dbPath}`,
      "Repairable mojibake hits: 0",
      "Dry-run only. Re-run with --apply to modify the database.",
      "",
    ].join("\n"),
  );
});
