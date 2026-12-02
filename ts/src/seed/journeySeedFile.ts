// The seed file that names a Journey (CV9.DS11.US2).
//
// `mirror seed` creates a Journey from each file under `identity/journeys/`
// whose Journey has no row, taking the slug from `journey_id`, else from the
// file's name (`seedYaml.ts`). After a rename, a file that still names the old
// slug would create it again, beside the renamed Journey. A rename leaves the
// file as the person wrote it, and says which file it is and what to change.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { parse as parseYaml } from "yaml";

export interface JourneySeedFile {
  path: string;
  /** Where the file names its Journey: in its `journey_id`, or by its own name. */
  namedBy: "journey_id" | "file_name";
}

/** The seed file under `identityRoot` that `mirror seed` would create `slug` from, if any. */
export function findJourneySeedFile(identityRoot: string, slug: string): JourneySeedFile | null {
  const dir = join(identityRoot, "journeys");
  if (!existsSync(dir)) return null;
  for (const name of readdirSync(dir)
    .filter((file) => file.endsWith(".yaml"))
    .sort()) {
    const path = join(dir, name);
    let data: unknown;
    try {
      data = parseYaml(readFileSync(path, "utf8"));
    } catch {
      // `mirror seed` reports a file it cannot read; it creates nothing from it.
      continue;
    }
    const declared =
      data !== null && typeof data === "object" && !Array.isArray(data)
        ? (data as Record<string, unknown>).journey_id
        : undefined;
    // The seed's own rule: `journey_id` when it is a non-empty string, else the file's name.
    const named = typeof declared === "string" && declared !== "" ? declared : null;
    if ((named ?? basename(name, ".yaml")) === slug) {
      return { path, namedBy: named === null ? "file_name" : "journey_id" };
    }
  }
  return null;
}
