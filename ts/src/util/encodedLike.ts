// A metadata object written back in the format it was read in (CV9.DS11.US2, CR248).
//
// A host's calls write a row's metadata compact; a row written before them may
// carry Python's separators, its ASCII escapes or not. A call that changes one
// field of it changes that field, not the bytes around it.

import { pythonJsonDumps, pythonJsonDumpsEnsureAscii } from "#util/pyGenerators.ts";

type Metadata = Record<string, unknown>;

function parsed(raw: unknown): Metadata {
  if (typeof raw !== "string" || raw.length === 0) return {};
  try {
    const value: unknown = JSON.parse(raw);
    return value !== null && typeof value === "object" && !Array.isArray(value)
      ? { ...(value as Metadata) }
      : {};
  } catch {
    return {};
  }
}

/**
 * `value`, encoded as `raw` was: compact, or with Python's separators, its ASCII
 * escapes or not. A format none of these reproduces is written compact.
 */
export function encodedLike(raw: unknown, value: Metadata): string {
  if (typeof raw === "string") {
    const stored = parsed(raw);
    const writer = [JSON.stringify, pythonJsonDumps, pythonJsonDumpsEnsureAscii].find(
      (encode) => encode(stored) === raw,
    );
    if (writer) return writer(value);
  }
  return JSON.stringify(value);
}
