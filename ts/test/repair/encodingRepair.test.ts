// CV22.DS7.TS1 plateau 1 — reversible mojibake repair, graded against the
// Python oracle (`src/memory/cli/repair_encoding.py`).
//
// The command rewrites user-owned text, so every branch of the two-pass repair
// is graded case by case, the scan as an ORDERED hit list over a fixture that
// exercises the missing-table / missing-column tolerance, the dry-run report
// as exact stdout, and `--apply` as row state after one transaction. The
// corpus carries the divergence classes US10 found the hard way: astral code
// points after a lead byte, Python's `str.split()` whitespace set, and
// code-point preview capping.
//
// CR063 (CV9.DS11.US2): a record's journey is a join key to the journey's own
// row, which the scan does not touch. A journey cell whose value is a journey's
// key is listed apart, with the rename that changes the key and its records
// together, and `--apply` leaves it. The golden's `journey_slug` case was
// written by hand; the oracle never had one.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { openDatabaseCopyForWrite, type SqlValue, type WritableDatabase } from "#db/database.ts";
import { tempDir } from "#helpers/tempDir.ts";
import {
  applyRepairs,
  type EncodingScan,
  hasRepairableMojibake,
  previewText,
  type RepairHit,
  renderApplyReport,
  renderScanReport,
  repairText,
  scanDatabase,
  scanForRepair,
} from "#repair/encodingRepair.ts";

const GOLDEN_PATH = new URL("../goldens/repair-encoding.golden.json", import.meta.url);

type RowState = Record<string, unknown>;

type FixtureRow = { table: string; values: Record<string, SqlValue> };

interface Golden {
  text_cases: { label: string; input: string; repaired: string; has_mojibake: boolean }[];
  preview_cases: { label: string; input: string; limit: number; preview: string }[];
  fixture: { ddl: string[]; rows: FixtureRow[] };
  scan_hits: RepairHit[];
  state_before: Record<string, RowState[]>;
  dry_run: Record<string, { argv: string[]; stdout: string; exit_code: number }>;
  apply: {
    stdout: string;
    exit_code: number;
    state_after: Record<string, RowState[]>;
    noop_stdout: string;
    noop_exit_code: number;
  };
  /** CR063, by hand: a journey's slug on both sides of the join. Runs on `fixture.ddl`. */
  journey_slug: {
    rows: FixtureRow[];
    dry_run: { argv: string[]; stdout: string; exit_code: number };
    apply: Golden["apply"] & { argv: string[] };
  };
}

const golden: Golden = JSON.parse(readFileSync(GOLDEN_PATH, "utf8"));

function fixture(rows: readonly FixtureRow[] = golden.fixture.rows): WritableDatabase {
  const dir = tempDir("repair-encoding-");
  const db = openDatabaseCopyForWrite(join(dir, "copy.db"));
  for (const ddl of golden.fixture.ddl) db.exec(ddl);
  for (const row of rows) {
    const columns = Object.keys(row.values);
    db.prepare(
      `INSERT INTO "${row.table}" (${columns.map((c) => `"${c}"`).join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`,
    ).run(...columns.map((c) => row.values[c] as SqlValue));
  }
  return db;
}

function state(db: WritableDatabase): Record<string, RowState[]> {
  const out: Record<string, RowState[]> = {};
  for (const ddl of golden.fixture.ddl) {
    const table = ddl.split(" ")[2] as string;
    out[table] = db
      .prepare(`SELECT _rowid_ AS __rowid__, * FROM "${table}" ORDER BY _rowid_`)
      .all();
  }
  return out;
}

function limitFromArgv(argv: string[]): number {
  const index = argv.indexOf("--limit");
  return index === -1 ? 20 : Number(argv[index + 1]);
}

test("repairText matches the oracle on every corpus case", () => {
  for (const c of golden.text_cases) {
    assert.equal(repairText(c.input), c.repaired, c.label);
    assert.equal(hasRepairableMojibake(c.input), c.has_mojibake, c.label);
  }
});

test("previewText collapses Python's whitespace set and caps by code point", () => {
  for (const c of golden.preview_cases) {
    assert.equal(previewText(c.input, c.limit), c.preview, c.label);
  }
});

test("scanDatabase yields the oracle's ordered hit list, tolerating missing tables and columns", () => {
  const db = fixture();
  try {
    assert.deepEqual(scanDatabase(db), golden.scan_hits);
    assert.deepEqual(state(db), golden.state_before);
  } finally {
    db.close();
  }
});

test("dry-run report renders the oracle's stdout for every --limit shape", () => {
  const db = fixture();
  try {
    const hits = scanDatabase(db);
    for (const [label, c] of Object.entries(golden.dry_run)) {
      const rendered = renderScanReport({ dbPath: "<db>", hits, limit: limitFromArgv(c.argv) });
      assert.equal(
        `${rendered}Dry-run only. Re-run with --apply to modify the database.\n`,
        c.stdout,
        label,
      );
      assert.equal(c.exit_code, 0, label);
    }
    assert.deepEqual(state(db), golden.state_before, "a dry run must not change rows");
  } finally {
    db.close();
  }
});

test("applyRepairs updates every hit in one transaction and reports like the oracle", () => {
  const db = fixture();
  try {
    const hits = scanDatabase(db);
    const report = renderScanReport({ dbPath: "<db>", hits, limit: 20 });
    const applied = applyRepairs(db, hits);
    assert.equal(`${report}${renderApplyReport(applied)}`, golden.apply.stdout);
    assert.deepEqual(state(db), golden.apply.state_after);

    const again = scanDatabase(db);
    assert.equal(again.length, 0);
    assert.equal(
      `${renderScanReport({ dbPath: "<db>", hits: again, limit: 20 })}No changes needed.\n`,
      golden.apply.noop_stdout,
    );
  } finally {
    db.close();
  }
});

test("applyRepairs is all-or-nothing when a row update fails", () => {
  const db = fixture();
  try {
    const hits = scanDatabase(db);
    const poisoned: RepairHit[] = [...hits, { ...(hits[0] as RepairHit), table: "no_such_table" }];
    assert.throws(() => applyRepairs(db, poisoned));
    assert.deepEqual(state(db), golden.state_before, "a failed apply must roll back every update");
  } finally {
    db.close();
  }
});

// --- CR063: a journey's slug is listed apart, and repaired by a rename ------------

/** The report the route prints for a scan, with no home option given. */
function reported(scan: EncodingScan, limit = 20): string {
  return renderScanReport({
    dbPath: "<db>",
    hits: scan.repairs,
    journeySlugs: scan.journeySlugs,
    limit,
  });
}

const DRY_RUN_TAIL = "Dry-run only. Re-run with --apply to modify the database.\n";

test("a journey's slug with mojibake is listed apart with the rename, and --apply leaves its records under the journey (CR063)", () => {
  const slugCase = golden.journey_slug;
  const db = fixture(slugCase.rows);
  try {
    const before = state(db);
    const scan = scanForRepair(db);
    assert.equal(`${reported(scan)}${DRY_RUN_TAIL}`, slugCase.dry_run.stdout);
    assert.deepEqual(state(db), before, "a dry run must not change rows");

    const applied = applyRepairs(db, scan.repairs);
    assert.equal(`${reported(scan)}${renderApplyReport(applied)}`, slugCase.apply.stdout);
    assert.deepEqual(state(db), slugCase.apply.state_after);

    // What is left is the slug, which only a rename repairs: the next run applies nothing.
    const again = scanForRepair(db);
    assert.deepEqual(again.repairs, []);
    assert.equal(`${reported(again)}${renderApplyReport(0)}`, slugCase.apply.noop_stdout);
  } finally {
    db.close();
  }
});

test("a journey cell is left only when its value is a journey's key, compared whole", () => {
  const db = fixture(golden.journey_slug.rows);
  try {
    const where = (hit: RepairHit) => `${hit.table}.${hit.column} row=${hit.row_id}`;
    const scan = scanForRepair(db);
    assert.deepEqual(
      scan.journeySlugs.map((slug) => [slug.slug, slug.repaired, slug.cells.map(where)]),
      [
        [
          "jornada-\u00c3\u00a9pica",
          "jornada-\u00e9pica",
          [
            "memories.journey row=1",
            "memories.journey row=2",
            "conversations.journey row=1",
            "tasks.journey row=1",
          ],
        ],
      ],
    );
    // A value that repairs into a journey's key re-attaches its record, and a value
    // that only begins with a key names no journey: both are repaired, as before.
    assert.deepEqual(scan.repairs.map(where), [
      "identity.content row=1",
      "memories.content row=1",
      "memories.journey row=3",
      "tasks.journey row=2",
    ]);
    // Every cell the scan finds is in one list or the other.
    assert.equal(
      scan.repairs.length + scan.journeySlugs.flatMap((slug) => slug.cells).length,
      scanDatabase(db).length,
    );
  } finally {
    db.close();
  }
});

test("a database with no journeys repairs its journey cells as before", () => {
  const db = openDatabaseCopyForWrite(join(tempDir("repair-encoding-old-"), "copy.db"));
  try {
    db.exec("CREATE TABLE memories (id TEXT PRIMARY KEY, content TEXT, journey TEXT)");
    db.prepare("INSERT INTO memories (id, content, journey) VALUES ('m1', 'x', ?)").run(
      "jornada-\u00c3\u00a9pica",
    );
    const scan = scanForRepair(db);
    assert.deepEqual(scan.journeySlugs, []);
    assert.deepEqual(scan.repairs, scanDatabase(db));
  } finally {
    db.close();
  }
});

test("the rename is printed whole and quoted, with the home the scan was given; a slug that breaks a line is named <slug>", () => {
  const slug = (value: string) => ({
    slug: value,
    repaired: repairText(value),
    cells: [
      { table: "memories", column: "journey", row_id: 1, before: value, after: repairText(value) },
    ],
  });
  const report = renderScanReport({
    dbPath: "<db>",
    hits: [],
    journeySlugs: [slug("it's-\u00c3\u00a9pica"), slug("kia\n\u00c3\u00a9 x")],
    homeWords: ["--mirror-home", "'/tmp/ana souza'"],
    limit: 20,
  });
  const lines = report.split("\n");
  assert.deepEqual(lines.slice(2, 5), [
    "Journey slugs with mojibake, which --apply does not repair: 2",
    `- "it's-\u00c3\u00a9pica" -> "it's-\u00e9pica", on 1 memory: ` +
      `mirror journey rename 'it'\\''s-\u00c3\u00a9pica' <new-slug> --mirror-home '/tmp/ana souza'`,
    // Escaped where it is shown. In the command it would break the line, so it is named.
    `- 'kia\\n\u00c3\u00a9 x' -> 'kia\\n\u00e9 x', on 1 memory: ` +
      "mirror journey rename <slug> <new-slug> --mirror-home '/tmp/ana souza'",
  ]);
  assert.equal(lines.length, 7, "two slugs, one line each");
});

test("--limit caps the hits it previews, never a journey's slug, which carries its command", () => {
  const db = fixture(golden.journey_slug.rows);
  try {
    const lines = reported(scanForRepair(db), 0).split("\n");
    assert.deepEqual(lines.slice(1, 4), [
      "Repairable mojibake hits: 4",
      "… 4 more",
      "Journey slugs with mojibake, which --apply does not repair: 1",
    ]);
    assert.match(lines[4] ?? "", /: mirror journey rename 'jornada-\u00c3\u00a9pica' <new-slug>$/u);
  } finally {
    db.close();
  }
});
