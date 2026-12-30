// Driver seam for the Mirror Mind TypeScript core.
//
// This is the ONLY module allowed to import `node:sqlite`. The rest of the core
// depends on the `Database` interface below, never on the driver directly, so a
// future swap to another driver (e.g. better-sqlite3) rewrites only this file.
// `node:sqlite` is still experimental and emits an ExperimentalWarning to stderr;
// that is non-fatal and stays out of stdout.

import { DatabaseSync, type StatementSync } from "node:sqlite";

import { type BackupRecord, requireBackup } from "./backupGate.ts";
import { assertCopyTarget } from "./copyGuard.ts";

/** A SQLite-storable value. Mirrored here so callers don't import driver types. */
export type SqlValue = null | number | bigint | string | Uint8Array;

/** One result row, keyed by column name. */
export type Row = Record<string, unknown>;

/** A prepared read query. */
export interface PreparedQuery {
  all(...params: SqlValue[]): Row[];
  get(...params: SqlValue[]): Row | undefined;
}

/** A read handle over a SQLite file. */
export interface Database {
  prepare(sql: string): PreparedQuery;
  close(): void;
}

/**
 * Connection discipline matching the Python core (`src/memory/db/connection.py`):
 * every connection — read-only included — gets `busy_timeout=30000` so lock
 * contention waits instead of failing instantly, and `foreign_keys=ON` so FK
 * enforcement never depends on an unasserted driver default. The timeout is
 * configurable only so contention tests can use a short one.
 *
 * One is Mirror's own (CR255): `secure_delete=ON`, so what a write frees is
 * overwritten. Without it SQLite leaves the text of a deleted row readable in the
 * file until something else is written there, and an ordinary write leaves a copy of
 * a row it moved. Over 1,500 writes of a turn it changed no time that was measured.
 */
export interface OpenOptions {
  busyTimeoutMs?: number;
}

const DEFAULT_BUSY_TIMEOUT_MS = 30_000;

function applyConnectionPragmas(driver: DatabaseSync, options: OpenOptions): void {
  driver.exec(`PRAGMA busy_timeout=${options.busyTimeoutMs ?? DEFAULT_BUSY_TIMEOUT_MS}`);
  driver.exec("PRAGMA foreign_keys=ON");
  driver.exec("PRAGMA secure_delete=ON");
}

/**
 * Open a SQLite file read-only. The handle can prepare and run read queries;
 * any write rejects at the driver level, keeping the database-as-seam contract
 * safe against the authors' live `memory.db`.
 */
/**
 * Wrap a driver statement's read methods with row normalization. `node:sqlite`
 * returns null-prototype row objects; normalizing to plain objects keeps the
 * seam's row shape driver-independent and predictable for every consumer (and
 * for strict equality in tests). Shared by the read-only and writable handles.
 */
function readableStatement(statement: StatementSync): PreparedQuery {
  return {
    all: (...params: SqlValue[]): Row[] =>
      (statement.all(...params) as Row[]).map((row) => ({ ...row })),
    get: (...params: SqlValue[]): Row | undefined => {
      const row = statement.get(...params) as Row | undefined;
      return row === undefined ? undefined : { ...row };
    },
  };
}

export function openDatabaseReadOnly(path: string, options: OpenOptions = {}): Database {
  const driver = new DatabaseSync(path, { readOnly: true });
  applyConnectionPragmas(driver, options);
  return {
    prepare: (sql: string): PreparedQuery => readableStatement(driver.prepare(sql)),
    close: (): void => {
      driver.close();
    },
  };
}

/** `PRAGMA quick_check`'s first verdict: `ok`, or the first problem it reports. */
function quickCheckVerdict(driver: DatabaseSync): string {
  const rows = driver.prepare("PRAGMA quick_check").all() as Record<string, SqlValue>[];
  const first = rows[0];
  return first === undefined ? "no result" : String(Object.values(first)[0] ?? "");
}

/**
 * `PRAGMA quick_check` against a standalone database FILE (CV22.DS10.US2).
 *
 * For verifying a backup: `runtime backup --verify` extracts the archive's
 * `memory.db` to a throwaway copy and asks whether it actually opens, because
 * the oracle verifies entry NAMES and will call 4 KB of zeros a valid backup.
 *
 * It lives here because this module is the only one allowed to touch the
 * driver. The first implementation spawned the `sqlite3` CLI, which was a
 * second SQLite access path and an external binary no user is guaranteed to
 * have; CI found it on the macOS leg.
 *
 * The copy is opened READ-WRITE on purpose. Every archive Mirror writes holds
 * a WAL-mode database (header byte 18 == 2) and carries no `-shm`/`-wal`
 * sidecars, and a WAL database opened read-only cannot create the `-shm` file
 * it needs -- SQLITE_CANTOPEN. The target is a temp copy the caller deletes,
 * never the live database, so allowing SQLite to create sidecars beside it
 * costs nothing and is the only way the check can run at all.
 */
export function quickCheckDatabaseFile(path: string): { ok: boolean; verdict: string } {
  let driver: DatabaseSync;
  try {
    driver = new DatabaseSync(path);
  } catch (error) {
    return { ok: false, verdict: sqliteMessage(error) };
  }
  try {
    const verdict = quickCheckVerdict(driver);
    return { ok: verdict === "ok", verdict };
  } catch (error) {
    return { ok: false, verdict: sqliteMessage(error) };
  } finally {
    try {
      driver.close();
    } catch {
      // A database that failed to open has nothing to close.
    }
  }
}

/** The driver's own message, never a wrapper's, and never a path. */
function sqliteMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.split("\n")[0] ?? "database could not be opened";
}

/** A prepared query that can also execute a write. */
/** What a write reports back. `node:sqlite` returns bigint counts. */
export interface RunResult {
  readonly changes: number | bigint;
  readonly lastInsertRowid: number | bigint;
}

export interface WritablePreparedQuery extends PreparedQuery {
  /**
   * Returns the driver's result rather than `void` (CV22.DS7.US8 plateau 2).
   *
   * The delivery cursor's compare-and-swap is a conditional `UPDATE … WHERE
   * metadata = ?`, and whether it applied is only observable through
   * `changes` — Python reads `cursor.rowcount` for exactly this. Existing
   * callers that ignore the value are unaffected; widening a return type is
   * not a breaking change.
   */
  run(...params: SqlValue[]): RunResult;
}

/**
 * The narrowest write capability: prepare a statement and run it.
 *
 * Both `WritableDatabase` and the `llm_calls`-only `LedgerAppendDatabase`
 * satisfy this, so append-only writers (the ledger hooks) can depend on what
 * they actually use instead of demanding a handle that can also `exec` DDL.
 */
export interface StatementRunner {
  prepare(sql: string): WritablePreparedQuery;
}

/** A writable handle over a SQLite *copy*. */
export interface WritableDatabase extends Database, StatementRunner {
  prepare(sql: string): WritablePreparedQuery;
  exec(sql: string): void;
}

/** Wrap a raw driver as the writable seam handle (prepare/exec/close). */
function writableHandle(driver: DatabaseSync): WritableDatabase {
  return {
    prepare(sql: string): WritablePreparedQuery {
      const statement = driver.prepare(sql);
      return {
        ...readableStatement(statement),
        run: (...params: SqlValue[]): RunResult => statement.run(...params),
      };
    },
    exec: (sql: string): void => {
      driver.exec(sql);
    },
    close: (): void => {
      driver.close();
    },
  };
}

/**
 * Open (creating if absent) a database file for the bootstrap authority
 * (CV22.DS6.TS3). Unlike `openDatabaseCopyForWrite`/`openDatabaseForWrite`,
 * this is permitted against the real `memory.db` path — bootstrap's whole
 * purpose is to create/migrate the live file when TS, not Python, owns
 * custody. Safety here comes from the caller: `bootstrap.ts` always wraps
 * this open in the cross-process bootstrap lock, and every statement run
 * against the result (`runMigrations`, `createSchema`) is idempotent, so a
 * lock-protected re-open is always a safe no-op, never a destructive write.
 */
export function openDatabaseForBootstrap(
  path: string,
  options: OpenOptions = {},
): WritableDatabase {
  const driver = new DatabaseSync(path);
  applyConnectionPragmas(driver, options);
  return writableHandle(driver);
}

/**
 * Open a SQLite file for writing — permitted ONLY for a copy. `assertCopyTarget`
 * runs first and throws before the driver touches the file if the path is a live
 * `memory.db` or is not under a `tmp/` directory. This is how DS4 mutates state
 * during parity proofs without ever risking the authors' real database.
 */
export function openDatabaseCopyForWrite(
  path: string,
  options: OpenOptions = {},
): WritableDatabase {
  assertCopyTarget(path);
  const driver = new DatabaseSync(path);
  applyConnectionPragmas(driver, options);
  return writableHandle(driver);
}

/**
 * Run `fn` inside an explicit `BEGIN IMMEDIATE` transaction, committing on
 * success and rolling back on any throw. Multi-statement writes must use this
 * so a failure between statements can never leave partial state — the Python
 * core commits such sequences as one transaction (e.g. `log_access`).
 */
export function withTransaction<T>(db: WritableDatabase, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    // A trigger that says RAISE(ROLLBACK) has already ended the transaction, and the
    // error of a second rollback would take the place of the one that says why (CR257).
    try {
      db.exec("ROLLBACK");
    } catch {}
    throw error;
  }
}

/**
 * Open a real database for writing — the sanctioned live-write seam (US4). Unlike
 * the copy path, this is allowed to touch a live `memory.db`, so it fails closed
 * without a hash-verified backup: `requireBackup` throws before the driver opens
 * the file if no valid backup was recorded. Used only by the front door's
 * allowlisted deterministic write commands.
 */
export function openDatabaseForWrite(
  path: string,
  backup: BackupRecord,
  options: OpenOptions = {},
): WritableDatabase {
  requireBackup(backup);
  const driver = new DatabaseSync(path);
  applyConnectionPragmas(driver, options);
  return writableHandle(driver);
}

/**
 * A handle that can append to the `llm_calls` ledger and read — nothing else.
 *
 * Deliberately NOT a `WritableDatabase`: it exposes no `exec`, so there is no
 * DDL or multi-statement path, and its `prepare` refuses any statement but the
 * ledger append. Structural typing would otherwise let it satisfy
 * `WritableDatabase` and travel anywhere a write is accepted.
 */
export interface LedgerAppendDatabase extends Database, StatementRunner {
  prepare(sql: string): WritablePreparedQuery;
}

/**
 * The one statement this handle writes: the append `logLlmCall` forms
 * (`observability/llmCalls.ts`), matched whole after `normalizeStatement`, so
 * its line breaks do not matter and nothing can follow it. A read is one
 * SELECT, so the writer can verify its own row.
 *
 * Until CR233 both rules read a statement's beginning. `WITH` counted as a
 * read, so `WITH x AS (SELECT 1) DELETE FROM conversations` was prepared and
 * ran. And whatever followed `INSERT INTO llm_calls (` passed with it: an `ON
 * CONFLICT(id) DO UPDATE` that rewrites a row of the ledger, or a SELECT that
 * copies another table's text into it. No caller formed either.
 *
 * `logLlmCall` swallows every failure, a refusal among them. If its text
 * changes and this does not, the server's ledger stops without a sound, and the
 * wallet guard that counts its rows counts none. So
 * `ts/test/db/ledgerOpen.test.ts` writes a row through `logLlmCall` itself.
 */
const LEDGER_APPEND = normalizeStatement(
  `INSERT INTO llm_calls (
     id, role, model, prompt, response,
     prompt_tokens, completion_tokens, latency_ms, cost_usd,
     conversation_id, session_id, called_at
   ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);
const LEDGER_READ = /^select\b/;

function assertLedgerStatement(sql: string): void {
  const normalized = normalizeStatement(sql);
  const permitted =
    !normalized.includes(";") && (normalized === LEDGER_APPEND || LEDGER_READ.test(normalized));
  if (!permitted) {
    throw new Error(
      `this connection may prepare only the llm_calls append or a read; refused: ${sql.trim().slice(0, 60)}`,
    );
  }
}

/**
 * Open a live database for the `llm_calls` append and nothing else
 * (CV22.DS9.TS2 D1) — the MCP server's single sanctioned write.
 *
 * **Why this is not `openDatabaseForWrite`.** The DS4 backup gate is a
 * last-write undo built for a snapshot→write→exit CLI: `openLiveWriteDatabase`
 * promotes a fresh snapshot to a fixed name, and the record is verified once, at
 * open. The MCP server
 * lives for an entire client session, so a snapshot taken at launch is not the
 * state before a row written forty minutes later, and re-snapshotting per write
 * would put a 399 ms / ~50 MB `VACUUM INTO` on the agent's response path while
 * overwriting the front door's undo with an observability row. The gate is the
 * wrong shape here, not merely the wrong price.
 *
 * **What replaces it.** Narrowing, enforced at the statement level rather than
 * documented: an append-only INSERT into an observability table, through a
 * handle that can form no other statement and exposes no `exec`. It cannot
 * UPDATE, DELETE, DROP, open a transaction, or touch `memories`, `identity`,
 * `conversations`, or any other table — so the failure modes the gate protects
 * against are unreachable rather than undone. That sentence was not true of a
 * statement behind a `WITH`, or of an upsert, until CR233 (`LEDGER_APPEND`).
 * `logLlmCall` is already fail-soft, matching Python, whose MCP server writes
 * this same row through an ungated connection.
 *
 * The sole sanctioned caller is `ts/src/mcp/main.ts`, which keeps its tools on a
 * driver-level read-only handle and hands them only a sink function.
 */
export function openDatabaseForLedgerAppend(
  path: string,
  options: OpenOptions = {},
): LedgerAppendDatabase {
  const driver = new DatabaseSync(path);
  applyConnectionPragmas(driver, options);
  return {
    prepare(sql: string): WritablePreparedQuery {
      assertLedgerStatement(sql);
      const statement = driver.prepare(sql);
      return {
        ...readableStatement(statement),
        run: (...params: SqlValue[]): RunResult => statement.run(...params),
      };
    },
    close: (): void => {
      driver.close();
    },
  };
}

/**
 * The statements a host's Conversation calls may form (CV24.DS2). Matched on
 * the normalized text: whitespace collapsed, lower-cased, one trailing `;`
 * dropped. Anything with a second statement fails before these are tried.
 */
const CONVERSATION_READ = /^select\b/;
/**
 * Matched to its end (CR233). Until then the rule read an INSERT's beginning,
 * and whatever followed `VALUES (` passed with it: an `ON CONFLICT(id) DO
 * UPDATE SET content = …` behind an accepted beginning rewrote a message's
 * words through a handle built to make that unreachable.
 */
const CONVERSATION_INSERT =
  /^insert into (conversations|messages|runtime_sessions) ?\([^)]*\) values ?\([^)]*\)$/;
const CONVERSATION_COLUMN = "(title|journey|interface|metadata) = \\?";
const CONVERSATION_UPDATE = new RegExp(
  `^update conversations set ${CONVERSATION_COLUMN}(, ?${CONVERSATION_COLUMN})* where id = \\?$`,
);
const TRANSACTION_CONTROL = /^(begin immediate|commit|rollback)$/;

function normalizeStatement(sql: string): string {
  return sql.trim().replace(/\s+/g, " ").toLowerCase().replace(/ ?;$/, "");
}

/**
 * The two upserts of a session's row, and the only `ON CONFLICT … DO UPDATE` a
 * narrowed writer forms. An upsert is an update: it is named whole, here, and
 * never matched by its beginning.
 *
 * The first binds a session to its conversation (`getOrCreateSessionConversation`,
 * `conversation/logger.ts`); the second writes the row a caller read and rebuilt
 * (`upsertRuntimeSession`, `mirror/runtimeSession.ts`). The text is theirs. If
 * either changes there and not here, the narrowed writers refuse it, and the
 * suites that run through them fail before a turn can.
 */
const SESSION_UPSERTS: ReadonlySet<string> = new Set(
  [
    `INSERT INTO runtime_sessions
       (session_id, conversation_id, interface, mirror_active, persona, journey,
        active, started_at, updated_at, closed_at, metadata)
     VALUES (?, ?, ?, 0, ?, ?, 1, ?, ?, NULL, NULL)
     ON CONFLICT(session_id) DO UPDATE SET
       conversation_id = excluded.conversation_id,
       interface = excluded.interface,
       persona = COALESCE(excluded.persona, runtime_sessions.persona),
       journey = COALESCE(excluded.journey, runtime_sessions.journey),
       active = 1,
       closed_at = NULL,
       updated_at = excluded.updated_at`,
    `INSERT INTO runtime_sessions
       (session_id, conversation_id, interface, mirror_active, persona, journey,
        active, started_at, updated_at, closed_at, metadata)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(session_id) DO UPDATE SET
       conversation_id = excluded.conversation_id,
       interface = excluded.interface,
       mirror_active = excluded.mirror_active,
       persona = excluded.persona,
       journey = excluded.journey,
       active = excluded.active,
       updated_at = excluded.updated_at,
       closed_at = excluded.closed_at,
       metadata = excluded.metadata`,
  ].map(normalizeStatement),
);

function assertConversationStatement(sql: string): void {
  const normalized = normalizeStatement(sql);
  const permitted =
    !normalized.includes(";") &&
    (CONVERSATION_READ.test(normalized) ||
      CONVERSATION_INSERT.test(normalized) ||
      SESSION_UPSERTS.has(normalized) ||
      CONVERSATION_UPDATE.test(normalized));
  if (!permitted) {
    throw new Error(
      `this connection may write only Conversations; refused: ${sql.trim().slice(0, 60)}`,
    );
  }
}

/**
 * Open a live database for a host's Conversation writes and nothing else
 * (CV24.DS2) — the second narrowed writer, after the MCP server's ledger.
 *
 * See the decision "A host's Conversation writes are narrowed, not
 * snapshotted". A host that embeds the core writes on every turn, and the
 * per-write `VACUUM INTO` of `openLiveWriteDatabase` measured about 0.9 s on a
 * 108 MB home. So instead of an undo, destructive writes are made unreachable:
 * `prepare` accepts a single SELECT, an INSERT … VALUES into `conversations`,
 * `messages` or `runtime_sessions`, and an UPDATE of `conversations`' title,
 * journey, interface or metadata by id; `exec` accepts only transaction
 * control. It is shaped as a `WritableDatabase` because the ported
 * Conversation functions take one and run their own transactions; the
 * narrowing lives in the handle, so it holds wherever the handle goes.
 *
 * The sole sanctioned caller is `conversation/hostCalls.ts`, which opens it
 * only after the migration report says the database is `current`.
 */
export function openDatabaseForConversationWrites(
  path: string,
  options: OpenOptions = {},
): WritableDatabase {
  const driver = new DatabaseSync(path);
  applyConnectionPragmas(driver, options);
  return {
    prepare(sql: string): WritablePreparedQuery {
      assertConversationStatement(sql);
      const statement = driver.prepare(sql);
      return {
        ...readableStatement(statement),
        run: (...params: SqlValue[]): RunResult => statement.run(...params),
      };
    },
    exec(sql: string): void {
      if (!TRANSACTION_CONTROL.test(normalizeStatement(sql))) {
        throw new Error(
          `this connection may run only transaction control; refused: ${sql.trim().slice(0, 60)}`,
        );
      }
      driver.exec(sql);
    },
    close: (): void => {
      driver.close();
    },
  };
}

/** A narrowed writer was asked for a statement outside its set. */
export class StatementRefusedError extends Error {
  /**
   * `statement` is the head of the SQL text, which is code: values travel as
   * bound parameters and never appear in it. So the message is safe for a log.
   */
  constructor(who: string, statement: string) {
    super(`${who}; refused: ${statement.trim().replace(/\s+/g, " ").slice(0, 80)}`);
    this.name = "StatementRefusedError";
  }
}

/**
 * The statements a turn writes (CR233): a logged prompt, a logged reply, and
 * the doorman's delivery. Each is matched whole, after `normalizeStatement`.
 *
 * The set was recorded, not reasoned: every statement the turn's functions
 * prepared across the whole suite, 3,884 of them, came to these, to the two
 * session upserts, and to reads. One is here unrecorded: the last, the shape
 * `updateRuntimeSessionColumns` forms when it is given both columns, which no
 * caller does yet. There is no DELETE among them, and no write to `identity`,
 * `memories`, `tasks`, or `attachments`. The source of each is named beside
 * it; the text is that source's, and a change there that is not made here is
 * refused. The other way about, a statement left here that its source no
 * longer forms fails `ts/test/db/turnWriteSources.test.ts`.
 */
const TURN_WRITES: ReadonlySet<string> = new Set(
  [
    // `getOrCreateSessionConversation`, `conversation/logger.ts`.
    `INSERT INTO conversations
       (id, title, started_at, ended_at, interface, persona, journey, summary, tags, metadata)
     VALUES (?, ?, ?, NULL, ?, ?, ?, NULL, NULL, NULL)`,
    // `addMessage`, `conversation/logger.ts`.
    `INSERT INTO messages (id, conversation_id, role, content, created_at, token_count, metadata)
     VALUES (?, ?, ?, ?, ?, NULL, ?)`,
    // `logLlmCall`, `observability/llmCalls.ts`: the doorman's embedding and routing.
    LEDGER_APPEND,
    // `setProvisionalTitle`, `conversation/logger.ts`: a new conversation's title.
    "UPDATE conversations SET title = ?, metadata = ? WHERE id = ?",
    // `claimQueuedPrompt`, `conversation/logger.ts`: the turn a queued prompt ran as.
    "UPDATE messages SET metadata = ? WHERE rowid = ?",
    // `updateRuntimeSessionColumns`, `mirror/runtimeSession.ts`: the doorman's columns.
    "UPDATE runtime_sessions SET persona = ?, updated_at = ? WHERE session_id = ?",
    "UPDATE runtime_sessions SET metadata = ?, updated_at = ? WHERE session_id = ?",
    "UPDATE runtime_sessions SET persona = ?, metadata = ?, updated_at = ? WHERE session_id = ?",
  ].map(normalizeStatement),
);

/**
 * The turn writer's set, each statement as it is matched: a copy, for the test
 * that holds every one to the code that forms it
 * (`ts/test/db/turnWriteSources.test.ts`). The suites that run a turn's
 * functions hold the other direction: a statement outside the set is refused.
 */
export function turnWriterStatements(): string[] {
  return [...TURN_WRITES, ...SESSION_UPSERTS];
}

const TURN_READ = /^select\b/;
const TURN_WRITER = "this connection may form only a turn's statements";

function assertTurnStatement(sql: string): void {
  const normalized = normalizeStatement(sql);
  const permitted =
    !normalized.includes(";") &&
    (TURN_READ.test(normalized) || TURN_WRITES.has(normalized) || SESSION_UPSERTS.has(normalized));
  if (!permitted) throw new StatementRefusedError(TURN_WRITER, sql);
}

/** The views `narrowToTurnWrites` has made, so one is never wrapped in another. */
const TURN_VIEWS = new WeakSet<WritableDatabase>();

/**
 * A view of `db` that can form a turn's statements and no other (CR233).
 *
 * What it cannot do is the reason a turn takes no copy of the database first:
 * it cannot delete a row, and it cannot write identity, a memory, a task, an
 * attachment, or a message's words. `prepare` accepts one SELECT or a statement
 * of `TURN_WRITES` or `SESSION_UPSERTS`; `exec` accepts transaction control.
 * Everything else is refused before the driver sees it.
 *
 * What it does not claim. It governs statements, not rows: `runtime_sessions`
 * holds sessions and also named state (the default journey, the operating mode,
 * a journey's Builder cursor, an Explorer story's session), the row's id is a
 * bound parameter, and the view cannot tell one from another. It governs what
 * is prepared, not what a trigger does. And it guards against a mistake in
 * Mirror's own code, not against code that opens a connection of its own.
 *
 * A turn's functions narrow whatever handle they are given, so they hold to the
 * set in every suite that calls them, and not only behind the front door.
 */
export function narrowToTurnWrites(db: WritableDatabase): WritableDatabase {
  if (TURN_VIEWS.has(db)) return db;
  const view: WritableDatabase = {
    prepare(sql: string): WritablePreparedQuery {
      assertTurnStatement(sql);
      return db.prepare(sql);
    },
    exec(sql: string): void {
      if (!TRANSACTION_CONTROL.test(normalizeStatement(sql))) {
        throw new StatementRefusedError("this connection may run only transaction control", sql);
      }
      db.exec(sql);
    },
    close: (): void => {
      db.close();
    },
  };
  TURN_VIEWS.add(view);
  return view;
}

/**
 * Open a live database for a turn's writes and nothing else (CR233): the third
 * narrowed writer, after the MCP server's ledger and a host's Conversations.
 *
 * It takes no pre-write snapshot. The snapshot is an undo of the last write,
 * built for one deterministic command a person ran and could check. A turn
 * writes on every prompt and every reply, so each copy was replaced seconds
 * later by the next, and nothing restored from one. See `narrowToTurnWrites`
 * for what makes the copy unnecessary, and the decision "A turn's writes are
 * narrowed, not snapshotted, and a home is archived before a write".
 *
 * The front door reaches it through `openLiveTurnDatabase`
 * (`frontDoor/liveBackup.ts`), which first runs the step its process named.
 */
export function openDatabaseForTurnWrites(
  path: string,
  options: OpenOptions = {},
): WritableDatabase {
  const driver = new DatabaseSync(path);
  applyConnectionPragmas(driver, options);
  return narrowToTurnWrites(writableHandle(driver));
}

/**
 * Snapshot a live database into `targetPath` using `VACUUM INTO` from a
 * read-only connection. Unlike a raw file copy, this captures committed
 * transactions still living in the `-wal` sidecar and cannot produce a torn
 * copy mid-checkpoint — it is the only sanctioned way to back up a live
 * `memory.db` (the parity harness uses the equivalent Python `backup()` API
 * for the same reason). The target must not exist; callers remove any
 * previous snapshot first.
 */
export function snapshotDatabaseTo(
  sourcePath: string,
  targetPath: string,
  options: OpenOptions = {},
): void {
  const driver = new DatabaseSync(sourcePath, { readOnly: true });
  // Every other seam connection waits on lock contention rather than failing
  // instantly; the snapshot read must too. Without this, a `VACUUM INTO` that
  // races a concurrent writer (e.g. migrate-on-open backing up under multi-process
  // contention) raises SQLITE_BUSY ("database is locked") immediately instead of
  // waiting for the writer to finish.
  applyConnectionPragmas(driver, options);
  try {
    driver.prepare("VACUUM INTO ?").run(targetPath);
  } finally {
    driver.close();
  }
}

/**
 * Make a `VACUUM INTO` snapshot restorable as the database it was taken from
 * (CR061), then check it. A snapshot comes out in rollback-journal mode, and
 * Mirror sets WAL only when bootstrap creates a missing file, so a restored
 * snapshot would otherwise run in a mode the original never ran in. Switching
 * it to WAL and closing leaves one self-contained file whose header records
 * WAL, with no sidecars. The snapshot is a private copy nothing else holds
 * open, which is why this connection may write to it.
 *
 * Returns `PRAGMA quick_check`'s verdict; the caller publishes the snapshot
 * only when it is `ok` -- a backup that has never been opened is a belief.
 */
export function prepareArchiveSnapshot(path: string): { ok: boolean; verdict: string } {
  const driver = new DatabaseSync(path);
  try {
    const mode = driver.prepare("PRAGMA journal_mode=WAL").get() as { journal_mode?: string };
    if (mode.journal_mode !== "wal") {
      return { ok: false, verdict: `journal_mode is ${mode.journal_mode ?? "unknown"}, not wal` };
    }
    const verdict = quickCheckVerdict(driver);
    return { ok: verdict === "ok", verdict };
  } catch (error) {
    return { ok: false, verdict: sqliteMessage(error) };
  } finally {
    driver.close();
  }
}
