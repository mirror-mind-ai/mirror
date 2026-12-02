// CR224 (CV9.DS11.US2) -- the mm-journey skill's stop after a deletion's
// preview, held in each copy of the skill.
//
// `mirror journey delete <slug>` is confirmed by the preview's digest, in two
// runs (CV9.DS11.US1). The digest stops a blind delete: nobody can delete what
// was not shown. It does not stop an agent that runs the preview and then the
// command it printed in the same turn, because the agent holds both. The control
// for that is prose in the skill: present the preview, end the turn, and run the
// printed command only on a later turn in which the person confirms. The skill
// command parity check compares which entry points each copy reaches, not what
// the copies say, so without this test an edit could drop the stop from one
// copy, or reword it into "confirm, then delete", with every check green.
//
// Three copies: Codex reads the Pi body through its link, and the plugin copy is
// generated from the Claude body by `buildClaudePlugin.ts`. The two bodies are
// authored apart, with their own placeholders, so the commands are matched by
// shape and the stop by its sentences.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import test from "node:test";

const REPO_ROOT = resolve(import.meta.dirname, "..", "..", "..");

const SKILL_COPIES = [
  ".pi/skills/mm-journey/SKILL.md",
  ".claude/skills/mm-journey/SKILL.md",
  "plugins/mirror-mind/skills/mm-journey/SKILL.md",
] as const;

/** The stop, sentence by sentence: the turn ends at the preview, and the person confirms. */
const STOP = [
  "Present the whole preview and end the turn.",
  "Do not run the printed command in the same turn, even when the user's request already asked for the deletion",
  "Run it only on a later turn in which the user confirms.",
] as const;

/** The digest is the preview's, never the agent's. */
const NO_DIGEST_OF_ITS_OWN = "Never write a digest yourself";

/** The deletion's section of a copy: from its heading to the next one. */
function deletionSection(copy: string): string {
  const text = readFileSync(join(REPO_ROOT, copy), "utf8");
  const start = text.search(/^## (?:\d+\. )?Delete a journey$/imu);
  assert.notEqual(start, -1, `${copy}: has no "Delete a journey" section`);
  const next = text.slice(start + 1).search(/^## /mu);
  return next === -1 ? text.slice(start) : text.slice(start, start + 1 + next);
}

/** Where `line` is in `section`, as a command line of its own. */
function commandAt(section: string, line: RegExp): number[] {
  return [...section.matchAll(line)].map((match) => match.index);
}

for (const copy of SKILL_COPIES) {
  test(`${copy} stops after a deletion's preview, and deletes only on the person's confirmation`, () => {
    const section = deletionSection(copy);
    // Prose wraps where its author's editor did: read it as one line.
    const prose = section.replaceAll(/\s+/gu, " ");

    const previews = commandAt(section, /^mirror journey delete \S+$/gmu);
    const confirms = commandAt(section, /^mirror journey delete \S+ --confirm \S+$/gmu);
    assert.equal(previews.length, 1, `${copy}: shows the preview command once`);
    assert.equal(confirms.length, 1, `${copy}: shows the command that deletes once`);

    for (const sentence of STOP) {
      assert.ok(prose.includes(sentence), `${copy}: the stop no longer says "${sentence}"`);
    }
    const stop = section.indexOf("end the turn");
    assert.ok(
      (previews[0] as number) < stop && stop < (confirms[0] as number),
      `${copy}: the preview must come first, then the stop, then the command that deletes`,
    );
    assert.ok(
      prose.includes(NO_DIGEST_OF_ITS_OWN),
      `${copy}: no longer says "${NO_DIGEST_OF_ITS_OWN}"`,
    );
  });

  test(`${copy} runs the command that deletes nowhere but after the stop`, () => {
    const text = readFileSync(join(REPO_ROOT, copy), "utf8");
    const everywhere = commandAt(text, /^mirror journey delete .*--confirm/gmu);
    assert.equal(everywhere.length, 1, `${copy}: a second command that deletes, outside the stop`);
  });
}
