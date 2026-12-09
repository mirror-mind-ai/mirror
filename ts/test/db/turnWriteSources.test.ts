// CR233 — every statement the turn writer accepts is one a turn's code still
// forms.
//
// The turn writer's set is whole statements, named in `ts/src/db/database.ts`
// beside the code that forms each. A turn's functions narrow every handle they
// are given, so a statement outside the set fails whatever suite runs them.
// That is one direction. This file holds the other: a statement whose code
// changed or went, and which stayed in the set, would be accepted for nothing,
// and nothing else would say so.
//
// Most are written out whole in their sources, and are looked for there: among
// the module's string literals, as the parser reads them, and never as a piece
// of a longer one. `compareAndSwapRuntimeSessionMetadata`'s statement begins
// with one of the set's, word for word, and is not it. The rest are built at
// run time by `updateRuntimeSessionColumns`, which is called here with each
// choice of its columns.
//
// What this does not hold: that a turn still reaches that code. It holds that
// the code which forms the statement is there. The plan's recorder would have
// held both, and the Navigator chose this test in its place (CR233, decision
// 13).

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import ts from "typescript";
import { bootstrapDatabase } from "#db/bootstrap.ts";
import { turnWriterStatements, type WritableDatabase } from "#db/database.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { updateRuntimeSessionColumns } from "#mirror/runtimeSession.ts";

/** Where a turn's statements are written: the modules the set names beside each. */
const SOURCES = ["conversation/logger.ts", "mirror/runtimeSession.ts", "observability/llmCalls.ts"];

/** As the turn writer reads a statement (`normalizeStatement`): one line, one case, no `;`. */
function flat(sql: string): string {
  return sql.trim().replace(/\s+/g, " ").toLowerCase().replace(/ ?;$/, "");
}

/**
 * Every string the sources write out whole: a string literal, or a template
 * with nothing substituted into it. A comment that quotes a statement is not
 * one, and neither is a template that builds its text.
 */
function writtenOut(): Set<string> {
  const found = new Set<string>();
  const visit = (node: ts.Node): void => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      found.add(flat(node.text));
    }
    ts.forEachChild(node, visit);
  };
  for (const path of SOURCES) {
    const text = readFileSync(new URL(`../../src/${path}`, import.meta.url), "utf8");
    visit(ts.createSourceFile(path, text, ts.ScriptTarget.Latest));
  }
  return found;
}

/** What `updateRuntimeSessionColumns` forms for each choice of its columns. */
function builtAtRunTime(): Set<string> {
  const db = bootstrapDatabase(join(tempDir("mirror-turn-sources-"), "memory.db"));
  const formed = new Set<string>();
  const watching: WritableDatabase = {
    prepare(sql: string) {
      formed.add(flat(sql));
      return db.prepare(sql);
    },
    exec: (sql: string) => db.exec(sql),
    close: () => db.close(),
  };
  try {
    for (const columns of [
      { persona: "writer" },
      { metadata: "{}" },
      { persona: "writer", metadata: "{}" },
    ]) {
      updateRuntimeSessionColumns(watching, "no-such-session", columns, "2026-12-09T00:00:00Z");
    }
  } finally {
    db.close();
  }
  return formed;
}

/** The statements of `set` that no source writes out and that are not built at run time. */
function formedByNothing(set: readonly string[]): string[] {
  const written = writtenOut();
  const built = builtAtRunTime();
  return set.filter((sql) => !written.has(sql) && !built.has(sql));
}

test("each statement in the turn writer's set is one a turn's code forms", () => {
  const set = turnWriterStatements();
  assert.equal(set.length, new Set(set).size, "no statement is in the set twice");
  assert.deepEqual(
    formedByNothing(set),
    [],
    `in the turn writer's set, and formed by none of ${SOURCES.join(", ")}: ` +
      "take it out of the set, or name here the code that forms it",
  );
});

test("a statement nothing forms is found out, and so is the beginning of a longer one", () => {
  // The check above passes when it finds every statement. This is the same
  // check on a set with two more. Nothing forms the first. The second is how
  // `compareAndSwapRuntimeSessionMetadata`'s statement would read with its
  // last condition cut off: a search of the source's text would find it.
  const orphan = flat("UPDATE messages SET content = ? WHERE rowid = ?");
  const beginning = flat(
    "UPDATE runtime_sessions SET metadata = ?, updated_at = ? WHERE session_id = ? AND active = 1",
  );
  assert.deepEqual(formedByNothing([...turnWriterStatements(), orphan, beginning]), [
    orphan,
    beginning,
  ]);
});

test("the statements built at run time are three, all in the set, and none is written out", () => {
  const set = new Set(turnWriterStatements());
  const built = builtAtRunTime();
  assert.equal(built.size, 3);
  for (const sql of built) assert.ok(set.has(sql), `built at run time, and not in the set: ${sql}`);
  // If one were also written out, the search alone would hold it, and a change
  // to the function that builds it would go unseen here.
  const written = writtenOut();
  for (const sql of built) assert.ok(!written.has(sql), `also written out in a source: ${sql}`);
});
