// What each npm prints for `--json`, for the stand-ins that answer as one (CR261).
//
// npm 12 changed both answers Mirror reads, and every stand-in went on answering
// as npm 11: the suite passed with an updater that nobody on npm 12 could use.
// They answer as the newest npm now, and a test whose subject is the answer runs
// once per npm. `npmAnswers.test.ts` holds both to what npm really printed.

import test from "node:test";

export interface NpmFormat {
  /** The npm that prints it. */
  readonly npm: string;
  /** `npm view <name> <field> --json`. */
  view(field: unknown): string;
  /** `npm pack <name>@<version> --json`. */
  pack(name: string, packed: unknown): string;
}

const NPM_11: NpmFormat = {
  npm: "11.21.3",
  view: (field) => JSON.stringify(field),
  pack: (_name, packed) => JSON.stringify([packed]),
};

const NPM_12: NpmFormat = {
  npm: "12.2.3",
  view: (field) => JSON.stringify([field]),
  pack: (name, packed) => JSON.stringify({ [name]: packed }),
};

export const NPM_FORMATS: readonly NpmFormat[] = [NPM_11, NPM_12];

/** What a stand-in answers as, unless its test asks for each. */
export const NEWEST_NPM: NpmFormat = NPM_12;

/** The same test, once against a stand-in for each npm. */
export function eachNpm(title: string, body: (format: NpmFormat) => void | Promise<void>): void {
  for (const format of NPM_FORMATS) test(`${title} (npm ${format.npm})`, () => body(format));
}
