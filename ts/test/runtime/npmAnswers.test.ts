// CR261 — Mirror reads npm's JSON in the format of whichever npm answered.

import assert from "node:assert/strict";
import test from "node:test";
import { NPM_FORMATS } from "#helpers/npmFormats.ts";
import { packAnswer, viewAnswer } from "#runtime/npmAnswers.ts";

const TAGS = { latest: "0.45.0", next: "0.45.0-next.5", stable: "0.45.0" };
const PACKED = {
  name: "mirror-mind",
  version: "0.45.0",
  filename: "mirror-mind-0.45.0.tgz",
  files: [{ path: ".agents/plugins/marketplace.json", size: 320, mode: 420 }],
};

/**
 * Printed on 2026-12-31 by `npm view mirror-mind dist-tags --json`, whole, and by
 * `npm pack mirror-mind@0.45.0 --json`, cut to one of its 571 files and to the
 * fields above.
 */
const PRINTED: Record<string, { view: string; pack: string }> = {
  "11.21.3": {
    view: `{
  "latest": "0.45.0",
  "next": "0.45.0-next.5",
  "stable": "0.45.0"
}
`,
    pack: `[
  {
    "name": "mirror-mind",
    "version": "0.45.0",
    "filename": "mirror-mind-0.45.0.tgz",
    "files": [
      {
        "path": ".agents/plugins/marketplace.json",
        "size": 320,
        "mode": 420
      }
    ]
  }
]
`,
  },
  "12.2.3": {
    view: `[
  {
    "latest": "0.45.0",
    "next": "0.45.0-next.5",
    "stable": "0.45.0"
  }
]
`,
    pack: `{
  "mirror-mind": {
    "name": "mirror-mind",
    "version": "0.45.0",
    "filename": "mirror-mind-0.45.0.tgz",
    "files": [
      {
        "path": ".agents/plugins/marketplace.json",
        "size": 320,
        "mode": 420
      }
    ]
  }
}
`,
  },
};

test("the tags and the packed file are read from what each npm printed", () => {
  for (const [npm, printed] of Object.entries(PRINTED)) {
    assert.deepEqual(viewAnswer(JSON.parse(printed.view)), TAGS, `npm ${npm} view`);
    assert.deepEqual(packAnswer(JSON.parse(printed.pack)), PACKED, `npm ${npm} pack`);
  }
});

test("the stand-ins answer what each npm printed", () => {
  // Every other test of an npm answer trusts these formats.
  assert.deepEqual(
    NPM_FORMATS.map((format) => format.npm),
    Object.keys(PRINTED),
  );
  for (const format of NPM_FORMATS) {
    const printed = PRINTED[format.npm];
    assert.deepEqual(JSON.parse(format.view(TAGS)), JSON.parse(printed?.view ?? ""), format.npm);
    assert.deepEqual(
      JSON.parse(format.pack("mirror-mind", PACKED)),
      JSON.parse(printed?.pack ?? ""),
      format.npm,
    );
  }
});

test("an answer in neither format is null, never a guess", () => {
  for (const parsed of [null, "0.45.0", 45, true, [], [null], ["0.45.0"], [[TAGS]]]) {
    assert.equal(viewAnswer(parsed), null, `view ${JSON.stringify(parsed)}`);
  }
  for (const parsed of [null, "x.tgz", 45, true, [], [null], ["x.tgz"], [[PACKED]], {}]) {
    assert.equal(packAnswer(parsed), null, `pack ${JSON.stringify(parsed)}`);
  }
  for (const packed of [null, "x.tgz", [PACKED]]) {
    assert.equal(packAnswer({ "mirror-mind": packed }), null, `pack ${JSON.stringify(packed)}`);
  }
});
