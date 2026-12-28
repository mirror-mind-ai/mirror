#!/usr/bin/env bash
# CR226 and CR227 — the Navigator's route: what a journey's deletion takes, and
# where the copies are that still hold it.
#
# One run, on a scratch home, with this checkout's own code. Nothing touches a
# real home, and no call is paid for: the key is empty, and the config file is
# the scratch's. The scratch home's `backups/` is a link into a scratch folder
# named `synced/`, as a person's can be into Dropbox.
#
#   bash cr227-route.sh          run the steps, and remove the scratch
#   KEEP=1 bash cr227-route.sh   leave the scratch, and say where it is
#
# Each step says what it expects and prints `ok` or `NOT OK`. The run exits 1 if
# any step is not ok. Steps 3 and 4 also print what Mirror printed: the words are
# yours to judge, and no check can.
#
# What to look for:
#   3  the preview counts five consolidations, promises that ONE change stays, and
#      names the folder the snapshot really lands in, outside the home
#   4  the deletion does what the preview said, and the receipt names the snapshot
#   5  a proposal drawn from the deleted journey can no longer be applied
#   6  `runtime diagnose` says where `backups/` leads, and its verdict is the same
#   7  no command of this route left a line in a real home's `front-door.log`
set -u
export LC_ALL=C

# The real homes, read before HOME is the scratch's: how many lines their
# `front-door.log` files hold for `init`, `seed`, and `consolidate`, which this
# route runs and a session logging beside it does not. Counts only.
REAL_LOGS=("$HOME"/.mirror-minds/*/front-door.log)
[ -n "${MIRROR_HOME:-}" ] && REAL_LOGS+=("$MIRROR_HOME/front-door.log")
real_lines() { cat "${REAL_LOGS[@]}" 2>/dev/null | cut -f3 | grep -cE '^(init|seed|consolidate)$' || true; }
REAL_BEFORE="$(real_lines)"

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
ROOT="$(cd "$HERE/../../../.." && pwd -P)"
TMP="${TMPDIR:-/tmp}"
S="$(cd "$(mktemp -d "${TMP%/}/cr227-route.XXXXXX")" && pwd -P)"
FAILED=0

export HOME="$S/home" XDG_CONFIG_HOME="$S/config"
mkdir -p "$HOME" "$XDG_CONFIG_HOME" "$S/synced"
USER1=cr227user
H="$HOME/.mirror-minds/$USER1"
DB="$H/memory.db"

mirror() { node "$ROOT/bin/mirror.js" "$@"; }
say() { printf '\n%s\n' "$1"; }
ok() { printf '  ok      %s\n' "$1"; }
bad() { printf '  NOT OK  %s\n' "$1"; FAILED=1; }
check() { if [ "$2" = "$3" ]; then ok "$1"; else bad "$1 (expected '$3', got '$2')"; fi; }
has() { if printf '%s\n' "$2" | grep -qxF -- "$3"; then ok "$1"; else bad "$1: no line '$3'"; fi; }
quote() { sed 's/^/          /'; }
# Every row of a query, one per line, through Node's own SQLite.
value() {
  node --no-warnings -e '
    const { DatabaseSync } = require("node:sqlite");
    const db = new DatabaseSync(process.argv[1], { readOnly: true });
    for (const row of db.prepare(process.argv[2]).all()) console.log(Object.values(row).join(" "));
    db.close();' "$DB" "$1"
}

# The version is read from package.json: no `mirror` command runs before the
# scratch home is the one it would open.
echo "CR226 and CR227 route: $(git -C "$ROOT" rev-parse --short HEAD), Mirror $(node -p 'require(process.argv[1]).version' "$ROOT/package.json"), node $(node --version)"
echo "scratch: $S"

say "1. a scratch home whose backups/ is a link into synced/, with a file of your own there"
env -u MIRROR_HOME -u MIRROR_USER node "$ROOT/bin/mirror.js" init "$USER1" >/dev/null 2>&1
export MIRROR_HOME="$H" MIRROR_USER= MIRROR_SESSION_ID= DB_PATH= OPENROUTER_API_KEY= MEMORY_ENV=production
rm -rf "$H/backups" && ln -s "$S/synced" "$H/backups"
echo "my own notes" >"$S/synced/notes.txt"
mirror seed >/dev/null 2>&1
OLDER="$(ls "$S/synced" | grep -E '^memory_[0-9]{8}_[0-9]{6}\.zip$')"
check "the first write archived the home, through the link" "$(printf '%s\n' "$OLDER" | grep -c .)" "1"
MINE="$(cksum <"$S/synced/notes.txt")"
OLDER_HASH="$(cksum <"$S/synced/$OLDER")"
sleep 1 # an archive's name carries whole seconds: the journeys begin in a later one

say "2. two journeys, their memories, and six consolidations"
for j in doomed keeper; do mirror journey create "$j" --description "A journey of this route." >/dev/null; done
node --no-warnings -e '
  const { DatabaseSync } = require("node:sqlite");
  const db = new DatabaseSync(process.argv[1]);
  const now = new Date().toISOString();
  const memory = db.prepare("INSERT INTO memories (id, memory_type, title, content, context, journey, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)");
  memory.run("doomed-1", "insight", "one", "x", null, "doomed", now);
  memory.run("doomed-2", "insight", "two", "x", null, "doomed", now);
  memory.run("keeper-1", "insight", "three", "x", null, "keeper", now);
  memory.run("doomed-m", "insight", "[merged] one", "x", "Merged from: doomed-1, doomed-2", "doomed", now);
  const proposal = db.prepare("INSERT INTO consolidations (id, action, proposal, source_memory_ids, target_layer, target_key, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  const add = (id, action, status, sources, words, layer = null, key = null) =>
    proposal.run(id, action, words, JSON.stringify(sources), layer, key, status, now);
  add("pend-doomed", "identity_update", "pending", ["doomed-1"], "WORDS-OF-THE-DOOMED", "ego", "behavior");
  add("pend-both", "merge", "pending", ["keeper-1", "doomed-1"], "x");
  add("turned-down", "shadow_observation", "rejected", ["doomed-2"], "x");
  add("merged-in-it", "merge", "accepted", ["doomed-1", "doomed-2"], "x");
  add("of-keeper", "merge", "pending", ["keeper-1"], "x");
  add("accept-me", "identity_update", "pending", ["doomed-2"], "A CHANGE I ACCEPTED", "ego", "behavior");
  db.close();' "$DB"
mirror consolidate apply accept-me >/dev/null && ok "one is accepted by Mirror itself, into ego/behavior" || bad "consolidate apply failed"
mirror backup >/dev/null
check "a second archive holds the journeys" "$(ls "$S/synced" | grep -cE '^memory_[0-9]{8}_[0-9]{6}\.zip$')" "2"

say "3. mirror journey delete doomed, the first run"
PREVIEW="$(mirror journey delete doomed)"
printf '%s\n' "$PREVIEW" | quote
has "it counts the five drawn from doomed's memories, and not keeper's" "$PREVIEW" "  5 consolidations drawn from its memories"
has "it promises that one change stays: the merge filed under doomed goes with it" "$PREVIEW" \
  "  1 accepted consolidation already changed your identity or another journey's memories. That change stays."
has "it names the folder the snapshot really lands in" "$PREVIEW" \
  "Mirror first takes a snapshot of the whole database, in $S/synced, and never removes it."
has "it says that folder is outside the home" "$PREVIEW" "That folder is outside this home: its backups/ leads there."
has "it counts the archive made since doomed began, and not the older one" "$PREVIEW" \
  "1 archive made there since this journey began holds it too. It is removed 30 days after it was made."
check "nothing has changed yet" "$(value "SELECT COUNT(*) FROM consolidations")" "6"

say "4. the command it printed"
DIGEST="$(printf '%s\n' "$PREVIEW" | sed -nE 's/^  mirror journey delete doomed --confirm ([0-9a-f]{64})$/\1/p')"
RECEIPT="$(mirror journey delete doomed --confirm "$DIGEST")"
printf '%s\n' "$RECEIPT" | tail -4 | quote
SNAPSHOT="$(printf '%s\n' "$RECEIPT" | sed -nE 's/^Snapshot: (.+) \([0-9.]+ MB\)$/\1/p')"
check "the receipt names a snapshot in synced/" "$(dirname "$SNAPSHOT")" "$S/synced"
[ -f "$SNAPSHOT" ] && ok "and it is there" || bad "no file at '$SNAPSHOT'"
check "only keeper's consolidation is left" "$(value "SELECT id FROM consolidations")" "of-keeper"
check "only keeper's memory is left" "$(value "SELECT id FROM memories")" "keeper-1"
mirror identity get ego behavior | grep -q "A CHANGE I ACCEPTED" \
  && ok "the change you had accepted is still in ego/behavior" || bad "the accepted change is gone"
check "your own file is as it was" "$(cksum <"$S/synced/notes.txt")" "$MINE"
check "and so is the older archive" "$(cksum <"$S/synced/$OLDER")" "$OLDER_HASH"

say "5. the proposal that was still pending over doomed's memory"
mirror consolidate apply pend-doomed >/dev/null 2>&1 && bad "it could still be applied" || ok "it can no longer be applied"
mirror identity get ego behavior | grep -q "WORDS-OF-THE-DOOMED" \
  && bad "the deleted journey's words are in ego/behavior" || ok "and its words are not in ego/behavior"

say "6. mirror runtime diagnose, with the link and without it"
LINKED="$(mirror runtime diagnose)"; LINKED_EXIT=$?
printf '%s\n' "$LINKED" | grep -A1 '^\[note\]' | quote
has "it names the folder, as a note" "$LINKED" "[note] backups_outside_home: this home's backups/ leads to $S/synced, outside the home"
rm "$H/backups" && mkdir -m 700 "$H/backups" && cp -p "$S"/synced/memory_*.zip "$H/backups/"
OWN="$(mirror runtime diagnose)"; OWN_EXIT=$?
printf '%s\n' "$OWN" | grep -q '^\[note\]' && bad "a folder of the home's own is noted" || ok "with a folder of the home's own, it says nothing of it"
check "the rest of the report is the same" \
  "$(printf '%s\n' "$LINKED" | sed '/^\[note\]/,/^$/d' | cksum)" "$(printf '%s\n' "$OWN" | cksum)"
check "and so is the exit code" "$LINKED_EXIT" "$OWN_EXIT"

say "7. the real homes, and the scratch"
check "no command of this route left a line in a real home's front-door.log" "$(real_lines)" "$REAL_BEFORE"
if [ "${KEEP:-0}" = "1" ]; then
  echo "  kept: $S"
else
  rm -rf "$S" && echo "  removed"
fi

echo
if [ "$FAILED" = "0" ]; then echo "CR226 and CR227 route: every step is ok"; else echo "CR226 and CR227 route: at least one step is NOT OK"; fi
exit "$FAILED"
