// What npm answers with `--json`, whichever npm answered (CR261).
//
//                                     up to npm 11               since npm 12.0.0
//   npm view <name> dist-tags --json   { "stable": "1.2.3" }      [{ "stable": "1.2.3" }]
//   npm pack <name>@<version> --json   [{ "filename": "..." }]    { "<name>": { "filename": "..." } }
//
// The answer says which format it is in, so nothing asks npm for its version.
// Every reader of npm's JSON comes through here. When npm 12 broke the pack
// guard, that guard alone was taught its format, and the updater was left unable
// to see a new version on npm 12.

type Answer = Record<string, unknown>;

function isRecord(value: unknown): value is Answer {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The one field `npm view <name> <field> --json` was asked for, or null. */
export function viewAnswer(parsed: unknown): Answer | null {
  const field = Array.isArray(parsed) ? parsed[0] : parsed;
  return isRecord(field) ? field : null;
}

/** The one package `npm pack --json` was asked for, or null. */
export function packAnswer(parsed: unknown): Answer | null {
  const packages = Array.isArray(parsed) ? parsed : isRecord(parsed) ? Object.values(parsed) : [];
  return isRecord(packages[0]) ? packages[0] : null;
}
