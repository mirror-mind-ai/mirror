#!/usr/bin/env bash
# CV9.DS11.US1's Navigator route: create, move and delete a journey from the CLI,
# on a scratch home and on a copy of a real one. See test-guide.md.
#
#   bash route.sh probe      version, binary, date, the clone's commit, and what the scratch holds
#   bash route.sh setup      a scratch HOME, a seeded scratch Mirror home, the probe extension, the baseline of the real homes
#   bash route.sh one        route 1, the scratch home: create, move, delete, the default journey, CR202, diagnose
#   bash route.sh copy       copy a real home's database into the scratch (the source is opened read-only)
#   bash route.sh two        route 2, the copy: the first half of the Kobana reorganization, and one preview
#   bash route.sh untouched  the real homes and the real configuration against setup's baseline
#   bash route.sh clean      remove the scratch directory, the copy with it
#
# Variables:
#   DS11_SCRATCH       the scratch directory                    (default /tmp/ds11-us1-route)
#   DS11_SOURCE_HOME   the home `copy` copies                   (default ~/.mirror-minds/vinicius)
#   DS11_MOVE          the journeys `two` moves under `kobana`  (default: kia kadu kobana-billing kobana-mcp-servers kobana-sales)
#   DS11_PREVIEW       the journey `two` previews deleting      (default: kobana-sales)
#
# Isolation:
#   - Every Mirror command runs the clone's code (`bin/mirror.js`) with HOME and
#     XDG_CONFIG_HOME in the scratch and MIRROR_USER naming a scratch home. The
#     variables that could select another database are set to EMPTY, not unset:
#     the clone's `.env` sets MIRROR_USER, and configuration never overrides a
#     variable that is already set (ts/src/runtime/config.ts). OPENROUTER_API_KEY
#     is empty too, so Mirror makes no paid call.
#   - `one` and `two` first read `runtime status` and stop unless it names the
#     scratch home.
#   - Route 1 names everything it makes `ds11-…`, so `untouched` can look for
#     those names in the real homes. It also compares each real home's journey
#     tree with setup's baseline: a tree changes only when a journey is created,
#     moved, or deleted, never when a runtime logs a session.
#   - The real homes are read with Node, read-only. `/usr/bin/sqlite3` could not
#     open a home's database from the shell this route was written in.
# macOS has bash 3.2 and no `timeout`: nothing here waits on a model or a network.

set -uo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
CHECKOUT="$(cd "$HERE/../../../../../.." && pwd)"
S="${DS11_SCRATCH:-/tmp/ds11-us1-route}"
H="$S/home"
REAL_HOME="$HOME"
SOURCE_HOME="${DS11_SOURCE_HOME:-$REAL_HOME/.mirror-minds/vinicius}"
MOVE="${DS11_MOVE:-kia kadu kobana-billing kobana-mcp-servers kobana-sales}"
PREVIEW="${DS11_PREVIEW:-kobana-sales}"

ONE=ds11          # route 1's scratch home: $H/.mirror-minds/ds11
TWO=ds11-copy     # route 2's scratch home: the copy
DB1="$H/.mirror-minds/$ONE/memory.db"
DB2="$H/.mirror-minds/$TWO/memory.db"
TAB="$(printf '\t')"
FAILED=0
OUT=""
RC=0

say()  { printf '\n== %s\n' "$*"; }
ok()   { printf '  ok    %s\n' "$*"; }
bad()  { printf '  FAIL  %s\n' "$*"; FAILED=$((FAILED + 1)); }
note() { printf '  note  %s\n' "$*"; }
shown() { printf '%s\n' "$OUT" | sed 's/^/        | /'; }

# The clone's Mirror, against one scratch home and nothing else.
mirror_as() {
  local user="$1"; shift
  env HOME="$H" XDG_CONFIG_HOME="$H/.config" MIRROR_USER="$user" \
      MIRROR_HOME= DB_PATH= MEMORY_DIR= MEMORY_PROD_DIR= MEMORY_ENV= OPENROUTER_API_KEY= \
      MIRROR_SESSION_ID= CLAUDE_CODE_SESSION_ID= CODEX_SESSION_ID= MIRROR_BIN= MIRROR_NODE= \
      node "$CHECKOUT/bin/mirror.js" "$@"
}

# The route's own reads and seeds (written by setup), on the clone's code.
db() { DS11_CHECKOUT="$CHECKOUT" node --no-warnings "$S/db.mjs" "$@"; }

# run <user> <args...>: run a Mirror command, show it, keep its output in $OUT and its exit in $RC.
run() {
  local user="$1"; shift
  printf '  $ mirror'; printf ' %q' "$@"; printf '\n'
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
same()  { if [ "$2" = "$3" ]; then ok "$1"; else bad "$1"; printf '        | before: %s\n        | after:  %s\n' "$2" "$3"; fi; }
# The confirming command a deletion's preview printed, without its leading `mirror `.
printed_command() { printf '%s\n' "$OUT" | sed -n 's/^  mirror \(journey delete .*\)$/\1/p'; }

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

write_helper() {
  cat >"$S/db.mjs" <<'EOF'
// The route's reads and seeds. Reads open the database read-only.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const [command, ...args] = process.argv.slice(2);
const sha = (text) => createHash("sha256").update(text).digest("hex");
const read = (path) => new DatabaseSync(path, { readOnly: true });
const all = (db, sql, ...params) => db.prepare(sql).all(...params);

/** Every `ext_*` table with a column named `journey_id` or `journey`: rule 4's tables. */
function extensionTables(db) {
  return all(db, "SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'ext\\_%' ESCAPE '\\' ORDER BY name")
    .map((row) => String(row.name))
    .flatMap((table) => {
      const columns = all(db, `PRAGMA table_info("${table}")`).map((row) => String(row.name));
      const column = ["journey_id", "journey"].find((name) => columns.includes(name));
      return column ? [{ table, column }] : [];
    });
}

/** The count query of the test guide: every record kind, by the journey it is filed under. */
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

if (command === "counts") {
  const db = read(args[0]);
  console.log(counts(db).join("\n"));
  db.close();
} else if (command === "tree") {
  console.log((await tree(args[0])).join("\n"));
} else if (command === "records") {
  // The four core kinds for one journey, to set beside a deletion's preview.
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
  const tables = all(db, "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'memories_fts%' ORDER BY name").map((row) => String(row.name));
  const rows = JSON.stringify(
    tables.map((table) => [table, all(db, `SELECT * FROM "${table}" ORDER BY rowid`)]),
    (_key, value) => (typeof value === "bigint" ? Number(value) : value instanceof Uint8Array ? sha(value) : value),
  );
  db.close();
  const dir = join(home, "backups");
  const backups = existsSync(dir) ? readdirSync(dir).sort().map((name) => `${name}:${sha(readFileSync(join(dir, name)))}`) : [];
  console.log(`rows=${sha(rows).slice(0, 16)} backups=${backups.length}:${sha(backups.join("|")).slice(0, 16)}`);
} else if (command === "sessions") {
  const db = read(args[0]);
  const row = (id) => db.prepare("SELECT persona, journey, metadata FROM runtime_sessions WHERE session_id = ?").get(id);
  const sticky = row("__global_sticky_defaults__");
  const mode = row("__global_operating_mode__");
  console.log(`default persona=${sticky?.persona ?? "(none)"} journey=${sticky?.journey ?? "(none)"}`);
  console.log(`mode ${mode?.metadata ?? "(none)"}`);
  db.close();
} else if (command === "seed") {
  // Route 1 only, on the scratch home: a conversation with a message and a memory for
  // <journey>, and a memory of <other> that came from that conversation.
  const [dbPath, journey, other] = args;
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON");
  const now = new Date().toISOString();
  db.prepare("INSERT INTO conversations (id, started_at, interface, journey) VALUES ('ds11-c', ?, 'route', ?)").run(now, journey);
  db.prepare("INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES ('ds11-msg', 'ds11-c', 'user', 'a message', ?)").run(now);
  db.prepare("INSERT INTO memories (id, memory_type, title, content, journey, conversation_id, created_at) VALUES ('ds11-m', 'note', 'a memory', 'x', ?, 'ds11-c', ?)").run(journey, now);
  db.prepare("INSERT INTO memories (id, memory_type, title, content, journey, conversation_id, created_at) VALUES ('ds11-m-other', 'note', 'a memory of another journey', 'x', ?, 'ds11-c', ?)").run(other, now);
  db.close();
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

write_probe_extension() {
  local src="$S/ext-src/ds11-probe"
  mkdir -p "$src"
  cat >"$src/skill.yaml" <<'EOF'
id: ds11-probe
name: ds11-probe
category: extension
kind: command-skill
summary: CV9.DS11.US1 route probe
entrypoint:
  module: extension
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
  printf 'def register(api):\n    pass\n' >"$src/extension.py"
  printf 'process.stdout.write(JSON.stringify({ protocol: "mirror-context-v1", text: "DS11-PROBE-MARKER" }));\n' >"$src/provider.mjs"
}

real_fingerprint() { db real "$REAL_HOME/.mirror-minds" "${XDG_CONFIG_HOME:-$REAL_HOME/.config}/mirror/env"; }

cmd_probe() {
  say "probe ($(date '+%Y-%m-%d %H:%M %Z'))"
  ok "node: $(command -v node) ($(node --version))"
  ok "clone: $CHECKOUT at $(git -C "$CHECKOUT" rev-parse --short HEAD) on $(git -C "$CHECKOUT" rev-parse --abbrev-ref HEAD)"
  ok "mirror: $CHECKOUT/bin/mirror.js, version $(node -p "require('$CHECKOUT/package.json').version")"
  [ -n "$(git -C "$CHECKOUT" status --porcelain)" ] && note "the clone has uncommitted changes" || ok "the clone's working tree is clean"
  ok "scratch: $S"
  [ -f "$DB1" ] && ok "route 1's home exists ($H/.mirror-minds/$ONE)" || note "no scratch home yet: bash route.sh setup"
  [ -f "$DB2" ] && ok "route 2's copy exists ($(du -h "$DB2" | cut -f1 | tr -d ' '))" || note "no copy yet: bash route.sh copy"
  [ -f "$SOURCE_HOME/memory.db" ] && ok "the home to copy: $SOURCE_HOME" || note "nothing to copy at $SOURCE_HOME (set DS11_SOURCE_HOME)"
  [ -f "$S/real.baseline" ] && ok "the real homes' baseline is recorded" || note "no baseline yet: bash route.sh setup"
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
  finish setup
}

cmd_one() {
  say "route 1: the scratch home"
  [ -f "$DB1" ] || { bad "no scratch home: bash route.sh setup"; return 1; }
  [ -e "$S/one.ran" ] && { bad "route 1 already ran in this scratch: bash route.sh clean, then setup, to run it again"; return 1; }
  : >"$S/one.ran"
  local home="$H/.mirror-minds/$ONE" before command backup

  say "1. the clone answers, against the scratch home"
  run "$ONE" runtime version
  has "the clone's code answers" "Repository: $CHECKOUT"
  guard "$ONE"

  say "2. create a root journey, named from its slug"
  run "$ONE" journey create ds11-kobana --description "Parent journey for the Kobana products."
  exits 0
  has "one line confirms it, with the name from the slug" "Created journey 'ds11-kobana', named 'Ds11 Kobana', at the root."
  has "the next step is the set-path line" "To give it a project folder, run: mirror journey set-path ds11-kobana /path/to/project"
  run "$ONE" journeys
  has "journeys lists it" "**ds11-kobana**"

  say "3. create a child with a name and a project folder"
  run "$ONE" journey create ds11-billing --name "Billing" --description "Billing product of Kobana." --parent ds11-kobana --path "$S/project"
  exits 0
  has "it is under its parent, with its folder" "Created journey 'ds11-billing', named 'Billing', under 'ds11-kobana', with the project folder"
  has "the next step is the build load line" "To start working in it, run: mirror build load ds11-billing"
  run "$ONE" build load ds11-billing
  has "build load names the folder" "project_path=$(cd "$S/project" && pwd -P)"
  OUT="$(db tree "$DB1")"
  has "the tree puts it under its parent" "$(printf 'ds11-billing\tds11-kobana')"

  say "4. move it to the root and back; a move to where it is changes nothing"
  run "$ONE" journey move ds11-billing --root
  exits 0; has "moved to the root" "Moved journey 'ds11-billing' to the root."
  run "$ONE" journey move ds11-billing --parent ds11-kobana
  exits 0; has "moved back" "Moved journey 'ds11-billing' under 'ds11-kobana'."
  before="$(db state "$home")"
  run "$ONE" journey move ds11-billing --parent ds11-kobana
  exits 0; has "the third run says it is already there" "Journey 'ds11-billing' is already under 'ds11-kobana'. Nothing changed."
  same "and wrote nothing" "$before" "$(db state "$home")"

  say "5. a cycle is refused in one line, and writes nothing"
  before="$(db state "$home")"
  run "$ONE" journey move ds11-kobana --parent ds11-billing
  exits 1
  has "the refusal says why" "Error: no journey was moved: 'ds11-kobana' cannot go under 'ds11-billing'. A journey cannot be under itself or under one of its descendants."
  same "no row changed, and backups/ holds the same files" "$before" "$(db state "$home")"

  say "6. delete a journey that has records: the preview, then the printed command"
  db seed "$DB1" ds11-billing ds11-kobana
  run "$ONE" tasks add "A task the route files" --journey ds11-billing
  exits 0
  before="$(db state "$home")"
  run "$ONE" journey delete ds11-billing
  exits 0
  shown
  has "the preview says nothing has changed" "Journey 'ds11-billing': nothing has changed. Deleting it would change this."
  has "it lists the conversation" "  1 conversation"
  has "it lists the memory" "  1 memory"
  has "it lists the task" "  1 task"
  has "it says in plain words what stays" "1 memory of another journey came from these conversations; it stays, and stops pointing at the deleted conversation"
  same "the preview changed nothing" "$before" "$(db state "$home")"
  command="$(printed_command)"
  [ -n "$command" ] && ok "it prints the command to confirm" || { bad "no command printed"; return 1; }
  run_printed "$ONE" "$command"
  exits 0
  has "the printed command deletes it" "Deleted journey 'ds11-billing'."
  backup="$(printf '%s\n' "$OUT" | sed -n 's/^Snapshot: \(.*\) ([0-9.]* MB)$/\1/p')"
  [ -n "$backup" ] && [ -f "$backup" ] && ok "the backup it names exists: $(basename "$backup")" || bad "no backup file at '$backup'"
  [ "$(cat "$S/project/notes.md" 2>/dev/null)" = "kept" ] && ok "the project folder and its file are untouched" || bad "the project folder changed"
  run "$ONE" journeys
  hasnt "the journey is gone" "**ds11-billing**"

  say "7. delete the default journey: the persona and the mode stay, and nothing fails"
  run "$ONE" mirror load --journey ds11-kobana --persona engineer --context-only
  exits 0
  run "$ONE" mode activate "Builder Mode" --journey ds11-kobana
  exits 0
  OUT="$(db sessions "$DB1")"
  has "it is the default journey, with a default persona" "default persona=engineer journey=ds11-kobana"
  run "$ONE" welcome --status-line
  has "the status line names it" "Ds11 Kobana on"
  run "$ONE" journey delete ds11-kobana
  exits 0
  has "the preview names the default journey" "the default journey (the default persona stays)"
  has "the preview names the operating mode" "the operating mode (the mode stays, with no journey)"
  command="$(printed_command)"
  run_printed "$ONE" "$command"
  exits 0; has "deleted" "Deleted journey 'ds11-kobana'."
  OUT="$(db sessions "$DB1")"
  has "the default journey is cleared and the default persona is kept" "default persona=engineer journey=(none)"
  has "the mode is kept, with no journey" '"active_mode": "Builder Mode", "active_journey": null'
  run "$ONE" welcome --status-line
  exits 0; hasnt "the status line shows no journey" "Ds11 Kobana"; has "and still shows the mode" "Builder Mode"
  run "$ONE" welcome
  exits 0

  say "8. CR202: a journey created again under a deleted, bound slug takes no binding"
  run "$ONE" journey create ds11-probe-target --description "A journey the route binds the probe to."
  exits 0
  run "$ONE" ext ds11-probe bind context --journey ds11-probe-target
  exits 0; has "the probe is bound" "bound ds11-probe/context -> journey/ds11-probe-target"
  run "$ONE" mirror load --journey ds11-probe-target --context-only
  has "the probe works: its marker is in the journey's context" "DS11-PROBE-MARKER"
  run "$ONE" journey delete ds11-probe-target
  has "the preview lists the binding" "extension 'ds11-probe': the binding of capability 'context'"
  command="$(printed_command)"
  run_printed "$ONE" "$command"
  exits 0
  run "$ONE" journey create ds11-probe-target --description "A journey the route binds the probe to."
  exits 0
  run "$ONE" mirror load --journey ds11-probe-target --context-only
  exits 0; hasnt "the marker is absent from the recreated journey's context" "DS11-PROBE-MARKER"
  run "$ONE" ext ds11-probe bindings
  has "and no binding is left" "no bindings for extension/ds11-probe"

  say "9. runtime diagnose reports no orphaned reference"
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
  db counts "$DB2" >"$S/before.counts"
  db tree "$DB2" >"$S/before.tree"
  ok "recorded before: $(wc -l <"$S/before.counts" | tr -d ' ') count line(s), $(wc -l <"$S/before.tree" | tr -d ' ') journey(s)"
  finish copy
}

cmd_two() {
  say "route 2: the copy of $SOURCE_HOME"
  [ -f "$DB2" ] || { bad "no copy: bash route.sh copy"; return 1; }
  [ -e "$S/two.ran" ] && { bad "route 2 already ran on this copy: bash route.sh clean, then setup and copy, to run it again"; return 1; }
  : >"$S/two.ran"
  local home="$H/.mirror-minds/$TWO" journey moved="" before parent

  say "1. the clone answers, against the copy"
  guard "$TWO"

  say "2. create kobana, and move the journeys under it"
  if grep -q "^kobana$TAB" "$S/before.tree"; then
    note "the copy already has a journey kobana: not created"
  else
    run "$TWO" journey create kobana --name "Kobana" --description "Parent journey for the Kobana products."
    exits 0; has "created" "Created journey 'kobana', named 'Kobana', at the root."
  fi
  for journey in $MOVE; do
    if grep -q "^$journey$TAB" "$S/before.tree"; then
      run "$TWO" journey move "$journey" --parent kobana
      exits 0; has "moved" "Moved journey '$journey' under 'kobana'."
      moved="$moved $journey"
    else
      note "the copy has no journey $journey: not moved"
    fi
  done
  [ -n "$moved" ] && ok "moved:$moved" || bad "none of the journeys to move exists in this copy"

  say "3. the tree: the moved journeys are under kobana, and nothing else moved"
  db tree "$DB2" >"$S/after.tree"
  for journey in $moved; do
    grep -qx "$journey${TAB}kobana" "$S/after.tree" && ok "$journey is under kobana" || bad "$journey is not under kobana"
  done
  # Every other journey keeps the parent it had: a moved journey's children among them.
  cp "$S/before.tree" "$S/expected.tree"
  for journey in $moved; do
    parent="$(grep "^$journey$TAB" "$S/before.tree" | cut -f2)"
    sed "s/^$journey$TAB$parent\$/$journey${TAB}kobana/" "$S/expected.tree" >"$S/expected.tree.next" && mv "$S/expected.tree.next" "$S/expected.tree"
  done
  grep -q "^kobana$TAB" "$S/before.tree" || printf 'kobana\t(root)\n' >>"$S/expected.tree"
  sort "$S/expected.tree" -o "$S/expected.tree"
  if diff "$S/expected.tree" "$S/after.tree" >"$S/tree.diff"; then ok "every other journey has the parent it had ($(wc -l <"$S/after.tree" | tr -d ' ') journeys)"
  else bad "the tree differs from the one expected"; sed 's/^/        | /' "$S/tree.diff"; fi
  grep "${TAB}kia\$" "$S/after.tree" | cut -f1 | sed 's/^/  note  still under kia: /'

  say "4. the counts: every record is filed under the journey it was"
  db counts "$DB2" >"$S/after.counts"
  if diff "$S/before.counts" "$S/after.counts" >"$S/counts.diff"; then ok "every count is equal ($(wc -l <"$S/after.counts" | tr -d ' ') lines)"
  else bad "a count changed"; sed 's/^/        | /' "$S/counts.diff"; fi

  say "5. one deletion preview, not confirmed"
  journey="$PREVIEW"
  grep -q "^$journey$TAB" "$S/after.tree" || { journey="$(printf '%s\n' $moved | tail -1)"; note "no journey $PREVIEW in this copy: previewing $journey"; }
  before="$(db state "$home")"
  run "$TWO" journey delete "$journey"
  shown
  if [ "$RC" = 0 ]; then
    has "the preview says nothing has changed" "Journey '$journey': nothing has changed."
    # The four core kinds, counted straight from the copy, must each be in the preview.
    local held kind n one many
    held="$(db records "$DB2" "$journey")"
    note "the copy holds for $journey: $held"
    for kind in conversations:conversation memories:memory tasks:task attachments:attachment; do
      many="${kind%%:*}"; one="${kind##*:}"
      n="$(printf '%s\n' "$held" | tr ' ' '\n' | sed -n "s/^$many=//p")"
      if [ "$n" = 0 ]; then continue; fi
      if [ "$n" = 1 ]; then has "the preview lists its $one" "  1 $one"; else has "the preview lists its $n $many" "  $n $many"; fi
    done
    note "an extension's rows are not counted here: read the preview for them"
  else
    has "a journey with children is refused, naming them" "has child journeys"
  fi
  same "the preview changed nothing" "$before" "$(db state "$home")"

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
    note "a journey created, moved, or deleted by hand since setup shows here too"
  fi
  if grep -E 'ds11-journeys=[1-9]|ds11-bindings=[1-9]' "$S/real.now" >/dev/null; then bad "a real home holds something this route names ds11-…"; grep -E 'ds11-journeys=[1-9]|ds11-bindings=[1-9]' "$S/real.now" | sed 's/^/        | /'
  else ok "no real home holds a ds11- journey or a ds11-probe binding"; fi
  finish untouched
}

cmd_clean() {
  say "clean"
  case "$S" in
    /tmp/*|/private/tmp/*|"${TMPDIR:-/nonexistent}"*) rm -rf "$S" && ok "removed $S (the copy with it)" ;;
    *) bad "$S is not under /tmp: remove it yourself" ;;
  esac
}

case "${1:-}" in
  probe) cmd_probe ;;
  setup) cmd_setup ;;
  one) cmd_one ;;
  copy) cmd_copy ;;
  two) cmd_two ;;
  untouched) cmd_untouched ;;
  clean) cmd_clean ;;
  *) sed -n '2,18p' "$0"; exit 2 ;;
esac
