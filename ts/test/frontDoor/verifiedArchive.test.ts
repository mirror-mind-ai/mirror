// CR250: an archive is relied on only once it was read back.

import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { verifiedArchive } from "#frontDoor/verifiedArchive.ts";
import { tempDir } from "#helpers/tempDir.ts";
import { createHome } from "#init/createHome.ts";
import { verifyBackupArchive } from "#runtime/backup.ts";

test("a home's archive is made in its backups folder, and answered once it verifies", () => {
  const homePath = join(tempDir("mirror-verified-archive-"), "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  const archive = verifiedArchive(join(homePath, "memory.db"));
  assert.ok(archive !== null);
  assert.equal(dirname(archive), join(homePath, "backups"));
  assert.equal(verifyBackupArchive(archive).valid, true);
});

test("an archive that does not verify, one that could not be written, and none at all answer null", () => {
  const made = () => "/archive.zip";
  assert.equal(
    verifiedArchive("/memory.db", { make: made, verify: () => ({ valid: true }) }),
    "/archive.zip",
  );
  assert.equal(
    verifiedArchive("/memory.db", { make: made, verify: () => ({ valid: false }) }),
    null,
  );
  assert.equal(
    verifiedArchive("/memory.db", {
      make: () => {
        throw new Error("ENOSPC: no space left on device");
      },
      verify: () => ({ valid: true }),
    }),
    null,
  );
  assert.equal(
    verifiedArchive("/memory.db", { make: () => null, verify: () => ({ valid: true }) }),
    null,
  );
});
