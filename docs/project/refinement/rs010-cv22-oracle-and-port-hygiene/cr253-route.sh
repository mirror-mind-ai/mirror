#!/usr/bin/env bash
# CR253 — the Navigator's route: a journey deleted from its own session, as a person
# lives it. No script can say whether the agent stops where it should, or whether the
# preview reads as complete.
#
#   bash cr253-route.sh
#
# It makes a scratch home with a journey that has records, opens Pi with that journey
# loaded, and when Pi is closed says what is left and removes the home. Pi is yours, with
# your model and your login. `mirror` inside it is this checkout's, and the only home it
# can reach is the scratch one. Mirror itself pays for nothing: its key is empty.
#
# In Pi, once the journey is loaded:
#   1. ask for the journey to be deleted, in your own words;
#   2. read what it shows, and answer yes in your next message;
#   3. leave Pi with ctrl+d.
#
# Pass: it shows the preview and stops by itself, and after your yes the journey is gone
#   at the first try.
# Fail: it deletes in the same turn, asks you twice, or shows a line you need explained.
set -u
export LC_ALL="${LC_ALL:-en_US.UTF-8}"

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
ROOT="$(cd "$HERE/../../../.." && pwd -P)"
TMP="${TMPDIR:-/tmp}"
S="$(cd "$(mktemp -d "${TMP%/}/cr253-route.XXXXXX")" && pwd -P)"
chmod 700 "$S"
trap 'rm -rf "$S"; echo "the scratch home is removed"' EXIT
H="$S/home/.mirror-minds/cr253user"
DB="$H/memory.db"

# Every variable that could name a real home is set, because configuration never
# overrides one that is.
scratch() {
  env -u PI_SESSION_FILE -u PI_SESSION_ID -u PI_CODING_AGENT -u PI_MODEL -u PI_PROVIDER -u PI_REASONING_LEVEL \
    PATH="$S/bin:$PATH" MIRROR_HOME="$H" MIRROR_USER=cr253user DB_PATH= MEMORY_DIR= MEMORY_PROD_DIR= \
    MEMORY_ENV=production MIRROR_SESSION_ID= OPENROUTER_API_KEY= "$@"
}
# value <statement> [<database>]: one value, read-only.
value() {
  node --no-warnings -e '
    const { DatabaseSync } = require("node:sqlite");
    const db = new DatabaseSync(process.argv[1], { readOnly: true });
    console.log(Object.values(db.prepare(process.argv[2]).get())[0]);' "${2:-$DB}" "$1"
}

mkdir -p "$S/home" "$S/bin" "$S/sessions"
printf '#!/bin/sh\nexec node "%s/bin/mirror.js" "$@"\n' "$ROOT" >"$S/bin/mirror"
chmod +x "$S/bin/mirror"
env HOME="$S/home" XDG_CONFIG_HOME="$S/config" MIRROR_HOME= MIRROR_USER= DB_PATH= MEMORY_DIR= \
  node "$ROOT/bin/mirror.js" init cr253user >/dev/null 2>&1
scratch mirror journey create office-move \
  --description "Moving the office to the smaller place downtown by March." >/dev/null
scratch mirror tasks add "Call the movers" --journey office-move >/dev/null
scratch mirror tasks add "Give notice on the old lease" --journey office-move >/dev/null
node --no-warnings -e '
  const { DatabaseSync } = require("node:sqlite");
  const db = new DatabaseSync(process.argv[1]);
  const now = "2026-12-01T10:00:00Z";
  db.prepare("INSERT INTO conversations (id, title, started_at, ended_at, interface, journey) VALUES (?, ?, ?, ?, ?, ?)")
    .run("c-move", "Which place downtown", now, now, "pi", "office-move");
  for (const [at, said] of ["The small one has better light.", "It is also closer to the station."].entries())
    db.prepare("INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES (?, ?, ?, ?, ?)")
      .run("m-" + at, "c-move", at ? "assistant" : "user", said, now);
  db.prepare("INSERT INTO memories (id, conversation_id, memory_type, layer, title, content, journey, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run("e-move", "c-move", "decision", "ego", "The small place downtown", "We take the small place, for the light.", "office-move", now);
' "$DB"
# Pi runs in a folder of its own, as it does for whoever installed Mirror, and not in the
# checkout, which `build load` guards. It loads this checkout as a package, and not the
# installed one beside it (CR177).
mkdir -p "$S/project/.pi"
printf '{\n  "packages": [{ "source": "%s", "skills": [], "extensions": [] }, "%s"]\n}\n' \
  "$(npm root -g 2>/dev/null)/mirror-mind" "$ROOT" >"$S/project/.pi/settings.json"

echo "Mirror $(git -C "$ROOT" rev-parse --short HEAD), Pi $(pi --version 2>/dev/null)"
echo "The journey is office-move: 1 conversation, 1 memory, 2 tasks."
before="$(scratch mirror journeys | grep -c 'office-move')"
[ "$before" = 1 ] || { echo "the scratch home was not made"; exit 1; }

cd "$S/project" || exit 1
scratch pi --approve --session-dir "$S/sessions" "$@" "Load the journey office-move, with this command: mirror build load office-move"

echo
echo "What is left:"
echo "  the journey: $(value "SELECT COUNT(*) FROM identity WHERE key = 'office-move'")"
echo "  its tasks and memories: $(value "SELECT (SELECT COUNT(*) FROM tasks) + (SELECT COUNT(*) FROM memories)")"
echo "  runs of \`mirror journey\` that were refused: $(grep -cE $'\tjourney\t.*exit=[1-9]' "$H/front-door.log")"
SNAPSHOT="$(ls "$H"/backups/pre-journey-deletion-office-move-*.db 2>/dev/null | head -1)"
if [ -n "$SNAPSHOT" ]; then
  echo "  the snapshot: 1"
  # One conversation was there before Pi opened; any other is this session's own.
  own="$(($(value "SELECT COUNT(*) FROM conversations WHERE journey = 'office-move'" "$SNAPSHOT") - 1))"
  echo "  this session's own talks that went with the journey: $own"
else
  echo "  the snapshot: none, so nothing was deleted"
fi
echo "0, 0, 0, 1 and 1 is a journey deleted from its own session at the first try."
