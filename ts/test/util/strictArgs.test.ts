// The strict parser's one way to take a value that looks like an option (CR250).
//
// A name a model gave, or an old bug left, can begin with a dash. POSIX has a word for
// where the options end, and only a grammar that takes positionals reads it.

import assert from "node:assert/strict";
import { test } from "node:test";
import { parseArgs } from "#util/strictArgs.ts";

const SPEC = { flags: ["--apply"], valued: ["--to"], positionals: true } as const;

test("after `--` every word is a positional, whatever it looks like", () => {
  const parsed = parseArgs(["a", "--to", "x", "--", "--help", "-b", "--apply", "--"], SPEC);
  assert.equal(parsed.error, null);
  assert.deepEqual(parsed.positionals, ["a", "--help", "-b", "--apply", "--"]);
  assert.deepEqual([...parsed.flags], []);
  assert.equal(parsed.values.get("--to"), "x");
});

test("before it, an option nobody declared is still a typo", () => {
  assert.equal(parseArgs(["--help"], SPEC).error, "unrecognized arguments: --help");
  assert.equal(parseArgs(["--aply", "--", "a"], SPEC).error, "unrecognized arguments: --aply");
});

test("an option still takes the next word as its value, `--` included", () => {
  assert.equal(parseArgs(["--to", "--", "a"], SPEC).values.get("--to"), "--");
});

test("a grammar with no positionals takes no `--`", () => {
  assert.equal(
    parseArgs(["--"], { flags: ["--apply"], valued: [] }).error,
    "unrecognized arguments: --",
  );
});
