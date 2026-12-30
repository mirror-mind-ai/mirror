// `mirror journey create`, `move` and `delete`: the Journey calls, from the CLI
// (CV9.DS11.US1).
//
// Mirror Desktop creates, moves and deletes Journeys through calls
// (`#journey/journeyCalls.ts`, `#journey/journeyDeletion.ts`). The CLI runs the
// same calls, so one behavior has one implementation. This module reads the
// arguments, calls, and hands back what to print; the words are the renderers'
// (`render/journeyChange.ts`, `render/journeyDeletion.ts`,
// `render/journeyRefusal.ts`).
//
// The seam. A call takes a database path and opens its own connection behind
// the front door's snapshot, so a verb here never runs inside the front door's
// live-write connection: that would be two writers on one file. A verb
// resolves the path, readies the database as every CLI write does (a home that
// needs a migration gets it), and then calls.
//
// Deletion is confirmed by digest, in two runs. `journey delete <slug>` prints
// the preview and the exact command that deletes what it showed; that command
// carries the preview's digest, and the call refuses when the home no longer
// matches it. Agents run the CLI without a terminal, so a prompt cannot be the
// confirmation, and a `--yes` would let a deletion run that nobody saw: no flag
// skips the preview.
//
// A refusal that a read can already see is answered from that read: from the
// deletion's preview, a Journey with children or a digest that no longer
// matches; from the Journey tree, a slug that is taken, a Journey or a parent
// that is not there, a move that would make a cycle. A call opens for writing
// before it checks any of these, and that open replaces the front door's
// pre-write snapshot. Answered here, a refusal writes nothing at all. The call
// checks each of them again inside its transaction.
//
// Neither `create` nor `move` takes a position: the Journey goes last among its
// new siblings. Sibling order is Mirror Desktop's to arrange.

import { dirname, join, resolve } from "node:path";
import { DatabaseNotCurrentError } from "#conversation/hostCalls.ts";
import { readJourneyTree } from "#conversation/hostReads.ts";
import { openDatabaseReadOnly } from "#db/database.ts";
import { newIdentityKeyProblem } from "#identity/identityKey.ts";
import { getIdentityContent } from "#identity/identityRead.ts";
import { addJourney, JourneyCallRejectedError, moveJourney } from "#journey/journeyCalls.ts";
import {
  deleteJourneyWithRecords,
  previewJourneyDeletion,
  readJourneyDeletionCopies,
} from "#journey/journeyDeletion.ts";
import { readPlacesUnder } from "#journey/journeyRefile.ts";
import { previewJourneyRename, renameJourney } from "#journey/journeyRename.ts";
import type { JourneyTreeNode } from "#journey/journeyTree.ts";
import {
  ParentJourneyValidationError,
  validateParentJourney,
} from "#journey/validateParentJourney.ts";
import { findJourneySeedFile } from "#seed/journeySeedFile.ts";
import { expandHome } from "#util/paths.ts";
import { PROGRAM } from "#util/program.ts";
import { pyHasLineBoundary } from "#util/pythonText.ts";
import { shellWord } from "#util/shellWord.ts";
import { type ParsedArgs, parseArgs } from "#util/strictArgs.ts";
import {
  renderJourneyAlreadyThere,
  renderJourneyCreated,
  renderJourneyMoved,
} from "./render/journeyChange.ts";
import {
  renderJourneyDeletionPreview,
  renderJourneyDeletionReceipt,
} from "./render/journeyDeletion.ts";
import {
  type JourneyRefusalContext,
  nothingWas,
  renderJourneyRefusal,
} from "./render/journeyRefusal.ts";
import {
  type RenameNotes,
  renderJourneyAlreadyNamed,
  renderJourneyRenamePreview,
  renderJourneyRenameReceipt,
} from "./render/journeyRename.ts";

export interface JourneyCallsAnswer {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export interface JourneyCallsIo {
  /** The database path from argv and the environment; null when unconfigured and already reported. */
  resolveDbPath: (args: readonly string[]) => string | null;
  /** Bootstrap a missing database and apply a pending migration, as every CLI write does. */
  ensureReady: (dbPath: string) => void;
  /** Make the home's dated archive and verify it: its path, or null when there is none to rely on. */
  archive: (dbPath: string) => string | null;
}

/** The options that choose the home. A printed command repeats the ones it was given. */
export const HOME_OPTIONS = ["--mirror-home", "--db-path"] as const;

const CREATE_USAGE =
  "usage: journey create <slug> --description TEXT [--name NAME] [--parent SLUG] [--path DIR] [--mirror-home PATH]";
const MOVE_USAGE = "usage: journey move <slug> (--parent SLUG | --root) [--mirror-home PATH]";
const DELETE_USAGE = "usage: journey delete <slug> [--confirm DIGEST] [--mirror-home PATH]";
const RENAME_USAGE = "usage: journey rename <slug> <new-slug> [--dry-run] [--mirror-home PATH]";

export function usageError(usage: string, program: string, message: string): JourneyCallsAnswer {
  return { stdout: "", stderr: `${usage}\n${program}: error: ${message}\n`, exitCode: 2 };
}

/** The one slug a verb takes, or argparse's message for why the arguments are not that. */
function oneSlug(parsed: ParsedArgs): { slug: string } | { problem: string } {
  if (parsed.error !== null) return { problem: parsed.error };
  const [slug, ...extra] = parsed.positionals;
  if (slug === undefined) return { problem: "the following arguments are required: slug" };
  if (extra.length > 0) return { problem: `unrecognized arguments: ${extra.join(" ")}` };
  return { slug };
}

/** Each Journey's parent as the tree a host reads places it; null for a root. */
function parentsInTree(dbPath: string): Map<string, string | null> {
  const placed = new Map<string, string | null>();
  const walk = (nodes: readonly JourneyTreeNode[] | undefined, parent: string | null): void => {
    for (const node of nodes ?? []) {
      placed.set(node.id, parent);
      walk(node.children, node.id);
    }
  };
  walk(readJourneyTree(dbPath).roots, null);
  return placed;
}

/** The name a Journey gets when none is given: `kobana-mcp` is `Kobana Mcp`. */
function nameFromSlug(slug: string): string {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/** Run a call and answer its refusal as one line on stderr, exit 1. */
export function answering(context: JourneyRefusalContext, call: () => string): JourneyCallsAnswer {
  try {
    return { stdout: call(), stderr: "", exitCode: 0 };
  } catch (error) {
    if (error instanceof JourneyCallRejectedError) {
      return { stdout: "", stderr: `${renderJourneyRefusal(error, context)}\n`, exitCode: 1 };
    }
    if (error instanceof DatabaseNotCurrentError) {
      return {
        stdout: "",
        stderr:
          `Mirror TS front door: the database is ${error.state}, not current, ` +
          `so ${nothingWas(context.verb)}. ` +
          `\`${PROGRAM} runtime diagnose\` says what it needs.\n`,
        exitCode: 2,
      };
    }
    throw error;
  }
}

/**
 * `journey create <slug> --description TEXT [--name NAME] [--parent SLUG] [--path DIR]`.
 *
 * The description is required, as the call requires it: a Journey without one
 * gives Mirror nothing to reason from. `--path` takes `~` and a relative path,
 * and then the call's rule holds: an existing directory, not a symbolic link.
 */
export function runJourneyCreateRoute(
  args: readonly string[],
  io: JourneyCallsIo,
): JourneyCallsAnswer {
  const parsed = parseArgs(args, {
    flags: [],
    valued: ["--name", "--description", "--parent", "--path", ...HOME_OPTIONS],
    positionals: true,
  });
  const given = oneSlug(parsed);
  const description = parsed.values.get("--description");
  const problem =
    "problem" in given
      ? given.problem
      : description === undefined
        ? "the following arguments are required: --description"
        : null;
  if ("problem" in given || description === undefined || problem !== null) {
    return usageError(CREATE_USAGE, "journey create", problem ?? "");
  }
  const { slug } = given;
  // The grammar every new identity key answers to (CR104), in its own words.
  const keyProblem = newIdentityKeyProblem("journey", slug);
  if (keyProblem !== null) return { stdout: "", stderr: `Error: ${keyProblem}\n`, exitCode: 1 };
  const dbPath = io.resolveDbPath(args);
  if (dbPath === null) return { stdout: "", stderr: "", exitCode: 2 };
  io.ensureReady(dbPath);

  const parent = parsed.values.get("--parent") ?? null;
  const path = parsed.values.get("--path");
  const context: JourneyRefusalContext = { verb: "created", slug, parent };
  return answering(context, () => {
    const placed = parentsInTree(dbPath);
    if (placed.has(slug)) {
      context.slugTaken = true;
      throw new JourneyCallRejectedError("invalid_or_duplicate_slug");
    }
    if (parent !== null && !placed.has(parent))
      throw new JourneyCallRejectedError("unknown_parent");
    // An empty path would resolve to the working directory, which nobody named.
    if (path !== undefined && path.trim() === "")
      throw new JourneyCallRejectedError("invalid_path");
    // Read before the call: afterwards they are the journey's own (CR250).
    const carried = readPlacesUnder(dbPath, slug);
    const { tree } = addJourney(dbPath, {
      slug,
      name: parsed.values.get("--name") ?? nameFromSlug(slug),
      description,
      parentId: parent,
      projectPath: path === undefined ? null : resolve(expandHome(path)),
    });
    const created = find(tree.roots, slug);
    return renderJourneyCreated({
      slug,
      name: created?.name ?? slug,
      parent,
      projectPath: typeof created?.projectPath === "string" ? created.projectPath : null,
      carried,
    });
  });
}

function find(nodes: readonly JourneyTreeNode[] | undefined, id: string): JourneyTreeNode | null {
  for (const node of nodes ?? []) {
    if (node.id === id) return node;
    const below = find(node.children, id);
    if (below !== null) return below;
  }
  return null;
}

/** `journey move <slug> (--parent SLUG | --root)`: the Journey goes last among its new siblings. */
export function runJourneyMoveRoute(
  args: readonly string[],
  io: JourneyCallsIo,
): JourneyCallsAnswer {
  const parsed = parseArgs(args, {
    flags: ["--root"],
    valued: ["--parent", ...HOME_OPTIONS],
    positionals: true,
  });
  const given = oneSlug(parsed);
  const toRoot = parsed.flags.has("--root");
  const under = parsed.values.get("--parent");
  const problem =
    "problem" in given
      ? given.problem
      : toRoot && under !== undefined
        ? "argument --root: not allowed with argument --parent"
        : !toRoot && under === undefined
          ? "one of the arguments --parent --root is required"
          : null;
  if ("problem" in given || problem !== null) {
    return usageError(MOVE_USAGE, "journey move", problem ?? "");
  }
  const { slug } = given;
  const parent = under ?? null;
  const dbPath = io.resolveDbPath(args);
  if (dbPath === null) return { stdout: "", stderr: "", exitCode: 2 };
  io.ensureReady(dbPath);

  return answering({ verb: "moved", slug, parent }, () => {
    const placed = parentsInTree(dbPath);
    if (!placed.has(slug)) throw new JourneyCallRejectedError("unknown_journey");
    if (parent !== null && !placed.has(parent))
      throw new JourneyCallRejectedError("unknown_parent");
    if (placed.get(slug) === parent) return renderJourneyAlreadyThere(slug, parent);
    try {
      // The call's own rule, over the same parents: one decision, asked twice.
      validateParentJourney(
        slug,
        parent,
        [...placed].map(([key, above]) => ({ key, parentJourney: above ?? "" })),
      );
    } catch (error) {
      if (error instanceof ParentJourneyValidationError) {
        throw new JourneyCallRejectedError("invalid_parent");
      }
      throw error;
    }
    // Last among the new siblings. The Journey is not one of them yet: its parent differs.
    const position = [...placed.values()].filter((above) => above === parent).length;
    moveJourney(dbPath, { journeyId: slug, parentId: parent, position });
    return renderJourneyMoved(slug, parent);
  });
}

/** `journey delete <slug> [--confirm DIGEST] [--mirror-home PATH] [--db-path PATH]`. */
export function runJourneyDeleteRoute(
  args: readonly string[],
  io: JourneyCallsIo,
): JourneyCallsAnswer {
  const parsed = parseArgs(args, {
    flags: [],
    valued: ["--confirm", ...HOME_OPTIONS],
    positionals: true,
  });
  const given = oneSlug(parsed);
  if ("problem" in given) return usageError(DELETE_USAGE, "journey delete", given.problem);
  const { slug } = given;
  const dbPath = io.resolveDbPath(args);
  if (dbPath === null) return { stdout: "", stderr: "", exitCode: 2 };
  io.ensureReady(dbPath);

  const digest = parsed.values.get("--confirm");
  return answering({ verb: "deleted", slug }, () => {
    const preview = previewJourneyDeletion(dbPath, { journeyId: slug });
    if (preview.children.length > 0) {
      throw new JourneyCallRejectedError("journey_has_children", preview.children);
    }
    if (digest === undefined) {
      const home = HOME_OPTIONS.flatMap((option) => {
        const value = parsed.values.get(option);
        return value === undefined ? [] : [option, shellWord(value)];
      });
      return renderJourneyDeletionPreview(preview, {
        command: [
          PROGRAM,
          "journey",
          "delete",
          shellWord(slug),
          "--confirm",
          preview.digest,
          ...home,
        ].join(" "),
        copies: readJourneyDeletionCopies(dbPath, { journeyId: slug }),
      });
    }
    if (digest !== preview.digest) throw new JourneyCallRejectedError("journey_changed");
    return renderJourneyDeletionReceipt(
      deleteJourneyWithRecords(dbPath, { journeyId: slug, expectedDigest: digest }),
    );
  });
}

/** The two slugs `rename` takes, or argparse's message for why the arguments are not those. */
function twoSlugs(parsed: ParsedArgs): { slug: string; newSlug: string } | { problem: string } {
  if (parsed.error !== null) return { problem: parsed.error };
  const [slug, newSlug, ...extra] = parsed.positionals;
  if (slug === undefined)
    return { problem: "the following arguments are required: slug, new_slug" };
  if (newSlug === undefined) return { problem: "the following arguments are required: new_slug" };
  if (extra.length > 0) return { problem: `unrecognized arguments: ${extra.join(" ")}` };
  return { slug, newSlug };
}

/** How many times `text` holds `slug` as a whole word: `kia` is not in `kia-backend`. */
function mentions(text: string | null, slug: string): number {
  if (!text) return 0;
  const escaped = slug.replaceAll(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  return text.match(new RegExp(`(?<![a-z0-9-])${escaped}(?![a-z0-9-])`, "gu"))?.length ?? 0;
}

/**
 * What a rename leaves as it was, read before it runs: the seed file `mirror
 * seed` would create the old slug from, the journey's documents that mention
 * it, and the journey's name.
 */
function renameNotes(dbPath: string, slug: string): RenameNotes {
  const db = openDatabaseReadOnly(dbPath);
  let journey: string | null;
  let journeyPath: string | null;
  try {
    journey = getIdentityContent(db, "journey", slug);
    journeyPath = getIdentityContent(db, "journey_path", slug);
  } finally {
    db.close();
  }
  return {
    seedFile: findJourneySeedFile(join(dirname(dbPath), "identity"), slug),
    mentions: { journey: mentions(journey, slug), journey_path: mentions(journeyPath, slug) },
    name: find(readJourneyTree(dbPath).roots, slug)?.name ?? slug,
  };
}

/**
 * `journey rename <slug> <new-slug> [--dry-run]` (CV9.DS11.US2): the slug changes,
 * and everything that names the journey follows. One run, as `move` is: a rename
 * destroys nothing, and renaming back restores it. `--dry-run` shows the same and
 * writes nothing. A refusal the call can see on a read writes nothing at all.
 */
export function runJourneyRenameRoute(
  args: readonly string[],
  io: JourneyCallsIo,
): JourneyCallsAnswer {
  const parsed = parseArgs(args, {
    flags: ["--dry-run"],
    valued: [...HOME_OPTIONS],
    positionals: true,
  });
  const given = twoSlugs(parsed);
  if ("problem" in given) return usageError(RENAME_USAGE, "journey rename", given.problem);
  const { slug, newSlug } = given;
  const dbPath = io.resolveDbPath(args);
  if (dbPath === null) return { stdout: "", stderr: "", exitCode: 2 };
  io.ensureReady(dbPath);

  return answering({ verb: "renamed", slug, newSlug }, () => {
    const preview = previewJourneyRename(dbPath, { journeyId: slug, newJourneyId: newSlug });
    if (preview.unchanged) return renderJourneyAlreadyNamed(slug);
    const notes = renameNotes(dbPath, slug);
    if (parsed.flags.has("--dry-run")) {
      const home = HOME_OPTIONS.flatMap((option) => {
        const value = parsed.values.get(option);
        return value === undefined ? [] : [option, shellWord(value)];
      });
      // A slug from before the grammar is printed whole, quoted, so the command
      // pastes; one that would break the line is named instead.
      const old = pyHasLineBoundary(slug) ? "<slug>" : shellWord(slug);
      const command = [PROGRAM, "journey", "rename", old, shellWord(newSlug), ...home];
      return renderJourneyRenamePreview(preview, notes, command.join(" "));
    }
    return renderJourneyRenameReceipt(
      renameJourney(dbPath, { journeyId: slug, newJourneyId: newSlug }),
      notes,
    );
  });
}
