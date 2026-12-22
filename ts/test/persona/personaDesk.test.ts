// CR239: the Core records where a persona's desk is, in a home `createHome`
// made. The host proposes the folder; the Core checks it and records it as the
// persona's metadata `desk_path`, and never touches the folder.

import assert from "node:assert/strict";
import { existsSync, mkdirSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { openDatabaseReadOnly } from "#db/database.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";
import {
  listPersonas,
  PersonaCallRejectedError,
  type PersonaCallRejection,
  readPersona,
  setPersonaDesk,
  updatePersona,
} from "#persona/personaCalls.ts";
import { deletePersona, previewPersonaDeletion } from "#persona/personaDeletion.ts";

const COACH = "coach";
const WRITER = "writer";

interface World {
  root: string;
  dbPath: string;
  homePath: string;
  /** A folder outside the home, made. */
  desk: (name: string) => string;
}

function world(): World {
  const root = tempDir("mirror-persona-desk-");
  const homePath = join(root, "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  return {
    root,
    homePath,
    dbPath: join(homePath, "memory.db"),
    desk: (name) => {
      const path = join(root, "desks", name);
      mkdirSync(path, { recursive: true });
      return path;
    },
  };
}

function identityRows(dbPath: string): unknown[] {
  const db = openDatabaseReadOnly(dbPath);
  try {
    return db
      .prepare("SELECT layer, key, content, updated_at, metadata FROM identity ORDER BY layer, key")
      .all()
      .map((row) => ({ ...row }));
  } finally {
    db.close();
  }
}

function rejects(call: () => unknown, reason: PersonaCallRejection): void {
  assert.throws(call, (error: unknown) => {
    assert.ok(error instanceof PersonaCallRejectedError, String(error));
    assert.equal(error.reason, reason);
    return true;
  });
}

function set(w: World, persona: string, deskPath: string) {
  return setPersonaDesk(w.dbPath, {
    persona,
    deskPath,
    expectedUpdatedAt: readPersona(w.dbPath, { persona }).updatedAt,
  });
}

test("a recorded desk is read back by readPersona and listPersonas, and kept by updatePersona", () => {
  const w = world();
  assert.equal(readPersona(w.dbPath, { persona: COACH }).deskPath, null);
  const desk = w.desk("coach");
  const answered = set(w, COACH, desk);
  assert.equal(answered.deskPath, realpathSync(desk));
  assert.deepEqual(readPersona(w.dbPath, { persona: COACH }), answered);

  const listed = listPersonas(w.dbPath);
  assert.equal(listed.find((persona) => persona.id === COACH)?.deskPath, realpathSync(desk));
  assert.equal(listed.find((persona) => persona.id === WRITER)?.deskPath, null);

  const renamed = updatePersona(w.dbPath, {
    persona: COACH,
    expectedUpdatedAt: answered.updatedAt,
    name: "Treinadora",
  });
  assert.equal(renamed.deskPath, realpathSync(desk));
  assert.equal(readPersona(w.dbPath, { persona: COACH }).deskPath, realpathSync(desk));
});

test("a desk can move to another folder, and setting the same one again writes nothing", () => {
  const w = world();
  set(w, COACH, w.desk("first"));
  const moved = set(w, COACH, w.desk("second"));
  assert.equal(moved.deskPath, realpathSync(join(w.root, "desks", "second")));
  const before = identityRows(w.dbPath);
  const again = set(w, COACH, join(w.root, "desks", "second"));
  assert.deepEqual(again, moved);
  assert.deepEqual(identityRows(w.dbPath), before);
});

test("a relative path, a missing folder, a file and a link are refused, and nothing is written", () => {
  const w = world();
  const file = join(w.root, "a-file.txt");
  writeFileSync(file, "not a folder");
  const link = join(w.root, "a-link");
  symlinkSync(w.desk("target"), link);
  const before = identityRows(w.dbPath);
  for (const deskPath of ["desks/target", join(w.root, "missing"), file, link, ""]) {
    rejects(() => set(w, COACH, deskPath), "invalid_desk_path");
  }
  assert.deepEqual(identityRows(w.dbPath), before);
});

test("the Mirror home and any folder inside it are refused, and nothing is written", () => {
  const w = world();
  const inside = join(w.homePath, "desks", "coach");
  mkdirSync(inside, { recursive: true });
  const before = identityRows(w.dbPath);
  for (const deskPath of [w.homePath, join(w.homePath, "identity"), inside]) {
    rejects(() => set(w, COACH, deskPath), "desk_in_mirror_home");
  }
  assert.deepEqual(identityRows(w.dbPath), before);
});

test("another persona's desk is refused, naming that persona, and nothing is written", () => {
  const w = world();
  const desk = w.desk("shared");
  set(w, WRITER, desk);
  const before = identityRows(w.dbPath);
  assert.throws(
    () => set(w, COACH, desk),
    (error: unknown) => {
      assert.ok(error instanceof PersonaCallRejectedError, String(error));
      assert.equal(error.reason, "desk_taken");
      assert.deepEqual(error.personas, [WRITER]);
      return true;
    },
  );
  assert.deepEqual(identityRows(w.dbPath), before);
});

test("a stale read, an unknown persona and a malformed request are refused, and nothing is written", () => {
  const w = world();
  const desk = w.desk("coach");
  const stale = readPersona(w.dbPath, { persona: COACH }).updatedAt;
  updatePersona(w.dbPath, { persona: COACH, expectedUpdatedAt: stale, name: "Treinadora" });
  const before = identityRows(w.dbPath);
  rejects(
    () => setPersonaDesk(w.dbPath, { persona: COACH, deskPath: desk, expectedUpdatedAt: stale }),
    "persona_changed",
  );
  rejects(
    () => setPersonaDesk(w.dbPath, { persona: "nobody", deskPath: desk, expectedUpdatedAt: stale }),
    "unknown_persona",
  );
  rejects(
    () =>
      setPersonaDesk(w.dbPath, { persona: COACH, deskPath: desk } as unknown as Parameters<
        typeof setPersonaDesk
      >[1]),
    "invalid_request",
  );
  assert.deepEqual(identityRows(w.dbPath), before);
});

test("a write goes behind the front door's verified snapshot", () => {
  const w = world();
  const snapshot = join(w.homePath, "backups", "frontdoor-pre-write-backup.db");
  assert.ok(!existsSync(snapshot));
  set(w, COACH, w.desk("coach"));
  assert.ok(existsSync(snapshot));
});

test("the desk path goes with the persona's row, and the folder stays", () => {
  const w = world();
  const desk = w.desk("coach");
  writeFileSync(join(desk, "journal.md"), "# Journal\n");
  set(w, COACH, desk);
  const preview = previewPersonaDeletion(w.dbPath, { persona: COACH });
  deletePersona(w.dbPath, { persona: COACH, expectedDigest: preview.digest });
  rejects(() => readPersona(w.dbPath, { persona: COACH }), "unknown_persona");
  assert.ok(existsSync(join(desk, "journal.md")));
  assert.ok(existsSync(dirname(desk)));
  // The id is free again, and the desk with it.
  const writer = set(w, WRITER, desk);
  assert.equal(writer.deskPath, realpathSync(desk));
});
