#!/usr/bin/env bash
# CR233 — the Navigator's route: what Mirror copies, and when it archives.
#
# One run, on a scratch home, with this checkout's own code. Nothing touches a
# real home, and no call is paid for: the key is empty, and the config file is
# the scratch's. The hooks are the tree-form wrappers under `.claude/hooks/`,
# which run this checkout's `mirror-hook`, the way Claude Code runs them here.
#
#   bash cr233-route.sh          run the eight steps, and remove the scratch
#   KEEP=1 bash cr233-route.sh   leave the scratch, and say where it is
#
# Each step says what it expects and prints `ok` or `NOT OK`. The run exits 1 if
# any step is not ok.
#
# What to look for:
#   2  a prompt and its reply are logged, and the copy of the database is as it was
#   3  a command that changes what a person wrote still takes the copy
#   4  an archive 21 hours old is followed by another; one 19 hours old is not
#   5  that archive restores, and holds what was written before it
#   6  a session's end makes no archive
#   7  with a `backups/` that cannot be written, a prompt is still logged, and
#      `runtime diagnose` says the archive is overdue
set -u
export LC_ALL=C

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
ROOT="$(cd "$HERE/../../../.." && pwd -P)"
TMP="${TMPDIR:-/tmp}"
S="$(mktemp -d "${TMP%/}/cr233-route.XXXXXX")"
FAILED=0

export HOME="$S/home" XDG_CONFIG_HOME="$S/config"
mkdir -p "$HOME" "$XDG_CONFIG_HOME"
USER1=cr233user
H="$HOME/.mirror-minds/$USER1"
B="$H/backups"
COPY="$B/frontdoor-pre-write-backup.db"

mirror() { node "$ROOT/bin/mirror.js" "$@"; }
hook() { bash "$ROOT/.claude/hooks/$1.sh"; }
say() { printf '\n%s\n' "$1"; }
ok() { printf '  ok      %s\n' "$1"; }
bad() { printf '  NOT OK  %s\n' "$1"; FAILED=1; }
check() { if [ "$2" = "$3" ]; then ok "$1"; else bad "$1 (expected '$3', got '$2')"; fi; }

archives() { ls "$B" 2>/dev/null | grep -E '^memory_[0-9]{8}_[0-9]{6}\.zip$' || true; }
archive_count() { archives | grep -c . || true; }
copy_hash() { [ -f "$COPY" ] && cksum <"$COPY" || echo none; }
# One value from a database, read-only, through Node's own SQLite.
value() {
  node --no-warnings -e '
    const { DatabaseSync } = require("node:sqlite");
    const db = new DatabaseSync(process.argv[1], { readOnly: true });
    const row = db.prepare(process.argv[2]).get();
    console.log(row ? Object.values(row)[0] : "");
    db.close();' "$1" "$2"
}
# Set every archive back by so many hours: the rule reads the file time, not the name.
age_archives() {
  node -e '
    const fs = require("node:fs"), path = require("node:path");
    const at = new Date(Date.now() - Number(process.argv[2]) * 3600 * 1000);
    for (const name of fs.readdirSync(process.argv[1])) {
      if (/^memory_\d{8}_\d{6}\.zip$/.test(name)) fs.utimesSync(path.join(process.argv[1], name), at, at);
    }' "$B" "$1"
}
prompt() { printf '{"session_id":"%s","prompt":"%s"}' "$1" "$2" | hook log-user-prompt; }
reply() { printf '{"session_id":"%s","last_assistant_message":"%s"}' "$1" "$2" | hook log-assistant-reply; }
archives_logged() { grep -c "$(printf '\t')archive made=" "$H/front-door.log" 2>/dev/null || true; }

echo "CR233 route: $(git -C "$ROOT" rev-parse --short HEAD), Mirror $(mirror --version 2>/dev/null | head -1), node $(node --version)"
echo "scratch: $S"

say "1. a scratch home, initialized and seeded, with no key"
env -u MIRROR_HOME -u MIRROR_USER node "$ROOT/bin/mirror.js" init "$USER1" >/dev/null 2>&1
export MIRROR_HOME="$H" MIRROR_USER= DB_PATH= OPENROUTER_API_KEY= MEMORY_ENV=production
mirror seed >/dev/null 2>&1
check "the first write archived the home" "$(archive_count)" "1"
[ -f "$COPY" ] && ok "seed took the copy" || bad "seed took no copy"
COPY_AFTER_SEED="$(copy_hash)"

say "2. two turns, logged through the hooks"
prompt cr233 "the first prompt"
reply cr233 "the first reply"
prompt cr233 "the second prompt"
reply cr233 "the second reply"
check "both prompts and both replies are in the home" "$(value "$H/memory.db" "SELECT COUNT(*) FROM messages")" "4"
check "the copy of the database is as it was" "$(copy_hash)" "$COPY_AFTER_SEED"
check "and there is no second archive" "$(archive_count)" "1"

say "3. a command that changes what a person wrote"
mirror identity set ego cr233-probe --content "# Written before the second archive" >/dev/null
[ "$(copy_hash)" != "$COPY_AFTER_SEED" ] && ok "identity set took a new copy" || bad "identity set took no copy"

say "4. an archive 21 hours old, then one 19 hours old"
age_archives 21
prompt cr233 "the prompt that made the second archive"
check "a logged prompt made the second archive" "$(archive_count)" "2"
check "and front-door.log names it, with the seconds it took" "$(archives_logged)" "2"
grep "$(printf '\t')archive made=" "$H/front-door.log" | tail -1 | cut -f3,6 | sed 's/^/          /'
age_archives 19
prompt cr233 "a prompt that archives nothing"
check "at 19 hours a prompt makes none" "$(archive_count)" "2"

say "5. the second archive, verified and restored"
NEWEST="$B/$(archives | tail -1)"
mirror runtime backup --verify "$NEWEST" 2>&1 | grep -q "Verification result: valid" \
  && ok "runtime backup --verify says it is valid" || bad "the archive did not verify"
mkdir -p "$S/restored"
(cd "$S/restored" && unzip -q "$NEWEST" memory.db)
check "it holds the two turns of step 2" "$(value "$S/restored/memory.db" "SELECT COUNT(*) FROM messages")" "4"
check "and the change of step 3" "$(value "$S/restored/memory.db" "SELECT COUNT(*) FROM identity WHERE key = 'cr233-probe'")" "1"
check "and not the prompt that was about to be written" \
  "$(value "$S/restored/memory.db" "SELECT COUNT(*) FROM messages WHERE content LIKE '%second archive%'")" "0"

say "6. the session's end"
printf '{"session_id":"cr233"}' | hook log-session-end
check "a session's end makes no archive" "$(archive_count)" "2"
check "and runs no backup command" "$(cut -f3 "$H/front-door.log" | grep -c '^backup$' || true)" "0"

say "7. a backups folder that cannot be written, and an archive three days old"
age_archives 72
chmod 500 "$B"
BEFORE="$(value "$H/memory.db" "SELECT COUNT(*) FROM messages")"
prompt cr233b "a prompt logged though nothing can be archived"
prompt cr233b "and another, the same day"
chmod 700 "$B"
check "both prompts are logged all the same" "$(value "$H/memory.db" "SELECT COUNT(*) FROM messages")" "$((BEFORE + 2))"
check "the archive that could not be made is one line, for two prompts" "$(grep -c 'archive_failed reason=' "$H/front-door.log" || true)" "1"
check "and it is not an error line" "$(grep 'archive_failed reason=' "$H/front-door.log" | cut -f2)" "INFO"
mirror runtime diagnose 2>&1 | grep -q "archive_overdue" \
  && ok "runtime diagnose reports archive_overdue" || bad "runtime diagnose did not report archive_overdue"
mirror runtime diagnose 2>&1 | grep -A1 "archive_overdue" | sed 's/^/          /' | cut -c1-200

say "8. the scratch"
if [ "${KEEP:-0}" = "1" ]; then
  echo "  kept: $S"
else
  rm -rf "$S" && echo "  removed"
fi

echo
if [ "$FAILED" = "0" ]; then echo "CR233 route: every step is ok"; else echo "CR233 route: at least one step is NOT OK"; fi
exit "$FAILED"
