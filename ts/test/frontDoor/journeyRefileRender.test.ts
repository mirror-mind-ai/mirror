// CR250: what `mirror journey refile` prints, at the edges the CLI tests do not reach:
// the order of the list, a name whose memories only partly say where they came from,
// one of each thing, and a title as someone wrote it.

import assert from "node:assert/strict";
import { test } from "node:test";
import { renderRefileReceipt, renderUnknownNames } from "#frontDoor/render/journeyRefile.ts";
import type { UnknownJourneyName } from "#journey/journeyRefile.ts";

function entry(name: string, given: Partial<UnknownJourneyName> = {}): UnknownJourneyName {
  return {
    name,
    records: 1,
    places: { memories: 1 },
    origins: [],
    unexplained: 0,
    newestTitle: "x",
    ...given,
  };
}

const COMMANDS = {
  fileThere: (names: readonly string[], journeyId: string) =>
    `FILE ${names.join("+")} ${journeyId}`,
  elsewhere: "ELSEWHERE",
  toNone: "NONE",
};

function lines(...names: UnknownJourneyName[]): string[] {
  return renderUnknownNames(names, COMMANDS).split("\n");
}

test("the journey more records came from is listed first, and one name of one record reads as one", () => {
  const listed = lines(
    entry("a", { origins: [{ journeyId: "small", memories: 1 }] }),
    entry("b", { records: 5, origins: [{ journeyId: "large", memories: 5 }] }),
  );
  assert.deepEqual(
    listed.filter((line) => line.includes("memories came from")),
    [
      "Its memories came from conversations of 'large':",
      "Its memories came from conversations of 'small':",
    ],
  );
  assert.equal(
    lines(entry("a"))[0],
    "1 record is filed under 1 name no journey has. No journey shows it.",
  );
});

test("a name whose memories only partly say where they came from is not offered a journey", () => {
  const listed = lines(
    entry("old-name", {
      records: 189,
      places: { conversations: 30, memories: 151 },
      origins: [{ journeyId: "kobana", memories: 40 }],
      unexplained: 111,
    }),
  );
  assert.ok(listed.includes("Its memories came from more than one place:"));
  assert.ok(
    listed.some((line) =>
      line.endsWith("from conversations of 'kobana' (40), and 111 from no journey's conversation"),
    ),
  );
  assert.ok(!listed.some((line) => line.includes("FILE")));
});

test("memories that came from no journey's conversation say nothing of where they came from", () => {
  const listed = lines(entry("alone", { places: { memories: 3 }, unexplained: 3 }));
  assert.ok(listed.includes("Nothing says where this came from:"));
  assert.ok(lines(entry("a"), entry("b")).includes("Nothing says where these came from:"));
});

test("a title is one line, cut to fit, with nothing in it that a terminal obeys", () => {
  const title = (newestTitle: string | null) =>
    lines(entry("a", { newestTitle })).find((line) => line.startsWith("  'a'"));
  assert.equal(title("Two\n lines\tof it"), `  'a'  1 memory  "Two lines of it"`);
  assert.equal(title("\u001b[31mred\u202e"), `  'a'  1 memory  "[31mred"`);
  assert.equal(title(null), "  'a'  1 memory");
  const long = title(`${"word ".repeat(30)}`) as string;
  assert.match(long, /word…"$/u);
  assert.ok(long.length < 90, long);
});

test("a name longer than the column keeps its line, and the others keep theirs aligned", () => {
  const long =
    "a sentence a model answered with where a slug belongs, kept whole because the command needs it";
  const listed = lines(entry(long), entry("short"));
  assert.ok(listed.some((line) => line === `  '${long}'  1 memory  "x"`));
  assert.ok(listed.some((line) => line === `  ${"'short'".padEnd(28)}  1 memory  "x"`));
});

test("an explorer story's session is one session, and a mode is named as what it is", () => {
  const listed = lines(
    entry("--help", {
      records: 2,
      places: { explorer_stories: 1, runtime_sessions: 1, session_ids: 1 },
    }),
  );
  assert.ok(listed.some((line) => line.includes("  1 explorer story, 1 session  ")));
});

test("a receipt sums the names, and lists more than two as prose does", () => {
  const receipt = renderRefileReceipt(
    {
      journeyId: "kobana",
      names: ["a", "b", "c"].map((name) => ({ name, records: 1, places: { tasks: 1 } })),
    },
    { archive: "/x.zip", namesLeft: 1, list: "LIST" },
  );
  assert.equal(
    receipt,
    [
      "Filed under 'kobana': 3 tasks.",
      "Nothing is filed under 'a', 'b', or 'c' any more.",
      "Archive: /x.zip (verified)",
      "1 name no journey has is left. To list it, run: LIST",
      "",
    ].join("\n"),
  );
});

test("a receipt lists the kinds in the order every journey command does, whatever name had them first", () => {
  const receipt = renderRefileReceipt(
    {
      journeyId: null,
      names: [
        { name: "a", records: 1, places: { "ext_probe_notes.journey": 1 } },
        { name: "b", records: 2, places: { tasks: 2 } },
        { name: "c", records: 2, places: { conversations: 1, memories: 1 } },
      ],
    },
    { archive: "/x.zip", namesLeft: 0, list: "LIST" },
  );
  assert.equal(
    receipt.split("\n")[0],
    "Filed under no journey: 1 conversation, 1 memory, 2 tasks, and 1 row of extension table 'ext_probe_notes'.",
  );
});

test("a receipt over many names counts them instead of reciting them", () => {
  const receipt = (many: number) =>
    renderRefileReceipt(
      {
        journeyId: null,
        names: Array.from({ length: many }, (_, index) => ({
          name: `n${index}`,
          records: 1,
          places: { tasks: 1 },
        })),
      },
      { archive: "/x.zip", namesLeft: 0, list: "LIST" },
    ).split("\n")[1];
  assert.equal(receipt(5), "Nothing is filed under 'n0', 'n1', 'n2', 'n3', or 'n4' any more.");
  assert.equal(receipt(27), "Nothing is filed under those 27 names any more.");
});
