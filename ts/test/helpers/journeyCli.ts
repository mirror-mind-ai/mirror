// A home for the `mirror journey` verbs, driven end to end through the front
// door (CV9.DS11.US1).
//
// Every run names this home and nothing else on the machine: the home, the OS
// user's home and the config directory are all inside one temp directory, and
// the variables that could select another database are set to empty, because
// configuration never overrides a variable that is already set.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { readJourneyTree } from "#conversation/hostReads.ts";
import { createHome } from "#init/createHome.ts";
import { addJourney } from "#journey/journeyCalls.ts";
import type { JourneyTreeNode } from "#journey/journeyTree.ts";
import { everyRow } from "./everyRow.ts";
import { type FrontDoorResult, spawnFrontDoor } from "./frontDoor.ts";
import { tempDir } from "./tempDir.ts";

export const DESCRIPTION = "A place for the work this test needs.";

export interface JourneyCliWorld {
  /** The temp directory everything lives in. */
  root: string;
  homePath: string;
  dbPath: string;
  /** Run the front door against this home, naming it with `--mirror-home`. */
  run: (...args: string[]) => FrontDoorResult;
  /** The same, with the home named by the environment alone. */
  bare: (...args: string[]) => FrontDoorResult;
  /** Run a command the front door printed, as a person would paste it. */
  paste: (command: string) => FrontDoorResult;
}

/** The environment of a command that can reach `homePath` and no other home on the machine. */
export function homeEnv(root: string, homePath: string): Record<string, string> {
  const osHome = join(root, "os-home");
  const config = join(root, "config");
  for (const path of [osHome, config]) mkdirSync(path, { recursive: true });
  return {
    MIRROR_HOME: homePath,
    MIRROR_USER: "",
    // Pinned, not inherited: CI runs the suite under MEMORY_ENV=test, which names
    // the database `memory_test.db`, and these tests read `memory.db` themselves.
    MEMORY_ENV: "production",
    DB_PATH: "",
    MEMORY_DIR: "",
    MEMORY_PROD_DIR: "",
    HOME: osHome,
    XDG_CONFIG_HOME: config,
    MIRROR_SESSION_ID: "",
    CLAUDE_CODE_SESSION_ID: "",
    CODEX_SESSION_ID: "",
  };
}

export function journeyCliWorld(prefix: string): JourneyCliWorld {
  const root = tempDir(prefix);
  const homePath = join(root, "ana-souza");
  createHome({ homePath, userName: "ana-souza" });
  const env = homeEnv(root, homePath);
  return {
    root,
    homePath,
    dbPath: join(homePath, "memory.db"),
    run: (...args) => spawnFrontDoor([...args, "--mirror-home", homePath], env),
    bare: (...args) => spawnFrontDoor(args, env),
    paste: (command) => spawnFrontDoor(pastedArguments(command, root), env),
  };
}

/**
 * The arguments a printed command carries, as `sh` reads them: `mirror` is
 * defined to print each argument on its own line. A home's path is quoted in
 * the command, so splitting on spaces would not be what a paste does.
 */
export function pastedArguments(command: string, cwd: string): string[] {
  const stub = `mirror() { for a in "$@"; do printf '%s\\n' "$a"; done; }`;
  const result = spawnSync("sh", ["-c", `${stub}; ${command}`], { cwd, encoding: "utf8" });
  assert.equal(result.status, 0, `${command}\n${result.stderr}`);
  return result.stdout.split("\n").slice(0, -1);
}

/** Add a journey through the call, named as its slug. */
export function addJourneyTo(
  w: JourneyCliWorld,
  slug: string,
  parentId: string | null = null,
): void {
  addJourney(w.dbPath, { slug, name: slug, description: DESCRIPTION, parentId });
}

/** Run one statement on the home's database, with foreign keys on. */
export function sql(w: JourneyCliWorld, statement: string, ...params: (string | null)[]): void {
  const db = new DatabaseSync(w.dbPath);
  try {
    db.exec("PRAGMA foreign_keys = ON");
    db.prepare(statement).run(...params);
  } finally {
    db.close();
  }
}

/** Every file in the home's `backups/`, with its bytes. */
export function backupFiles(w: JourneyCliWorld): string[] {
  const dir = join(w.homePath, "backups");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .sort()
    .map(
      (name) =>
        `${name} ${createHash("sha256")
          .update(readFileSync(join(dir, name)))
          .digest("hex")}`,
    );
}

/** Everything a command could write: every row, and every file in `backups/`. */
export type HomeState = [rows: string, backups: string[]];

export function homeState(w: JourneyCliWorld): HomeState {
  return [everyRow(w.dbPath), backupFiles(w)];
}

/** Assert a refusal: one line on stderr, exit 1, nothing on stdout, nothing written. */
export function assertRefused(
  w: JourneyCliWorld,
  result: FrontDoorResult,
  line: string,
  before: HomeState,
): void {
  assert.equal(result.stderr, `${line}\n`);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.deepEqual(homeState(w), before);
}

/** The home's journeys as `parent/child` paths, in the tree's own order. */
export function journeyPaths(w: JourneyCliWorld): string[] {
  const walk = (nodes: readonly JourneyTreeNode[] | undefined, prefix: string): string[] =>
    (nodes ?? []).flatMap((node) => [
      `${prefix}${node.id}`,
      ...walk(node.children, `${prefix}${node.id}/`),
    ]);
  return walk(readJourneyTree(w.dbPath).roots, "");
}
