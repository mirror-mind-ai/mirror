#!/usr/bin/env bash
# CR250 — the route: records left under names no journey has, listed and filed.
#
# Two parts, with this checkout's own code. Neither touches a real home, and no call
# is paid for: the key is empty, and the config file is the scratch's.
#
#   bash cr250-route.sh                 the Driver's: every step on a scratch home,
#                                       each checked, and the scratch removed
#   bash cr250-route.sh look <home>     the Navigator's: a shell whose `mirror` reads
#                                       a COPY of that home, unpacked from its newest
#                                       archive. The live database is never opened.
#                                       `exit` removes the copy
#
# KEEP=1 leaves the first part's scratch, and says where it is.
#
# What to look for in the second part, which no check can judge:
#   - whether the name, the counts and the title are enough to say where most names'
#     records belong, without opening them;
#   - whether any line reads as advice about where something belongs, and not as where
#     it came from.
set -u
export LC_ALL="${LC_ALL:-en_US.UTF-8}"

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
ROOT="$(cd "$HERE/../../../.." && pwd -P)"
TMP="${TMPDIR:-/tmp}"
S="$(cd "$(mktemp -d "${TMP%/}/cr250-route.XXXXXX")" && pwd -P)"
chmod 700 "$S"

# --- the Navigator's part ------------------------------------------------------

if [ "${1:-}" = "look" ]; then
  HOME_GIVEN="${2:-}"
  ZIP="$(ls -t "$HOME_GIVEN"/backups/memory_*.zip 2>/dev/null | head -1)"
  if [ -z "$HOME_GIVEN" ] || [ -z "$ZIP" ]; then
    rm -rf "$S"
    echo "usage: bash cr250-route.sh look <a mirror home with an archive in backups/>"
    exit 2
  fi
  trap 'rm -rf "$S"; echo "the copy is removed"' EXIT
  COPY="$S/home/.mirror-minds/copy"
  mkdir -p "$COPY" "$S/config" "$S/bin"
  chmod 700 "$S/home" "$S/home/.mirror-minds" "$COPY"
  (cd "$COPY" && unzip -q "$ZIP" memory.db && chmod 600 memory.db) || exit 1
  printf '#!/bin/sh\nexec node "%s/bin/mirror.js" "$@"\n' "$ROOT" >"$S/bin/mirror"
  chmod +x "$S/bin/mirror"
  printf 'PS1="copy> "\nPATH="%s:$PATH"\ncd "%s"\n' "$S/bin" "$S" >"$S/rc"
  cat <<TEXT

A copy of $HOME_GIVEN, as $(basename "$ZIP") holds it. Nothing you do here
reaches the real one.

  1. mirror journey refile
     Read the list. Could you say where most of these belong?
  2. Copy the command under any one group, and run it.
     It says what would change, and changes nothing.
  3. Copy the command that prints, and run it.
  4. mirror journey refile
     That group is gone, and the counts at the top are lower by what you filed.

  exit     leaves, and removes the copy

TEXT
  env -u MIRROR_SESSION_ID BASH_SILENCE_DEPRECATION_WARNING=1 HOME="$S/home" XDG_CONFIG_HOME="$S/config" MIRROR_HOME="$COPY" \
    MIRROR_USER= DB_PATH= MEMORY_DIR= OPENROUTER_API_KEY= MEMORY_ENV=production \
    bash --noprofile --rcfile "$S/rc" -i
  exit 0
fi

# --- the Driver's part ----------------------------------------------------------

FAILED=0
# The real homes, read before HOME is the scratch's: how many lines their
# `front-door.log` files hold for `init` and `journey`, which this route runs. A
# session logging beside it runs neither. Counts only.
REAL_LOGS=("$HOME"/.mirror-minds/*/front-door.log)
real_lines() { cat "${REAL_LOGS[@]}" 2>/dev/null | cut -f3 | grep -cE '^(init|journey)$' || true; }
REAL_BEFORE="$(real_lines)"

export HOME="$S/home" XDG_CONFIG_HOME="$S/config"
mkdir -p "$HOME" "$XDG_CONFIG_HOME"
H="$HOME/.mirror-minds/cr250user"
DB="$H/memory.db"

mirror() { node "$ROOT/bin/mirror.js" "$@"; }
say() { printf '\n%s\n' "$1"; }
ok() { printf '  ok      %s\n' "$1"; }
bad() { printf '  NOT OK  %s\n' "$1"; FAILED=1; }
check() { if [ "$2" = "$3" ]; then ok "$1"; else bad "$1 (expected '$3', got '$2')"; fi; }
has() { if printf '%s\n' "$2" | grep -qF -- "$3"; then ok "$1"; else bad "$1: nothing says '$3'"; fi; }
quote() { sed 's/^/          /'; }
# One value from a database, read-only, through Node's own SQLite.
value() {
  node --no-warnings -e '
    const { DatabaseSync } = require("node:sqlite");
    const db = new DatabaseSync(process.argv[1], { readOnly: true });
    const row = db.prepare(process.argv[2]).get();
    console.log(row ? Object.values(row)[0] : "");
    db.close();' "$1" "$2"
}
# Statements on the scratch database, one per argument: no command files a record
# under a journey that does not exist any more, so the leftovers are written here.
write() {
  node --no-warnings -e '
    const { DatabaseSync } = require("node:sqlite");
    const db = new DatabaseSync(process.argv[1]);
    for (const statement of process.argv.slice(2)) db.exec(statement);
    db.close();' "$DB" "$@"
}
# Every row of the tables a refile can touch, as one hash.
rows() {
  node --no-warnings -e '
    const { DatabaseSync } = require("node:sqlite");
    const db = new DatabaseSync(process.argv[1], { readOnly: true });
    const all = ["conversations", "memories", "tasks", "runtime_sessions", "identity", "exploratory_stories"]
      .map((table) => db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all());
    console.log(require("node:crypto").createHash("sha256").update(JSON.stringify(all)).digest("hex"));
    db.close();' "$DB"
}
archives() { ls "$H/backups" 2>/dev/null | grep -cE '^memory_[0-9]{8}_[0-9]{6}\.zip$' || true; }
# The commands an output prints, one per line, as a person would copy them.
printed() { grep -oE 'mirror journey refile .*' | grep -v '<name>'; }
under() { value "$DB" "SELECT COUNT(*) FROM $1 WHERE journey = '$2'"; }
NOW=2026-11-06T12:00:00Z
memory() { write "INSERT INTO memories (id, memory_type, title, content, journey, conversation_id, created_at) VALUES ('$1', 'note', '$2', 'x', '$3', '$4', '$NOW')"; }
task() { write "INSERT INTO tasks (id, journey, title, created_at, updated_at) VALUES ('$1', '$3', '$2', '$NOW', '$NOW')"; }

echo "CR250 route: $(git -C "$ROOT" rev-parse --short HEAD), Mirror $(node -p 'require(process.argv[1]).version' "$ROOT/package.json"), node $(node --version)"
echo "scratch: $S"

say "1. a scratch home with two journeys, and nothing left over"
env -u MIRROR_HOME -u MIRROR_USER node "$ROOT/bin/mirror.js" init cr250user >/dev/null 2>&1
export MIRROR_HOME="$H" MIRROR_USER= MIRROR_SESSION_ID= DB_PATH= OPENROUTER_API_KEY= MEMORY_ENV=production
mirror journey create kobana --description "Parent journey for the Kobana products." >/dev/null
mirror journey create kobana-billing --description "Billing product of Kobana." --parent kobana >/dev/null
has "the list says there is nothing to place" "$(mirror journey refile)" "Every record in this home is filed under a journey it has, or under none."
CLEAN="$(mirror runtime diagnose)"; CLEAN_EXIT=$?

say "2. records under names no journey has, and what runtime diagnose says of them"
write "INSERT INTO conversations (id, started_at, interface, journey) VALUES ('c-1', '$NOW', 'pi', 'kobana')"
memory m-1 "Invoice numbers restart each year" billing c-1
memory m-2 "Webhook retries back off" kobana-api c-1
task t-1 "Write to the bank about the token" billing
task t-2 "Buy toner" printer
SAID="$(mirror runtime diagnose)"; SAID_EXIT=$?
printf '%s\n' "$SAID" | grep -A1 'records_under' | quote
has "a note gives the counts" "$SAID" "[note] records_under_unknown_journeys: 4 records are filed under 3 names no journey has"
printf '%s\n' "$SAID" | grep -qE 'billing|kobana-api|printer' && bad "it prints a name" || ok "and names none of them"
check "the rest of the report is the same" "$(printf '%s\n' "$SAID" | sed '/^\[note\]/,/^$/d' | cksum)" "$(printf '%s\n' "$CLEAN" | cksum)"
check "and so is the exit code" "$SAID_EXIT" "$CLEAN_EXIT"

say "3. the list"
BEFORE="$(rows)"; MADE="$(archives)"
LIST="$(mirror journey refile)"
printf '%s\n' "$LIST" | quote
has "it groups the names by where their memories came from" "$LIST" "Their memories came from conversations of 'kobana':"
check "nothing changed" "$(rows)" "$BEFORE"

say "4. a rename to one of the names is refused, with the command that clears it"
REFUSED="$(mirror journey rename kobana-billing billing 2>&1)"
printf '%s\n' "$REFUSED" | quote
has "it says the way out" "$REFUSED" 'mirror journey refile billing --to <slug>'

say "5. filed under the journey it is for: what would change, and then the change"
SHOWN="$(mirror journey refile billing --to kobana-billing)"
printf '%s\n' "$SHOWN" | quote
check "showing it changed nothing" "$(rows)" "$BEFORE"
check "and made no archive" "$(archives)" "$MADE"
FILED="$(eval "$(printf '%s\n' "$SHOWN" | printed)")"
printf '%s\n' "$FILED" | quote
check "the memory and the task are under kobana-billing" "$(under memories kobana-billing)$(under tasks kobana-billing)" "11"
check "and nothing is under the name" "$(under memories billing)$(under tasks billing)" "00"
check "one archive was made" "$(archives)" "$((MADE + 1))"
ARCHIVE="$(printf '%s\n' "$FILED" | sed -n 's/^Archive: \(.*\) (verified)$/\1/p')"
[ -f "$ARCHIVE" ] && ok "where the receipt says" || bad "the receipt names no archive that is there"
RENAMED="$(mirror journey rename kobana-billing billing 2>&1)"
has "and now the rename goes through" "$RENAMED" "Renamed journey 'kobana-billing' to 'billing'."

say "6. names a shell or a parser would trip on, filed by the commands as printed"
memory m-3 "x" "slug or null" c-1
memory m-4 "x" "it''s; touch PWNED" c-1
memory m-5 "x" "--help" c-1
PASTE="$(mirror journey refile | printed | head -1)"
printf '%s\n' "$PASTE" | quote
eval "$(cd "$S" && eval "$PASTE" | printed)" >/dev/null
check "all four of that group are under kobana" "$(under memories kobana)" "4"
[ -e "$S/PWNED" ] || [ -e PWNED ] && bad "a name ran as a command" || ok "and no name ran as a command"

say "7. what only a journey can have"
write "INSERT INTO exploratory_stories (id, journey, title, created_at, updated_at) VALUES ('e-1', 'printer', 'x', '$NOW', '$NOW')"
BEFORE="$(rows)"; MADE="$(archives)"
NONE="$(mirror journey refile printer --to-none --apply 2>&1)"
printf '%s\n' "$NONE" | quote
has "it is refused under none, in words" "$NONE" "Error: nothing was refiled: 'printer' holds 1 explorer story, which only a journey can have."
check "nothing changed, and no archive was made" "$(rows) $(archives)" "$BEFORE $MADE"

say "8. a journey created under a name that already carries records"
CREATED="$(mirror journey create printer --description "The office printer and its supplies.")"
printf '%s\n' "$CREATED" | quote
has "it says what it took" "$CREATED" "It took what was already filed under that name: 1 task and 1 explorer story."
has "and nothing is left over" "$(mirror journey refile)" "Every record in this home is filed under a journey it has, or under none."

say "9. the archive of step 5, restored in a copy of the home by the troubleshooting guide's steps"
R="$S/restored-home"
cp -R "$H" "$R"
at_restored() { MIRROR_HOME="$R" node "$ROOT/bin/mirror.js" "$@"; }
(
  cd "$R" || exit 1
  mkdir before-restore || exit 1
  mv memory.db* before-restore/ || exit 1
  unzip -q "backups/$(basename "$ARCHIVE")" memory.db || exit 1
  chmod 600 memory.db
) && ok "the database is moved aside, and the archive's unzipped in its place" || bad "the guide's steps did not run to their end"
has "the names are back as they were before the first refile" "$(at_restored journey refile)" "4 records are filed under 3 names no journey has."
has "and so is the journey that was renamed" "$(at_restored journeys)" "kobana-billing"

say "10. the real homes, and the scratch"
check "no command of this route left a line in a real home's front-door.log" "$(real_lines)" "$REAL_BEFORE"
if [ "${KEEP:-0}" = "1" ]; then echo "  kept: $S"; else rm -rf "$S" && echo "  removed"; fi

echo
if [ "$FAILED" = "0" ]; then echo "CR250 route: every step is ok"; else echo "CR250 route: at least one step is NOT OK"; fi
exit "$FAILED"
