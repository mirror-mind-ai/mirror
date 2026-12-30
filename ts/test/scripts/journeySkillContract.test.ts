// CR224 (CV9.DS11.US2) -- the mm-journey skill's stop after a deletion's
// preview, held in each copy of the skill. CR250 -- the same stop after a refile's.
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
// `mirror journey refile` has no digest, because it deletes nothing. What it does
// cannot be taken back without restoring an archive, and which journey a name's
// records go to is the person's to say, so its section holds the same stop, and one
// rule more: the agent never picks the destination.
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

/** The refile's stop: the turn ends at what it would change, and the person confirms (CR250). */
const REFILE_STOP = [
  "Present the whole output and end the turn.",
  "Do not run the printed command in the same turn, even when the user's request already named the journey",
  "Run it only on a later turn in which the user confirms.",
] as const;

/** What a name's records go to is the person's choice, and a memory's origin is not an answer. */
const THE_PERSON_CHOOSES = [
  "Never choose where a name's records go",
  "is where they came from, not where they belong",
] as const;

/** A section of a copy, by its heading's words: from that heading to the next one. */
function section(copy: string, heading: string): string {
  const text = readFileSync(join(REPO_ROOT, copy), "utf8");
  const start = text.search(new RegExp(`^## (?:\\d+\\. )?${heading}$`, "imu"));
  assert.notEqual(start, -1, `${copy}: has no "${heading}" section`);
  const next = text.slice(start + 1).search(/^## /mu);
  return next === -1 ? text.slice(start) : text.slice(start, start + 1 + next);
}

/** The deletion's section of a copy. */
function deletionSection(copy: string): string {
  return section(copy, "Delete a journey");
}

/** Where `line` is in `text`, as a command line of its own. */
function commandAt(text: string, line: RegExp): number[] {
  return [...text.matchAll(line)].map((match) => match.index);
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

  test(`${copy} stops after showing a refile, and files only on the person's confirmation (CR250)`, () => {
    const text = section(copy, "File records left under a name no journey has");
    const prose = text.replaceAll(/\s+/gu, " ");

    const lists = commandAt(text, /^mirror journey refile$/gmu);
    const shows = commandAt(text, /^mirror journey refile \S+ --to(?: \S+|-none)$/gmu);
    const files = commandAt(text, /^mirror journey refile \S+ --to \S+ --apply$/gmu);
    assert.equal(lists.length, 1, `${copy}: shows the command that lists once`);
    assert.equal(shows.length, 2, `${copy}: shows both destinations, neither of them applied`);
    assert.equal(files.length, 1, `${copy}: shows the command that files once`);

    for (const sentence of [...REFILE_STOP, ...THE_PERSON_CHOOSES]) {
      assert.ok(prose.includes(sentence), `${copy}: no longer says "${sentence}"`);
    }
    const stop = text.indexOf("end the turn");
    assert.ok(
      (lists[0] as number) < (shows[0] as number) &&
        (shows[1] as number) < stop &&
        stop < (files[0] as number),
      `${copy}: the list, then what would change, then the stop, then the command that files`,
    );
    const everywhere = commandAt(
      readFileSync(join(REPO_ROOT, copy), "utf8"),
      /^mirror journey refile .*--apply/gmu,
    );
    assert.equal(everywhere.length, 1, `${copy}: a second command that files, outside the stop`);
  });
}
