// The troubleshooting guide's restore of a snapshot, run as it is written.
//
// Nothing in Mirror restores a snapshot: a person does, by the steps of
// `docs/process/troubleshooting.md`. A function in the core used to hold the same
// steps for the tests alone, and it had come to do less than the guide (CR227). So
// a test that needs a restore runs the guide's own commands, and a step that stops
// working there fails here.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { basename, dirname } from "node:path";
import { shellWord } from "#util/shellWord.ts";

const GUIDE = new URL("../../../docs/process/troubleshooting.md", import.meta.url);
const HEADING = "### Recovery — restore the pre-write snapshot\n";
const SNAPSHOT = "backups/frontdoor-pre-write-backup.db";

/** The commands under the guide's heading: its one `bash` block. */
function guideSteps(): string {
  const guide = readFileSync(GUIDE, "utf8");
  const start = guide.indexOf(HEADING);
  assert.notEqual(start, -1, "the guide has no section on restoring the pre-write snapshot");
  const section = guide.slice(start + HEADING.length).split("\n### ")[0] as string;
  const block = /```bash\n([\s\S]*?)```/u.exec(section)?.[1];
  assert.ok(block, "the guide's section holds no commands");
  return block;
}

/**
 * Restore `dbPath`, the database of the home it is in, by the guide's steps, which
 * call it `memory.db`. `snapshot` is the copy to restore, relative to the home,
 * when it is not the pre-write one.
 */
export function restoreByTheGuide(dbPath: string, snapshot = SNAPSHOT): void {
  const steps = guideSteps();
  for (const written of ["<mirror home>", SNAPSHOT, "memory.db"]) {
    assert.ok(steps.includes(written), `the guide's steps no longer name ${written}`);
  }
  const script = steps
    .replaceAll("memory.db", basename(dbPath))
    .replaceAll("<mirror home>", shellWord(dirname(dbPath)))
    .replaceAll(SNAPSHOT, shellWord(snapshot));
  const result = spawnSync("bash", ["-euc", script], { encoding: "utf8" });
  assert.equal(result.status, 0, `${script}\n${result.stderr}`);
}
