#!/usr/bin/env bash
# CR233 — the Navigator's route: what Mirror copies, and when it archives.
#
# One run, on a scratch home, with this checkout's own code. Nothing touches a
# real home, and no call is paid for: the key is empty, and the config file is
# the scratch's. The hooks are the plugin's own, `plugins/mirror-mind/hooks/`,
# the scripts Claude Code runs. MIRROR_BIN, their documented override, names
# this checkout's `mirror-hook`, so no installed Mirror is reached.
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
#   5  that archive restores into another home by the troubleshooting guide's
#      steps, and Mirror reads there what was written before it
#   6  a session's end closes the session and makes no archive, though one is
#      due, and the next write makes it
#   7  with a `backups/` that cannot be written, a prompt is still logged, and
#      `runtime diagnose` says the archive is overdue
#   8  no command of this route left a line in a real home's `front-door.log`
set -u
export LC_ALL=C

# The real homes, read before HOME is the scratch's: how many lines their
# `front-door.log` files hold for `init`, `seed`, and `identity`, which this
# route runs and a session logging beside it does not. Counts only.
REAL_LOGS=("$HOME"/.mirror-minds/*/front-door.log)
[ -n "${MIRROR_HOME:-}" ] && REAL_LOGS+=("$MIRROR_HOME/front-door.log")
real_lines() { cat "${REAL_LOGS[@]}" 2>/dev/null | cut -f3 | grep -cE '^(init|seed|identity)$' || true; }
REAL_BEFORE="$(real_lines)"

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

mkdir -p "$S/bin"
ln -s "$ROOT/bin/mirror-hook.js" "$S/bin/mirror-hook"
export MIRROR_BIN="$S/bin"

mirror() { node "$ROOT/bin/mirror.js" "$@"; }
hook() { bash "$ROOT/plugins/mirror-mind/hooks/$1.sh"; }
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

# The version is read from package.json: no `mirror` command runs before the
# scratch home is the one it would open.
echo "CR233 route: $(git -C "$ROOT" rev-parse --short HEAD), Mirror $(node -p 'require(process.argv[1]).version' "$ROOT/package.json"), node $(node --version)"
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
[ ! -s "$H/hooks.log" ] && ok "the hooks ran this checkout's entry: hooks.log holds no complaint" \
  || bad "the hooks wrote to hooks.log: $(tail -1 "$H/hooks.log" | cut -c1-120)"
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

say "5. the second archive, restored into another home by the troubleshooting guide's steps"
# A copy of the scratch home, so steps 6 and 7 go on in the first. The commands
# are the guide's, "Recovery: restore a dated archive", in its order.
NAME="$(archives | tail -1)"
R="$S/restored-home"
cp -R "$H" "$R"
at_restored() { MIRROR_HOME="$R" node "$ROOT/bin/mirror.js" "$@"; }
(cd "$R" && at_restored runtime backup --verify "backups/$NAME" 2>&1 | grep -q "Verification result: valid") \
  && ok "mirror runtime backup --verify says the archive is valid" || bad "the archive did not verify"
(
  cd "$R" || exit 1
  mkdir before-restore || exit 1
  mv memory.db* before-restore/ || exit 1
  unzip -q "backups/$NAME" memory.db || exit 1
  chmod 600 memory.db
) && ok "the database is moved aside, and the archive's unzipped in its place" \
  || bad "the guide's steps did not run to their end"
[ -f "$R/before-restore/memory.db" ] && ok "what was replaced is kept in before-restore/" \
  || bad "before-restore/ does not hold the database that was replaced"
# The guide's proof: Mirror itself reads the restored home.
at_restored journeys >/dev/null 2>&1 && ok "Mirror opens the restored home (mirror journeys)" \
  || bad "mirror journeys failed on the restored home"
check "the change of step 3 is there (mirror identity get)" \
  "$(at_restored identity get ego cr233-probe 2>/dev/null | grep -c 'Written before the second archive')" "1"
check "and the two turns of step 2" "$(value "$R/memory.db" "SELECT COUNT(*) FROM messages")" "4"
check "and not the prompt that was about to be written" \
  "$(value "$R/memory.db" "SELECT COUNT(*) FROM messages WHERE content LIKE '%second archive%'")" "0"

say "6. the session's end, with an archive due"
# 21 hours: the next write would archive the home. A session's end is the one
# write a runtime may cut short (Codex 1 s, Grok 1.5 s), so it leaves that to
# the write after it.
age_archives 21
printf '{"session_id":"cr233"}' | hook log-session-end
check "the session is closed" "$(value "$H/memory.db" "SELECT COUNT(*) FROM conversations WHERE ended_at IS NOT NULL")" "1"
check "its end made no archive, though one was due" "$(archives_logged)" "2"
check "and ran no backup command" "$(cut -f3 "$H/front-door.log" | grep -c '^backup$' || true)" "0"
prompt cr233c "the first prompt of the next session"
check "the next write made the archive" "$(archives_logged)" "3"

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

say "8. the real homes, and the scratch"
check "no command of this route left a line in a real home's front-door.log" "$(real_lines)" "$REAL_BEFORE"
if [ "${KEEP:-0}" = "1" ]; then
  echo "  kept: $S"
else
  rm -rf "$S" && echo "  removed"
fi

echo
if [ "$FAILED" = "0" ]; then echo "CR233 route: every step is ok"; else echo "CR233 route: at least one step is NOT OK"; fi
exit "$FAILED"
