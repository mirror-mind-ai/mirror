#!/usr/bin/env bash
# CV9.DS11.US2's Navigator route: rename a journey from the CLI, on a scratch home and
# on a copy of a real one. See test-guide.md.
#
#   bash route.sh probe      version, binary, date, the clone's commit, and what the scratch holds
#   bash route.sh setup      a scratch HOME, a seeded scratch Mirror home, the probe extension, a journey with two open sessions, the real homes' baseline
#   bash route.sh stale      what each writer does with a slug that names no journey; it records and judges nothing
#   bash route.sh one        route 1, the scratch home: the rename, its dry run, what follows, CR202, the refusals, the seed file, and back
#   bash route.sh copy       copy a real home's database into the scratch (the source is opened read-only)
#   bash route.sh two        route 2, the copy: journeys picked by shape, renamed there and back
#   bash route.sh untouched  the real homes and the real configuration against setup's baseline
#   bash route.sh clean      remove the scratch directory, the copy with it
#
# Variables:
#   DS11_SCRATCH       the scratch directory     (default /tmp/ds11-us2-route)
#   DS11_SOURCE_HOME   the home `copy` copies    (default ~/.mirror-minds/vinicius)
#   DS11_RENAME        renames `two` adds, as old:new pairs, e.g. "kobana-billing:billing" (default: none)
#
# Isolation, as CV9.DS11.US1's route, which measured it on 2026-12-01:
#   - Every Mirror command runs the clone's code (`bin/mirror.js`) with HOME and
#     XDG_CONFIG_HOME in the scratch and MIRROR_USER naming a scratch home. The
#     variables that could select another database are set to EMPTY, not unset:
#     the clone's `.env` sets MIRROR_USER, and configuration never overrides a
#     variable that is already set (ts/src/runtime/config.ts). OPENROUTER_API_KEY
#     is empty too, so Mirror makes no paid call.
#   - MIRROR_SESSION_ID is empty, except for a command that names a session.
#   - Each step reads `runtime status` first, and stops unless it names the scratch home.
#   - Everything route 1 makes is named `ds11-…`, so `untouched` can look for those
#     names in the real homes. It also compares each real home's journey tree with
#     setup's baseline: a tree changes only when a journey is created, moved, renamed,
#     or deleted, never when a runtime logs a session.
#   - The real homes are read with Node, read-only. The copy is the product's own
#     `VACUUM INTO`, from a read-only connection.
# macOS has bash 3.2 and no `timeout`: nothing here waits on a model or a network.

set -uo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
CHECKOUT="$(cd "$HERE/../../../../../.." && pwd)"
S="${DS11_SCRATCH:-/tmp/ds11-us2-route}"
H="$S/home"
REAL_HOME="$HOME"
SOURCE_HOME="${DS11_SOURCE_HOME:-$REAL_HOME/.mirror-minds/vinicius}"
NAVIGATOR_RENAMES="${DS11_RENAME:-}"

ONE=ds11          # route 1's scratch home: $H/.mirror-minds/ds11
TWO=ds11-copy     # route 2's scratch home: the copy
DB1="$H/.mirror-minds/$ONE/memory.db"
DB2="$H/.mirror-minds/$TWO/memory.db"
REAL=ds11-real    # a journey that stands for one just renamed
GONE=ds11-gone    # a slug no journey has: the old slug, after a rename
TAB="$(printf '\t')"
FAILED=0
OUT=""
RC=0
SESSION=""        # the session a command names; empty for the others
SEEN=""
LOCK_MS=""

say()  { printf '\n== %s\n' "$*"; }
ok()   { printf '  ok    %s\n' "$*"; }
bad()  { printf '  FAIL  %s\n' "$*"; FAILED=$((FAILED + 1)); }
note() { printf '  note  %s\n' "$*"; }
seen() { printf '  seen  %s\n' "$*"; SEEN="${SEEN}  ${*}"$'\n'; }
shown() { printf '%s\n' "$OUT" | sed 's/^/        | /'; }
# The first lines of what a command printed, for the reader.
glimpse() { printf '%s\n' "$OUT" | grep -v '^[[:space:]]*$' | head -"${1:-4}" | cut -c1-150 | sed 's/^/        | /'; }

# The clone's Mirror, against one scratch home and nothing else.
mirror_as() {
  local user="$1"; shift
  env HOME="$H" XDG_CONFIG_HOME="$H/.config" MIRROR_USER="$user" \
      MIRROR_HOME= DB_PATH= MEMORY_DIR= MEMORY_PROD_DIR= MEMORY_ENV= OPENROUTER_API_KEY= \
      MIRROR_SESSION_ID="$SESSION" CLAUDE_CODE_SESSION_ID= CODEX_SESSION_ID= MIRROR_BIN= MIRROR_NODE= \
      node "$CHECKOUT/bin/mirror.js" "$@"
}

# The route's own reads and calls (written by setup), on the clone's code.
db() { DS11_CHECKOUT="$CHECKOUT" node --no-warnings "$S/db.mjs" "$@"; }

# run <user> <args...>: run a Mirror command, show it, keep its output in $OUT and its exit in $RC.
run() {
  local user="$1"; shift
  if [ -n "$SESSION" ]; then printf '  $ MIRROR_SESSION_ID=%s mirror' "$SESSION"; else printf '  $ mirror'; fi
  printf ' %q' "$@"; printf '\n'
  OUT="$(mirror_as "$user" "$@" 2>&1)"
  RC=$?
}
# run_printed <user> <command the front door printed, without its leading `mirror `>
run_printed() {
  local user="$1" printed="$2"
  printf '  $ mirror %s\n' "$printed"
  OUT="$(eval "mirror_as $user $printed" 2>&1)"
  RC=$?
}
exits() { if [ "$RC" = "$1" ]; then ok "exit $1"; else bad "exit $RC, expected $1"; shown; fi; }
has()   { if printf '%s\n' "$OUT" | grep -qF -- "$2"; then ok "$1"; else bad "$1 (expected: $2)"; shown; fi; }
hasnt() { if printf '%s\n' "$OUT" | grep -qF -- "$2"; then bad "$1 (found: $2)"; shown; else ok "$1"; fi; }
same()  { if [ "$2" = "$3" ]; then ok "$1"; else bad "$1"; printf '        | expected: %s\n        | found:    %s\n' "$2" "$3"; fi; }
# Two files, equal line for line; the difference is shown when they are not.
same_file() { if diff "$2" "$3" >"$S/diff.out"; then ok "$1"; else bad "$1"; sed 's/^/        | /' "$S/diff.out"; fi; }
# The confirming command a deletion's preview printed, without its leading `mirror `.
printed_command() { printf '%s\n' "$OUT" | sed -n 's/^  mirror \(journey delete .*\)$/\1/p'; }
# `1 task`, `2 tasks`: a count as the rename's output words it.
counted() { if [ "$1" = 1 ]; then printf '1 %s' "$2"; else printf '%s %s' "$1" "$3"; fi; }
# The Builder resume card, without its box and padding, then the folder line.
card() {
  printf '%s\n' "$OUT" | sed -n '/<<<ARIAD:BUILDER_RESUME>>>/,/<<<END:BUILDER_RESUME>>>/p' \
    | sed -e 's/│//g' -e 's/╭//g' -e 's/╮//g' -e 's/╰//g' -e 's/╯//g' -e 's/─//g' \
          -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//' | grep -v '^$'
  printf '%s\n' "$OUT" | grep '^project_path='
}
# What a dry run says would follow. Child journeys are compared by number: a child
# renamed in the same rehearsal reads under its other slug while it is renamed.
follows() { printf '%s\n' "$OUT" | sed -n '/^Would follow:$/,/^$/p' | sed -E 's/^(  [0-9]+ child journeys?):.*/\1/'; }
# rename_map <tree|counts> <file> <old:new...>: the file read with each old slug as its
# new one, sorted. A tree line names two journeys; a count line names one, then a kind.
rename_map() {
  local shape="$1" file="$2"; shift 2
  awk -F "$TAB" -v OFS="$TAB" -v pairs="$*" -v both="$([ "$shape" = tree ] && echo 1 || echo 0)" '
    BEGIN { n = split(pairs, list, " "); for (i = 1; i <= n; i++) { split(list[i], p, ":"); to[p[1]] = p[2] } }
    { if ($1 in to) $1 = to[$1]; if (both == 1 && ($2 in to)) $2 = to[$2]; print }' "$file" | LC_ALL=C sort
}

# Stop unless `runtime status` names the scratch home: nothing below may reach another.
guard() {
  local user="$1" expected="$H/.mirror-minds/$1"
  local status; status="$(mirror_as "$user" runtime status 2>&1)"
  if printf '%s\n' "$status" | grep -qxF "Mirror home: $expected"; then
    ok "the home is $expected"
  else
    bad "the home is not $expected: stopping before anything is written"
    printf '%s\n' "$status" | grep -E '^(Mirror home|Database):' | sed 's/^/        | /'
    exit 1
  fi
}

finish() {
  if [ "$FAILED" = 0 ]; then printf '\n== %s: every check passed\n' "$1"; return 0; fi
  printf '\n== %s: %s check(s) FAILED\n' "$1" "$FAILED"; return 1
}

# The places that name the slug now and did not before, from two `db named` readings.
added_places() {
  printf '%s\n' "$1" >"$S/named.before"
  printf '%s\n' "$2" >"$S/named.after"
  diff "$S/named.before" "$S/named.after" | sed -n 's/^> //p' | tr '\t' ' ' | paste -sd ';' - | sed 's/;/; /g'
}

# measure <label> <mirror args...>: run one Mirror command, then record whether it refused
# and what it left naming the slug.
measure() {
  local label="$1"; shift
  local before after places
  before="$(db named "$DB1" "$GONE")"
  run "$ONE" "$@"
  glimpse 4
  after="$(db named "$DB1" "$GONE")"
  places="$(added_places "$before" "$after")"
  if [ "$RC" = 0 ]; then seen "$label: accepted (exit 0); now naming $GONE: ${places:-nothing new}"
  else seen "$label: refused (exit $RC); now naming $GONE: ${places:-nothing new}"; fi
}

# refused <label> <the line> <mirror args...>: route 1's refusals. One line, exit 1, and
# nothing written: every row, and every file in backups/, as they were.
refused() {
  local label="$1" line="$2" before; shift 2
  before="$(db state "$H/.mirror-minds/$ONE")"
  run "$ONE" "$@"
  exits 1
  same "$label: one line that says what to do" "$line" "$OUT"
  same "$label: no row changed, and backups/ holds the same files" "$before" "$(db state "$H/.mirror-minds/$ONE")"
}

# locked <user> <database> <mirror args...>: run as `run` does, while another connection,
# with no busy timeout, asks for the write lock every 2 ms. LOCK_MS is the longest it
# found the database locked: how long the command kept every other writer waiting.
locked() {
  local user="$1" database="$2" watch="$S/lockwatch" waited=0 pid; shift 2
  rm -rf "$watch"; mkdir -p "$watch"
  db lockwatch "$database" "$watch" &
  pid=$!
  while [ ! -e "$watch/ready" ] && [ "$waited" -lt 100 ]; do sleep 0.05; waited=$((waited + 1)); done
  run "$user" "$@"
  : >"$watch/stop"
  wait "$pid" 2>/dev/null
  LOCK_MS="$(cat "$watch/ms" 2>/dev/null || printf '?')"
}

write_helper() {
  cat >"$S/db.mjs" <<'EOF'
// The route's reads and calls. Reads open the database read-only.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const [command, ...args] = process.argv.slice(2);
const sha = (text) => createHash("sha256").update(text).digest("hex");
const read = (path) => new DatabaseSync(path, { readOnly: true });
const all = (db, sql, ...params) => db.prepare(sql).all(...params);
const plain = (_key, value) => (typeof value === "bigint" ? Number(value) : value instanceof Uint8Array ? sha(value) : value);

/** The tables a command could write: all but SQLite's own and the search index, derived from memories. */
function tables(db) {
  return all(db, "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'memories_fts%' ORDER BY name").map((row) => String(row.name));
}

/** A table's rows in a stable order. */
function rowsOf(db, table) {
  try {
    return all(db, `SELECT * FROM "${table}" ORDER BY rowid`);
  } catch {
    return all(db, `SELECT * FROM "${table}"`).sort((a, b) => (JSON.stringify(a, plain) < JSON.stringify(b, plain) ? -1 : 1));
  }
}

/** Every `ext_*` table with a column named `journey_id` or `journey`: the extension rule's tables. */
function extensionTables(db) {
  return all(db, "SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'ext\\_%' ESCAPE '\\' ORDER BY name")
    .map((row) => String(row.name))
    .flatMap((table) => {
      const columns = all(db, `PRAGMA table_info("${table}")`).map((row) => String(row.name));
      const column = ["journey_id", "journey"].find((name) => columns.includes(name));
      return column ? [{ table, column }] : [];
    });
}

/** The count query of the test guide: every record kind, and every extension table, by journey. */
function counts(db) {
  const kinds = [
    { table: "conversations", column: "journey" },
    { table: "memories", column: "journey" },
    { table: "tasks", column: "journey" },
    { table: "attachments", column: "journey_id" },
    ...extensionTables(db),
  ];
  const sql = kinds
    .map(({ table, column }) => `SELECT "${column}" AS journey, '${table}' AS kind FROM "${table}"`)
    .join(" UNION ALL ");
  return all(db, `SELECT journey, kind, COUNT(*) AS n FROM (${sql}) GROUP BY journey, kind ORDER BY journey, kind`)
    .map((row) => `${row.journey ?? "(none)"}\t${row.kind}\t${row.n}`);
}

/** Each journey with its parent, as the tree a host reads places it. */
async function tree(dbPath) {
  const { readJourneyTree } = await import(join(process.env.DS11_CHECKOUT, "ts/src/conversation/hostReads.ts"));
  const lines = [];
  const walk = (nodes, parent) => {
    for (const node of nodes ?? []) {
      lines.push(`${node.id}\t${parent ?? "(root)"}`);
      walk(node.children, node.id);
    }
  };
  walk(readJourneyTree(dbPath).roots, null);
  return lines.sort();
}

/** The parents straight from the rows, for a home this core may not call current. */
function rawTree(db) {
  return all(
    db,
    "SELECT key, CASE WHEN json_valid(metadata) THEN json_extract(metadata, '$.parent_journey') END AS parent FROM identity WHERE layer = 'journey' ORDER BY key",
  ).map((row) => `${row.key}\t${row.parent ?? "(root)"}`);
}

if (command === "named") {
  // Every place that holds the slug, by a search of every value stored as text. The
  // slug is one no prose holds, so a hit is a reference. Sessions are listed by row.
  const [dbPath, slug] = args;
  const db = read(dbPath);
  const lines = [];
  for (const table of tables(db)) {
    const columns = all(db, `PRAGMA table_info("${table}")`).map((row) => String(row.name));
    if (table === "runtime_sessions") {
      for (const row of all(db, "SELECT * FROM runtime_sessions ORDER BY session_id")) {
        const hit = columns.filter((column) => typeof row[column] === "string" && row[column].includes(slug));
        if (hit.length > 0) lines.push(`runtime_sessions[${row.session_id}]\t${hit.join(",")}`);
      }
      continue;
    }
    for (const column of columns) {
      const n = Number(db.prepare(`SELECT COUNT(*) AS n FROM "${table}" WHERE typeof("${column}") = 'text' AND instr("${column}", ?) > 0`).get(slug).n);
      if (n > 0) lines.push(`${table}.${column}\t${n}`);
    }
  }
  db.close();
  if (lines.length > 0) console.log(lines.join("\n"));
} else if (command === "conv") {
  // The conversation a session is bound to, and the journey it is filed under.
  const [dbPath, sessionId] = args;
  const db = read(dbPath);
  const session = db.prepare("SELECT conversation_id FROM runtime_sessions WHERE session_id = ?").get(sessionId);
  const conversation = session?.conversation_id
    ? db.prepare("SELECT id, journey FROM conversations WHERE id = ?").get(session.conversation_id)
    : undefined;
  console.log(conversation ? `conversation=${conversation.id} journey=${conversation.journey ?? "(none)"}` : "conversation=(none)");
  db.close();
} else if (command === "messages") {
  // How many messages the conversation a session is bound to holds.
  const [dbPath, sessionId] = args;
  const db = read(dbPath);
  const row = db.prepare("SELECT COUNT(*) AS n FROM messages WHERE conversation_id = (SELECT conversation_id FROM runtime_sessions WHERE session_id = ?)").get(sessionId);
  console.log(Number(row.n));
  db.close();
} else if (command === "rebind") {
  // The host call, as Mirror Desktop makes it: through `mirror-mind/desktop`.
  const [dbPath, conversationId, journeyId] = args;
  const desktop = await import(join(process.env.DS11_CHECKOUT, "lib/desktop.js"));
  try {
    const answer = await desktop.rebindConversationJourney(dbPath, { conversationId, journeyId });
    console.log(`answered: rebound=${answer.rebound} from ${answer.previousJourneyId} to ${answer.journeyId}`);
  } catch (error) {
    console.log(`refused: ${error?.reason ?? error?.message ?? String(error)}`);
  }
} else if (command === "counts") {
  const db = read(args[0]);
  console.log(counts(db).join("\n"));
  db.close();
} else if (command === "tree") {
  console.log((await tree(args[0])).join("\n"));
} else if (command === "records") {
  // The four core kinds for one journey, to set beside a dry run.
  const db = read(args[0]);
  const n = (sql) => Number(db.prepare(sql).get(args[1]).n);
  console.log(
    [
      `conversations=${n("SELECT COUNT(*) AS n FROM conversations WHERE journey = ?")}`,
      `memories=${n("SELECT COUNT(*) AS n FROM memories WHERE journey = ?")}`,
      `tasks=${n("SELECT COUNT(*) AS n FROM tasks WHERE journey = ?")}`,
      `attachments=${n("SELECT COUNT(*) AS n FROM attachments WHERE journey_id = ?")}`,
    ].join(" "),
  );
  db.close();
} else if (command === "state") {
  // One line for everything a command could write in a home: every row, every backup file.
  const home = args[0];
  const db = read(join(home, "memory.db"));
  const rows = JSON.stringify(tables(db).map((table) => [table, rowsOf(db, table)]), plain);
  db.close();
  const dir = join(home, "backups");
  const backups = existsSync(dir) ? readdirSync(dir).sort().map((name) => `${name}:${sha(readFileSync(join(dir, name)))}`) : [];
  console.log(`rows=${sha(rows).slice(0, 16)} backups=${backups.length}:${sha(backups.join("|")).slice(0, 16)}`);
} else if (command === "hashes") {
  // Each table's rows, hashed, with the one difference a rename there and back leaves:
  // the updated_at of the renamed journeys' rows and of their children's.
  const [dbPath, ...renamed] = args;
  const db = read(dbPath);
  const moved = new Set(renamed);
  for (const table of tables(db)) {
    let rows = rowsOf(db, table);
    if (table === "identity") {
      rows = rows.map((row) =>
        row.layer === "journey" && (moved.has(row.key) || moved.has(row.parent_journey)) ? { ...row, updated_at: null } : row,
      );
    }
    console.log(`${table}\t${rows.length}\t${sha(JSON.stringify(rows, plain)).slice(0, 16)}`);
  }
  db.close();
} else if (command === "seed") {
  // Route 1 only, on the scratch home: a conversation with a message, a memory, an
  // attachment, and a row in the probe extension's table, each filed under <journey>.
  const [dbPath, journey] = args;
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON");
  const now = new Date().toISOString();
  db.prepare("INSERT INTO conversations (id, started_at, interface, journey) VALUES ('ds11-c', ?, 'route', ?)").run(now, journey);
  db.prepare("INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES ('ds11-msg', 'ds11-c', 'user', 'a message', ?)").run(now);
  db.prepare("INSERT INTO memories (id, memory_type, title, content, journey, conversation_id, created_at) VALUES ('ds11-m', 'note', 'a memory', 'x', ?, 'ds11-c', ?)").run(journey, now);
  db.prepare("INSERT INTO attachments (id, journey_id, name, content, created_at, updated_at) VALUES ('ds11-a', ?, 'notes.md', 'an attachment', ?, ?)").run(journey, now, now);
  db.prepare("INSERT INTO ext_ds11_probe_notes (journey, note) VALUES (?, 'a row the probe extension keeps')").run(journey);
  db.close();
} else if (command === "orphan") {
  // Route 1 only: a task filed under <slug>, which no journey has, added or removed.
  const [dbPath, slug, action] = args;
  const db = new DatabaseSync(dbPath);
  const now = new Date().toISOString();
  if (action === "add") db.prepare("INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES ('ds11-orphan-task', ?, 'a task under a slug no journey has', ?, ?)").run(slug, now, now);
  else db.prepare("DELETE FROM tasks WHERE id = 'ds11-orphan-task'").run();
  db.close();
} else if (command === "picks") {
  // Three journeys by their shape, a different one for each where the copy has them:
  // the most records; child journeys; rows in an extension table. Only slugs a shell
  // word carries as they are, and none of <excluded>, the Navigator's own renames.
  const [dbPath, ...excluded] = args;
  const db = read(dbPath);
  const journeys = all(db, "SELECT key FROM identity WHERE layer = 'journey' ORDER BY key")
    .map((row) => String(row.key))
    .filter((key) => /^[a-z0-9][a-z0-9-]*$/u.test(key));
  const exists = new Set(journeys);
  const extension = new Set(extensionTables(db).map(({ table }) => table));
  const records = new Map();
  const extensionRows = new Map();
  const children = new Map();
  const add = (map, key, n) => map.set(key, (map.get(key) ?? 0) + n);
  for (const line of counts(db)) {
    const [journey, kind, n] = line.split("\t");
    if (!exists.has(journey)) continue;
    add(records, journey, Number(n));
    if (extension.has(kind)) add(extensionRows, journey, Number(n));
  }
  for (const line of rawTree(db)) {
    const parent = line.split("\t")[1];
    if (exists.has(parent)) add(children, parent, 1);
  }
  db.close();
  const taken = new Set(excluded);
  const pick = (shape, measure, unit) => {
    const best = journeys
      .filter((key) => !taken.has(key) && (measure.get(key) ?? 0) > 0)
      .sort((a, b) => (measure.get(b) ?? 0) - (measure.get(a) ?? 0) || (a < b ? -1 : 1))[0];
    if (best === undefined) return console.log(`${shape}\t-\t-`);
    taken.add(best);
    console.log(`${shape}\t${best}\t${measure.get(best)} ${unit}`);
  };
  pick("the most records", records, "records");
  pick("child journeys", children, "child journeys");
  pick("rows in an extension table", extensionRows, "extension rows");
} else if (command === "lockwatch") {
  // How long another writer finds the database locked: as a connection with no busy
  // timeout, BEGIN IMMEDIATE every 2 ms until <dir>/stop exists. The longest run of
  // refusals, in milliseconds, goes to <dir>/ms.
  const [dbPath, dir] = args;
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA busy_timeout = 0");
  const pause = new Int32Array(new SharedArrayBuffer(4));
  let longest = 0;
  let since = null;
  writeFileSync(join(dir, "ready"), "");
  while (!existsSync(join(dir, "stop"))) {
    const at = performance.now();
    try {
      db.exec("BEGIN IMMEDIATE");
      db.exec("ROLLBACK");
      if (since !== null) longest = Math.max(longest, at - since);
      since = null;
    } catch {
      since ??= at;
    }
    Atomics.wait(pause, 0, 0, 2);
  }
  if (since !== null) longest = Math.max(longest, performance.now() - since);
  db.close();
  writeFileSync(join(dir, "ms"), String(Math.round(longest)));
} else if (command === "copy") {
  // `VACUUM INTO` from a read-only connection: the product's own way to copy a live database.
  const { snapshotDatabaseTo } = await import(join(process.env.DS11_CHECKOUT, "ts/src/db/database.ts"));
  snapshotDatabaseTo(args[0], args[1]);
} else if (command === "real") {
  // What this route could change in a real home, were its isolation to fail. Nothing
  // here moves when a runtime logs a session.
  const [homesRoot, configFile] = args;
  console.log(`config\t${existsSync(configFile) ? sha(readFileSync(configFile)).slice(0, 16) : "(none)"}`);
  for (const name of existsSync(homesRoot) ? readdirSync(homesRoot).sort() : []) {
    const dbPath = join(homesRoot, name, "memory.db");
    if (!existsSync(dbPath)) continue;
    const db = read(dbPath);
    const journeys = rawTree(db);
    const ours = Number(db.prepare("SELECT COUNT(*) AS n FROM identity WHERE layer = 'journey' AND key LIKE 'ds11-%'").get().n);
    const bound = all(db, "SELECT name FROM sqlite_master WHERE name = '_ext_bindings'").length
      ? Number(db.prepare("SELECT COUNT(*) AS n FROM _ext_bindings WHERE extension_id = 'ds11-probe'").get().n)
      : 0;
    db.close();
    const backups = join(dirname(dbPath), "backups");
    const deletions = existsSync(backups) ? readdirSync(backups).filter((file) => file.startsWith("pre-journey-deletion-")).length : 0;
    console.log(`home\t${name}\tjourneys=${journeys.length}\ttree=${sha(journeys.join("\n")).slice(0, 16)}\tdeletion-backups=${deletions}\tds11-journeys=${ours}\tds11-bindings=${bound}`);
  }
} else {
  console.error(`unknown: ${command}`);
  process.exit(2);
}
EOF
}

# The probe extension: one context capability, whose answer is a marker line, and one
# table with a `journey` column.
write_probe_extension() {
  local src="$S/ext-src/ds11-probe"
  mkdir -p "$src/migrations"
  cat >"$src/skill.yaml" <<'EOF'
id: ds11-probe
name: ds11-probe
category: extension
kind: command-skill
summary: CV9.DS11.US2 route probe
runtimes:
  pi:
    command_name: ext-ds11-probe
mirror_context_providers:
  - id: context
    description: Answers with one marker line
    provider_runtime:
      protocol: mirror-context-v1
      command: [node, provider.mjs]
EOF
  printf 'process.stdout.write(JSON.stringify({ protocol: "mirror-context-v1", text: "DS11-PROBE-MARKER" }));\n' >"$src/provider.mjs"
  printf 'CREATE TABLE ext_ds11_probe_notes (id INTEGER PRIMARY KEY, journey TEXT NOT NULL, note TEXT NOT NULL);\n' >"$src/migrations/001_init.sql"
}

real_fingerprint() { db real "$REAL_HOME/.mirror-minds" "${XDG_CONFIG_HOME:-$REAL_HOME/.config}/mirror/env"; }

cmd_probe() {
  say "probe ($(date '+%Y-%m-%d %H:%M %Z'))"
  ok "node: $(command -v node) ($(node --version))"
  ok "clone: $CHECKOUT at $(git -C "$CHECKOUT" rev-parse --short HEAD) on $(git -C "$CHECKOUT" rev-parse --abbrev-ref HEAD)"
  ok "mirror: $CHECKOUT/bin/mirror.js, version $(node -p "require('$CHECKOUT/package.json').version")"
  if [ -n "$(git -C "$CHECKOUT" status --porcelain)" ]; then note "the clone has uncommitted changes"; else ok "the clone's working tree is clean"; fi
  ok "scratch: $S"
  if [ -f "$DB1" ]; then ok "route 1's home exists ($H/.mirror-minds/$ONE)"; else note "no scratch home yet: bash route.sh setup"; fi
  if [ -f "$DB2" ]; then ok "route 2's copy exists ($(du -h "$DB2" | cut -f1 | tr -d ' '))"; else note "no copy yet: bash route.sh copy"; fi
  if [ -f "$SOURCE_HOME/memory.db" ]; then ok "the home to copy: $SOURCE_HOME"; else note "nothing to copy at $SOURCE_HOME (set DS11_SOURCE_HOME)"; fi
  if [ -n "$NAVIGATOR_RENAMES" ]; then ok "two adds these renames: $NAVIGATOR_RENAMES"; else note "two rehearses on journeys it picks by shape (DS11_RENAME adds your own)"; fi
  if [ -f "$S/real.baseline" ]; then ok "the real homes' baseline is recorded"; else note "no baseline yet: bash route.sh setup"; fi
}

cmd_setup() {
  say "setup in $S"
  [ -e "$S" ] && { bad "$S exists: bash route.sh clean first"; return 1; }
  mkdir -p "$H/.config" "$S/project"
  chmod 700 "$S" "$H"
  printf 'kept\n' >"$S/project/notes.md"
  write_helper
  write_probe_extension
  real_fingerprint >"$S/real.baseline" && ok "the real homes and configuration are recorded ($(grep -c '^home' "$S/real.baseline") home(s))"
  mirror_as "$ONE" init "$ONE" >"$S/init.out" 2>&1 || { bad "init failed (see $S/init.out)"; return 1; }
  mirror_as "$ONE" seed >"$S/seed.out" 2>&1 || { bad "seed failed (see $S/seed.out)"; return 1; }
  guard "$ONE"
  run "$ONE" extensions install ds11-probe --extensions-root "$S/ext-src"
  exits 0; has "the probe extension is installed" "Installed extension/ds11-probe"

  say "a journey that stands for one just renamed, with two sessions open in it"
  run "$ONE" journey create "$REAL" --description "A journey that stands for one just renamed."
  exits 0
  SESSION=ds11-session-a; run "$ONE" mirror load --journey "$REAL"; SESSION=""
  exits 0
  SESSION=ds11-session-b; run "$ONE" mirror load --journey "$REAL"; SESSION=""
  exits 0
  OUT="$(db conv "$DB1" ds11-session-a)"; has "session a's conversation is filed under $REAL" "journey=$REAL"
  OUT="$(db conv "$DB1" ds11-session-b)"; has "session b's conversation is filed under $REAL" "journey=$REAL"
  finish setup
}

cmd_stale() {
  say "stale: what each writer does with $GONE, a slug no journey has"
  [ -f "$DB1" ] || { bad "no scratch home: bash route.sh setup"; return 1; }
  [ -e "$S/stale.ran" ] && { bad "stale already ran in this scratch: bash route.sh clean, then setup, to run it again"; return 1; }
  : >"$S/stale.ran"
  guard "$ONE"
  OUT="$(db named "$DB1" "$GONE")"
  if [ -z "$OUT" ]; then ok "before: nothing names $GONE"; else bad "before: something already names $GONE"; shown; return 1; fi
  local before after conversation

  say "1. mirror load --journey $GONE, in session a, whose conversation is filed under $REAL"
  before="$(db conv "$DB1" ds11-session-a)"
  SESSION=ds11-session-a; measure "mirror load --journey $GONE, in a session" mirror load --journey "$GONE"; SESSION=""
  after="$(db conv "$DB1" ds11-session-a)"
  seen "session a's conversation: ${before#* } before, ${after#* } after"

  say "2. Builder commands with --journey $GONE"
  measure "build show --journey $GONE" build show --journey "$GONE" --method ariad
  measure "build set-cadence --journey $GONE" build set-cadence --journey "$GONE" --method ariad --profile stepwise
  # set-cadence's refusal prints this command for the agent to run next.
  measure "build adopt --journey $GONE, as set-cadence's refusal says" build adopt --journey "$GONE" --method ariad

  say "3. rebindConversationJourney to $GONE, as Mirror Desktop calls it, on session b's conversation"
  before="$(db conv "$DB1" ds11-session-b)"
  conversation="$(printf '%s\n' "$before" | sed -n 's/^conversation=\([^ ]*\) .*/\1/p')"
  [ -n "$conversation" ] || { bad "session b has no conversation"; return 1; }
  local named_before named_after places
  named_before="$(db named "$DB1" "$GONE")"
  printf '  $ rebindConversationJourney(%s, %s)\n' "$conversation" "$GONE"
  OUT="$(db rebind "$DB1" "$conversation" "$GONE" 2>&1)"
  glimpse 2
  named_after="$(db named "$DB1" "$GONE")"
  places="$(added_places "$named_before" "$named_after")"
  case "$OUT" in
    answered*) seen "rebindConversationJourney to $GONE: accepted; now naming $GONE: ${places:-nothing new}" ;;
    *) seen "rebindConversationJourney to $GONE: refused; now naming $GONE: ${places:-nothing new}" ;;
  esac
  after="$(db conv "$DB1" ds11-session-b)"
  seen "session b's conversation: ${before#* } before, ${after#* } after"

  say "what each writer did with $GONE"
  printf '%s' "$SEEN"
  printf '\n  The full outputs are above. The step records and judges nothing.\n'
  if [ "$FAILED" = 0 ]; then printf '\n== stale: measured\n'; return 0; fi
  finish stale
}

cmd_one() {
  say "route 1: the scratch home"
  [ -f "$DB1" ] || { bad "no scratch home: bash route.sh setup"; return 1; }
  [ -e "$S/one.ran" ] && { bad "route 1 already ran in this scratch: bash route.sh clean, then setup, to run it again"; return 1; }
  : >"$S/one.ran"
  local home="$H/.mirror-minds/$ONE" folder before after held kind n command card_before seedfile seedsum started
  folder="$(cd "$S/project" && pwd -P)"

  say "1. the clone answers, against the scratch home"
  run "$ONE" runtime version
  has "the clone's code answers" "Repository: $CHECKOUT"
  guard "$ONE"

  say "2. a journey with a parent and a child, a record of each kind, the probe's row and binding, and a session"
  run "$ONE" journey create ds11-kobana --description "Parent journey for the Kobana products."
  exits 0
  run "$ONE" journey create ds11-kobana-billing --name "Billing" --description "The billing product of Kobana, which the route renames." --parent ds11-kobana --path "$S/project"
  exits 0
  run "$ONE" journey create ds11-kobana-billing-api --description "The API of the billing product: a child journey." --parent ds11-kobana-billing
  exits 0
  db seed "$DB1" ds11-kobana-billing && ok "seeded: a conversation with a message, a memory, an attachment, and the probe's row"
  run "$ONE" tasks add "A task the route files" --journey ds11-kobana-billing
  exits 0
  run "$ONE" ext ds11-probe bind context --journey ds11-kobana-billing
  exits 0; has "the probe is bound" "bound ds11-probe/context -> journey/ds11-kobana-billing"
  run "$ONE" build adopt --journey ds11-kobana-billing --method ariad
  exits 0
  SESSION=ds11-session-c
  run "$ONE" mirror load --journey ds11-kobana-billing
  exits 0
  run "$ONE" build load ds11-kobana-billing
  exits 0
  SESSION=""
  card_before="$(card)"
  has "build load names the folder" "project_path=$folder"
  OUT="$(db conv "$DB1" ds11-session-c)"; has "session c's conversation is filed under the journey" "journey=ds11-kobana-billing"
  db counts "$DB1" | LC_ALL=C sort >"$S/one.counts"
  db tree "$DB1" >"$S/one.tree"
  held="$(db records "$DB1" ds11-kobana-billing)"
  ok "recorded: $held, $(wc -l <"$S/one.counts" | tr -d ' ') count line(s), $(wc -l <"$S/one.tree" | tr -d ' ') journeys"

  say "3. the dry run: what would follow, and nothing changed"
  before="$(db state "$home")"
  run "$ONE" journey rename ds11-kobana-billing ds11-billing --dry-run
  exits 0
  shown
  has "it says nothing has changed" "Journey 'ds11-kobana-billing': nothing has changed. Renaming it to 'ds11-billing' would change this."
  for kind in conversations:conversation memories:memory tasks:task attachments:attachment; do
    n="$(printf '%s\n' "$held" | tr ' ' '\n' | sed -n "s/^${kind%%:*}=//p")"
    has "it lists the ${kind%%:*}" "  $(counted "$n" "${kind##*:}" "${kind%%:*}")"
  done
  has "it lists the child journey" "  1 child journey: 'ds11-kobana-billing-api'"
  has "it lists the probe's row" "  extension 'ds11-probe': 1 row in 'ext_ds11_probe_notes'"
  has "it lists the binding, by extension" "  extension 'ds11-probe': the binding of capability 'context'"
  has "it lists the default journey" "  the default journey (the default persona stays)"
  has "it names the open session" "1 open session loaded it. What it holds would follow, but an agent there would still have the old slug: tell it the new one."
  has "it names the extension whose own data may still name it" "It may also be named by extension 'ds11-probe'"
  same "the dry run changed nothing" "$before" "$(db state "$home")"

  say "4. the rename"
  run "$ONE" journey rename ds11-kobana-billing ds11-billing
  exits 0
  shown
  has "one line says what happened" "Renamed journey 'ds11-kobana-billing' to 'ds11-billing'."
  has "the last line is for an agent that holds the old slug" "Use 'ds11-billing' in every later command: 'ds11-kobana-billing' names no journey."
  OUT="$(db tree "$DB1")"
  has "it is under the same parent" "ds11-billing${TAB}ds11-kobana"
  has "its child is under it" "ds11-kobana-billing-api${TAB}ds11-billing"
  hasnt "no journey has the old slug" "ds11-kobana-billing${TAB}"
  run "$ONE" journeys
  has "journeys lists it" "ds11-billing"
  rename_map counts "$S/one.counts" "ds11-kobana-billing:ds11-billing" >"$S/one.expected"
  db counts "$DB1" | LC_ALL=C sort >"$S/one.after"
  same_file "every count is equal, under the new slug ($(wc -l <"$S/one.after" | tr -d ' ') lines)" "$S/one.expected" "$S/one.after"

  say "5. its context, and Builder, under the new slug"
  run "$ONE" mirror load --journey ds11-billing --context-only
  exits 0; has "the probe's marker is in its context" "DS11-PROBE-MARKER"
  # Every `build load` starts a new conversation in its session, renamed journey or not:
  # step 9 counts the ones this one starts.
  before="$(db records "$DB1" ds11-billing | sed -n 's/^conversations=\([0-9]*\).*/\1/p')"
  SESSION=ds11-session-c; run "$ONE" build load ds11-billing; SESSION=""
  exits 0
  same "Builder shows the same method, position, and folder" \
    "$(printf '%s\n' "$card_before" | sed 's/^ds11-kobana-billing$/ds11-billing/')" "$(card)"
  started=$(( $(db records "$DB1" ds11-billing | sed -n 's/^conversations=\([0-9]*\).*/\1/p') - before ))
  note "build load started $(counted "$started" "conversation" "conversations") in session c, as every build load does; it is filed under ds11-billing"

  say "6. a turn logged by the session that loaded it"
  before="$(db conv "$DB1" ds11-session-c)"
  n="$(db messages "$DB1" ds11-session-c)"
  run "$ONE" conversation-logger log-user ds11-session-c "A turn after the rename." --interface pi
  exits 0
  run "$ONE" conversation-logger log-assistant ds11-session-c "An answer after the rename." --interface pi
  exits 0
  after="$(db conv "$DB1" ds11-session-c)"
  same "the turn went to the session's own conversation" "${before%% *}" "${after%% *}"
  OUT="$after"; has "which is filed under ds11-billing" "journey=ds11-billing"
  same "and holds the turn's two messages" "$((n + 2))" "$(db messages "$DB1" ds11-session-c)"

  say "7. CR202: a journey created under the old slug takes no binding"
  run "$ONE" journey create ds11-kobana-billing --description "A journey created under the slug the route renamed."
  exits 0
  run "$ONE" mirror load --journey ds11-kobana-billing --context-only
  exits 0; hasnt "no marker in the new journey's context" "DS11-PROBE-MARKER"
  run "$ONE" ext ds11-probe bindings
  has "the binding is the renamed journey's" "journey/ds11-billing"
  hasnt "and the new journey has none" "journey/ds11-kobana-billing"
  run "$ONE" journey delete ds11-kobana-billing
  exits 0
  command="$(printed_command)"
  [ -n "$command" ] && ok "its deletion's preview prints the command" || { bad "no command printed"; shown; return 1; }
  run_printed "$ONE" "$command"
  exits 0; has "it is deleted again" "Deleted journey 'ds11-kobana-billing'."

  say "8. the refusals: one line each, exit 1, and nothing written"
  refused "a slug that is a journey" \
    "Error: no journey was renamed: 'ds11-kobana' is already a journey. Choose another slug." \
    journey rename ds11-billing ds11-kobana
  db orphan "$DB1" ds11-orphan add
  refused "a slug a task holds, with no journey" \
    "Error: no journey was renamed: 'ds11-orphan' is already in use, though no journey has it: held by 1 task. Choose another slug, or file them elsewhere first with \`mirror journey refile ds11-orphan --to <slug>\`." \
    journey rename ds11-billing ds11-orphan
  db orphan "$DB1" ds11-orphan remove
  refused "an unknown journey" \
    "Error: no journey was renamed: there is no journey 'ds11-nowhere'. Run \`mirror journeys\` to list this home's." \
    journey rename ds11-nowhere ds11-somewhere
  refused "a slug outside the grammar" \
    "Error: no journey was renamed: 'Ds11 Billing' is not a slug a journey can take. A slug has 3 to 80 characters: lowercase letters, digits, and single hyphens." \
    journey rename ds11-billing "Ds11 Billing"

  say "9. a seed file names the slug; the rename back names it, and leaves it as it was"
  seedfile="$home/identity/journeys/ds11-billing.yaml"
  printf 'name: Billing\ndescription: The billing product of Kobana, as a seed file names it.\n' >"$seedfile"
  seedsum="$(shasum -a 256 "$seedfile" | cut -d' ' -f1)"
  db counts "$DB1" | LC_ALL=C sort >"$S/one.renamed"
  run "$ONE" journey rename ds11-billing ds11-kobana-billing
  exits 0
  shown
  has "it names the seed file, with the edit" "the seed file $seedfile: rename it to ds11-kobana-billing.yaml, or \`mirror seed\` creates 'ds11-billing' again"
  same "the seed file is as it was" "$seedsum" "$(shasum -a 256 "$seedfile" | cut -d' ' -f1)"
  rm -f "$seedfile"
  db counts "$DB1" | LC_ALL=C sort >"$S/one.back"
  rename_map counts "$S/one.renamed" "ds11-billing:ds11-kobana-billing" >"$S/one.expected.back"
  same_file "every count is equal, under the old slug again" "$S/one.expected.back" "$S/one.back"
  awk -F "$TAB" -v OFS="$TAB" -v more="$started" \
    '$1 == "ds11-kobana-billing" && $2 == "conversations" { $3 += more } { print }' "$S/one.counts" >"$S/one.expected.cycle"
  same_file "every count is as step 2 recorded, with the conversations step 5's build load started" "$S/one.expected.cycle" "$S/one.back"
  db tree "$DB1" >"$S/one.tree.back"
  same_file "the tree is as step 2 recorded" "$S/one.tree" "$S/one.tree.back"

  say "10. runtime diagnose reports no orphaned reference"
  run "$ONE" runtime diagnose
  hasnt "no orphaned_journey_reference" "orphaned_journey_reference"

  finish "route 1"
}

cmd_copy() {
  say "copy $SOURCE_HOME into the scratch"
  [ -f "$S/db.mjs" ] || { bad "no scratch: bash route.sh setup"; return 1; }
  [ -f "$SOURCE_HOME/memory.db" ] || { bad "no database at $SOURCE_HOME/memory.db (set DS11_SOURCE_HOME)"; return 1; }
  [ -e "$DB2" ] && { bad "a copy exists: bash route.sh clean, then setup, to take a fresh one"; return 1; }
  mkdir -p "$(dirname "$DB2")"
  chmod 700 "$(dirname "$DB2")"
  db copy "$SOURCE_HOME/memory.db" "$DB2" && chmod 600 "$DB2" && ok "copied, with the source opened read-only ($(du -h "$DB2" | cut -f1 | tr -d ' '))" \
    || { bad "the copy failed"; return 1; }
  guard "$TWO"
  # The first command readies the copy, as it would the home: a pending migration runs here.
  run "$TWO" journeys
  exits 0
  db copy "$DB2" "$S/baseline.db" && chmod 600 "$S/baseline.db" && ok "kept a baseline of the readied copy, for two's last comparison"
  db counts "$DB2" | LC_ALL=C sort >"$S/before.counts"
  db tree "$DB2" | LC_ALL=C sort >"$S/before.tree"
  db hashes "$DB2" >"$S/before.hashes"
  ok "recorded before: $(wc -l <"$S/before.counts" | tr -d ' ') count line(s), $(wc -l <"$S/before.tree" | tr -d ' ') journey(s), $(wc -l <"$S/before.hashes" | tr -d ' ') table(s)"
  finish copy
}

cmd_two() {
  say "route 2: the copy of $SOURCE_HOME"
  [ -f "$DB2" ] || { bad "no copy: bash route.sh copy"; return 1; }
  [ -e "$S/two.ran" ] && { bad "route 2 already ran on this copy: bash route.sh clean, then setup and copy, to run it again"; return 1; }
  : >"$S/two.ran"
  local home="$H/.mirror-minds/$TWO" pair old new before shape slug measure n=0 i there back
  local renames="" ready="" olds="" theirs="" picked="" refusals="" reversed=""

  say "1. the clone answers, against the copy"
  guard "$TWO"

  say "the renames: three rehearsals picked by shape, and yours"
  for pair in $NAVIGATOR_RENAMES; do
    old="${pair%%:*}"; new="${pair#*:}"
    if [ -z "$old" ] || [ -z "$new" ] || [ "$old" = "$pair" ]; then bad "DS11_RENAME takes old:new pairs, not '$pair'"; return 1; fi
    theirs="$theirs $old"
  done
  db picks "$DB2" $theirs >"$S/two.picks"
  for i in 1 2 3; do
    shape="$(sed -n "${i}p" "$S/two.picks" | cut -f1)"; slug="$(sed -n "${i}p" "$S/two.picks" | cut -f2)"
    measure="$(sed -n "${i}p" "$S/two.picks" | cut -f3)"
    if [ "$slug" = "-" ]; then
      note "the copy has no other journey with $shape"
    else
      ok "$shape: $slug ($measure), renamed to ds11-rehearsal-$i and back"
      renames="$renames $slug:ds11-rehearsal-$i"
      picked="$picked; $shape: $slug ($measure)"
    fi
  done
  for pair in $NAVIGATOR_RENAMES; do ok "yours: ${pair%%:*} to ${pair#*:}, and back"; done
  renames="$renames $NAVIGATOR_RENAMES"
  [ -n "${renames// /}" ] || { bad "nothing to rename in this copy"; return 1; }

  say "2. the dry runs, printed in full; nothing changed"
  for pair in $renames; do
    old="${pair%%:*}"; new="${pair#*:}"
    before="$(db state "$home")"
    run "$TWO" journey rename "$old" "$new" --dry-run
    shown
    if [ "$RC" = 0 ]; then
      ok "$old to $new: shown"
      follows >"$S/there.$old"
      ready="$ready $pair"; olds="$olds $old"
    else
      case " $theirs " in
        *" $old "*) note "yours, refused, as the real home would refuse it: $OUT"; refusals="$refusals"$'\n'"        | $old to $new: $OUT" ;;
        *) bad "a rehearsal was refused: $old to $new" ;;
      esac
    fi
    same "the dry run changed nothing" "$before" "$(db state "$home")"
  done
  [ -n "$ready" ] || { bad "every rename was refused"; finish "route 2"; return 1; }

  say "3. the renames"
  for pair in $ready; do
    old="${pair%%:*}"; new="${pair#*:}"
    locked "$TWO" "$DB2" journey rename "$old" "$new"
    exits 0
    glimpse 1
    has "$old is renamed" "Renamed journey '$old' to '$new'."
    printf '%s\n' "$LOCK_MS" >"$S/lock.there.$old"
    reversed="$pair $reversed"
  done

  say "4. the tree: each renamed journey where it was, under its new slug, with its children"
  db tree "$DB2" | LC_ALL=C sort >"$S/after.tree"
  rename_map tree "$S/before.tree" $ready >"$S/expected.tree"
  same_file "every journey has the parent it had, each old slug read as its new one ($(wc -l <"$S/after.tree" | tr -d ' ') journeys)" "$S/expected.tree" "$S/after.tree"
  for pair in $ready; do
    old="${pair%%:*}"; new="${pair#*:}"
    n="$(awk -F "$TAB" -v j="$new" '$2 == j' "$S/after.tree" | wc -l | tr -d ' ')"
    note "$new is under $(awk -F "$TAB" -v j="$new" '$1 == j { print $2 }' "$S/after.tree"), with $(counted "$n" "child journey" "child journeys")"
  done

  say "5. the counts: every record under the new slug, and none under an old one"
  db counts "$DB2" | LC_ALL=C sort >"$S/after.counts"
  rename_map counts "$S/before.counts" $ready >"$S/expected.counts"
  same_file "every count line is equal, each old slug read as its new one ($(wc -l <"$S/after.counts" | tr -d ' ') lines)" "$S/expected.counts" "$S/after.counts"
  for pair in $ready; do
    old="${pair%%:*}"
    if awk -F "$TAB" -v j="$old" '$1 == j { found = 1 } END { exit !found }' "$S/after.counts"; then bad "a record is left under $old"
    else ok "nothing is left under $old"; fi
  done

  say "6. each renamed back, after its dry run"
  for pair in $reversed; do
    old="${pair%%:*}"; new="${pair#*:}"
    run "$TWO" journey rename "$new" "$old" --dry-run
    exits 0
    follows >"$S/back.$old"
    same_file "$new to $old: the dry run back lists what the dry run there listed" "$S/there.$old" "$S/back.$old"
    locked "$TWO" "$DB2" journey rename "$new" "$old"
    exits 0
    has "$new is $old again" "Renamed journey '$new' to '$old'."
    printf '%s\n' "$LOCK_MS" >"$S/lock.back.$old"
  done
  db tree "$DB2" | LC_ALL=C sort >"$S/back.tree"
  same_file "the tree is as copy recorded" "$S/before.tree" "$S/back.tree"
  db counts "$DB2" | LC_ALL=C sort >"$S/back.counts"
  same_file "every count line is as copy recorded" "$S/before.counts" "$S/back.counts"
  db hashes "$S/baseline.db" $olds >"$S/baseline.hashes"
  db hashes "$DB2" $olds >"$S/back.hashes"
  same_file "every table's rows are as copy recorded, but the renamed journeys' and their children's updated_at ($(wc -l <"$S/back.hashes" | tr -d ' ') tables)" "$S/baseline.hashes" "$S/back.hashes"

  say "7. the summary"
  note "picked by shape${picked:-: none}"
  if [ -n "$refusals" ]; then note "refused, of yours:$refusals"; else ok "no rename was refused"; fi
  for pair in $ready; do
    old="${pair%%:*}"; new="${pair#*:}"
    there="$(cat "$S/lock.there.$old")"; back="$(cat "$S/lock.back.$old")"
    case "$there$back" in
      *\?*) note "$old to $new and back: a lock time could not be measured (there: $there, back: $back)" ;;
      *) if [ "$there" -lt 30000 ] && [ "$back" -lt 30000 ]; then
           ok "$old to $new kept other writers waiting $there ms, and $back ms back; each waits up to 30000 ms"
         else bad "$old to $new held the write lock for 30 seconds or more (there: $there ms, back: $back ms)"; fi ;;
    esac
  done

  finish "route 2"
}

cmd_untouched() {
  say "untouched"
  [ -f "$S/real.baseline" ] || { bad "no baseline: setup first"; return 1; }
  real_fingerprint >"$S/real.now"
  if diff "$S/real.baseline" "$S/real.now" >"$S/real.diff"; then
    ok "the real configuration and every real home's journey tree are as setup found them"
  else
    bad "something real changed since setup"; sed 's/^/        | /' "$S/real.diff"
    note "a journey created, moved, renamed, or deleted by hand since setup shows here too"
  fi
  if grep -E 'ds11-journeys=[1-9]|ds11-bindings=[1-9]' "$S/real.now" >/dev/null; then
    bad "a real home holds a ds11- journey or a ds11-probe binding"; grep -E 'ds11-journeys=[1-9]|ds11-bindings=[1-9]' "$S/real.now" | sed 's/^/        | /'
  else ok "no real home holds a ds11- journey or a ds11-probe binding"; fi
  finish untouched
}

cmd_clean() {
  say "clean"
  case "$S" in
    /tmp/*|/private/tmp/*|"${TMPDIR:-/nonexistent}"*) rm -rf "$S" && ok "removed $S" ;;
    *) bad "$S is not under /tmp: remove it yourself" ;;
  esac
}

case "${1:-}" in
  probe) cmd_probe ;;
  setup) cmd_setup ;;
  stale) cmd_stale ;;
  one) cmd_one ;;
  copy) cmd_copy ;;
  two) cmd_two ;;
  untouched) cmd_untouched ;;
  clean) cmd_clean ;;
  *) sed -n '2,16p' "$0"; exit 2 ;;
esac
