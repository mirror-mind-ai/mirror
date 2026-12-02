#!/usr/bin/env bash
# CV9.DS11.US2's Navigator route: rename a journey from the CLI, on a scratch home and
# on a copy of a real one. See test-guide.md.
#
# Written so far: the measurement the plan starts with (plan.md, amendment 8). `one`,
# `copy`, and `two` are written in the story's last slice.
#
#   bash route.sh probe      version, binary, date, the clone's commit, and what the scratch holds
#   bash route.sh setup      a scratch HOME, a seeded scratch Mirror home, a journey with two open sessions, the real homes' baseline
#   bash route.sh stale      what each writer does with a slug that names no journey; it records and judges nothing
#   bash route.sh untouched  the real homes and the real configuration against setup's baseline
#   bash route.sh clean      remove the scratch directory
#
# Variables:
#   DS11_SCRATCH   the scratch directory   (default /tmp/ds11-us2-route)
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
#   - Everything the route makes is named `ds11-…`, so `untouched` can look for those
#     names in the real homes. It also compares each real home's journey tree with
#     setup's baseline: a tree changes only when a journey is created, moved, renamed,
#     or deleted, never when a runtime logs a session.
#   - The real homes are read with Node, read-only.
# macOS has bash 3.2 and no `timeout`: nothing here waits on a model or a network.

set -uo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
CHECKOUT="$(cd "$HERE/../../../../../.." && pwd)"
S="${DS11_SCRATCH:-/tmp/ds11-us2-route}"
H="$S/home"
REAL_HOME="$HOME"

ONE=ds11          # the scratch home: $H/.mirror-minds/ds11
DB1="$H/.mirror-minds/$ONE/memory.db"
REAL=ds11-real    # a journey that stands for one just renamed
GONE=ds11-gone    # a slug no journey has: the old slug, after a rename
FAILED=0
OUT=""
RC=0
SESSION=""        # the session a command names; empty for the others
SEEN=""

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
exits() { if [ "$RC" = "$1" ]; then ok "exit $1"; else bad "exit $RC, expected $1"; shown; fi; }
has()   { if printf '%s\n' "$OUT" | grep -qF -- "$2"; then ok "$1"; else bad "$1 (expected: $2)"; shown; fi; }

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

write_helper() {
  cat >"$S/db.mjs" <<'EOF'
// The route's reads and calls. Reads open the database read-only.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const [command, ...args] = process.argv.slice(2);
const sha = (text) => createHash("sha256").update(text).digest("hex");
const read = (path) => new DatabaseSync(path, { readOnly: true });
const all = (db, sql, ...params) => db.prepare(sql).all(...params);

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
  const tables = all(db, "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'memories_fts%' ORDER BY name").map((row) => String(row.name));
  const lines = [];
  for (const table of tables) {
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
    db.close();
    console.log(`home\t${name}\tjourneys=${journeys.length}\ttree=${sha(journeys.join("\n")).slice(0, 16)}\tds11-journeys=${ours}`);
  }
} else {
  console.error(`unknown: ${command}`);
  process.exit(2);
}
EOF
}

real_fingerprint() { db real "$REAL_HOME/.mirror-minds" "${XDG_CONFIG_HOME:-$REAL_HOME/.config}/mirror/env"; }

cmd_probe() {
  say "probe ($(date '+%Y-%m-%d %H:%M %Z'))"
  ok "node: $(command -v node) ($(node --version))"
  ok "clone: $CHECKOUT at $(git -C "$CHECKOUT" rev-parse --short HEAD) on $(git -C "$CHECKOUT" rev-parse --abbrev-ref HEAD)"
  ok "mirror: $CHECKOUT/bin/mirror.js, version $(node -p "require('$CHECKOUT/package.json').version")"
  if [ -n "$(git -C "$CHECKOUT" status --porcelain)" ]; then note "the clone has uncommitted changes"; else ok "the clone's working tree is clean"; fi
  ok "scratch: $S"
  if [ -f "$DB1" ]; then ok "the scratch home exists ($H/.mirror-minds/$ONE)"; else note "no scratch home yet: bash route.sh setup"; fi
  if [ -f "$S/real.baseline" ]; then ok "the real homes' baseline is recorded"; else note "no baseline yet: bash route.sh setup"; fi
}

cmd_setup() {
  say "setup in $S"
  [ -e "$S" ] && { bad "$S exists: bash route.sh clean first"; return 1; }
  mkdir -p "$H/.config"
  chmod 700 "$S" "$H"
  write_helper
  real_fingerprint >"$S/real.baseline" && ok "the real homes and configuration are recorded ($(grep -c '^home' "$S/real.baseline") home(s))"
  mirror_as "$ONE" init "$ONE" >"$S/init.out" 2>&1 || { bad "init failed (see $S/init.out)"; return 1; }
  mirror_as "$ONE" seed >"$S/seed.out" 2>&1 || { bad "seed failed (see $S/seed.out)"; return 1; }
  guard "$ONE"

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
  if grep -E 'ds11-journeys=[1-9]' "$S/real.now" >/dev/null; then bad "a real home holds a ds11- journey"; grep -E 'ds11-journeys=[1-9]' "$S/real.now" | sed 's/^/        | /'
  else ok "no real home holds a ds11- journey"; fi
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
  untouched) cmd_untouched ;;
  clean) cmd_clean ;;
  *) sed -n '2,13p' "$0"; exit 2 ;;
esac
