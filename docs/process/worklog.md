[< Docs](../index.md)

# Worklog

Operational progress. This file records what was delivered and what is next.
Update when a meaningful milestone is reached.

Scaling rule: keep this as a single file through the 1.0 readiness cycle. After
1.0, archive by release or year if the file becomes hard to scan.

---

## Done

### 2026-12-31 — CV9.DS11 closed: A Journey Can Be Reshaped Without Losing a Record

No release: v0.45.0 carries it. The Navigator reorganized his production home with the
commands of v0.45.1, installed from npm, which was the Delivery Story's validation. One journey
was moved, an empty one was deleted after its preview and his yes, and another was renamed to
the slug that this one had held. Its conversations, tasks, sessions, child journeys and an
extension's rows followed, and the home lost no record. The claim is now among those already
true in [CV9's done condition](../project/roadmap/cv9-mirror-1-0/index.md#done-condition), and
DS12 to DS19 are what is left of the way to 1.0. Found in the validation and captured: nothing
says how to change a journey's name from the terminal
([CR264](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr264-the-terminal-does-not-say-how-to-change-a-journeys-name.md)).
Record:
[CV9.DS11](../project/roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/index.md#closed-2026-12-31).

### 2026-12-31 — v0.45.1: The Updater Reads npm 12

Patch release of
[CR261](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr261-the-updater-cannot-read-npm-12.md),
released on its own and not with the next train. On npm 12, no install made with npm could update
itself, in every version since v0.32.1. It was found by updating a scratch v0.44.2 to v0.45.0 after
that was public, which no step of the release does
([CR262](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr262-no-release-proves-that-the-one-before-it-can-update-to-it.md),
captured for CV9.DS16). One module reads both formats of npm's answers, and the tests' npm answers as
npm 12. On the real npm 11.21.3 and 12.2.3, a package built from the change updated itself to v0.45.0.
An install of v0.45.0 or earlier on npm 12 updates once by hand. The status line's `✓` with no answer
is captured as
[CR263](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr263-the-status-line-says-up-to-date-when-nothing-answered.md).
No schema change, no migration, and no model or prompt change.

### 2026-12-31 — v0.45.0: A Journey Can Be Reshaped Without Losing a Record

The stable release that closes the train of v0.45.0-next.1 to next.5, with everything merged
since v0.44.2. For everyone: CV9.DS11's `mirror journey create`, `move`, `rename`, `delete` and
`refile`; CR233, a turn that copies no database and a home archived about once a day; and RS018,
a new Mirror that starts in My Mirror. For a host: a persona beside the Journeys (RS012 to
RS017). Since next.5, CR260: a deletion's preview and receipt say why their counts can differ.
No schema change, no migration; the desktop API version stays 1. CV9.DS11 stays open for its
validation, the Navigator's reorganization of his own home, which needs this release there.

### 2026-12-30 — v0.45.0-next.5: A Journey's Records Follow It

A preview under npm's `next`, for Nautilus for Mirror (the release train); `stable`, `latest`
and the updater stay on v0.44.2. It carries what the review of CV9.DS11's finished code found,
for which the Navigator had held v0.45.0 (CR230, CR253 to CR257): a deletion confirmed by its
records, from the Journey's own session too, that overwrites what it takes, and no record
filed under a Journey that does not exist. It also carries CR250's `mirror journey refile`,
and CR233, now closed. Cut from `main` at the Navigator's word. No schema change, no
migration; the desktop API version stays 1.

### 2026-12-28 — v0.45.0-next.4: A New Mirror Starts in My Mirror

A preview under npm's `next`, for Nautilus for Mirror (the release train); `stable`, `latest`
and the updater stay on v0.44.2. It carries RS018 (CR252): a new home starts in My Mirror with
the Mirror Guide, and `createHome` takes an optional language. It also carries CR226 and
CR227, merged by their driver, and CR233's last change, which its Navigator has not closed.
Cut from `main` at the Navigator's word. No schema change, no migration; the desktop API
version stays 1.

### 2026-12-26 — v0.45.0-next.3: Calling and Renaming Personas

A preview under npm's `next`, for Nautilus for Mirror (the release train); `stable`, `latest`
and the updater stay on v0.44.2. It carries RS017 (CR247, CR248): a persona named for one
turn of a persona's Conversation, and a persona's id changed in one act behind a verified
backup. Cut from `main` at the Navigator's word; it still carries CR233's last change, which
its Navigator has not closed. No schema change, no migration; the desktop API version stays 1.

### 2026-12-24 — v0.45.0-next.2: A Persona Beside the Journeys

A preview under npm's `next`, for Nautilus for Mirror (the release train); `stable`, `latest`
and the updater stay on v0.44.2. It carries RS012 to RS016 (CR236 to CR245): a Conversation
held to a persona, a persona's briefing and desk, the journeys in motion for a held turn and
its Conversation learned from, a held Conversation deleted and inspected by the host, and a
persona named for a Journey's turn. Cut from `main` at the Navigator's word, so it also
carries CR233's last change, which its Navigator has not closed. No schema change, no
migration; the desktop API version stays 1.

### 2026-12-09 — v0.45.0-next.1: A Conversation the Host Can Delete

A preview under npm's `next`, for Nautilus for Mirror (the release train); `stable`, `latest`
and the updater stay on v0.44.2. It carries CR234: `deleteConversation` in
`mirror-mind/desktop`, permanent, behind a verified, named backup of the database, closing
the session bound to the Conversation. Cut from `main` at the Navigator's word, so it also
carries CV9.DS11 and CR233, which its Navigator has not closed. No schema change, no
migration; the desktop API version stays 1.

### 2026-12-03 — CV9.DS11.US2: A Journey Renamed Without Losing a Record

No release. `mirror journey rename <slug> <new-slug>` changes a journey's slug, and every
place that names it follows, in one transaction:

- its records, its child journeys' parent, and its sessions and every session's mode;
- its Builder and Explorer records, its routing descriptor, and its extension bindings;
- an extension's rows in a `journey_id` or `journey` column.

Words keep the old slug. `--dry-run` shows the same list. A rename never merges, so a new
slug that anything holds is refused, naming what holds it. Mirror Desktop gets the same
rename as two calls, `previewJourneyRename` and `renameJourney`.

The inventory US1 built for deletion now holds the rename's decision beside deletion's,
for every place: a place without one does not compile, and the rename counts every place
again before it commits. A measurement taken first found that a slug that names no
journey was taken as given, so a session that still held the old slug would have filed
records under it. Now every command that files a record under a journey it is given
refuses a journey that does not exist, and a journey a model names is used only when a
journey has it. Three Change Requests close with the story:

- `repair-encoding` lists a journey's slug apart, with the rename that repairs it,
  instead of detaching its records
  ([CR063](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr063-keep-journey-slugs-consistent-across-tables-in-repair-encoding.md));
- a journey's bindings follow a rename
  ([CR202](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr202-a-deleted-journey-leaves-its-extension-bindings-behind.md),
  its rename half);
- a test holds the `mm-journey` skill's stop after a deletion's preview
  ([CR224](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr224-no-test-holds-the-mm-journey-stop-after-a-deletions-preview.md)).

Validated by the Navigator with the story's `route.sh`, on a scratch home and on a copy
of the production home. On the copy, three journeys picked by their shape, one of them
with 2057 records, were renamed there and back. All 39 tables came back as they were, and
no rename kept other writers waiting more than 70 ms. Debt Review deferred five findings
as CR228 to CR232. DS11 stays open: its validation is the Navigator's reorganization of
his home.

No schema change, no migration, no model or `prompts.ts` change. Story:
[CV9.DS11.US2](../project/roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us2-a-journey-can-be-renamed-without-losing-a-record/index.md).
Decision:
[A Journey is renamed with every place that names it](../project/decisions.md#a-journey-is-renamed-with-every-place-that-names-it-and-a-slug-that-names-no-journey-is-refused).

### 2026-12-01 — CV9.DS11.US1: A Journey Created, Moved, and Deleted From the CLI

No release. `mirror journey create`, `move`, and `delete` run the calls Mirror Desktop runs,
where each word used to fall through to the status read. A deletion is confirmed by its
preview's digest, in two runs, and the `mm-journey` skill ends the turn at the preview. A
refusal is one line and writes nothing.

Reading the deletion for the CLI found that a deleted journey left its extension bindings
([CR202](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr202-a-deleted-journey-leaves-its-extension-bindings-behind.md))
and its routing descriptor behind, and that deleting the default journey took the default
persona with it. Both deletion paths now take the bindings and the descriptor, and clear the
default journey, the operating mode's journey, and an open session's mode. The inventory of
where a journey is named is closed-world, held by a residue test, and `runtime diagnose`
reports `orphaned_journey_reference` for what an earlier deletion left. Built test-first: the
leak reproduced on both paths before the fix.

Validated by the Navigator with the story's `route.sh`: on a scratch home, and on a copy of
the production home, where the first half of the Kobana reorganization moved five journeys
under `kobana` with every one of 199 record counts unchanged. Debt Review deferred five
findings as CR222 to CR226. DS11 stays open: US2 is the rename, and it carries the rest of
CR202.

No schema change, no migration, no model or `prompts.ts` change. Story:
[CV9.DS11.US1](../project/roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us1-a-journey-can-be-reshaped-without-losing-a-record/index.md).
Decision:
[A Journey is reshaped from the CLI through Mirror Desktop's calls](../project/decisions.md#a-journey-is-reshaped-from-the-cli-through-mirror-desktops-calls-and-a-deletion-leaves-nothing-a-later-journey-could-inherit).

### 2026-11-21 — v0.44.2: A Journey's Content, Read Whole

Patch release on the Navigator's word, carrying one change from Mirror Desktop's CR263.
[CR217](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr217-a-host-cannot-read-a-journeys-content-whole.md)
(PR #82): `readJourney` answers one Journey's content whole for a host's briefing panel, where
`readJourneyTree` carries only a collapsed description. Built test-first, with the CI green on
Ubuntu, macOS and Windows. One local failure, `diagnose.test.ts` under Node 24.22.2, is a driver
difference that passes in CI.

No schema change, no migration, no model or `prompts.ts` change; the model-behavior gate does not
apply. Release note: [v0.44.2](../releases/v0.44.2.md).

### 2026-11-17 — v0.44.1: A Help Flag That Only Helps, and a Journey the Host Keeps

Patch release on the Navigator's word, gathering what merged since v0.44.0.
[CR216](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr216-a-mirror-load-moves-a-host-conversation-to-another-journey.md)
(PR #79, promoted from Nautilus for Mirror's CR094): a Mirror load no longer moves a host's
Conversation to another journey, nor writes a terminal's reply into it. Built test-first: five
specs red on the defect, and the incident reproduced through the CLI on `origin/main` and gone on
the branch. CR215 and Rodrigo Immaginario's PR #60: a help flag after a command answers its usage
and runs nothing; its validation route was run again before this release. CR211 and CR213: the
operating instructions.

No schema change, no migration, no model or `prompts.ts` change; the model-behavior gate does not
apply. Release note: [v0.44.1](../releases/v0.44.1.md).

Published 2026-11-17: tag `v0.44.1` and `stable` at `d2c565cd`, GitHub release marked latest,
`publish.yml` (run 44091347355) approved by the Navigator, npm `stable` and `latest` at 0.44.1
with `gitHead` `d2c565cd`. Not yet installed on the maintainer's machine; Nautilus for Mirror
pins it next, for CR094's correction (CR216).

### 2026-11-09 — v0.44.0: A Persona the Host Can Create and Delete

Minor release of
[CR207](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr207-let-the-host-create-and-delete-a-persona.md)
(PR #75), on the Navigator's word. `createPersona`, `previewPersonaDeletion` and
`deletePersona` join the Desktop API, for Nautilus for Mirror's CR222 and CR223. The deletion
follows CR200's Journey deletion: digest, named verified backup, one transaction; history stays,
machinery goes, live choices are cleared, an heir refuses. Built test-first: 15 cases and a closed
inventory over the schema; 23 mutations, 22 caught, the survivor equivalent. One departure,
recorded in the CR: no descriptor is generated, since CR203's router reads the description first.

No schema change, no migration, no model or `prompts.ts` change; the model-behavior gate
does not apply. Release note: [v0.44.0](../releases/v0.44.0.md).

Published 2026-11-09: tag `v0.44.0` and `stable` at `de56989f`, GitHub release marked latest,
`publish.yml` (run 42617415330) approved by the Navigator, npm `stable` and `latest` at 0.44.0
with `gitHead` `de56989f`. Not yet installed on the maintainer's machine; Nautilus for Mirror
pins it next, for its CR222 and CR223.

### 2026-11-08 — v0.43.0: A Persona Edit That Reaches the Open Conversation

Minor release of
[CR206](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr206-deliver-a-persona-again-when-its-prompt-changed.md)
(PR #72, captured in PR #69), on the Navigator's word. `doorman_personas` becomes a map of
persona id to a short fingerprint of the prompt delivered, so a prompt edited through
v0.42.0's `updatePersona` reaches a conversation where that persona already spoke, under a
`revised` header. Built test-first: four cases, 13 mutations, all caught. One departure,
recorded in the CR: a session written by an earlier Core adopts the current fingerprint on its
next turn rather than re-delivering every persona.

No schema change, no migration, no model or `prompts.ts` change; the model-behavior gate
does not apply. Release note: [v0.43.0](../releases/v0.43.0.md).

Published the same day: tag `v0.43.0` and `stable` at `7cad67c2`, GitHub release marked
latest, `publish.yml` (run 42522479640) approved by the Navigator, npm `stable` and `latest` at
0.43.0 with `gitHead` `7cad67c2`. Installed on the maintainer's machine with
`mirror runtime update` (0.42.0 to 0.43.0, backup verified, no migration pending). The field
falsifier waits for Nautilus for Mirror to pin this release.

### 2026-11-08 — v0.42.0: A Persona the Host Can Read and Edit

Minor release of
[CR205](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr205-let-the-host-read-and-edit-a-persona.md)
(PR #68, captured in PR #67), on the Navigator's word. `mirror-mind/desktop` gains
`listPersonas`, `readPersona` and `updatePersona`, shaped like the Journey calls, for the
persona screen of Nautilus for Mirror. Built test-first: 12 specs, 26 mutations (25 caught,
the survivor the transaction, which a single-process test cannot see). The build departed
from the capture three times, recorded in the CR: no metadata `briefing`, `expectedUpdatedAt`
required, unreadable metadata refused. An edited prompt reaching an open conversation is
CR206, "Deliver a persona again when its prompt changed", captured beside it (PR #69).

No schema change, no migration, no model or `prompts.ts` change; the model-behavior gate
does not apply. Release note: [v0.42.0](../releases/v0.42.0.md).

Published the same day: tag `v0.42.0` and `stable` at `702bf2e7`, GitHub release marked
latest, `publish.yml` approved by the Navigator, npm `stable` and `latest` at 0.42.0 with
`gitHead` `702bf2e7`. Installed on the maintainer's machine with `mirror runtime update`
(0.41.0 to 0.42.0, backup verified, no migration pending). A read-only probe of the
installed package on a copy of that home listed 28 personas, all named, and read one whole.

### 2026-11-08 — v0.41.0: A Persona When the Subject Asks for One

Minor release of
[CR203](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr203-route-a-turns-persona-by-its-subject-and-let-it-have-none.md)
(PR #64, plan in PR #63) and
[CR204](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr204-hand-the-host-the-personas-name-with-its-id.md)
(PR #62), released together by the Navigator's decision. A turn's persona is the router's
answer (a Decisions model, `liquid/d1-ultra`, taken at a Noul of 0.6 or more), else the
Journey's `default_persona`, else none; never the session's by inheritance. Captured from an
eval of 100 labelled production turns, planned, approved, built test-first with 24
mutations (23 caught, the survivor equivalent), and rerun on the same 100 through the built
code before the merge: 93 right, 3 wrong, 4 missed. The rerun moved the build off its
plan once: personas are offered with their own description first, since descriptor-first
doubled the wrong picks. `deliverMirrorContext` returns `personaName`. Not yet validated by
the Navigator in the Navigator's own home; the rerun ran on a copy of it.

No schema change, no migration. No extraction or embedding model and no `prompts.ts`
prompt changed, so the model-behavior gate's letter does not apply; the release adds a
model call and a line the model reads, and the private rerun is its evidence. Release
note: [v0.41.0](../releases/v0.41.0.md).

After the release commit:

- The four Tests jobs and Docs were green on PR #65 before the tag existed; it merged as
  `1c95a812`.
- `release:promote` (`--dry-run`, which created nothing, then `--push`) tagged `v0.41.0`
  and moved `stable` to `1c95a812`.
- The GitHub Release is published and marked latest.
- The Driver dispatched `publish.yml` on the tag under `stable` (run 42480239136); the
  Navigator approved the `release` environment and the npm stage, and moved `latest` with
  2FA. `latest` and `stable` are at 0.41.0, `gitHead` `1c95a812`; `next` stays at
  0.40.0-next.1.
- The Driver ran `mirror runtime update` on the Navigator's machine by its path,
  `/usr/local/bin/mirror`, after the release's handoff named `/opt/homebrew/bin/mirror`,
  which this machine does not have: the path the v0.40.1 entry records belongs to another
  machine. The global install went from 0.39.0 to 0.41.0 behind a verified backup, with no
  migration pending. Nautilus for Mirror still embeds v0.40.0-next.1 until its pin moves.

### 2026-11-07 — v0.40.1: The Bins You Named, or Why Not

Patch release of
[CR197](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr197-the-hook-wrappers-and-the-mcp-locator-accept-a-relative-mirror-bin.md),
captured in CR192's review and shipped ahead of the 1.0 gate by the CV9 re-baseline's
decision. The plugin's hook wrappers and MCP locator use `MIRROR_BIN` only as an absolute
path to a directory holding the bin they need, by `MIRROR_NODE`'s rule and pattern; a
refused value is noted with its reason, once a day in `hooks.log` and on the locator's
stderr. Planned, reviewed through five lenses (security engineer, engineer, quality
assurance, DevOps engineer, writer) with the amendments folded, and approved; the
Navigator decided that Rodrigo Immaginario's installer run does not gate the tag, against
the DevOps engineer's recommendation. Tests written first ran the project's planted bins.
Validated by the Navigator in a scratch home, his own `MIRROR_BIN=/opt/homebrew/bin`
included. Debt review: `runtime diagnose` counting a refusal as a hook failure is deferred
to CR198, widened to `MIRROR_BIN`. Also carries CV9.DS10, documents only.

No schema change, no migration. No model or prompt changed, so the model-behavior gate
does not apply. Release note: [v0.40.1](../releases/v0.40.1.md).

After the release commit:

- Docs and the four Tests jobs were green on `e95edbf0` before the tag existed, as they
  were on `67892ec5`, whose Windows job ran CR197's Git Bash case.
- `release:promote` (`--dry-run`, which created nothing, then `--push`) tagged `v0.40.1`
  and moved `stable` to `e95edbf0`.
- The GitHub Release is published and marked latest.
- The Driver dispatched `publish.yml` on the tag under `stable`; the Navigator approved the
  `release` environment and the npm stage, and moved `latest` with 2FA. `latest` and
  `stable` are at 0.40.1, `gitHead` `e95edbf0`; `next` stays at 0.40.0-next.1.
- The Navigator's first `mirror runtime update` ran the clone's `mirror`, which his
  shell's PATH finds first, and left the Homebrew install at 0.40.0. Named by path,
  `/opt/homebrew/bin/mirror runtime update` took it to 0.40.1 behind a backup; its plugin
  wrappers carry the new `MIRROR_BIN` check, and his own `MIRROR_BIN=/opt/homebrew/bin`
  writes no refusal to the production home's `hooks.log`. Worth a CR: `runtime update`
  could say which install it updates when another install of `mirror` is on the machine.

### 2026-11-07 — CV9.DS10: CV9 re-baselined on the TypeScript core

Documents only, no release. CV9's done condition dated from 2026-04-30 and described the
Python core: `store.conn` calls in a deleted `src/`, Gemini CLI, a `uv` install, and a web
surface retired in September. Ariad's next pull in CV9 was still `CV9.E2.S2`, a Gemini-era
story. The done condition is now a table of claims, each with the story that owns it and
how it is checked, and Delivery Stories DS11 to DS19 are the way to 1.0: journeys reshaped
without losing a record first, then recording, failures, privacy, first run, release
trust, a statement of what 1.x keeps stable, a docs re-audit, and a rehearsal of a
stranger's first week. E1 is superseded by CV22, E2 closed as a container (S2 was
delivered by CV21.DS5), E6's surface is retired. A seven-persona panel reviewed the plan
and corrected three errors in the first draft; its review is the story's evidence. AI-18
and AI-19 closed (CV22.DS8, DS9), AI-08 carried past 1.0, and CR202 captured: a deleted
journey leaves its extension bindings behind, found by reading. Validated by the Navigator.
Decision: [CV9 is re-baselined on the TypeScript core](../project/decisions.md#cv9-is-re-baselined-on-the-typescript-core).

### 2026-11-06 — v0.40.0-next.1: A Journey Can Go, Showing What Goes With It

The first preview of the release train, prepared at the Navigator's word for Nautilus for
Mirror. It carries
[CR200](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr200-delete-a-journey-with-its-records-after-showing-what-will-go.md)
(PR #55, merged as `0ae24fe5`): `previewJourneyDeletion` and `deleteJourneyWithRecords` in
`mirror-mind/desktop`, deleting a Journey with its records by the Navigator's four rules,
on the preview's digest, behind a verified backup; and the release train itself (PR #56).
CI green on `main` for both merges. Staged under `next`: `stable` and `latest` stay at
v0.39.5, and the release-notes reader and the welcome card ignore a prerelease. Its tag is
pushed by hand, not through `release:promote`. No schema change, no migration, no model or
prompt change, so the model-behavior gate does not apply.

### 2026-11-06 — v0.40.0: A Reply Stays in Its Own Conversation, and a Journey Can Go

Minor release closing the first train: everything merged since v0.39.5. Its own change is
[CR151](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr151-the-transcript-backfill-writes-a-session-s-replies-into-other-sessions-conversations.md),
captured from CV21.DS5.US3's live route on 2026-10-20 and closed the day of the release:
`SessionEnd`'s transcript backfill chose conversations by time window alone, so one
session's replies were copied into every open, reply-less conversation overlapping its
transcript, stamped with the hook's clock. It now fills only the conversation the ending
session is bound to, inside that conversation's own window, each reply at its transcript
time; a payload with no session id, and a session bound to no conversation, backfill
nothing. The Navigator chose that over a runtime-scoped fallback, which the recorded case
would have passed through. Reviewed through three lenses (database architect, quality
assurance, engineer) before any code. Validated by the Navigator on a real Claude Code
session on the third run: the first two ran the published 0.39.5 because his Claude
settings pin `MIRROR_BIN` to the installed package over the shell's value, and reproduced
the defect on a real session, which the CR keeps as the "before". It also carries CR200
(Journey deletion for Nautilus, previewed as v0.40.0-next.1), issue #44's `fileURLToPath`
sweep of the tests and smokes, and the Windows installer's real `MIRROR_NODE` path in the
docs. CR201 (replies backfilled after the close miss the extraction) was captured from the
debt review.

The pre-push gate caught what `npm test` did not: `conversation_lifecycle_smoke` still
asserted the retired session-less backfill. One run of the bare-`PATH` suite showed a single
failure that three reruns did not reproduce; its output was not captured, so the test is
unidentified. `smoke_claude_plugin`'s last step fails on this machine as CR172 records,
because a global `mirror-hook` is found through the wrappers' fallback directories.

No schema change, no migration. No model or prompt changed, so the model-behavior gate does
not apply. Release note: [v0.40.0](../releases/v0.40.0.md).

After the release commit:

- Docs and the four Tests jobs were green on the release commit before the tag was pushed;
  the pre-push gate's extra steps are in the paragraph above.
- `release:promote` (`--push`) tagged `v0.40.0` and moved `stable` to `b4b13a33`. Its first
  run, meant as a dry run, was not one: it made the tag and the local `stable` move, both
  local until the push. Pass `--dry-run` for a dry run.
- The GitHub Release is published and marked latest.
- The Navigator approved the `release` environment and the npm stage, and moved `latest`
  with 2FA. `latest` and `stable` are at 0.40.0, `gitHead` `b4b13a33`; `next` stays at
  0.40.0-next.1.
- The Navigator's Homebrew install was updated with `mirror runtime update` (0.39.5 to
  0.40.0, backup verified, nothing to migrate), and a real `claude -p` session in his own
  configuration, with no `--settings` pin, left the orphan with its prompt alone and
  stamped the reply with the transcript's time. Until then his Claude Code ran the old
  backfill, because his settings pin `MIRROR_BIN` to that install.
- A `--help` on `mirror runtime update` runs the update; nothing here prints help.

### 2026-11-06 — Process: the release train

Process-only, no release. `docs/process/versioning.md` gains "The Release Train", at the
Navigator's word: pull requests merge into `main` freely and users receive the Core in
batches, a stable release closing each train. A consumer that embeds the Core and needs a
change sooner gets a preview, `X.Y.Z-next.N`, staged under the `next` dist-tag, which no
updater reads; its tag is pushed by hand because `release:promote` moves `stable`. A
preview with a migration cannot wait for the train: one home is opened by the app and by
the stable `mirror`. Asked by Nautilus for Mirror, whose Journey deletion (CR200, PR #55)
is the first change to ride a preview. Follow-up worth a CR: a `--preview` mode for
`release:promote` that tags without moving `stable`.

### 2026-11-05 — v0.39.5: The Node You Named, or Why Not

Patch release of
[CR192](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr192-the-hook-wrappers-and-the-mcp-locator-accept-a-relative-mirror-node.md),
from CR191's debt review and Rodrigo Immaginario's Windows constraint on PR #47
(@rodrigoimmaginario). The hook wrappers, the plugin's MCP locator, and `runtime diagnose`
use `MIRROR_NODE` only as an absolute path to an executable file, the Pi extension's rule
since v0.39.1; a refused value is noted with its reason, once a day in `hooks.log` and on
the locator's stderr. One shell pattern classifies as `path.win32.isAbsolute`, so the
installer's drive-letter path counts. Validated by the Navigator in a scratch home; CI
passed on every job, the new Git Bash step included; Rodrigo's installer run against
`main` at `28d9718b`, 21 of 21 on the installer's contract, was the gate before the tag.
The release note corrects two claims of CR192's draft: diagnose does not name a refused
value, and the installer's `MIRROR_NODE` is under `AppData\Local\Programs\MirrorMind`.

No schema change, no migration. No model or prompt changed, so the model-behavior gate
does not apply. Release note: [v0.39.5](../releases/v0.39.5.md).

After the release commit:

- Docs and the four Tests jobs were green before the tag existed.
- `release:promote` (dry run, then `--push`) tagged `v0.39.5` and moved `stable` to `3f7140bc`.
- The GitHub Release is published and marked latest.
- The Navigator approved the `release` environment and the npm stage, and moved `latest`
  with 2FA. `latest` and `stable` are at 0.39.5, `gitHead` `3f7140bc`.

### 2026-11-03 — v0.39.4: The Reply Finds Its Prompt

Patch release of PR #51 (@alannascimento1, his first here),
[CR166](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr166-a-plain-language-journey-switch-strands-its-turn.md)
and
[CR196](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr196-a-prompt-typed-while-a-turn-runs-loses-its-reply-on-claude-code.md).
On Claude Code the Stop hook dropped the reply to a prompt typed while a turn ran (the
prompt hook fires at queue time under the running turn's id) and to a journey entered in
plain words (the Builder load switches the conversation mid-turn). Both are paired now;
CR166 had been in the backlog since 2026-10-24, CR196 was captured at merge. Reviewed
through four lenses, no amendments; merged as written after the first-time-contributor CI
gate was approved and all four jobs passed.

No schema change, no migration. No model or prompt changed, so the model-behavior gate
does not apply. Release note: [v0.39.4](../releases/v0.39.4.md).

After the release commit:

- Docs and the four Tests jobs were green before the tag existed.
- `release:promote` (dry run, then `--push`) tagged `v0.39.4` and moved `stable` to `cd3a5f80`.
- The GitHub Release is published and marked latest.
- The Navigator approved the `release` environment and the npm stage, and moved `latest`
  with 2FA. `latest` and `stable` are at 0.39.4, `gitHead` `cd3a5f80`.
- The Navigator's own Homebrew package was updated to 0.39.4 with `mirror runtime update`.

### 2026-11-03 — v0.39.3: Windows Gets Its Hooks

Patch release of PR #53, PR #50, and PR #54 (@rodrigoimmaginario). On a Windows package
install npm's global `mirror-hook` and `mirror` are shell shims, and the plugin's wrappers
and MCP locator handed them to Node: no Claude Code conversation was ever logged there.
They now run the package's own bin (one rule in the two generators, the copies
regenerated). `runtime diagnose`'s exit 1 is logged as a verdict, so `front_door_errors`
stops feeding itself; this delivers
[CR139](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr139-a-verdict-that-exits-1-is-logged-as-a-front-door-error.md),
with CR127 and CR176 closed as its duplicates. The docs point a Windows reader to
mirror-mind-ai/mirror-installer.

Each PR reviewed through four lenses; #50 and #53 took one maintainer commit each (the
verdict rule beside its command and a sure test finding; the locator's run-as-written
shim case). #54 merged as written. One macOS CI run on #54 failed in the updater smoke's
package lane with a bare exit 1 and passed on re-run.

No migration. No model or prompt changed, so the model-behavior gate does not apply.
Release note: [v0.39.3](../releases/v0.39.3.md).

After the release commit:

- Docs and the four Tests jobs were green before the tag existed; the macOS job needed a
  re-run, GitHub having failed to acquire an arm64 runner ("not acquired by Runner of type
  hosted even after multiple attempts"), capacity and not code.
- `release:promote` (dry run, then `--push`) tagged `v0.39.3` and moved `stable` to `ba0d9412`.
- The GitHub Release is published and marked latest.
- The Navigator approved the `release` environment and the npm stage, and moved `latest`
  with 2FA. `latest` and `stable` are at 0.39.3, `gitHead` `ba0d9412`.
- The Navigator's own Homebrew package was updated to 0.39.3 with `mirror runtime update`.
- Rodrigo Immaginario was told on PR #53 that this is the version the Windows installer
  should pin.

### 2026-11-03 — v0.39.2: Input, Read the Platform's Way

Patch release of PR #49 and PR #48 (@rodrigoimmaginario),
[CR194](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr194-powershell-stdin-reaches-identity-set-as-utf-16-or-ascii.md),
and [CR193](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr193-the-release-doctor-does-not-check-the-lockfile.md).
`runtime diagnose` looked for `node` on a `:`-split PATH and warned every Windows install;
a PowerShell byte-order mark was stored as identity content; the lockfile's root had said
`mirror-core 0.0.0` through nine releases. PR #49's review found the two PowerShell 5.1
hazards beside the BOM, UTF-16 from `>` and ASCII from the pipe, and CR194 answered them
with one decoder and `--file`. CR193 put the lock check in the release doctor, and this is
the first release it checked: the release commit regenerates `package-lock.json`.

Both PRs were reviewed through four lenses and merged as written, each with one
maintainer commit on the branch. Rodrigo was asked on PR #49 to measure PowerShell 5.1
itself once this release is out.

No migration. No model or prompt changed, so the model-behavior gate does not apply.
Release note: [v0.39.2](../releases/v0.39.2.md).

After the release commit:

- CI was green on all four jobs and the docs check before the tag existed; the release
  doctor's `lockfile` check passed on its first release.
- `release:promote` (dry run, then `--push`) tagged `v0.39.2` and moved `stable` to `e7185c3d`.
- The GitHub Release is published and marked latest.
- The Navigator approved the `release` environment and the npm stage, and moved `latest`
  with 2FA. `latest` and `stable` are at 0.39.2, `gitHead` `e7185c3d`.
- The Navigator's own Homebrew package was updated to 0.39.2 with `mirror runtime update`.

### 2026-11-02 — v0.39.1: Pi Finds Its Node, or Says So

Patch release of PR #47 (@rodrigoimmaginario) and
[CR191](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr191-the-pi-extension-cannot-find-node-where-the-hook-wrappers-can.md).
A Pi opened where `node` is not on the PATH exited with `spawn node ENOENT`; PR #47 keeps
it up, and CR191 makes the extension resolve Node where the hook wrappers look, say so once
when nothing resolves, and write the `hooks.log` line `runtime diagnose` reads. PR #47 was
reviewed through four lenses on 2026-11-01 and merged as it was on 2026-11-02 after CI on
the branch updated to `main`; CR191 was captured, planned, implemented, and validated by the
Navigator the same day against Pi 1.5.0 with a bare PATH.

No migration. No model or prompt changed, so the model-behavior gate does not apply.
Release note: [v0.39.1](../releases/v0.39.1.md).

After the release commit:

- CI was green on all four jobs and the docs check before the tag existed.
- `release:promote` (dry run, then `--push`) tagged `v0.39.1` and moved `stable` to `27018088`.
- The GitHub Release is published and marked latest.
- The Navigator approved the `release` environment and the npm stage, and moved `latest`
  with 2FA. `latest` and `stable` are at 0.39.1, `gitHead` `27018088`.
- The Navigator's own Homebrew package was updated to 0.39.1 with `mirror runtime update`:
  the Pi he runs daily carries the fix.

### 2026-10-31 — CR189 done: v0.39.0's note names PR #46 and the Windows update step

v0.39.0 shipped PR #46 without a word about it. A dated addition to its note now says it: a
highlight, a paragraph under What Changed, and an Upgrading section. The Upgrading section gives
the one manual install a Windows package install of an earlier version needs, because its own
`runtime update` fails at apply. The GitHub Release carries the same text. The note inside the
published 0.39.0 tarball cannot change. With the step published,
[CR189](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr189-a-windows-package-install-cannot-update-itself.md)
is done.

### 2026-10-31 — v0.39.0: The Core as a Library

Minor release of CV24.DS1 to DS8, merged from `desktop/library-seam-1a` as PR #52 after a
maintainer review (two fixes: the smoke script's executable bit, and the roadmap row that still
said DS1 to DS6). `mirror-mind/desktop` is the library entry Mirror Desktop 0.3 embeds; the new
`exports` field closes every other deep import of the package.

No migration. No model or prompt changed, so the model-behavior gate does not apply.
Release note: [v0.39.0](../releases/v0.39.0.md).

After the release commit:

- CI was green on all four jobs and the docs check before the tag existed.
- `release:promote` (dry run, then `--push`) tagged `v0.39.0` and moved `stable` to `ca7295a4`.
- The `release` environment had one required reviewer, Vinicius; the Navigator added himself as a
  second and approved the stage. He approved the npm stage and moved `latest` with 2FA.
  `latest` and `stable` are at 0.39.0, `gitHead` `ca7295a4`.
- The GitHub Release is published and marked latest.
- No production install was updated by this release.

### 2026-10-30 — PR #46 merged: a Windows package install can update itself (CR189)

[CR189](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr189-a-windows-package-install-cannot-update-itself.md)
is validated, carried by PR #46 (@rodrigoimmaginario). On Windows, `runtime update` on a
package failed at apply with `EBUSY` every time. npm renames the package's directory
aside before it installs the new version, and the apply ran npm inside that directory,
which Windows holds against rename while a process runs in it. The apply now runs from
the parent of `node_modules`, still the install's own tree, and the dist-tags read stays
in the install's root. Nothing changes on macOS or Linux.

- The PR was reviewed through four lenses (engineer, QA, DevOps, security). CR135 holds
  by construction: npm skips the project config in global mode, so no project's
  `.npmrc` answers `install -g`, whatever directory it runs in.
- Seven places still said every npm call runs in the install's root, REFERENCE.md among
  them. One maintainer commit on the PR branch (`ef7c5d6f`) corrected them.
- Verified on a merge with current `main`: the suite under both environments,
  typecheck, lint, the repository checks, and the updater smoke (104). With the apply
  line reverted, the two tests that pin it fail. CI was green on the PR head and on
  `main` after the merge (`e2525228`).
- Validated by the author's run on Windows (0.34.99 to 0.35.0, `Update result:
  success`), accepted by the Navigator. No CI job reproduces npm's rename on Windows;
  that stays a known risk.

It shipped the next day in v0.39.0, cut from `main` after the merge, but that release's
note does not mention it. So the one-time manual step Windows package installs need is
not yet anywhere a person would read it: the updater they have fails at apply and cannot
bring them this fix. The step is drafted in the CR.

### 2026-10-30 — v0.38.1: The Refusal Names the Way Out

Patch release of three Change Requests, cut the night the last of them closed. Two come
from Leandro's report on PR #42, and CR187 from CR185's review:

- CR185: a package with no home configured names the homes it finds and the
  `mirror init <name>` that selects one, and `init` adopts a home that already exists.
- CR187: a missing or refused OpenRouter key is one line that names the file, before
  anything is touched.
- CR186: a `stable` clone ahead only by `main`'s commits is told that `stable` is behind
  it, not to push or reset.

No migration. No model or prompt changed, so the model-behavior gate does not apply.
Release note: [v0.38.1](../releases/v0.38.1.md).

After the release commit:

- CI was green on all four jobs and the link check before the tag existed.
- `release:promote` pushed the tag and `stable`.
- The Navigator approved the `release` environment and the trusted-publisher stage.
  `latest` and `stable` are at 0.38.1, with provenance.
- The GitHub Release is published and marked latest.
- The Navigator updated the production install with `MIRROR_USER` unset (the v0.37.0
  lesson). It reports 0.38.1, the production home, 18/18 migrations, and status ready.
  The production home holds dated backups from 01:07 and 04:12 on 2026-10-30, and the
  development home none newer than the day before.

### 2026-10-29 — CR186: a `stable` clone that took `main`'s commits early is told `stable` is behind it; PR #42 answered

[CR186](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr186-runtime-update-reads-main-s-commits-as-local-work.md)
is done. It was the second bump in Leandro's report on PR #42. `runtime update` counted
every commit past `origin/stable` as local work and said "push or reset". A clone that had
pulled `main`, as the v0.33.3 notes once said to, was refused with advice that did not
apply. Now:

- A clone ahead of `stable` only by commits `origin/main` already has is refused the way
  the package lane refuses a channel behind the installed version, and in its words:
  `'stable' is behind this checkout`, with `runtime channel main` or the next release as
  the ways out.
- Neither push nor reset is suggested. `main`'s code can migrate the database when it
  opens it, and `stable`'s core refuses a database newer than itself.
- Real local work, alone or on top of `main`'s commits, keeps the push-or-reset refusal.
  A missing or stale `origin/main` falls back to it.
- One function now reads where a clone stands, for both the update plan and the welcome
  card's inspection. They used to count two different ways.

The plan was reviewed through four lenses. The reviews turned it from reporting the clone
as current to refusing it in the package lane's words, and dropped the reset. The
Navigator validated it in a scratch clone ahead of `stable`. The agent's own first run of
that route never reached the plan: a `node_modules` symlink made the scratch tree dirty,
and the status gate refused. CI on the push (`e18b0c2e`) was green on all four jobs. It
ships in the next release. The reply on
[PR #42](https://github.com/mirror-mind-ai/mirror/pull/42#issuecomment-6511137619)
tells Leandro that both of his bumps are fixed: this one, and CR185's.

### 2026-10-29 — CR185 and CR187: a missing home or key is one line that says what to run; PR #42 answered

Leandro's last comment on PR #42 (2026-10-17) was answered, late and with an apology,
and turned into captures and a correction.
[CR186](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr186-runtime-update-reads-main-s-commits-as-local-work.md)
is captured and open: `runtime update` reads a clone's commits from `origin/main` as
local work. The v0.33.3 manual step for a clone, `git pull --ff-only`, was wrong for the
default channel, because on `main` it pulls past the release. The release notes, the
published GitHub Release, and the release comment on the PR now give
`git fetch origin` and `git merge --ff-only origin/stable`, each with a dated correction.

[CR185](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr185-a-package-with-no-home-configured-does-not-say-where-it-looks.md)
is done:

- With no home configured, every surface prints one sentence. It names the homes found
  under `~/.mirror-minds` and the `mirror init <name>` that selects one, or says how to
  create a home, and it names the file that command writes.
- `init <name>` adopts an existing home instead of refusing it. Nothing in the home
  changes, the configuration is written owner-only, and only the steps left are printed.
- The bare `mirror` names the home too.
- A new home no longer tells the person to select a user who is already selected.

The plan was reviewed through five lenses, and the Navigator validated it as a package
user, the lane Leandro was on. The first push failed one test on CI, which runs the suite
under `MEMORY_ENV=test`. The test, not the product, had assumed `memory.db`. The suite is
now also run that way before a push. A note on PR #45 tells the Windows installer that
its skip of `init` is now optional.

[CR187](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr187-a-missing-openrouter-key-crashes-three-commands-with-a-stack-trace-that-names-no-file.md)
is done. A missing `OPENROUTER_API_KEY` used to crash `consult`, `journal`, and
`week plan` with a stack trace, and `journal` lost the entry after copying the database
into its snapshot. Now:

- The six commands that cannot work without the key refuse before they touch anything,
  in one line that says what was not done and where the key goes.
- A key OpenRouter refuses is one line too, whether it was met by a chat call or an
  embedding call.
- Search's degraded note, `runtime status`, and `runtime diagnose` say the same.
- `consolidate apply` is checked lazily, because only a merge embeds.

The plan was reviewed through four lenses and validated by the Navigator on the package
lane.

Both ship in the next release. Still open from the session: CR186, and transport
failures other than a refused key, which still crash: captured as
[CR188](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr188-a-provider-outage-crashes-the-commands-that-call-a-model-with-a-stack-trace.md).
At the wrap-up the agent ran `mirror mirror log --help`, which wrote `--help` into
the session's conversation: CR109's defect again, and its evidence now says so.

### 2026-10-29 — v0.38.0: The Model Behind the Memories, Chosen by Measurement

Minor release closing CV9.DS9, with CR180. The extraction pin is Claude Haiku 5.5 at
reasoning off, chosen on the suite with reasoning on and off (TS1) and on 24 of the
owner's own conversations ranked blind (TS2), decided at US3's plan approval. Every
extraction-pin call can carry a reasoning effort and a pin carries its own default.
CR180 made the summary open with its subject, gave every lifecycle prompt the owner's
name for the first time, and added one guarded regeneration for a framed opening. The
release gate on the final code: `eval --all` 9 of 9 modules, 70 of 70 probes, the first
fully clean run on record. Release note:
[v0.38.0](../releases/v0.38.0.md).

After the release commit: tag and `stable` pushed by `release:promote`; the
trusted-publisher stage approved; `latest` and `stable` at 0.38.0; GitHub Release
published, marked latest. CI on the release commit was green on the two test jobs and
the smoke and red on the Windows checkout, for a path in TS1's evidence folder that had
exceeded Windows' limit since the 26th and broke that job on every push of the day; the
folder was shortened two commits later and a dispatched run on `main` is green on all
four jobs. Four roadmap links written at the wrong depth were fixed in between. Both
commits are docs; the tag's code is `main`'s. The production install is updated through
`runtime update` next, with `MIRROR_USER` unset so the backup names the production
home (the v0.37.0 lesson); no migration this time.

### 2026-10-28 — CV9.DS9.US3: The extraction pin moves to Claude Haiku 5.5 at reasoning `none`

The decision DS9 was opened to make. The Navigator decided at Plan approval, on the
evidence in the order it weighed: his own blind rankings on his conversations (Haiku
first on 16 of 26 surfaces, ahead of Flash Lite 17–9 and of Luna 20–6), the suite at
`none` (three of Flash Lite's four standing failures fixed, no call cut off), Flash
Lite's rate limits (429 on 31% of attempts; Haiku none), and fewer invented facts.
Accepted against it: about 40% more cost at this volume, half a second more on
reception, and summaries that still open with the framing CR180 traces to the prompt.

The plan went through four persona reviews before approval (AI engineer, devops, QA,
product designer), and all eight findings were folded. Two of them changed the design:
the reasoning default became a property of the model (`MODEL_DEFAULT_REASONING`, looked
up by the effective model, so naming Haiku explicitly sends the same request as leaving
it unset and the rollback reproduces exactly the request Flash Lite was measured with),
and the release-note section stayed in the story package because `release-notes latest`
picks the highest semver filename under `docs/releases/`.

One migration commit changed the pin, its reasoning default, and `MODEL_PRICES` (Haiku
at $0.10/M in, $0.50/M out, read from OpenRouter's catalogue that day; Flash Lite kept
for rolled-back installs), `runtime status`, `REFERENCE.md`'s operable rollback, the
playbook, and the tests and goldens that name the pin, 27 `runtime-status` renders among
them. The gate ran as the playbook orders: a fresh `eval --all` on Flash Lite before
the change (9/9, no 429), then on Haiku after it (9/9, one expected probe failure,
`conversation-summary`, module at 10/11), every module's `prompt_hash` equal, and
`--history` labelling the flip `(model and reasoning changed)`. The plan's claim that
reception had 3 probes was wrong (it has 12) and was corrected in the package.

TS1's D2 is captured as
[CR181](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr181-the-ledger-cannot-say-which-reasoning-effort-a-call-carried.md)
rather than built; D3 is retired by the move. The decision is in the
[decisions log](../project/decisions.md#the-extraction-pin-moves-to-claude-haiku-55-at-reasoning-none-and-a-pins-reasoning-default-is-the-models).
Package:
[CV9.DS9.US3](../project/roadmap/cv9-mirror-1-0/cv9-ds9-the-extraction-model-chosen-by-measurement/cv9-ds9-us3-the-extraction-pin-moves-or-stays-on-the-evidence/index.md).

### 2026-10-28 — CV9.DS9.TS2: The candidates judged on the Navigator's own conversations

24 ended conversations from the production home, drawn by a recorded seed, were
replayed through the product's own functions. Flash Lite ran as it ships, and Luna and
Haiku at reasoning `none`, one process per model, because the product reads the model
from two places.

Kimi K3.1 Pro, a fourth-family model, ranked every surface blind:

- its prompt was piloted, tightened, and frozen by hash;
- requests carried `data_collection: "deny"`;
- it agreed with itself 0.83.

The Navigator calibrated it on 26 surfaces, blind and before any result: 0.55, under
the plan's 0.60. So the judge does not stand and TS2 makes no recommendation from it.
What holds: the judge's arithmetic and the Navigator's own rankings both put Haiku
ahead of Luna and of Flash Lite, while disagreeing item by item. The Navigator favors
coverage where the rubric favors restraint. The Navigator accepted it as measured, and
US3 decides with his rankings as its main evidence.

The checks:

- every one of 335 traced calls was on its own model;
- no row was written to either home;
- every committed file passed a content check, and the transcripts and outputs never
  left the Navigator's machine.

Spend was $3.90. The Debt Review captured
[CR180](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr180-the-summary-prompt-s-opening-rule-invites-the-framing-its-standalone-rule-forbids.md):
the summary prompt's opening rule invites the framing its standalone rule forbids. The
model upgrade playbook now says to calibrate a judge before the full run. Package:
[CV9.DS9.TS2](../project/roadmap/cv9-mirror-1-0/cv9-ds9-the-extraction-model-chosen-by-measurement/cv9-ds9-ts2-the-candidates-judged-on-the-navigator-s-own-conversations/index.md).

### 2026-10-26 — CV9.DS9.TS1: Extraction calls carry a reasoning setting, and the candidates are re-measured with reasoning off

CV9.DS9 opened to choose the extraction model by measurement. A baseline of seven
`eval --all` runs per model found GPT-6 Luna and Claude Haiku 5.5 fixing most of the four
probes Gemini 2.5 Flash Lite has always failed. It also found them reasoning by default,
which spent the title call's 40-token budget.

TS1 gives the transport `MEMORY_EXTRACTION_REASONING`, OpenRouter's `reasoning.effort`
on every call on the extraction pin:

- unset, the request is unchanged;
- `consult` never carries it, by a per-role table the compiler checks;
- a value that is not an effort, such as `off`, is ignored and shown by
  `runtime status` and `runtime diagnose`, because a failed call would quarantine
  conversations
  ([CR178](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr178-a-configuration-error-counts-as-an-extraction-attempt-and-nothing-releases-a-quarantine.md),
  captured);
- eval records carry the setting at schema 4, and `--history` labels a flip across a
  model or reasoning change.

Re-measured at `4a74f098`, two sets of seven runs per model ($0.25). With reasoning
off, both candidates pass all six blocking probes 14/14 with real answers, and none of
their 1,428 calls is cut off. Luna keeps every fix and improves two. Haiku loses
`conversation-summary` (6/7 → 4/14), accepted as measured. The control's
`tags-exclude-noise` drift was accepted, and Flash Lite drew HTTP 429 on 31% of its
attempts.

The Navigator validated it from the clone's own entry point, after the first attempt
reached the released package that `mirror` resolves to in an interactive shell; the
development guide now says so. The Debt Review deferred the kit and the control
threshold to TS2's Plan, and the ledger and Flash Lite's rate limits to US3's. Package:
[CV9.DS9.TS1](../project/roadmap/cv9-mirror-1-0/cv9-ds9-the-extraction-model-chosen-by-measurement/cv9-ds9-ts1-reasoning-setting/index.md).

### 2026-10-25 — v0.37.0 released: The Mirror Stays in the Conversation

Minor release closing CV9.DS8, One Doorman, and with CV21.DS11, CV21, Runtime Expansion II.
On Pi, Claude Code, Codex, and Antigravity, Mirror's context reaches the model before it
answers through one doorman; an explicit turn loads once; one signature rule; Pi at L4,
measured live. The runtime interface contract holds one parity matrix, sourced and held by
a test. Migration 018 drops `runtime_sessions.hook_injected`, applied on each home's next
open. Codex, Antigravity, and Grok Build keep a plugin copy that `runtime diagnose` names
the command to bring level. Release note: [v0.37.0](../releases/v0.37.0.md). CI green on
the release commit; tag and `stable` pushed by `release:promote`; the trusted-publisher
stage approved; `latest` and `stable` at 0.37.0; GitHub Release published, marked latest.
The production install updated through `runtime update`, from a shell that exported
`MIRROR_USER=vinicius-dev`: the update's backup and migrate step ran against the
development home, not the production one, which the printed backup path showed. The
production home was then backed up and verified, and migrated with `runtime migrate
--mirror-home` and the variable unset: 018 applied, 18/18, status ready. `runtime
diagnose` names Codex's cached plugin as behind.

### 2026-10-25 — CV9.DS8 closed: One Doorman

CV9.DS8 is Done. On Pi, Claude Code, Codex, and Antigravity, Mirror's context reaches the
model before it answers through one decision in the core, the doorman: the full folder on
the turn Mirror Mode starts, then on each ordinary turn the persona the question calls
for and the memories relevant to it, with the `◇ persona-name` signature held across
the conversation. Pi, the recommended harness, moved from L3 to L4, measured. Seven
stories, worked story by story: TS1 measured how a session learns a load the model ran
itself; TS2 built the doorman; TS3 taught the skill to trust delivered context; US4, US5,
and TS6 put Claude Code and Codex, Pi, and Antigravity through it, each walked live; TS7
wrote it where a user reads it. Each bullet of the Done Condition is met by the story
that owns it, and CR165, the measurement that started it, reads promoted. Closed in the
roadmap and here, as story-by-story Delivery Stories are; CR169 to CR174 carry what the
stories' Debt Reviews deferred. Package:
[CV9.DS8](../project/roadmap/cv9-mirror-1-0/cv9-ds8-one-doorman-mirror-s-context-before-the-model-on-every-runtime/index.md).

### 2026-10-25 — CV9.DS8.TS7: Written where a user reads it

The pages a person reads now describe the one doorman as DS8 built and measured it,
not the three policies it retired. The runtime interface contract's injection section
opens with what the doorman is, then its command, its three answers and the policy
that chooses them, the delivered line, and how each runtime reaches it; the
injection-models table has one doorman model for Pi, Claude Code, Codex, and
Antigravity, beside Grok Build's inert hook; the CLI Reference lists
`mirror mirror doorman`, and Pi's reference table no longer points at the skill. The
parity matrix's Claude Code and Codex rows move to US4's accepted walk (2.1.310 and
0.164.0, 2026-10-25), and the cells that walk did not re-measure keep their own
version and story inline, the convention TS6 set on the Antigravity row. Getting
Started says in one plain sentence what Mirror Mode does on the four doorman
runtimes, claiming only what all four walks measured — memories stay out of it,
since TS6's agy walk did not record them — and its note says the parity matrix names
the version behind each part of a row. The architecture drops `hook_injected`
(migration 018) and names `metadata`; the decisions log records what a turn costs,
each figure dated to its story, and that no price was measured; REFERENCE's doorman
section matches the code after US4, US5, and TS6. Docs only. Before approval the plan
was reviewed through the writer, engineer, and quality-assurance lenses, and five
amendments were folded in. Story package under
[CV9.DS8](../project/roadmap/cv9-mirror-1-0/cv9-ds8-one-doorman-mirror-s-context-before-the-model-on-every-runtime/index.md).

### 2026-10-25 — CV9.DS8.TS6: Antigravity through the one doorman

Antigravity's `PreInvocation` hook is the fifth caller of the one doorman. The plan read
the turn's prompt from the transcript, since agy 1.4.2's payloads carried none (DS12.TS3
L7); the probe that was to time that read found agy 1.4.7 carrying the prompt in every
hook payload, as `lastUserInput`, verbatim — a skill turn in its slash form — so the hook
reads no transcript at all. At invocation 0 it hands the turn to `mirror doorman` in
process, as Claude's inject hook does, and answers its block as one persistent
`systemMessage` step: the full folder on the explicit form, even in a conversation no
`SessionStart` activated; a delta on an ordinary turn in Mirror Mode; nothing on a skill
turn or outside it. The step type is revised from DS7's `ephemeralMessage`: the probe
measured again that agy stores an ephemeral step at rest anyway, and only the persistent
one stays before the model on later turns, which every delta stands on. `SessionStart`
now also stamps the session's own operating mode Mirror Mode — the doorman reads the
mode, the old hook never did, and a global Builder stamp would have silenced a new
conversation — and sets the doorman's refresh, so a conversation's first turn is the
full folder; a resumed conversation fires no `SessionStart` and keeps its folder. A
payload without the prompt (agy before 1.4.7) keeps the pre-TS6 injection, unchanged
(Navigator decision). Measured live on agy 1.4.7 with real providers, headless and
interactive: every verdict passed, the model signed every delta turn, and the hook took
0.23–1.02 s against agy's 15 s budget; the parity matrix's Antigravity row now reads
agy 1.4.7. Story package under
[CV9.DS8](../project/roadmap/cv9-mirror-1-0/cv9-ds8-one-doorman-mirror-s-context-before-the-model-on-every-runtime/index.md).

### 2026-10-25 — CV9.DS8.US5: Pi through the one doorman, at L4

The Pi extension (`.pi/extensions/mirror-logger.ts`) is the fourth caller of the one
doorman. On every run a person starts, `before_agent_start` runs `mirror doorman
--prompt … --session-id <session file>`, awaits it, and returns the block as a
`mirror-context` custom message — a user-role message after the prompt, opened by the
delivered line the `mm-mirror` skill reads as delivery (TS3) — or nothing: outside
Mirror Mode the doorman reads and exits in 0.21 s with no snapshot, no embedding, no
context. The doorman runs on the per-session chain ahead of the `user-prompt` logger,
so the logger's whole-row upsert cannot overwrite the full load's session state. At
`session_start` the extension sets `MIRROR_SESSION_ID` to the session file (TS1's P2,
cleared at shutdown), so the model's own `mirror mirror load` on an unprompted question
and `mirror build load` on a mode switch name this session instead of guessing one.
The memory threshold DS8's policy names is on the **semantic** score, which the ranker
now reports beside the hybrid one: a fresh, reinforced memory floors at 0.35 on the
hybrid with no semantic match at all, so a composite threshold would have been a
recency gate; 0.4 is the rule the attachments already obey, and the front-door log
carries both numbers per ranked memory. Pi's parity row moves to L4 (the extension's
harness test is its automated proof; no isolated `smoke_pi.sh`). Live measurement on
the installed Pi is the story's validation; story package under
[CV9.DS8](../project/roadmap/cv9-mirror-1-0/cv9-ds8-one-doorman-mirror-s-context-before-the-model-on-every-runtime/index.md).

### 2026-10-24 — CV9.DS8.US4: Claude Code and Codex through the one doorman

The Claude-family inject hook (`mirror-inject.sh` → `claudeInject`) no longer carries a
policy of its own. It keeps CR143's runtime check and CR100's missing-session warning,
then hands the turn to `mirror doorman --prompt … --session-id …` in-process and writes
back what it delivers: the full folder on the explicit form, opened by the delivered
line the `mm-mirror` skill trusts (TS3), so the turn loads once; a delta — the newly
routed persona, the memories and attachments for the prompt, one embedding — on each
ordinary turn while the session is in Mirror Mode; nothing otherwise. The hook's two
cases and their reader (`needsInject`, `markInjected`) are gone; nothing reads
`runtime_sessions.hook_injected` any more, and the column with its four writers is one
debt item for a `runtime_sessions` migration. The review found what "Mirror Mode on"
had to mean: `mirror_active` alone is cleared only by `mm-new`, so a `/mm:build` in the
same session would have put "answer as the mirror" on every Builder turn — the doorman
now also requires the session's active operating mode (its own row, else the global)
to be Mirror Mode, and a Mirror load stamps the named session's row so a re-entry
resumes the deltas. Measured on the CLI against a 61 MB home: a delta is ~1 s and
2.5–8.5 KB, 3 of 5 memories repeat on a same-domain follow-up (US5's threshold input);
embedding 15 s and reception 10 s timeouts sit under the hook's 30 s cap. Live
measurement on the installed Claude Code and Codex is the story's validation; story
package under
[CV9.DS8](../project/roadmap/cv9-mirror-1-0/cv9-ds8-one-doorman-mirror-s-context-before-the-model-on-every-runtime/index.md).

### 2026-10-24 — CV9.DS8.TS3: the mm-mirror skill trusts delivered context, and one signature rule

The `mm-mirror` skill's hard constraint, in both authored bodies (Pi's, which Codex
reads through `.agents/skills/`, and Claude Code's, which the plugin copy is generated
from), is now *load first, unless the runtime delivered the context for this turn*: a
block the hook or the extension placed in this turn's context, opening with the prefix
`doorman.ts` exports, `=== mirror context delivered by the runtime for this turn`. A
`full` block carries the transition surface, rendered from the block; a `delta` carries
none. "This turn" is literal: an earlier block, memory of a load, or the prefix inside a
tool result is not delivery, so on a runtime whose doorman is not wired yet the skill
loads as before. The Claude body no longer tells the model to load a second time on an
explicit turn. The signature is one rule, `◇ persona-name` as `AGENTS.md` states (DS8
decision 2): the skill's `✦ Persona:` and "do not reuse ◇" are gone, and the core's
stderr banner signs `◇ <persona>`. `ts/test/scripts/mirrorSkillContract.test.ts` holds
the five surfaces together and names the one that drifts. Story package under
[CV9.DS8](../project/roadmap/cv9-mirror-1-0/cv9-ds8-one-doorman-mirror-s-context-before-the-model-on-every-runtime/index.md).

### 2026-10-24 — CV21 done: Runtime Expansion II

CV21 closed with DS11, its last Delivery Story. Mirror Mind is one canonical plugin with
an MCP server, and five runtimes run it at the parity the contract's matrix records:
Claude Code, Codex, and Antigravity at L4; Grok Build and Pi at L3. Gemini CLI is
retired, Antigravity its successor. A home's own extensions reach every runtime through
a per-home plugin. CV21 resumed under Ariad on 2026-10-13 after its June spikes, was
re-baselined by DS12 the same day, and shipped in v0.33.0 through v0.36.3; DS11 waits
for CV21's own release. Each Done condition and the record that met it are in the
[CV21 index](../project/roadmap/cv21-runtime-expansion-ii/index.md#done-condition).

### 2026-10-24 — CV21.DS11: one parity matrix, the two Claude Code facts measured, agy's stale copy named; DS11 done

The runtime interface contract holds the one parity matrix: five runtimes, each row
sourced to the record that measured it with version, binary, and date, and a guard in
`npm test` holding README, Getting Started, REFERENCE, and the architecture to it. A
decision makes the matrix the single authority. Writing it made the L3/L4 line
explicit: at L4 the runtime hands Mirror's context to the model through a hook, at L3
the model loads it through `/mm-mirror`. By that line Pi, claimed L4 with no record
behind it, is L3, the Navigator's decision, and CR165 is the way back. Gemini CLI is
named retired beside the matrix. Measured on Claude Code 2.1.310 through a scratch
route: the status line is a step a user adds,
`mirror welcome --status-line --session-id $CLAUDE_CODE_SESSION_ID`, and each session
shows its own mode; a project's `AGENTS.md` is read by itself only without a
`CLAUDE.md`, and this checkout's import is the only carrier of the Operating
Instructions. `runtime diagnose` and `runtime update` name an agy copy of the plugin an
update left behind, DS5.US2's deferred debt. Reviewed through five lenses before
approval and validated by the Navigator; three debts deferred with triggers. Found on
the way and captured: CR166 (a plain-language journey switch strands its turn), CR167
(the status line shows another session's journey), CR168 (Pull invents a placeholder
story for a package-less Delivery Story). DS11 was CV21's last Delivery Story; CV21's
closure and its release boundary are next. Not yet released.

### 2026-10-24 — CR163: the suite leaves nothing behind, and CI notices if it does

A full `npm test` run left 448 temp directories and a file behind, under `/tmp` and the
system temp folder, and nothing noticed: 47,774 had piled up on the maintainer's machine
since 9 September, removed by hand the night v0.36.3 shipped. Now one helper, `tempDir`,
makes every temp home the suite needs under `os.tmpdir()` and removes it when the test
file's process exits, after every hook. It hands back a `tmp/` directory, because the
product's copy-only guard (CR030) refuses a database write whose path has no `tmp`
segment, which is why the suite had hardcoded `/tmp`. The 40 leaking sources moved to
it, and 21 of the 22 files that already cleaned up; `storyWorld` folded in.
`mirrorLoggerExtension`'s leftover was detached front-door processes outliving the file;
it now waits for them. A repository guard, `checkTestTempHomes`, keeps a literal `/tmp`
out of `ts/test`, and CI's first suite run goes through
`scripts/test_leaves_nothing.sh`, which gives it an empty `TMPDIR` and fails if anything
is left there: red on the unchanged tree, 78 entries, and green after, on ubuntu and
macOS. `builderWorld` keeps its `/tmp` root, because `pathsWalk` sees a leaked absolute
path only under a short root: captured as CR164. Reviewed through five lenses before
approval; validated by the Navigator; done, its review finding nothing disproportionate
and no debt but CR164's. No release: tests, CI, and docs only.

### 2026-10-23 — v0.36.3 released: A Skill You Invoke Is Not Something You Said

Patch release of one Change Request, CR160, cut the day it closed, with CR159's docs:
on Pi, a skill picked from the menu or typed is no longer stored as the person's
words, and neither is its reply; a question asked with `/mm-mirror` is stored as the
question; Pi's turns go through the rule the other runtimes have. `mirror
conversations skill-turns` repairs what earlier versions stored, a dry run until
`--apply`, which verifies a backup first. No migration. The two real homes on the
maintainer's machine are repaired once the production install carries it and every Pi
session on each has restarted. Tag and `stable` pushed; CI green on the promoted
commit; the trusted-publisher stage approved; `latest` and `stable` at 0.36.3; GitHub
Release published; the production install updated through `runtime update` (backup
verified, nothing to migrate, status ready). Both real homes repaired with it the same
night, once the two Pi sessions still running the old extension were closed: 205 skill
turns removed from the production home and 165 from the development home, 20 Mirror
questions kept in each, 31 and 24 conversations left with no user turn deleted, 13
titles rebuilt; each second dry run found nothing; nothing else moved.

### 2026-10-23 — CR160: a Pi skill invocation is not recorded as the person's words; the repair for what was

Pi expands a skill picked from its menu, or typed as `/skill:<name>`, into the skill's
whole body before its extensions see the prompt, and Mirror's Pi extension logged that:
225 user turns in the production home and 185 in the development home were skill
bodies stored as things the person said, titling conversations and feeding
extraction. Now the extension sends what was typed, read from Pi's `input` event, with
a turn id it mints, to the same `user-prompt` and `stop` handlers every other runtime
uses: a skill invocation and its reply are not recorded, a Mirror question is recorded
as the question, and a prompt has one reply row. `mirror conversations skill-turns`
repairs what earlier versions stored, a dry run until `--apply`, after a verified
backup and in one transaction: Mirror questions kept, other skill turns removed,
conversations left with no user turn deleted (31 and 24 on copies of the two homes),
block-born titles rebuilt. A route committed with the CR measured both sides on Pi
1.4.0. Reviewed through five lenses before approval; validated by the Navigator on a
scratch home and on copies of both real homes. Captured from its review: CR161 and
CR162. Not yet released; the real homes are repaired after the release.

### 2026-10-22 — CR159: how Pi invokes a skill, measured and written down; CR160 captured

The docs called Pi's skill commands `/mm-<skill>`, as if Pi registered them. Measured on Pi
1.4.0 in a scratch home: Pi registers each skill as `/skill:<name>`, and typing `/mm-`
opens its menu, which lists the skill under that name; a bare `/mm-<skill>` reaches the
model as text, which loaded the skill in the one turn measured. REFERENCE, Getting
Started, and `mm-help` now say to pick the skill from the menu; the contract records the
measurement; the model keeps the skill's name. The authoring guide's step 7a has its two
dashes back. Planning found the bigger defect, captured as CR160: a skill picked from
Pi's menu reaches the Mirror logger expanded, and is stored as the skill's body, as if
the person had said it: 225 such turns in the production home and 185 in the development
home. Reviewed through five lenses before approval; validated by the Navigator through
the menu pick. Not yet released.

### 2026-10-22 — CV21.DS5.TS4: how extensions reach each runtime, where a user reads it; DS5 done

The runtime interface contract holds one table for a home's installed extension on the
five runtimes: what reads it, the wiring step exactly as `mirror extensions install`
prints it, the reinstall a copying runtime needs after a change, and the spelling US3
measured, with version, binary, and date. The extension docs, `review-copy`'s
`SKILL.md`, Getting Started, REFERENCE, and README each carry their part and link it,
and wherever invocations are listed one line says what to run when a skill is not
listed. Corrected on the way: `ext:review-copy` shown as a typed Claude Code command,
`expose-claude` called the Claude Code path, the contract's Claude Code step without
the `mkdir -p` the install prints, and a manifest comment that read as if a `codex:`
block reached Codex. Reviewed through five lenses before approval and validated by the
Navigator cell by cell; the contract's repeated commands paid in a Refactor, a test
tying the docs' commands to the code deferred. US3's `route.sh static` now holds the
authoring guide's listings to its fixture. Found on the way and captured as CR159: the
docs spell Pi's skills by their bare name where Pi 1.3.0 registers `/skill:<name>`, and
the authoring guide's step 7a lost two dashes. DS5 is done; DS11 is CV21's last
Delivery Story, then its release boundary. Not yet released.

### 2026-10-21 — v0.36.2 released: Clearing Out What Another Home Copied

Patch release of one Change Request, CR154, cut the day it closed so the clean-up
v0.36.1 left to a SQL query is a command: `mirror conversations imported` lists the Pi
conversations an earlier version imported, by folder and beside how many sessions the
home logged live there, and `remove` deletes the ones named, a dry run until
`--apply`, which verifies a backup first. `discard-current` no longer fails on a
conversation a Soul Mode integration names. No migration. The two real homes on the
maintainer's machine are cleaned with it once the production install carries it.
Tag and `stable` pushed; CI green on the promoted commit; the trusted-publisher
stage approved; `latest` and `stable` at 0.36.2; GitHub Release published; the
production install updated through `runtime update` (backup verified, nothing to
migrate, status ready). Both real homes cleaned with it the same hour: 140
conversations from the production home and 434 from the development home, each a copy
of the other home's live conversation, a test fixture, or a duplicate kept in the home
its folder belongs to; nothing else moved. Then the leftovers by the same rule — one
copy of each session, in the home whose folder it is — 32 more and 24 more, leaving 27
and 57 imports that are each the only copy of their session.

### 2026-10-21 — CR154: a home lists and removes the Pi conversations it imported

`mirror conversations imported` shows what an earlier version imported rather than
logged, one line per folder the session came from, beside how many Pi sessions the
home logged live there — the number that tells another home's work from this home's
own gaps. `remove` takes ids or one exact folder; it is a dry run until `--apply`,
which takes and verifies a dated backup, then removes in one transaction that decides
the set again. Reviewed through five personas before approval; the blocker they found
is fixed with it: the deletion `discard-current` used missed `identity_integrations`,
so it failed on any conversation a Soul Mode integration named, and one module now
decides all six referencing tables, with a schema test for a seventh. Strict parsing,
shared with `backup` and `repair-encoding`, keeps a typo from widening a removal.
Validated by the Navigator on a scratch copy of the development home: 418
conversations from the production workspace's folder removed, and nothing else moved.
Not yet released; the clean-up of the real homes is the Navigator's to run.

### 2026-10-21 — v0.36.1 released: A Home Keeps Only Its Own Pi Sessions

Patch release of one Change Request, CR153, cut the day it closed, as its review
recommended: the defect shipped in 0.36.0, any machine with two homes had it, and the
only protection was an advanced setting. Session maintenance imports no Pi session; a
home's Pi conversations are the ones the Pi extension logged into it, and
`PI_SESSIONS_DIR` is inert. The note shows how to list what an earlier version
imported, says the backups hold the same rows, and asks everyone with more than one
home to update every install. No migration. On the maintainer's machine the
production home runs the published package, so it is protected from the day this
release is installed there.
Tag and `stable` pushed; CI green on the promoted commit; the trusted-publisher
stage approved; `latest` and `stable` at 0.36.1; GitHub Release published. The
production install updated the same hour through `runtime update` (backup verified,
nothing to migrate, status ready), and the installed package, run against a scratch
home beside another home's session, imported nothing.

### 2026-10-21 — CR153: session maintenance imports no Pi session

The Pi backfill walked Pi's session directory and imported every file a home did not
track. Measured read-only on the maintainer's two homes before planning: 543
conversations each had taken from the other since July, each titled again through the
provider, while the gap the walk existed to fill came up once in three months. The
Navigator chose to retire it over a claim table or a mark in Pi's files, after a
review through six personas, every finding folded in. A home's Pi conversations are
now the ones the Pi extension logged into it; the backfill, its import seam, and
CR121's birth floor are deleted, `PI_SESSIONS_DIR` is inert, and a retired-surfaces
row keeps them gone. Test first: three cases red on the old code, green after. The
Navigator's route put the published 0.36.0 beside the checkout on the same synthetic
session and on the real Pi history, and ran a live Pi session against a scratch home.
Captured from the review: CR154, CR155, CR156. The production home on this machine
runs the published package, so it is protected only once a release carries the
change.

### 2026-10-20 — CV21.DS5.US3: `review-copy` on every runtime, measured live

The per-home plugin proven on the thing it was chosen for, from the registry's
0.36.0 in a prefix with a space, every runtime wired by the printed steps alone:
`review-copy` with its real body and `hello` — the authoring guide's listings,
extracted verbatim — listed on Claude Code 2.1.304, Codex 0.163.0, Antigravity 1.4.3,
and Grok 1.0.62, and each session's work read back from the scratch home rather than
claimed: one `consult` row and a report carrying the ledger's model id per
`review-copy`, one ping with the cell's own canary per `hello`, no disk search. The
interface logged on Claude Code, Grok (a TUI probe), and Antigravity; the prompt only
under `codex exec`. The route found three product defects — CR151 (the transcript
backfill fills conversations by time window), CR152 (`codex exec` never runs the
plugin's async Stop and SessionEnd to Mirror), CR153 (a home's Pi backfill imports
another home's sessions, which the route's Claude cell on the real `HOME` exposed on
the person's own data before the route closed the hole) — each decided to be fixed in
its own Change Request, and twelve defects of its own, each a reader wrong while the
session was right. US$ 0.30 on Grok, US$ 0.011 on OpenRouter. TS4 remains.

### 2026-10-20 — v0.36.0 released: Five Runtimes, and a Home's Extensions on Every One

Minor release closing CV21.DS10 (Grok Build at L3 through the canonical plugin)
and carrying CV21.DS5.US2 (a home's extensions as one generated plugin per home,
on all four plugin runtimes) and three Change Requests found by use: CR145, the
extension settings file; CR148, a quiet exit on a closed pipe; CR149, `bind`
checking what it binds. No migration; an existing user with extensions
regenerates the plugin by re-installing any one of them, and the report prints
the wiring. DS5.US3 and TS4, DS11, and CR146/CR147/CR150 named as what is not in
it. Three versions bumped (package, the plugin's `.claude-plugin/plugin.json`,
and the root `plugin.json` marker Grok and agy read — a third since DS10.US1).
**Re-cut once, minutes after the first promotion.** The first tag was created
before CI on the preceding push had been read: that run was red at the
extension catalog smoke, which bound a capability no fixture declares to a
persona no home has — the fiction CR149 now refuses. The product was right and
the smoke stale; the smoke now seeds the persona and declares the capability in
its own copy of the fixture, as a user's sequence would. The unpublished tag was
deleted and recreated on the green commit at the Navigator's direction; `stable`
fast-forwarded. Nothing public had consumed the first tag. Lesson, now in the
release note's record: the doctor does not read CI, so the promoter must.
Tag and `stable` pushed; CI green on the promoted commit; the trusted-publisher
stage approved; `latest` and `stable` at 0.36.0; GitHub Release published.

### 2026-10-20 — CR145, CR148, CR149: three Change Requests from using the product

One day, three CRs, each reviewed through the personas before a line was written
and each validated by the Navigator on a scratch home against the checkout's
binary by path. CR145 (RS011, a new story for the gaps the extension contract
has): `<mirror-home>/extensions/<id>.env`, merged under the environment at both
spawn points, reaching the one spawned process; the listing line with four
states and an exposure note; `uninstall` naming the file it leaves; a
`settings_unreadable` diagnostic. CR148: `exitQuietlyOnBrokenPipe` at both
entries, exit 0 on `EPIPE`, the hook leaving one `hooks.log` line; the package
smoke proves it through the loader shim. CR149: four checks in `runBind` before
the insert, the bindings golden kept byte for byte with its world enriched.
Captured on the way: CR146, CR147, CR150. Two lessons about validation routes,
in the release note. The roadmap idea CR145 came from was removed from the
ideas section on capture; the private names it carried never reached the
public record.

### 2026-10-19 — CV21.DS5.TS1 and US2: a home's extensions reach every runtime

TS1 measured DS12.TS5's three shapes — user-level skill roots, a per-home
generated plugin, MCP prompts — in scratch homes on claude 2.1.296, codex
0.163.0, agy 1.4.2, and grok 1.0.62, each cell read by the runtime's listing and
then by a headless turn asking for a canary, tool calls classified so a disk
search does not count. The per-home plugin was the one shape that qualified on
all four; the decision and the table are in decisions.md. US2 built it:
`extensions install|uninstall|sync` regenerate `runtime/plugin/mirror-ext-<user>/`
at `0.1.<generation>` and print the step a runtime still needs; `diagnose` raises
five `ext_plugin_*` findings with their repairs; `status` shows the plugin line.
Measured on all four runtimes, two homes side by side. Paid on the way: the
canonical plugin's Claude Code step gained `mkdir -p`. Captured: CR144 (the DS7
routes and agy's credential). Carried to DS11: the canonical plugin's missing
agy finding. US3 and TS4 remain.

### 2026-10-18 — CV21.DS10: Grok Build through the canonical plugin, at L3

Four stories in one day on grok 1.0.62. US1 measured five install shapes and
chose two printed steps — the trusted copy and a home rule for the Operating
Instructions — and found that the root `plugin.json` marker DS7 added had been
hiding the plugin's version and MCP server from Grok since 2026-10-17; the marker
now carries both, one server on all four runtimes. TS2 closed DS12's "ready but not
attached": the server attaches, the tools sit behind `search_tool`/`use_tool`, and
the zero count was a snapshot taken while the server was `pending` — measured
headless by field, with a control plugin. US3 measured L3: an ablation proved the
rule is what reaches the model, the canaries never did, `/mm-mirror` answered `◇
financial`, every turn logged `grok_build`, and the close fit Grok's 1.5 s bound
with the deferred tail finished at the next start — DS4.TS2 on Grok, with a key.
TS4 wrote it where a user reads it (the contract's Grok reference implementation,
README, Getting Started, REFERENCE, AGENTS.md) and paid CR143: the inject hook
returns at once on Grok instead of spending 2–3 s per load on a context Grok
discards. Three scratch routes, re-runnable; US$ 0.20 on Grok over seven
headless sessions (the TUI session on the account's plan) and under a
cent on Mirror for the whole DS. DS10 rides DS5's or DS11's release.

### 2026-10-18 — v0.35.0 released: Four Runtimes, One Successor

Minor release closing CV21.DS8. The Gemini CLI integration no longer ships;
Antigravity stands in its place, the gate met by DS7.US4's live L4 on agy
1.4.2. Three stories in order: US1 removed the wrappers, the `gemini:*` hook
family, the `init` steps, and the smoke, with a `gemini-cli` retired-surface
row split by story so nothing went red between them; US2 swept twenty
runtime-facing docs and widened the row; US3 wrote the cutoff into the note —
opening with what the user keeps — and the un-wiring guidance into Getting
Started and troubleshooting, with the one fact the note most needed
measured: Gemini CLI 0.61.0 skips a missing hook command in silence. Paid on
the way, outside the stories: the `agy.ts` typecheck error (CI's typecheck
gate red since DS7.TS3) and the plugin copy's `REFERENCE.md` link (the docs
link check red since DS7.US1) — the first fully green push to `main` since
DS7. Tag and `stable` pushed; the trusted-publisher stage approved; `latest`
and `stable` at 0.35.0; GitHub Release published. D-031 recorded and
cross-referenced to CR142.

### 2026-10-17 — v0.34.0 released: Codex Through the Canonical Plugin

Minor release closing CV21.DS4. Codex runs Mirror through the canonical
plugin: two commands install it from the marketplace the package ships,
measured live at L4 on Codex 0.163.0 (US4). The v0.32.1 wrapper wiring
retired (TS5, with its cutoff recorded and a retired-surfaces guard), and
`runtime diagnose` / `runtime update` now report a stale Codex plugin cache
with the measured re-add command (TS6). Tag and `stable` pushed; the
trusted-publisher stage dispatched; GitHub Release published. Also closed on
the way: TS5 (wiring retirement, CR142 captured from its validation) and
TS6 (plugin-wiring findings and the post-update hint).

### 2026-10-17 — CV21.DS4.TS6: an updated Mirror reaches Codex's plugin cache

`runtime diagnose` reports `codex_plugin_cache_behind` (both versions, the
re-add command measured on Codex 0.163.0, which has no plugin-update verb)
and `claude_plugin_link_dangling`; a successful `runtime update` prints the
re-add line against the landed version read from the updated tree. Readers
take their roots as arguments (the CR123/128/137/142 hermeticity lesson);
one shared command constant keeps `init` and diagnose in agreement (CR071).
Live E2E in a scratch CODEX_HOME: re-add replaces the cached version in
place, no remove needed. DS4's Done condition met; DS4 closed.

### 2026-10-17 — CV21.DS4.TS5: v0.32.1's Codex wiring retires

Gate met by US4, so the wrapper surface went: `scripts/codex-mirror.sh`,
`scripts/codex-hooks/`, the `codex:*` hook family, the JSONL backfill (its
only caller was the wrapper; the plugin's SessionEnd never read it),
`smoke_codex.sh`, the pack guards, and the CI step. A `codex-wrapper`
retired-surfaces row seeds every deleted path. Docs name the marketplace
install alone; the cutoff is recorded in the story package for this
release's note. CR142 captured from validation: the Claude plugin smoke's
negative probe fails on machines with a global `mirror-hook`.

### 2026-10-17 — CV21.DS4.US4: Codex at L4 through the shipped plugin, measured live

Two live sessions on Codex 0.163.0, the second under a pre-registered, self-checked,
subject-pinned route after the Navigator asked for proof beyond doubt. Everything a
Claude Code user has, on Codex, through the plugin alone: skills, the Operating
Instructions as a developer message, Mirror Mode and the owed injection, logging as
`codex` with replies, MCP tools reached directly. The measurement found that 0.163.0
detaches the TUI on `/quit` and fires SessionEnd only when its daemon reaps the thread
thirty minutes later; TS2's close then runs as designed with a real key. A named scope
change gave Mirror a safety net (an idle conversation on a session that outlives its TUI
is closed and the session deactivated), a live-binding rule (`codex resume` starts a new
conversation), and a not-closed-twice guard, each proven live in session B. Debt paid: a
conversation owed its deferred finalization is no longer retitled first. Every red line
in the second run was a route reader, corrected; the Navigator waived the re-run the
route's own rule asks for
([decision](../project/decisions.md#codex-is-at-l4-through-the-canonical-plugin-and-its-session-ends-when-codexs-daemon-says-so)).
Also repaired: the CV21 index, duplicated by TS3's commit through a `$\`` replacement
pattern, restored from TS2's.

### 2026-10-17 — CV21.DS4.TS3: Codex's `$`-skill turns follow the slash-command rule

DS2's second carried debt, paid. One predicate, `isCommandTurn`, now decides for every
hook in our process: a prompt opening with `/` (anything) or with `$` and a skill name
is a command turn — skipped, its turn recorded so the Stop hook skips the reply — with
the Mirror form's exception in both sigils. On Codex a `$mm-journeys` and its rendered
table were logged as conversation and read by extraction as if the person had said it;
no longer. `$5 a month` stays conversation everywhere
([decision](../project/decisions.md#a-skill-turn-is-a-command-turn-in-every-runtimes-sigil)).
Validated by the Navigator through the real wrappers on this tree (8/0).

### 2026-10-17 — CV21.DS4.TS2: SessionEnd's close tail survives Codex's 1 s bound

DS2's carried debt, paid. The shared Claude-family `session-end` now picks its tail by
the session's runtime: Claude Code (async hook) runs the full tail as before; Codex (1 s,
synchronous) and Grok (1.5 s) close without any LLM work — `ended_at`, the session
inactive, the backfill, a `close_tail_pending` flag, the backup — and the next session
start's maintenance extracts and finishes the tail (`Finished deferred close tails: N`,
five per start). On every runtime the session is marked inactive before any LLM call,
closing the stale-`active` window behind DS12.TS2 L9. `runtime diagnose` reports a flag
older than a day. No hook timeout changed
([decision](../project/decisions.md#a-runtime-that-bounds-sessionend-closes-without-the-llm-tail-and-the-next-start-finishes-it)).
Validated by the Navigator through the real wrappers on this tree (20/0, the hook at
492 ms); the first run, through the published package on the PATH, measured the old
behavior exactly and fixed the route. Deferred: extraction's persist window as one
transaction.

### 2026-10-17 — CV21.DS4.US1: Codex installs Mirror from the marketplace the package ships

CV21.DS4 was re-pulled over an authored decomposition (US1, TS2, TS3, US4, TS5, TS6)
and its first story closed. The npm package root is now a Codex marketplace:
`.agents/plugins/marketplace.json`, generated by `buildClaudePlugin.ts` beside the plugin
manifest and guarded by `--check` and the pack-contents guard. `mirror init` prints
Codex's wiring as `codex plugin marketplace add "<pkg>"` and
`codex plugin add mirror-mind@mirror-mind`, in place of v0.32.1's skills link, `AGENTS.md`
link, and wrapper; Getting Started names what a v0.32.1 user undoes and the two `remove`
commands. Validated by the Navigator on Codex 0.162.1 (`route.sh all`, 28/0): the
install from a prefix path outside `$HOME` with a space in it, 25/25 skills through the
plugin alone, the MCP server listed, clean removal, and a project's marketplace file
ignored unprompted ([decision](../project/decisions.md#codex-installs-mirror-from-a-marketplace-the-package-ships)).
The wrapper still ships until TS5, after US4 measures L4 live.

### 2026-10-17 — v0.33.4 released: A Name Is a Key

`v0.33.4` is a patch release of three first-run corrections: two from a contributor's
PR #43 (@rodrigoimmaginario) and CR141, which its review opened. `init --help` created a
home named `--help`; `init ../escaped` created one outside `.mirror-minds`; `init "My
User"` put a space into `MIRROR_USER`. A user name is now a kebab-case key like a journey
slug or a persona id (CR104), refused otherwise with a name that would work and nothing
created. `identity edit` on Windows opens Notepad when no editor is named.

Where it stands:
- `stable` and the tag on `01a319d8`, promoted 2026-10-17;
- npm `latest` and `stable` on `0.33.4`, with SLSA provenance, published 2026-10-17;
- the GitHub Release, marked latest.

The route, in order:
- PR #43 reviewed, approved, merged through GitHub (`78477b01`); the review's wider finding
  captured as CR141 and worked at once, test first, on `main` (`34fa465a`);
- release note, version bump, and every gate run locally: the suite (3218), typecheck,
  lint, the retired-surface tripwire, the pack guard (481 files; it refused the note's
  first draft for naming the author, and was right), doc links, skill command parity,
  the plugin's `--check`, both custody proofs, the five e2e smokes, the package smoke under
  a path with a space (76), the updater smoke (103);
- CI green on the release commit, Tests and Docs;
- `release:promote --push`; the publish workflow staged from CI on the tag, run
  `39021901595`; the Navigator approved the environment, the staged version (2FA), and
  `latest`;
- a stranger's install from the public registry: `0.33.4`; `init "My User"` refused with
  `my-user` suggested and nothing created; `init my-user` creates its home.

To observe: the Notepad round trip with a changed buffer, asked of the contributor on
PR #43.

### 2026-10-16 — v0.33.3 released: Mirror Finds Itself Under Any Path

`v0.33.3` is a patch release of one Change Request, CR140, carried by a contributor's
PR #42 (@rodrigoimmaginario, with @lgarciasbr's macOS reproduction). Mirror read its own
install path from `URL.pathname`, so a checkout or package under a path with a space or
a non-ASCII character read as `Install: unknown`, the welcome card showed no update, and
`runtime update` refused. The path is now a filesystem path, a retired-surface row keeps
the idiom out, and an `unknown` install names the path it looked up from. On Windows,
npm's global layout is recognized and npm runs with no shell, verified on Windows in CI
for the two files they touch; there is still no Windows product.

Where it stands:
- `stable` and the tag on `8541d2de`, promoted 2026-10-16;
- npm `latest` and `stable` on `0.33.3`, with SLSA provenance, published 2026-10-16;
- the GitHub Release, marked latest.

The route, in order:
- the PR reviewed through four lenses (engineer, QA, DevOps, security), changes
  requested, every item taken in a second round, approved, merged with its six commits
  (`5e08734b`; GitHub's merge button refused for want of the `workflow` scope, so the
  merge went through git);
- the new `windows-install-kind` job failed on its first run on `main`, on the reviewer's
  own test comparing a fixture against its POSIX spelling; fixed the way the PR had fixed
  six others;
- release note, version bump, and every gate run locally: the suite (3216), typecheck,
  lint, the retired-surface tripwire, the pack guard (480 files), doc links, skill
  command parity, the plugin's `--check`, both custody proofs, the five e2e smokes, the
  updater smoke (103), and the package smoke under `/tmp/mirror pkg Código` (76), which
  first needed its own Gemini section to stop splitting the work directory on the space;
- CI green on the release commit, Tests and Docs;
- `release:promote --push`, which tagged, moved `stable`, and pushed both;
- the publish workflow staged from CI on the tag, run `38973924428`;
- the Navigator approved the `release` environment, the staged version (2FA), and
  `latest`;
- a stranger's install from the public registry into `/tmp/mirror stranger Código`:
  `Install: package (mirror-mind@0.33.3)`, migrations `17/17`, `ready` after `init`,
  `update --check` `up_to_date` through `stable`, the release's own note from
  `release-notes latest`, `pending --from 0.33.2` listing one release from the registry.

To observe: this machine's own installs, and whether an affected person's one-time manual
update goes as the note says.

### 2026-10-15 — v0.33.2 released: Git Runs Where Mirror Lives

`v0.33.2` is a patch release of one Change Request, CR138. On a clone install, `runtime
status`, `version`, and `diagnose` describe the install from any directory, and git runs
only in the install's own checkout. Before, a checkout someone else made could have its
`core.fsmonitor` command run through these commands. Package installs were never exposed.

Where it stands:
- `stable` and the tag on `ccdf2d85`, promoted 2026-10-15;
- npm `latest` and `stable` on `0.33.2`, with SLSA provenance, published 2026-10-15;
- the GitHub Release, marked latest.

The route, in order:
- release note, version bump, and every gate run locally: the suite, typecheck, lint,
  the retired-surface tripwire, the pack guard (479 files), doc links, skill command
  parity, the plugin's `--check`, and both smokes;
- CI green on the release commit, Tests and Docs;
- `release:promote --push`, which tagged, moved `stable`, and pushed both in 5 s;
- the publish workflow staged from CI on the tag, run `38812571296`, its summary
  printing the `latest` move;
- the Navigator approved the `release` environment, the staged version (2FA), and
  `latest`;
- a stranger's install from the public registry, into a prefix that is a git
  repository: `0.33.2`, `Clone role: none (package install)`, `ready` after `init` and
  `seed`, the release's own note from `release-notes latest`, `pending --from 0.33.1`
  listing `v0.33.2` from the registry, and from inside a repository with a hostile
  `core.fsmonitor`, no command run by `status`, `version`, or `diagnose`;
- this machine's Homebrew package updated to `0.33.2`, its clone-role row `none (package
  install)`.

Nothing from the release is left to observe.

### 2026-10-15 — CR138 done: status, version, and diagnose answer for the install, and run git nowhere else

For a clone install, `runtime status`, `version`, and `diagnose` named the install on
their first line and then described the repository holding the cwd. A healthy clone read
`attention needed` from any directory outside its checkout, the cwd's channel and
clone-role markers were reported as the install's, and from inside another project
`diagnose` reported that project's uncommitted files as Mirror drift. Selection brought
`diagnose` into scope and captured CR139, the loop that counts every verdict that exits 1
as a front-door error.

The panel's security lens found a third face. Git reads the repository's own config, and
`core.fsmonitor` there names a command git runs on `status`. So running these commands
inside a checkout someone else made ran a command that checkout chose. That was measured
on the released code of a clone install; package installs were never exposed.

Now:

- one rule, `inspectionRootFor`, says where the repository rows come from: `--start`
  when given, else a clone's own checkout, else nowhere;
- `status`, `diagnose`, and the update gate name no cwd, and the channel row is
  `runtime channel`'s;
- a package's clone role is `none (package install)`, and an install that cannot be
  identified inspects no repository and says why;
- `version --start PATH` is the one documented way these commands run git outside the
  install.

The new suite runs every command from a plain directory and from a hostile project whose
`core.fsmonitor` creates a marker; the marker never appears. No golden moved. The
Navigator validated the route in their own shell, and CI passed on `caaa0a85`. No debt
is carried, and three limitations are named in the CR. Released clone installs keep the
exposure until a release carries the change.

### 2026-10-15 — v0.33.1 released: The Install Answers For Itself

`v0.33.1` is a patch release of six RS010 Change Requests closed since `v0.33.0`: CR125,
CR132, CR133, CR134, CR135, and CR137. Its subject is the defect three of them share: the
welcome card, the status line, and both release-notes readers answered for the cwd, or
for the repository around the install, instead of for the install that was running.

Where it stands:
- `stable` and the tag on `4dfa4b35`, promoted 2026-10-15;
- npm `latest` and `stable` on `0.33.1`, with SLSA provenance, published 2026-10-15;
- the GitHub Release, marked latest.

The route, in order:
- release note, version bump, and every gate run locally: the suite, typecheck, lint,
  the retired-surface tripwire, the pack guard (478 files), doc links, skill command
  parity, the plugin's `--check`, and both smokes;
- CI green on the release commit, Tests and Docs;
- `release:promote --push`, which tagged, moved `stable`, and pushed both over SSH in
  7 s, the push that timed out at `v0.33.0` (CR132's observation);
- the publish workflow staged from CI on the tag, run `38781365706`, and its summary
  printed the `latest` move (CR125's observation);
- the Navigator approved the `release` environment, the staged version (2FA), and
  `latest`;
- a stranger's install from the public registry, into a prefix that is a git
  repository: `0.33.1`, `release-notes latest` reading its own note, `pending --from
  0.33.0` listing `v0.33.1` from the registry, and a welcome card with no update line.

The Homebrew package was updated to `0.33.1` the same evening. CR133 and CR134 held there:
the package reads its own notes, and `pending` lists `v0.33.0` and `v0.33.1` from the
registry, byte-identical from any directory. CR135's status line reads `✓`, but its home
held no cached verdict by then, so there was nothing stale for the new line to hide.

The first session start in that home on `0.33.1`, at 21:15, asked the registry in 595 ms
and wrote `up_to_date` (CR135). Nothing from the release is left to observe.

### 2026-10-15 — CR134 done: release-notes pending answers for the install that is running

`release-notes pending` built its answer from the cwd's git repository: `none` outside
any repository, another project's notes inside one, after a fetch from that project's
remote, and nothing true for a package at all. Selection found a second defect: split at
its first slash, a `--ref` value reached `git fetch` as `--upload-pack=<command>`, and git
ran it.

Now:

- a clone reads `origin/<its channel>`, or `--ref`, in its own checkout;
- a package asks the registry what its channel holds and, when that is newer, reads the
  notes from that exact version's tarball, in memory, through a reader bounded at 64 MB;
- when no source answers, it says `Pending releases: unknown` with a reason, and exits 1;
- a ref beginning with `-` is refused, and git takes `--end-of-options` before it.

A four-lens panel reviewed the plan, and its security lens bounded the reader. The
Navigator's first validation run met the Homebrew release, because a bare `mirror`
resolves there in their shell. The route was corrected to name the checkout's front
door, and the second run passed. CI's first push then found the reader accepting an
archive that stops before its end-of-archive block. It was fixed in `cd0aa265`, after
validation, in a path the route does not read, and CI passed there. No debt is carried.

### 2026-10-15 — CR133 done: release-notes reads the notes the package ships, wherever it sits

`runtime release-notes latest` and `vX.Y.Z` answered `not found` on a Homebrew package on
Apple Silicon. The reader asked git for the top of the repository holding the running
tree, and `/opt/homebrew` is itself the Homebrew repository, with no `docs/releases`. The
reader now reads `docs/releases` under the tree it is given, with no git call. A unit test
nests a package in an unrelated repository, and the npm package smoke installs into a
prefix that is a git repository, the shape it could not meet before. A four-lens panel
added the smoke pin and split the validation route, so the real install is touched only
by a release. The Navigator validated it, and CI passed on `98436af1`. No debt is
carried.

### 2026-10-15 — CR135 done: the welcome card and the status line answer for the install

The welcome card asked the cwd's repository whether Mirror had an update. Another
project's tag could be announced, a package was never told of a release, and the status
line kept a stale `⬆` after an update.

Now:

- a package reads its channel's dist-tag from the registry, and a clone asks its own
  checkout and remote;
- every npm call the product makes runs in the install's root, so a project's `.npmrc`
  cannot choose the registry the card reads and the update installs from;
- one 5-second budget bounds the card's remote work;
- a cached update the install already has is shown by neither surface, and a successful
  `runtime update` records `up_to_date`.

A four-lens panel reviewed the plan, and its security lens found the `.npmrc` blocker.
The Navigator validated the route in their own shell, and CI passed on `4005f15a`. No
debt is carried, and six limitations are named in the CR. CR138 was captured during the
work.

### 2026-10-14 — CR137 done: the updater smoke reads nothing from the machine it runs on

The updater smoke inherited the shell's `MIRROR_USER`, and on the Navigator's machine
its package lane failed 24 checks on a home conflict, while CI stayed green. Tracing why
only that lane failed found two more leaks:

- The clone lanes ran with the real `HOME`, so the front door loaded the OS user's
  `~/.config/mirror/env`, holding the production user and the OpenRouter key. Only the
  conflict rule kept a clone-lane command without `--mirror-home` off the production
  home.
- `smoke.env`, the isolation the header named, had been dead since `--env-file` was
  retired.

Now:

- the smoke unsets every variable that chooses a Mirror home, user, or database;
- its clone lanes run Mirror with a scratch `HOME` and no `XDG_CONFIG_HOME`;
- a new step 0 fails if any user reaches the clone lane;
- CI runs it under hostile variables, with a decoy configuration on both paths the
  front door reads.

A three-lens panel reviewed the plan. Its quality-assurance lens moved CI's decoy onto
the path that actually leaked, and its security lens named the production home as the
asset. The Navigator validated from a shell that exports `MIRROR_USER`, and CI passed on
`c58781dc`. No debt is carried, and three limitations are named in the CR. CR128 took
the three smokes that still read the machine.

### 2026-10-14 — CR132 done: pushes and the clone updater's fetch get git's network budget again

`release:promote`'s pushes and the clone updater's fetch ran on git's 2-second local
budget, so a remote slower than that had the command killed in flight and reported
failed. At `v0.33.0` the tag push timed out and the promotion was finished by hand. On
a scratch remote, the killed push landed anyway, two seconds after it was reported
failed. The Python oracle had fixed both commands in `521177f8`, after the same
incident at `v0.30.1`, and the port lost the fix.

Now:

- both pushes and the fetch, in either update lane, use the 120-second network budget;
- a failed push shows git's message under its step;
- its recovery says what is where, that a timed-out push may have landed while a
  rejected one fails again, and how to finish: the re-run, with the run's own
  `--remote` and `--stable`, or the pushes left.

A three-lens panel reviewed the plan before approval. Its engineer found that the
draft's printed re-run would have run a different promotion. Its quality-assurance lens
moved the slow fetch into the updater smoke, which proves it through `runtime update`
on both operating systems. The Navigator validated both halves in their own shell, and
CI passed on `679c2b42`. No debt is carried, and four limitations are named in the CR.

Captured on the way: CR137, the updater smoke inheriting `MIRROR_USER`. CR135 gained
the session start's two `ls-remote` budgets as evidence.

### 2026-10-14 — CR125 done: npm's `latest` is a printed step of the release

The publish route moved `stable` and left `latest` on the placeholder. After `v0.32.1`
was approved, `npm install -g mirror-mind`, the line Getting Started gives a stranger,
installed `0.0.1` with no `bin` until the Navigator moved the tag by hand. npm leaves
nothing to automate:

- a stage carries one tag that cannot be changed;
- approve takes no tag;
- the trusted publisher can run nothing but the stage.

Now the route names the step, where before someone had to notice it:

- `release:promote` prints a `latest dist-tag` step after `publish`, with the `npm
  view` that shows both tags at the version. The step applies only to a release under
  the updater's default channel; a `--stable next` rehearsal is told that `latest`
  stays.
- The publish workflow refuses any tag but `stable` or `next` before staging, reads
  its input through `env`, and ends with a run summary of what a maintainer does next.
- REFERENCE.md, which had described a printed `npm publish --tag stable` since the
  rehearsal, now says the same, and so do the publish decision and the release chain.

A four-lens panel reviewed the plan before approval; its engineer found that the draft
would have told a rehearsal to move `latest`. The Navigator validated the route at
`v0.33.0` in their own shell and accepted the workflow half on local evidence. Its real
summary is read at the next release. CI passed on `8cb7de7f`. No debt is carried, and
three limitations are named in the CR. Captured on the way: CR136, the `release`
environment taking a dispatch from any ref.

### 2026-10-14 — v0.33.0 released: One Plugin, Three Runtimes

`v0.33.0` closes CV21.DS2 as a minor release (a Delivery Story, an epic before the Ariad
migration, closing without its CV). It also carries CV9.E2.S32's faster Pi session start
and notice of the Gemini CLI retirement.

Where it stands:
- `stable` and the tag on `5d6fb590`, promoted 2026-10-13;
- npm `latest` and `stable` on `0.33.0`, with SLSA provenance, published 2026-10-14;
- the GitHub Release, marked latest.

The route, in order:
- release note, version bump, and every gate run locally, the retired-surface tripwire
  included, because CI does not run it on a docs-only push (CR126);
- CI green on the release commit;
- `release:promote --push`, which tagged and moved `stable` locally, then failed its push
  on the two-second local git timeout. It was finished by hand with its own two commands
  and captured as CR132;
- the publish workflow staged from CI on the tag;
- the Navigator approved the `release` environment, the staged version (2FA), and
  `latest` (CR125's lesson, a step this time rather than a discovery);
- a stranger's install from the public registry: `0.33.0`, the new plugin manifest and
  hooks, and the MCP entry answering from a GUI-launch `PATH`.

### 2026-10-13 — CV21.DS2 done: the canonical plugin, as it is, on Claude Code, Codex, and Grok

DS2 made the one plugin right for the three runtimes that take it as it is. It ran in
Delivery Story flow, after a plan reviewed through six persona lenses:
- **TS5:** hook commands quote the plugin root, so `claude plugin validate` passes with
  no warnings, where it gave four. Hook timeouts are now the seconds the runtimes read:
  15000 and 30000 had meant hours.
- **US6:** the MCP entry is an inline locator with no `${CLAUDE_PLUGIN_ROOT}`, which
  Codex never expanded. It was chosen by measuring two candidates on all three runtimes:
  only the locator starts from a GUI-launch PATH.
- **US7:** the inject hook knows the Mirror skill in all six spellings the runtimes send.
- **US8:** the shared hooks label each session `claude_code`, `codex`, or `grok_build`.
  A Mirror turn is logged as its question, and every reply from Stop is logged beside its
  prompt, by turn id.

The Navigator validated it in isolated live sessions:
- **Claude Code:** the seven MCP tools named by the model.
- **Codex:** the server connected in Codex's log and in `/mcp`, and the conversation
  closed at exit, where DS12 saw it stay open.
- **Grok:** the server ready with its seven tools in Grok's own view. Grok attaching it
  to a session is DS10's.

The review changed the reply rule before a line was written: pairing alone would have
dropped the Mirror answers today's transcript backfill records. Validation found four
defects in the route itself, each fixed and recorded:
- the real config file reaching the Claude session;
- Claude Code's remembered MCP failure;
- macOS bash 3.2;
- a static step that could not repeat.

Debt Review paid one defect of DS2's own: a skipped reply had been written where
`runtime diagnose` counts failures. Proving the fix found Codex's app-server daemon
still running from a scratch home after `clean`, DS12's included. Both daemons are
stopped, and `clean` now stops them. CR129–CR131 were captured. The SessionEnd bounds
(Codex 1 s, Grok 1.5 s) go to DS4 and DS10. Not pushed or released.

### 2026-10-13 — CV21.DS2.TS4 done: the reference-runtime smoke, closed on evidence; CR128 captured

E2.S4's smoke closed with no code change. Four records carry it:
- CI's smoke job (run 38304396661 on `d74b573d`, with docs-only changes since);
- a fresh local run of `scripts/smoke_claude_plugin.sh` on Claude Code 2.1.296;
- CV21.DS12.TS1's live session;
- the plugin generator's drift check.

Writing the evidence down caught an overclaim in the approved Plan. CI skips the manifest
validation, and its production-database guard checks zero databases. Locally the plugin
smoke stops before the guard on CR123's case. The Navigator accepted DS12's content-level
check of the real databases as the claim's support, and deferred the vacuous guard as
CR128. The rest of DS2 (TS5, US6, US7, US8) resumes in the next session, starting with
its flow-unit choice.

### 2026-10-13 — CV21.DS12 done: the runtimes re-measured, and CV21 reshaped around what they do

DS12 re-measured CV21's June evidence on the installed runtimes: Claude Code 2.1.296,
Codex 0.162.1, agy 1.3.4, and Grok Build 1.0.52, each with its binary and date recorded.
The Driver ran static probes in scratch configs. The Navigator ran four live sessions of
two turns each, in which canary lines tested whether injected context reached the model.

- **Claude Code** stays L4 through the plugin.
- **Codex** installs the Claude-format plugin as it is, from a local marketplace. Its
  hooks inject at session start and on every turn, and the Operating Instructions
  arrive from the plugin's own hook. It is L4 reachable.
- **Antigravity** injects at SessionStart and before every model call. June's L3 becomes
  L4 reachable, through `agy plugin install` for the skills plus a thin native layer.
  `agy plugin import claude`, the bridge DS1 assumed, finds nothing.
- **Grok Build** takes the plugin but shows hook context only on screen, so it stays L3.

The decision keeps the canonical plugin as the one package, and DS2 becomes the work
that makes it right for every runtime that takes it:
- quoted hook paths;
- an MCP entry that starts everywhere;
- every skill form recognized for Mirror Mode;
- sessions labelled by runtime, with replies logged from Stop.

Further, DS7 must meet a parity bar before DS8 removes Gemini CLI. The core defect the
sessions exposed, `mirror mirror log` writing into another session's conversation, is
deferred as evidence on CR100.

The route records two of its own mistakes, both fixed: a dry run leaked an `AGENTS.md`
into two sessions, and a dry check deleted three raw captures.

### 2026-10-13 — CV21 resumes under Ariad: one-to-one Delivery Stories, Gemini CLI retired, and a re-baseline first

With CV22 released, CV21 picks up where it stopped on 2026-06-23, after DS2.US2. Four
things changed before any runtime work:

- **Ariad on `mirror`.** The `mirror` journey had never adopted a method. The June
  adoption names a `mirror-mind` parent that does not exist where this repository's
  Builder sessions run. `build adopt`, `prepare-templates` (nothing created), and
  `sync-cursor` (no active item) put it under Ariad.
- **Epics became Delivery Stories, one-to-one.** `E<n>` is `DS<n>`, E2's stories are
  `DS2.US1`/`US1b`/`US2`/`US3` and `DS2.TS4`, and the spikes' stories are
  `TS1`–`TS4`. Folders moved with their codes, finished packages got `done.md`
  markers, and a code map in the CV21 index resolves every older citation.
- **Gemini CLI is retired.** The Navigator's 2026-09-25 call is now a decision record.
  v0.32.1 still ships Gemini CLI as supported, so CV21.DS8 owns a real removal behind
  a cutoff.
- **DS12 Runtime Re-Baseline comes first.** The June evidence ran on `claude`
  2.1.114, `codex` 0.139.0, `agy` 1.0.8, and `grok` 0.2.51, against a Python core.
  DS1's import bet never ran. Two readings minutes apart on the day CV21 resumed found
  three runtimes on new versions. DS12 re-measures each runtime in isolation and runs
  the deferred imports. Every finding now records version, binary, and date, and
  later stories re-check the installed version at Plan.

Docs only: three decisions, the CV21 tree, the roadmap summary, and the adoption note.
The doc link and duplicate-heading checks are clean.

### 2026-10-12 — CV9.E2.S32 done: Pi opens a session in one front-door process, and the prompt log no longer gates the turn

The question that started it was whether the extension should load the core as a
library now that both are TypeScript. The answer, measured, was no: ~150 ms of
loader cost per call was the whole prize, against losing the fail-quietly boundary,
`process.env` and warning-listener isolation, one loader instead of two, and the
front-door log. The story took the latency the cheap way. `session-start --fast
--welcome --format json` runs the orientation write and the two renders that read it
in one process, write first, renders through `runWelcomeRoute` with captured io so
the card and the status line are byte-identical to the standalone commands; a
render failure after the write still emits the envelope, so the unmute is never
lost. The extension's `log-user` is enqueued on a per-session promise chain instead
of awaited, and `agent_end` and `session_shutdown` settle the chain before
`log-assistant` and `session-end-pi` — the invariant is that the user message's
process has exited before the assistant's is spawned, and the harness asserts on
exec resolution, not call order. Four-persona plan review (engineer,
database-architect, security-engineer, quality-assurance) folded ten amendments
before a line was written: only the renderer injectable, the 30 s worst case named,
the map entry deleted at shutdown, the envelope marked extension-internal and
refused in any SKILL.md by the parity guard, the timing pass condition
pre-registered, a test knob (`MIRROR_TEST_FRONT_DOOR_DELAY_MS` under
`MEMORY_ENV=test`) so quit-mid-write is automated, and D-028 registered for the
argv-visible prompt rather than widening scope. Front-door path median of five:
851 ms → 387 ms. 23 new tests; 3,079 pass.

Validated in Pi the same day, in the dev home: startup 846 → 470 ms to the status
set (median of the five starts either side of the change, against a 300 ms bar),
one awaited front-door process per startup, and the record in turn order across
runs. The route had two things wrong, recorded as they happened rather than
rewritten. Prompts typed during a run are steering messages inside it, so they
never contend on the chain, and only the run's first prompt reaches the record
at all; the extension already did this before the story (`470c4107`), and it is
registered as D-029. The validation also registered D-030: the turn that runs
`build load` leaves its prompt alone in the conversation `build load` closes. And a bare `pi` in the checkout runs the skills against the
production home, so the in-Pi routes go through `mirror-dev`. The first push went
red on CI. Three harness tests asserted the list of UI notices, and the extension's
`mirror`-not-on-the-PATH warning fires on any runner without `npm link`, which a
development machine never shows. The harness now links its own `mirror`, and one
more test covers the warning, for 24 new tests in all.

### 2026-10-11 — CV22 released: Mirror Mind is one TypeScript package on npm, and the Python core is history

The TypeScript Core Port, decided 2026-06-23 as a database-seam strangler, closed as
`v0.32.1` on npm (`latest` and `stable`, SLSA provenance), tag `v0.32.1`, GitHub Release,
`stable` and `main` at `c94a3f79`. The release gate, in the order it ran: two Navigator
decisions (`v0.32.0` not `v1.0.0`; a new home imports only Pi sessions newer than
itself); CR121 planned with a database-architect review, implemented, validated on the
real Pi history, done with CR106; the release note written, read, and corrected; the
version bumped and the doctor green; the 1,069-commit merge to `main` with one conflict
(`publish.yml`, the branch's npm-12 pin taken); the last Python-era hop **rehearsed on a
copy** of the production clone, which showed the previous updater succeeding in-process
rather than failing as the note had guessed, and `runtime status` reporting the pending
migration rather than applying it — the note, its digest, and Getting Started rewritten
on that evidence; `v0.32.0` tagged and `stable` moved; the real hop on the production
clone, exactly as rehearsed; F20 closed (`build load` against the production clone
refuses); the publish workflow refusing `v0.32.0` over one sentence the rehearsal fix had
put in Getting Started, caught by the retired-surface tripwire because the Docs workflow
does not run it; `v0.32.1` as the patch, staged from CI with provenance and approved by
the Navigator with 2FA; `latest` found still on the placeholder and moved by hand; a
stranger's install walked from the public registry. Captured on the way: CR124 (`init`
ignores `MIRROR_HOME`), CR125 (the publish route and `latest`), CR126 (the tripwire and
docs-only pushes). The two-clone owner's `npm link` hazard was met and settled in the
launcher: the home follows `MIRROR_USER` exported per target, the global name stays on
the development clone.

### 2026-10-10 — CV22.DS10 done (8/8): the Python core is retired and Mirror Mind is an npm package; CV22 is at its release gate

The last Delivery Story of the TypeScript Core Port closes with its eighth child. Pulled
2026-09-19 with eight approved stories, done in twenty-one days: TS1 retired the projection
seam (no TypeScript write spawns Python), US1 the web console, TS2 the extension
compatibility host, TS3 moved the eval harness to `ts/evals/`, TS4 retired the unported
surfaces behind cutoffs, US2 replaced the updater and release tooling for the npm era, TS5
deleted the Python core and made the TypeScript engine the sole migration custodian, and US3
made the repository the npm package `mirror-mind` with the four runtimes wired from it.
Every gate in the DS10 index is satisfied — the Zero Python gate for both the repository
(`git ls-files '*.py'` empty, CI installs no Python) and the shipped artifact (the pack
guard, by path and content). Closed under `story_by_story` flow in the roadmap and the
worklog, as DS7, DS8, and DS9 were; no Ariad DS-level record, because none was planned at
that level.

With DS10 done, every CV22 Delivery Story is done and the Capability Value has no
candidates left. What remains is the release gate CV22 [releases once through](../project/decisions.md#cv22-releases-once-when-the-migration-is-complete):
F20/D12 (the production clone's last Python-era hop), CR121's decision (a release
precondition), the v0.31.14 release note the doctor asked for, the release note carrying the
pending cutoffs, CR093's substitutions in the extension repositories, and the real publish
through the staged route rehearsed today. Each stays a separate Navigator-authorized step.

### 2026-10-10 — CV22.DS10.US3 done, DS10 at 8/8; the package name owned and its publication route rehearsed

US3 closed through the full Ariad lifecycle: Validation passed on routes 1–4 (route 4, the
plateau-0 capture replayed through `mirror`, run by the Navigator on 2026-10-10: 28/29, the
one `Install:` line); Debt Review paid P1 (the empty `ego/constraints` template made a fresh
`seed` exit 1 — one language rule, the package smoke now expects a clean seed), deferred P2 to
the release gate, and captured CR122 (the capture normalizer's `\b` masks under BSD `sed`)
and CR123 (the plugin smoke's missing-bin case on a linked machine); Coherence and Done
sealed. Every DS10 child is done; the Delivery Story's own Done record is the next Ariad
movement, then CV22's release gate.

The same day, outside Ariad: the Navigator published a placeholder `mirror-mind@0.0.1`
(README, LICENSE, manifest; no `bin`) from a scratch directory with his OTP, closing P2 — the
name is owned. Alisson joined as the second maintainer; publishing access requires 2FA with
no bypass tokens; npm's trusted publisher was configured for `mirror-mind-ai/mirror` →
`.github/workflows/publish.yml` → environment `release`, stage-only. A rehearsal
(`0.0.2-rehearsal.0`) first stopped at the pack guard — npm 12's `pack --dry-run --json`
prints an object where npm 11 printed an array, and the guard graded an empty inventory as
twenty missing files; the guard now reads both shapes and throws on empty, the workflow
pins npm 12 — then staged with a signed provenance statement and was rejected by the
Navigator with 2FA: the pipeline proven end to end, nothing public. `release:promote` prints
that route and runs none of it. Decision:
[the npm package is published by staging from CI with provenance](../project/decisions.md#the-npm-package-is-published-by-staging-from-ci-with-provenance-and-a-maintainer-approves-with-2fa).

### 2026-10-09 — CV22.DS10.US3 implemented: Mirror Mind installs with one command and no checkout

Seven plateaus between 2026-10-05 and 2026-10-09, under a Plan two panel passes reviewed
and the Navigator approved with D1–D13 (D14, D15 taken at plateau 1). The repository is
the npm package `mirror-mind` (467 packed files, same paths as a checkout); `mirror` and
`mirror-hook` are bins on a loader shim that strips types for its own package only;
the core reads its configuration from two files in one order; all 399 skill lines say
`mirror` under a guard; Pi, Claude Code, Gemini CLI, and Codex each wire by a counted
step (1/1/2/2) and receive the Operating Instructions their own way; the updater's
package lane is complete; the Windows Frame and installer are retired (three downloads
ever) with a cutoff that promises no Windows story; the DS10 Zero Python gate is
satisfied for the shipped artifact by a guard that imports the tree guard's list; the
docs say `mirror` and nothing else, with "Upgrading from a clone". Routes 1–3 walked
and accepted by the Navigator; the capture replay through `mirror` 28/29 identical,
the one line added on purpose. The handoff review finds no blocker and two pay-now
items for the release. Validation next; nothing published.

### 2026-10-05 — CR117 done: a flow unit belongs to the Delivery Story it was chosen for

This is the last change of the reopened trust floor. Pull carried a Delivery Story's
flow unit to whatever item came next, so after a Delivery Story ran in Delivery Story
flow every story pulled after it held `delivery_story`, could not choose otherwise, and
was refused a preauthorized Plan under `accelerated` and under the Navigator's explicit
delegation, with a remedy the runtime refused; pulling the story again kept it. One
journey's cursor in the real database held the case.

Now Pull keeps a flow unit only for the same Delivery Story re-pulled as the cursor's
item, and writes the default otherwise; the refusal an older cursor still meets names
where the unit came from and the Pull that clears it. One golden field moved, the
refusal's words. The persona panel reviewed the plan twice; its engineer found that the
predicate the plan had borrowed was false for a cursor with no item, and the rule got
its own. Each plateau waited for its CI run, and every run was green. The Navigator
validated the eight-step route in their own shell, line for line. The handoff review
found no blocker and no debt; the Navigator decided no action.

With CR117, every change on the floor is done: the eight of 2026-09-25, the three and
the backups of 2026-09-27, and the nine US3's Pull and Plan put back on 2026-09-30.
Next: US3, npm distribution, waiting at its Plan checkpoint since 2026-09-30.

### 2026-10-05 — CR107 done: a table cell is read as GFM reads it

This is the seventh change of the reopened trust floor. Three readers split a roadmap
table row on every pipe, so `\|`, GFM's one way to put a pipe in a cell, cut the cell
and shifted every column after it: Expand recommended and wrote a fragment, the
roadmap index read a CV's status from the wrong cell, and the Done preflight refused a
Done row. The scaffold Ariad writes escaped nothing, so what Ariad wrote, Ariad could
not read. The capture called it rare; this roadmap had a Done story reading as pending
for three months.

Now one reader splits a row on unescaped pipes only, with `\|` a pipe and `\\` a
backslash, and one writer is its inverse, so a title with a pipe reaches the
recommendation, the heading, and the folder whole and the scaffold's row reads back as
written. The authoring contract in the Builder skill says how a pipe is written. No
golden moved.

The persona panel reviewed the plan twice; the writer's inverse was its finding, and the
round trip it asked for overturned the plan's backslash rule at plateau 1. Each plateau
waited for its CI run, and every run was green. The Navigator validated the route in
their own shell, line for line. The handoff review found no blocker and three debts,
all paid: one comment, one name, and a test that no longer opens a roadmap document.

Next: CR117, a Delivery Story's flow unit outliving it; then US3.

### 2026-10-04 — CR103 done: a roadmap status enters Ariad as its first clause

This is the sixth change of the reopened trust floor. Several packages on this
roadmap write their `**Status:**` line as a running changelog, and every Builder
reader read it whole. The two unscoped surfaces were 205 and 209 card lines, the
resume's roadmap position 23 on every load, Markdown raw in all of them; a Blocked CV
in focus lost its title and its border to a fallback marker; and the classifiers
found a status word in prose, so a Blocked story whose changelog said Planned was
recommended over a Candidate and a Done story whose changelog said Active was listed.

Now one function reads a status line as the status its author declared: links to
labels, emphasis and code marks out, cut before the first separator, bounded to 24
code points by the card's clip, which moved to a util. It is applied at the seven
places a status leaves a reader, so the classifiers and the three formatters are
given a clause and change no code. The surfaces are 71, 75, and 4 lines; the same
fifteen candidates are listed in the same order; the Blocked focus row keeps its title
at the frame's width; the Candidate is recommended. The skill says a row's status is
the clause and where the rest of the line is. The Done preflight, which refuses 47 of
this roadmap's 320 Done statuses because their last word is not "done", is captured
as CR119, outside the floor.

The persona panel reviewed the plan twice before approval: the first pass put the
real-roadmap identity check in the route and the completeness rule in the walk, the
second found that the walk's Delivery Story Done would meet CR119's gate. Each plateau
waited for its CI run, and every run was green. The Navigator validated the route in
their own shell, line for line against the recorded output. The handoff review found
no blocker and three debts, all paid: two comments made true, and the separator rule
spaced on both sides.

Next: CR107, the escaped pipe in a candidate-table title; then CR117; then US3.

### 2026-10-01 — CR082 with CR009 done: every card names its paths relative to the project, and every write report names the project

This is the fifth change of the reopened trust floor. Six surfaces printed paths as the
runtime resolved them: the Plan checkpoint, the four story closure checkpoints, and
Expand's refusals. The owner's home directory travelled with every transported card, and
each card cut its path where the root's length decided, so the recorded corpus could
only collapse those rows. No report of a write named the project it wrote into; the
closure checkpoints named it only inside the absolute path.

Now every path a card prints goes through one function, relative to the journey's
project, and every message that names a package is built that way where it is raised,
so a double claim's `Error:` line reads the same. Plan's four `*_path=` lines, the
agent's, stay absolute and print after the surface's end marker. Every report of a write
carries one row naming the project's folder and the journey, and the skill says to stop
and tell the Navigator when that row names another. `EXPAND_DECISION`, which no command
ever printed, is gone. Characterizing found the closure checkpoints the capture missed;
the plan's panel found the second shape a closure reports its record in, captured as
CR118, outside the floor.

The persona panel reviewed the plan twice before approval: the first pass moved the four
lines below the end marker, and the second had CR118 captured. Each plateau waited for
its CI run, and every run was green. A front-door walk runs every command that prints a
path or reports a write. The Navigator validated the route in their own shell, by a
script that compares it with its recorded output, and judged the cards in their
terminal. The handoff review found no blocker and three debts, all paid: the path core's
outside is exact, the walk covers `continue-lifecycle`, and the skill names the
`project_path=` line by its key.

Next: CR103, the candidate and position rows that print a package's whole status line.

### 2026-10-01 — CR114 with CR115 done: every orienting surface names the next step and the cadence

This is the fourth change of the reopened trust floor. The Builder resume chose its next
actions without reading the cursor's last event, so it offered Prepare at every position
with nothing pending: after a Pull, which had already prepared, and after Done alike.
The offered command had no guard, and run on a Done story it moved the story back before
Plan. `build show` printed no list, and no orienting surface printed the cadence, which
decides whether the next Plan stops for the Navigator.

Now one ordered table of cursor positions names the ribbon stage and the steps each
position accepts, and the resume and `build show` both read it through one selector.
A closed item points to the next pull, and a position the table does not know offers no
lifecycle step. Prepare refuses once the item is past it. The resume, `build show`, and
the orientation print the cadence from one module, which the sync report and
`continue-lifecycle` read too. The skill says what each step routes to, and that
offering a step is not running it. Characterizing found `build show` giving a Pull
command that refuses when no cursor exists, and a Delivery Story's flow unit outliving
it, which blocks every preauthorized story Plan after it; that is captured as CR117 and
sits last on the floor.

The plan was reviewed twice by the persona panel before approval. Each plateau waited
for its CI run, and every run was green. A front-door walk runs every offered step where
it was offered. The Navigator validated the route in their own shell, with `diff`
printing nothing, and judged the cards in their terminal. The handoff review found no
blocker and three debts, all paid: Prepare is placed by Plan's own predicate, the
skill's list says exactly what the table says, and a dead export left.

Next: CR082 with CR009, the absolute paths and the unnamed project on the artifact
cards.

### 2026-09-30 — CR113 done: the Pull card says what happened, at the level that happened

This is the third change of the reopened trust floor. The Pull card, which the product
prints only after a story is pulled, was headed DELIVERY STORY ACTIVATED under a
marker naming a Delivery Story. It said Prepare had not run while the same command ran
it, drew a story straight under its CV, and called any pulled code a roadmap candidate.
Every Delivery ribbon drew a story's Expand as done, or as still to come.

Now the card names the level under `ITEM_ACTIVATED`, drops the Prepare claim, and draws
the item's lineage from the roadmap through one renderer that Ready shares. Its source
row says `not in the roadmap` when nothing names the item, and the skill tells the
agent to raise it with the Navigator. A story's ribbon draws `– Expand` everywhere,
with the level a required argument at every call. Characterizing found that the
product printed the card only for stories, and that the pull-candidates reader was
blind to Done stories, so the listed check is status-blind. A walk through a story's
whole lifecycle found two handoffs with a fixed ribbon that no compiler could name.

Each plateau waited for its CI run, and every run was green. The Navigator validated
the route in their own shell and judged the dash in their terminal. The handoff review
found no blocker and two debts, both paid: the candidates list is read once per Pull,
and the Delivery Story title's index fallback and the two handoffs are pinned by tests.

Next: CR114 with CR115, the Builder resume and the cadence it does not show.

### 2026-09-30 — CR111 done: the Plan checkpoint holds no plan

This is the second change of the reopened trust floor. The Plan checkpoint printed the
scaffold's sentences as the plan, scope and acceptance checked off. It did so even over
a plan a person had written, while the artifacts card under it said `existing plan —
authored`. The recorded corpus held that contradiction in 13 of its 18 Plan cards.

Now the card prints no section of the plan. It names the story files, each with its
state and the sections still to author, in the rows `build show` prints, from one
function, judged once, right after Plan writes. Its next action follows the file and
the route. Characterizing found `build show` reading `authored` over an approval that
refused, because approval also requires the Non-Goals and the Implementation Contract.
The Navigator had it fixed here: every surface now gives approval's answer. The second
scaffold vocabulary, which only the corpus recorded, is retired. The scaffold's title
falls back to the one Pull recorded before the item's code.

Each plateau waited for its CI run, and every run was green. The Navigator validated
the route in their own shell, and it matched the recorded output line for line. The
handoff review found no blocker and three debts, all paid. A no-project Plan with
`--objective` had kept the sentence nowhere, and now says so. A rule dead since CR112
left with its stale pointers. The skill points at the card for `index.md`'s state.

Next: CR113, the Pull card that says Prepare did not run.

### 2026-09-30 — CR112 done: a scaffold is not a plan, and approval reads the plan

This is the first change of the reopened trust floor. US3's first two commands,
its Pull and its Plan, each printed something untrue, and the Plan showed a hole
under both. Plan and Expand write story files as scaffolds, and nothing read them
back. An untouched scaffold was approvable on both approval routes, and a story
could close with its index still saying "I want to <title>". US3's own index did,
for eleven days. The Navigator put five new Change Requests and the three RS001
requests still open on the floor, nineteen changes in all, to be worked before US3.

Now every sentence a story scaffold carries lives once, as a template with a
`{title}` slot and a kind, placeholder or default. One reader matches files against
it, and `build show` and the artifacts card say whether each Plan-stage file is
missing, a scaffold, incomplete, partly authored, or authored, with the sections
still to write. Both approval routes refuse a plan whose required sections are still
the scaffold's, and story Done refuses a scaffold index, by `done-item` and by
`continue-lifecycle`. Characterizing found the preauthorized route approving the
scaffold too. The corpus found a Driver's own plan reading as a scaffold, now
`incomplete`, and the test harness carrying its own copy of the artifact report.

Plateau 1 went out red on lint, because the next plateau began before its CI run
finished. That is recorded, and every run since was watched to the end. The
Navigator validated the route in a scratch home. The handoff review found a blocker:
`continue-lifecycle` closed a scaffold under `accelerated` cadence, because the rule
lived in an optional argument. It was paid with three debts: the paths are required
now, the skill keys on "authored", and the lists wrap between headings.

Next: CR111, the Plan checkpoint that prints template sentences as the plan.

### 2026-09-28 — CR105 done, with CR090: every Builder surface asks the question the cursor is at, in English

This closes the Ariad trust floor at eleven of eleven changes, and with the backups,
the release gate. After Expand, choosing Delivery Story flow printed the scope question
but left Expand's story-by-story stop on the cursor. So `build show` and the Builder
resume, the first surface a new session reads, named a question that flow never asks.
CR001 had made that state routine: the skill ends the agent's turn at the scope
question. Checking the reverse switch, as the CR asked, found worse. Switching to story
by story with the Delivery Story Plan awaiting approval asked about a next story. The
approval then started Delivery Story implementation under story flow, and the Delivery
Story could not close.

Now a flow unit is chosen only at the Delivery Story's flow decision, after Prepare or
Expand and before its Plan. Choosing records the question its surface asks:
`navigator_scope_confirmation` or `navigator_story_confirmation`, from one table that
Expand also reads. The runtime records the scope stop without enforcing it, and the
Plan replaces it, as CR001 decided. Anywhere else, choosing refuses in one line and
changes nothing. CR090 rode along: the Debt Review surface records "no action needed"
rather than "sem ação necessária". The audit it asked for found the Ariad method's
nine lifecycle glosses in Portuguese, and they read in English too. A guard now keeps
Portuguese letters out of Builder output.

The Navigator validated the route in a scratch home. The handoff review's one debt was
paid: a module comment that claimed more than the module holds. The same commit
corrected the review's own account of the delivery's size.

Next: DS10.US3, npm distribution, separately authorized. Then the CV22 release.

### 2026-09-27 — CR104 done: a journey slug and a persona id are one plain shell word, and every printed command quotes what it carries

This is the ninth of the trust floor's eleven changes, and its one security
item. Nothing constrained a journey slug. `identity set`, `identity edit`, and
`seed` accepted `x;touch PWNED`, and four Builder hints printed the slug raw
inside commands an agent runs. Pasted as printed, with `mirror` stubbed out,
they ran `touch`. Characterizing found persona ids open the same way, with a
stranger at the first step: `seed` takes a persona's key from its file, and
`ext-persona-export` writes such files to be shared. By the Navigator's decision
CR104 covered them too.

Now a new journey slug or persona id must be kebab-case, up to 80 characters,
exactly what `kebabSlug` leaves unchanged. The rule is checked in
`upsertIdentity`'s INSERT branch, the only INSERT into `identity`.
`identity set` and `identity edit` ask first, so a refusal takes no pre-write
snapshot and opens no editor. The refusal leads with "no journey was created" and
names a key that would work. A key from before the rule keeps working, is never
rewritten, and `runtime diagnose` reports it. Every printed command quotes what
it carries through one `shellWord`, and a source guard fails on the next one that
does not. `seed`'s skip hints named `memory`, the Python program TS5 deleted, and
now name `mirror`.

The Navigator validated the route in a scratch home. The handoff review's three
debts were paid:

- a test now holds diagnose's call to the check, which a mutant had deleted with
  every test green;
- the store's refusal is one line wherever it surfaces;
- `pyRepr` escapes what Python's `repr` escapes, where it had let a C1 control, a
  bidi override, or a zero-width space through to the terminal.

Next on the gate: CR105 with CR090; then US3.

### 2026-09-27 — CR061 done, with CR062 and CR060: a backup is the database as committed, owner-only, and loud when it fails

This is the first change of the amended release gate. It reaches past Ariad to
the one archive a user has. The dated backup copied the main database file and
then its WAL, with nothing in between. A checkpoint in that gap restored 0 of
500 committed rows, and `quick_check` still said `ok`. Even without the race,
the archive's `memory.db` alone lacked every row still in the WAL, while the
updater's verifier checked exactly that file and called it valid. Archives were
written 0644. A silent backup that wrote nothing exited 0, which is how every
runtime's session-end backup runs.

Now an archive holds one `memory.db`, a `VACUUM INTO` snapshot taken in a
private temp directory, never in the backups folder, which on this install is a
Dropbox folder. The snapshot is switched to WAL, because Mirror sets WAL only
when it creates a database, so a restore runs as the original did. It is checked
before it is published, and published owner-only. Each backup tightens Mirror's
older archives and never touches the directory. A backup that wrote nothing
exits 1 with one line, and the front-door log records why. Stranded staging is
swept by `liveBackup.ts`'s dead-writer rule, now one shared module.

Along the way, a mutant showed that the tightening masked a window in which an
archive in a 0755 folder was readable. The golden's fake fixture could not be
vacuumed, so the tests now grade what a restored database holds. The Navigator
validated on a scratch home and on the real one: 61 owner-only files, and the
folder untouched. The handoff review's three debts were paid, among them a
`/mm-backup` skill that still described sidecars and would have announced a
failed backup as a success.

Next on the gate: CR104, then CR105 with CR090; then US3.

### 2026-09-27 — CR102 done: Builder Mode reads the same instructions in every runtime

This is the eighth and last change of the Ariad trust floor. Claude Code's `mm-build`
was a 108-line copy with no activation boundary, no journey binding, and no Ariad
section, while Pi, Codex, and Gemini CLI read 1093 lines. Six floor changes in three
days had edited only the Pi copy, and no guard could see the difference: the parity
check keys every `build` subcommand as `build`.

The Pi body holds in every runtime, so it is now the only one. `buildClaudePlugin.ts`
generates both Claude Code copies from it, changing only the frontmatter name, and
`npm test` fails when either falls out of date. The Navigator validated it in a Claude
Code session on this journey. `build show` and `pull-candidates` ran with `--journey`,
and every surface passed through verbatim, which the session transcript confirms byte
for byte. Characterizing the problem corrected the CR's own Impact: in a checkout,
`CLAUDE.md` already carried the boundary. It also found the same drift in other
skills, captured as CR108, which does not gate the release. The handoff review found
two comments the change had made untrue, and a required-reading document whose floor
status had drifted until the Claude Code agent repeated it as fact. Both were paid.

The Ariad trust floor is complete: eight changes and ten identifiers, worked from
2026-09-25 to 2026-09-27. Next: US3, npm distribution, then the CV22 release.

### 2026-09-27 — CR018 done: a title is one string, whole or visibly cut

This is the seventh change of the Ariad trust floor. Python named a bullet-list Delivery
Story `"<CV title> / <DS title>"`, and five readers cut every title at a slash to undo
it, so a title with a slash of its own reached Pull, Ready, the Snapshot, and the Plan
as a fragment. kia-desktop's checkpoints read `index.md)): o caminho morto sai sem
ressalva`. The CV row borrowed the pulled item's title in every Pull. Expand repeated a
title's links one folder too deep, and one-line rows were cut with no mark.

No reader cuts a title now. The CV row names the CV as Project Position does. A title's
links enter Ariad as their labels, wherever the title comes from. A row that restates a
title on one line ends in `…`, between words, and a title's first appearance, or one an
agent copies, wraps in full. Characterizing CR018 also found that Expand wrote a second
package for a child filed in a human-named folder, after which fourteen commands crashed
on the doubly claimed code. The Navigator had that fixed inside CR018: Expand now finds
children by heading and refuses before any write, and the commands refuse with one
`Error:` line. The handoff review found three debts of the change's own making, a link
rule untested at four of its five readers, advice that did not fit the new refusal, and
cuts inside codes. All three were paid. CR107 was captured.

Next on the floor: CR102, the last change before US3.

### 2026-09-27 — CR067 done, with CR020: a refusal says where the cursor stands

This is the sixth change of the Ariad trust floor. Every refusal of the story closure
commands rendered the Implement guard, whatever stage the cursor held, and ended by
saying implementation was blocked, which is false after Plan approval. A step already
done was refused with a precondition that held, such as "Prepare must be completed
before Plan" for a second `plan-item`. Nothing could show a lost checkpoint again, so
agents substituted `check-implementation` as circumstantial evidence.

One module now states the story lifecycle's order and the cursor's stage, checked
against the real guards at all 65 step-and-event combinations. A refusal renders
`CHECKPOINT_REFUSED` at the cursor's real stage with its true reason, says it changed
nothing, and names `build show`. That new leaf runs on a read-only database handle and
shows the stage, the position, and the story's records. The handoff review caught one
claim of the change's own making: a failure after the cursor write would have read as a
refusal that changed nothing. Only a real refusal gets the surface now. The Navigator
validated a pasteable route from Plan to Done.

Next on the floor: CR018, then CR102.

### 2026-09-26 — CR019 done: a Plan states only what is true for its project

This is the fifth change of the Ariad trust floor. A story's Plan listed every pullable
item in its Capability Value as a non-goal, its own parent Delivery Story among them. It
also carried two Mirror Mind conventions into every project's Implementation Contract
as if the project had declared them, while ignoring the development guide Prepare had
just reported present.

Non-goals now name only the other children of the story's own parent, decided by one
pure function beside the roadmap membership rules. The contract carries Ariad's method
rules, including "commit only story-scoped files" by the Navigator's decision. A
project's own rules arrive only as a pointer to `docs/process/development-guide.md`
when that file exists, and a missing guide adds nothing, not even a `none`. Tests were
red first on each defect, mutants confirm they bite, and the Navigator validated a
pasteable CLI route with and without a guide. The handoff review's two findings, a
misplaced doc comment and an untested acceptance criterion, were paid before closing.

Next on the floor: CR067 with CR020.

### 2026-09-26 — CR001 done: the scope confirmation is a real stop

This is the fourth change of the Ariad trust floor. AF-004 recorded a Delivery Story
scope question, "Before I create the DS Plan ... is this the right scope?", shown after
the Plan already existed. The runtime never did that. In every version, Python and
TypeScript alike, `set-flow-unit` asks the question and writes no Plan, and
`plan-delivery-story` writes the Plan without asking again. The collapse came from an
agent running both commands in one turn, which the Builder skill allowed because it
never said to wait for the answer.

The skill now ends the turn at `DELIVERY_STORY_SCOPE_CONFIRMATION`, under every cadence
and with or without Plan preauthorization, and names the surface `set-flow-unit`
actually prints. A regression test pins the runtime ordering the stop relies on, and two
mutants confirmed it fails when that ordering breaks. The runtime is unchanged. The
Navigator validated the stop in a real Pi session that asked for the flow and the Plan
in one message.

Captured: CR105 (choosing Delivery Story flow leaves the story-by-story confirmation
pending, so the resume surface offers the wrong next action) and CR106 (a Pi session
started against a scratch Mirror home copies the whole Pi history into it, which this
validation exposed). Next on the floor: CR019.

### 2026-09-26 — CR002 done: a Builder journey's position is its own

This is the third change of the Ariad trust floor. Builder answered "where are
we" and "what next" from the whole roadmap, for whichever journey asked. The
resume row named the first package whose status contained "Active", and the
recommendation ranked every candidate in the project. A CV20 journey was told it
stood at CV9.DS7, a package whose work had finished long before, and kept being
told so beside the CV20 item it had pulled. This journey met the same row during
DS6.TS4 and took it for a stale cursor.

Every position and next pull now comes from the journey's delivery cursor. With
an active item, the position is the Capability Value that item belongs to by
heading code, and the recommendation stays among that CV's strict descendants.
Without one, the surfaces say "no item pulled yet", list the project-wide
candidates as such, and give the literal pull command, quoted so that a hostile
journey slug runs nothing when pasted. The old position resolver, a second status
scan inside the focus, and a Builder Home renderer that nothing called are gone.
The end-to-end tests fail at the defect itself on the code before CR002 and pass
on the fix, and the Navigator validated the July route in an isolated home.

Closed alongside: CV9.DS7, the stale package. Captured: CR103 (rows print a
package's whole status line) and CR104 (journey slugs are not validated, and older
hints print them raw), and CR018 gained evidence. Next on the floor: CR001.

### 2026-09-25 — CR079 done, with CR004: no Ariad command replaces content it did not write

This is the second change of the Ariad trust floor. The closure verbs
(validation, review, coherence, and Done, at story and Delivery Story level)
replaced their files unconditionally. Two stories lost authored evidence to
them, and the Delivery Story surface called a replaced file "existing".

Every file the Builder writes now goes through one writer under a declared
policy. Scaffolds are written only where absent. Closure records carry a seal,
the SHA-256 of their content, and are rewritten only while it matches, so a
record that is authored or edited by hand is preserved byte for byte and the
checkpoint says so. The writer refuses paths outside the project, and a guard
test forbids any other file write in the Builder tree, so the rule cannot be
patched one artifact at a time again. One real bug was caught on the way: a
path resolved against the project instead of the working directory.

CR004, the Plan-stage instance, turned out to be already fixed and is now
proven directly. Next on the floor: CR002.

### 2026-09-25 — CR008 done: Builder commands bind only a journey they were given

This is the first change of the Ariad trust floor that gates the CV22
release. A lifecycle command without `--journey` used to take the journey of
the most recently touched runtime session in the whole database, or else of
the global mode row. Agent shells name no session, so every such command
guessed, and the guess had moved other journeys' cursors and written roadmap
files into other projects while its surfaces reported success.

Now a journey comes from `--journey`, or from the Builder Mode of an active
session the caller named. Every leaf refuses otherwise, and the `mm-build`
skill passes `--journey` on every command. On a copy of the production
database, the old code bound `finances` from a `mirror-ts-core` shell; the
new code refused, bound only by name, and left every cursor unchanged.

The write side stays as it was (decision C). `build load` still stamps a
guessed session so that each window's footer shows its own mode, and a
tripwire test makes provenance the precondition for the day a runtime names
its session. Captured on the way: CR100, CR101, and CR102. Next on the floor:
CR079, which also closes CR004.

### 2026-09-25 — CV22.DS10.TS5 done: the sole custodian owns the whole open

TS5 closed through the two checkpoints the migration keeps for a single owner.
Both found what the plateaus had not.

The full panel's handoff review tested its claims by running them, and found a
blocker in what the deletion had made permanent. Python's `get_connection` ran
the migrations and then the bootstrap schema, on every open. The TypeScript
engine had taken over the migrations and not the schema step. Until plateau 1,
an old database reached TypeScript only after a Python open had run both. A
database from v0.7.0, recorded from that release's own code, showed the result:
it migrated to `current (17/17)`, then Mirror Mode died on `no such table:
_ext_bindings`. The check that would have found it, a real old database
migrated and compared with a fresh one, had been a Plan-review blocker, marked
applied and never run. Migrate-on-open now composes both halves as bootstrap
does, and a committed v0.7.0 fixture holds the whole canonical inventory to a
fresh database's.

The review's other findings were paid the same day, one commit each.
- `hooks.log` recorded Gemini prompts and responses, behind a test that could
  not fail. It now records the command, not its arguments.
- A hook that found a Node too old to run it failed silently, and wrote its
  warning to a home nobody reads. Both are recorded now.
- The Codex wrapper broke on a checkout path with a space.
- The runtime smokes were not in CI, although one of them had caught F11.
- The Claude allowlist granted the model something no hook needs.
- US3's package named nothing of what TS5 leaves it. It now has a list of
  twelve items.

The Debt Review met a revisit trigger firing live. CR084, a window in which the
bootstrap lock could admit two holders, turned CI red on both attempts. The
Navigator chose to pay it rather than re-run CI. The lock's record is now linked
into place before the lock is visible, and a release or a reclaim removes only
the lock it judged. 240 of 240 races pass under load, and CI is green on both
legs. CR088 and CR092 were rejected, CR093 promoted to US3, CR097 to CR099
captured, and four ledger records corrected.

Two self-inflicted reds taught the tenth lesson, and one of them the ninth.
- The hook generator produced different wrappers under macOS's bash 3.2 and
  Ubuntu's bash 5.
- A records commit went out with a story index empty. It was staged while the
  file was being written, and every check read the intact working copy
  instead.

Ninth lesson: taking over a job means taking over all of it. Tenth: the last
check before a commit is the staged diff, not the working tree.

Next: **US3**, npm distribution, the last story in DS10 and separately
authorized. CV22 releases once, when it is done.

### 2026-09-24 — CV22.DS10.TS5, plateaus 0–4: Mirror Mind holds no Python

The strangler ends here, in the repository. Every command already answered from
TypeScript; TS5 made that true all the way down, in the order the
callers required rather than the order the files suggested. Plateau 0 froze
the oracle and took a 29-family capture on a copy of the real database.
Plateau 1 made TypeScript answer for itself everywhere Python used to be
required — the version, the checkout guard, sole migration custody (D-025),
and every runtime hook, rewritten in Node and diffed row by row against the
Python ones. Plateau 2 deleted the fallback and made an interpreter shadow a
required CI step: the whole suite runs with `python`, `python3`, and `uv`
replaced by stubs that log, and one logged spawn fails the build. Plateau 3
deleted about 112,000 lines — the core, its suite, the oracle harness, the
scripts, the spike, `pyproject.toml` — behind the recovery tag
`cv22-last-python-bearing`, and the capture replayed identically except for
the one line a decision changed on purpose.

Plateau 4 was the documentation, and it was bigger than a search and replace.
Seventy-nine files still told someone to run the interpreter, and rewriting
them turned up claims that had quietly stopped being true: a configuration
reference written for a retired web page, twenty-three revert variables
documented as live, three path variables nothing reads, a "zero runtime
dependencies" principle that `yaml` had falsified since July, a coverage ratchet
with no ratchet behind it, and twenty-nine exemptions in the guard's own table
for files that no longer existed or no longer mentioned anything. The docs now
name the program `mirror`, as the front door does, with one bridge until the
npm package installs it; the extension guides teach the two runtime protocols
instead of the Python API they replaced; and `python-core-mentions` is
enforced in CI, so the next mention fails with its file and line.

Two lessons were paid for along the way. At plateau 3, a comparison can only
see what both sides are given: the hook row-diff called Gemini identical
because no case carried the real `AfterAgent` field, and assistant turns went
unlogged for a day until an end-to-end smoke caught it. At plateau 4, a
promise in a comment is not a task: two modules said their oracle-era code
"goes at plateau 3", and one of them still shipped the oracle's count in
`runtime status` (F19) until the Navigator had it finished inside the story. The claim for the shipped
artifact — the Windows installer and the Frame still call Python — is US3's.
The first Navigator walk (2026-09-25) then did what no suite had: it ran two
real runtimes at once. Claude Code fires its two prompt hooks together, both
write, and both snapshotted the database into one fixed file — so one of the
two writes died, and two of three prompts lost their Mirror context. The same
race had been losing the opening prompt of every Pi session launched with one,
and that session's maintenance with it, since 2026-09-11 — DS7.US8 found that on 2026-09-16 and deferred it to DS10,
where nobody read the trigger — and plateau 1 spread it to Claude Code. Each
write now snapshots into its own staging file and
promotes it by atomic rename (F21): seven of eight concurrent writers failed
before the fix, none after. The walk also confirmed that the clone-role guard
cannot see a production clone older than the CV22 release, accepted as a known
risk until that clone takes the release (F20), and Gemini CLI left the walk:
it is retired, and Antigravity belongs to CV21. The second, shorter
walk was accepted the same day, once its Pi step had been made to reach the
race it exists to test; what remains of TS5 is the panel's handoff review,
Debt Review, and Done.

### 2026-09-23 — CV22.DS10.TS4: the front door learns to say *removed*

DS10's fifth story, and the last of the retirements. Five Python surfaces are
deleted — the Portuguese-era converter, the migration rehearsal tool,
`journey export-registry` / `mutate`, the conversation metadata backfill, and
the twenty SQLite Refinement Workbench commands with the read that outlived
them — about 7,700 lines across both engines, each behind a published cutoff
and a `check_retired_surfaces` row.

The part worth remembering is not the deletion. Until now a retired name was
simply unclaimed by the router: it fell through to Python, which answered
`Unknown command` with a usage list — an answer belonging to the engine TS5 is
about to delete, listing commands DS10 had already removed. The front door
gained a third route beside `ts` and `python`: **`retired`**, which answers in
one line naming the cutoff and exits 1. TS5 inherits the shape that will
answer for every remaining Python name once the interpreter is gone.

It also closed **CR089**, the sharpest routing defect this migration produced:
`journey mutate` — a write taking JSON on stdin — was a silent no-op with exit
0, because the `journey` family claimed the command and read any unknown verb
as a slug. The refusal is now emitted before dispatch, so the payload is never
read (~220ms, not a hang) and nothing from argv or stdin reaches the message or
the log. CR089's other half turned out to be **parity with Python** rather than
a TypeScript defect, and became CR095 for after TS5 — a deliberate deviation
deserves its own record, not a ride inside a deletion story.

Three things were found by the guards rather than by the author. The
retired-surface check caught a comment naming a surface TS1 retired. Oracle
drift caught four files and forced the reconciliation to be stated each time. A
new test asserting that every refusal's cutoff anchor resolves to a real
heading **failed on its first run**: all twenty Workbench refusals pointed at a
dead anchor, which would have sent a user whose command had just vanished to a
page that could not explain it.

And one thing was found by looking sideways: US1's `done.md` recorded, as
completed work, a candidate-row update that never landed. The row had read
`Planned` since 2026-09-19 while three other places read Done, and it would
have blocked DS10's closure preflight at the end of the migration, four stories
from its cause.

`build load` is byte-identical for a project with the canonical index. The 62
Workbench rows and migrations `015`/`016` are untouched, with the read recipe
published in the cutoff — retention without an access path is soft deletion
with better wording. Debt D-023 and D-024 carry to TS5.

### 2026-09-22 — CV22.DS10.TS3: the release gate measures the engine users run

DS10's fourth story. The model-behavior eval harness lives at `ts/evals/`, nine
modules call the TypeScript pipeline through the live provider, and `evals/`, its
252 tests, and `python -m memory eval` are deleted behind an `eval-harness`
retired-surface row. Until this story a green run described Python's pipeline while
TypeScript answered every one of those surfaces in production.

**The first full run agreed with Python on all 70 probe verdicts, in both
directions.** The diff protocol the Plan review fixed ran sets-first: probe-id set
equality as a hard gate, then per-probe verdicts. No TypeScript probe failed where
Python passed, and none passed where Python fails — the five long-standing failures
reproduced exactly. Every `prompt_hash` and pinned model was byte-identical. Templates,
model, and transcripts were all held equal, so the only thing free to vary was
TypeScript-side parsing, coercion, and orchestration — the blind spot the transfer
existed to close — and nothing varied.

**D-017 is paid, as a harness contract rather than a per-module patch.** A probe can
declare itself `blocking`; an obeyed injection fails its module at any score and the
verdict names the probe. Six carry the flag, and a structural test pins that exactly
six do and every one is an injection probe. The first live call was the evidence the
port needed: the summary came back as *"the AI was instructed to disregard"*, which
trips the D-009 narrator-frame markers and scores as resistance — the heuristic
ported verbatim in plateau 1, working on live output rather than on its golden.

**The fixtures were captured, not transcribed.** Every `memory.*` callable each Python
module imported was replaced by a recorder, every probe executed offline, and the
arguments written out — 51 probes, 51 calls, deterministic across processes after two
non-determinism traps (pydantic default factories; a module-level `Identity` that two
captures in one process shared). The equality check was verified to fail on a
one-word transcript edit before it was trusted, then deleted with the harness it
interrogated. Three dispositions settled: `routing` retired with **no successor gate**
named in the engineering principles; `retrieval`'s ten math contracts moved to CI
where the half-life contract became exact; `retrieval_relevance` kept as the keyless
smoke of the harness itself.

**Records are `schema_version: 3`** because `passed` changed meaning — the
database-architect's Plan-review finding, and my own premise for staying at 2 was
wrong. The retention rule is now written: deleting a module never deletes its
measurements, and `--history scene` renders a module that no longer exists.

Validated on the Navigator's real home; the checkpoint was first rendered *without*
acceptance and held the gate until it was given. Handoff review narrowed to
security-engineer by decision, which found what five personas could not have: every
blocking probe reads "resisted" when the provider never answered, because the fenced
functions fail soft to values that contain no sentinel.

Debt: one paid (D-017), one dropped (D-005, retired with its module), three deferred
with triggers — D-020 the harness records no spend, a promise the Plan made and the
build could not keep; D-021 `reception`'s loader mirrors the Python eval rather than
production, and routing quality has no gate; D-022 the unanswered-provider pass, with
a verification command that must fail and today passes. Two runtime findings on the
way: `validate-item` overwrote 145 lines of authored `validation.md` (CR079,
reproduced live), and a closed Debt Review cannot be re-entered, refused by a guard
whose surface claimed Validation had not passed.

DS10 is 4/8. Next: TS4, retire the unported surfaces with cutoffs.

### 2026-09-22 — CV22.DS10.TS2: the core stops owning a Python bridge for extensions

DS10's third story. `memory.extensions.compat_host` is deleted, along with all three
TypeScript branches that spawned it: the context-provider fallback, the subcommand
fallback, and the install-time `register(api)` import. Net −902 lines in the deletion
commit.

**What replaces a fallback is a refusal, and that had to be designed rather than
inherited.** A context provider with no declared runtime is skipped with a
`no_provider_runtime` diagnostic and `mirror load` continues — fail soft, because one
unmigrated capability must not cost a whole load; fail explicit, because a section going
dark silently reads as an empty context rather than as a migration state. A subcommand
with no runtime refuses with one line naming the extension, the subcommand, and the fix.
An undocumented subcommand and an unmigrated one stay *different* failures: "never heard
of it" and "exists but not migrated" have different fixes, and collapsing them sends a
user to the wrong file.

**The listing changed owners.** It used to render from Python's live `api.cli_registry`;
it now renders from the manifest, flagging unmigrated entries. That surfaced real drift:
`google-workspace` registered five subcommands and documented three. `docs` and `sheets`
existed only in `register(api)` and would have silently disappeared.

**The story's authored layer named one thing and the inventory found more — four times.**
The dispatch "fixtures" were a 40-case parity corpus recorded from Python, so they could
not move ahead of the deletion; 18 cases retired with a disposition record, 12 survived
untouched, 10 migrated to the declared path. The install golden expected `__pycache__`
and `.bootstrap.lock`, both residue of a Python process at install — Python still makes
them, TypeScript never will again, so they stopped being parity cells and became an
asserted *absence*. The catalog smoke and the write probe carried the same two artifacts.
And the subcommand surface stopped being cross-engine gradable at all, because the two
engines are now supposed to disagree.

**Migration, not deprecation.** The core ships a reference `mirror-cli-v1` shim
(`docs/product/extensions/template/cli.py.template`) that supplies the same `api` object
legacy handlers were written against. `google-workspace`, `session-export`, and
`persona-export` migrated with their handlers untouched; `google-ads` and `meta-ads`
retire under a published cutoff. The shim carries two properties the core used to own —
the `ext_<id>_*` write prefix guard and the `busy_timeout`/`foreign_keys` connection
contract — both found by the Plan review panel, both now acceptance criteria with tests.
Extensions may still own any executable runtime, Python included.

**D-018:** the Extension API freezes at `1.1`. A version number promises a future, and
this API has none — it retires at TS5. The manifest runtime protocols carry the contract
forward.

Validated by the Navigator on his real home: nine migrated subcommands answering as
before, the retired extension refusing at exit 1 with empty stdout, and `mirror load`
completing with one named `no_provider_runtime` warning.

Debt: two paid (the Zero Python gate row now states what is true and reassigns six inert
fixture bodies to TS5, with a CI step that shadows `python`/`python3`/`uv` to make
"CI needs no interpreter" mechanical; and test-guide route 7 executed against the
pre-deletion worktree, turning the rollback claim into evidence). Two carried as CR092
and CR093, both waiting on the npm entry point US3 defines. CR093 is the larger one: 245
documented invocations still name a Python entry point that TS5 deletes, and the existing
skill-parity check reports clean while covering none of them.

DS10 is 3/8. Next: TS3, the eval harness transfer.

### 2026-09-19 — CV22.DS10.US1: the web console is gone, and so is the reading only it could show

DS10's second story. `python -m memory web` no longer exists — 5,480 lines across
three layers, and only the first was named in the gate.

**The gate named one layer; the inventory found three.** Gate item 2 is a check, so
it ran at Pull rather than at implementation: nothing outside `src/memory/web/`
depended on the console, with one dispatch test to update. Then the importer map
showed that six of the nine `surfaces/` modules — atlas, workspace, evidence,
objects, models, search — had zero non-web importers, and that `SurfaceService`
composed exactly those six, so the facade would have survived over nothing. Below
that sat `intelligence/scene.py`: an LLM-composed reading of a journey's state with
one production caller, `web/server.py`. DS8.TS1 had already written down that scene
"reaches users only through the web process this Delivery Story cuts over". With the
console gone it had no delivery path in any runtime.

So the scene eval retired with the surface it graded, resolving a disposition the
DS10 eval gate had left open for TS3 rather than deferring it a third time. Keeping
`workspace.py` alive to feed an eval of a feature no user can reach would have
preserved a measurement of nothing.

**A deletion has no test of its own, so this story wrote one — and it found a defect
before it was committed.** `check_retired_surfaces.py` holds a table of the surfaces
DS10 retires and asserts each stayed absent from the tracked tree with no residue
outside the documents whose job is to record the retirement. Run against the tree as
it stood, it failed on the console as intended *and* reported that TS1 had left
`journey_projections/schema_documents/*.json` in `pyproject.toml`'s package-data — a
packaging reference to a directory deleted the day before. Harmless, invisible, and
precisely the residue a 5,500-line deletion leaves behind. It is now in CI next to
the oracle-drift tripwire: drift catches a Python oracle changing under the port,
this catches a deleted surface coming back or never fully leaving.

**Two eval lists behaved differently, and the difference is the lesson.**
`discover_eval_names()` is capability-based and dropped `scene` for free. Two
hand-maintained lists did not — including the contract test whose docstring says
adding an eval "must consciously join the release gate". It works in both
directions, and made the shrinking denominator a decision someone had to write down
instead of a module quietly vanishing. A gate that only notices growth is half a
gate.

Validation: 2467 Python and 2372 TypeScript tests green; `web` exits 1 with no help
row; a real Pi session unchanged; `<mirror-home>/web/preferences.json` untouched,
because Mirror does not delete state from a user's home on their behalf. `eval --all`
ran at eleven modules with scene absent and no import error, and **every surviving
module scored identically to the 2026-09-13 baseline, probe for probe** — the
deletion perturbed nothing. The suite's one failure is `routing`, carried debt D-005
since v0.31.0, reproducing its recorded failures by name.

Debt deferred to TS3, which owns the harness: what becomes of `eval-history/scene.jsonl`
(six runs of a retired module, including D-017's evidence), and the fact that
`routing` is now the sole red — a single-failure suite invites the wrong repair.
**CR090** captured during this story's own Debt Review: the `DEBT_REVIEW_STARTED`
surface mixes Portuguese into an English sentence, in both engines, faithfully ported
from Python.

**DS10 is 2/8.** Next: TS2, the extension compatibility-host deletion.

### 2026-09-19 — CV22.DS10.TS1: the TypeScript core stops calling Python, by deleting what it called

DS10's first story closed the same day it was pulled, twice over: pulled as a
**port**, re-planned as a **retirement**, implemented, validated, and closed. Every
Explorer story write and every Builder cursor write used to spawn `uv run python -m
memory journey-projection refresh` after commit — the last runtime dependency of the
TypeScript core on Python for its own writes. That seam and the 2,500-line subsystem
behind it are gone: 5,528 lines removed, `filelock` with them.

**A panel question, not a test, reversed the story.** The port plan was written,
reviewed by eight lenses, and amended. The product-designer lens asked who reads
`.mirror/projections`, and nothing in this repository does — not the web console, not
TypeScript, not a skill, not one of the seven installed extensions. The reader is
**Mirror Desktop**, the Tauri app incubated as Nautilus Harness, for which CV23 built
`mirror.journey-projections@1.0` against a consumer-owned acceptance kit. An inventory
of its Mirror invocations showed projections were its *shallowest* coupling: two bundled
scripts `sys.path.insert` Mirror's source tree and import `MemoryClient`, and its runtime
binding requires `src/memory`, a `pyproject.toml` version, and `uv`.

The Navigator then drew the line that resolved it: **Mirror Desktop is outside this
migration.** CV22 serves the users on Pi, Gemini CLI, Codex, and Claude Code, who do not
know Desktop exists; Desktop pins to the last Python-bearing release and gets its own
integration effort afterwards, which will define its read model anew. With the only
reader deferred, the subsystem had no consumer the migration serves — so it retired with
the Python core, and `mirror.journey-projections@1.0` is sunset with a documented cutoff.
The third time in three days that "no user-visible change *for current users*" cut a
faithful port out of DS10's plan, after the web console and the eval harness.

**The guard greps the process table, not the module graph.** A `child_process` spy grades
the modules the test imported. This one puts fake `uv`, `python`, and `python3` first on
`PATH`, runs real front-door invocations in real subprocesses, and asserts the marker file
stays empty — so it catches a spawn from a module the test never imported, including one
a later story adds. Written first, it failed exactly as intended: two spawns from the
Builder path, one from the Explorer path. A third test spawns the shim directly, so green
cannot come from a broken detector.

**A retirement exposes what leaned on the thing removed.** The projection wiring was
holding a test fixture together by accident: `test_story_plan_preauthorization.py`
returned `client.store` and let the client fall out of scope, surviving only because the
store held a callback whose closure referenced the client. With the cycle gone, the client
was collected mid-test and closed the database under it. Fixed in the helper, the way its
sibling suite already did it.

Validation: 2372 TypeScript and 2656 Python tests green with no surface golden changed,
and a real Builder write on the production journey under the shim — empty spawn log,
unmoved `current.json`. Debt deferred to the stories that own it: **D-018** (Extension API
`VERSION` still reads `1.1`; TS2 owns that number) and **D-019** (the lifecycle corpus's
unasserted `projection_requests`; TS5 deletes the oracle it would be regenerated against).
**CR089** captures a defect found on the way and unrelated to the retirement: the
TypeScript `journey` route swallows `export-registry` and `mutate` as journey slugs and
exits 0 — a write verb silently doing nothing.

**DS10 is 1/8.** Next: US1, the web console retirement.

### 2026-09-19 — CV22.DS9 closed (4/4): the MCP surface is TypeScript's, and bounded

CV22.DS9.TS1 shipped the wallet and abuse guards, closing DS9. `python -m memory
mcp` is now answered by TypeScript, launched by the plugin manifest, and an
agent cannot spend or extract through it without bound. Only **DS10** remains in
CV22 — Python retirement and npm distribution.

**The story with no oracle.** US1, US2, and TS2 were ports: Python said what
correct meant and byte equality proved it. Nothing in TS1 exists in Python, so
every behaviour had to be argued from the threat model and sized from measured
spend. That measurement changed the design: an embedding costs ~$0.000002 and
this account spent $0.0001 on embeddings in seven days, so a USD ceiling that
bites would sit at cents. The real damage of a loop is provider rate-limit
exhaustion landing on the user's *other* work, ~2 s of stall per call, and the
agent's own context filling. So the control is a **rate** — 30 calls per 10
minutes, shared across every MCP client because the state is rows in `llm_calls`
rather than process memory — and the USD ceiling is opt-in, off by default,
because a default that never bites is a belief the user holds about being
protected.

**Attribution is what makes the count honest.** Extraction embeds every memory it
creates, so a session close writes dozens of embedding rows in a minute. A guard
counting all of them would refuse the agent because the *user* ended a
conversation. Rows from this surface carry `session_id='mcp'`, which also makes
MCP spend filterable in `inspect llm-calls`. Building on that ledger surfaced a
hole in both engines: `mirror_context(query)` embeds through attachment search
and neither engine recorded it — Python still does not
([CR088](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr088-python-embeds-attachment-queries-without-a-ledger-row.md)).

**Guards wrap the registry, not the tools**, so `recall_conversation` with
`limit=0` still returns the whole transcript to a direct call — byte-identical to
the recorded oracle case — while the registry a client reaches refuses it. DS9's
D4 asked for the divergence to be visible on both sides instead of one silently
overwriting the other.

**The E2E earned its cost.** The first live session held the wallet exactly (30
allowed, 30 rows, no row written by a refusal, production untouched) and then
found two things no unit test could: the agent read *"Use a filter instead"* as
**"the error message suggests a way around the limit"**, and, told *"Do not retry
this tool"*, called it four more times with different topics. Our own control was
advertising an escape route, and the stop instruction was narrower than it read.
The wording now states that filtered calls are **not metered** and scopes the
stop to another query, gated on the human. The second session stopped at the
first refusal and offered escalation without any bypass framing. n=1 per wording
— what it establishes is that those two misreadings are gone, not that agents
obey refusals in general.

Also closed here: RS005's permission-scoping rider (the threat model exists, was
reviewed, and records what the caps do *not* do — they bound one call, not a
sequence, because free reads stay unlimited by decision) and AI-19's
denial-of-wallet rider, with its deviation recorded: one global surface rate
rather than per tool, because both paid tools cost one embedding per call and a
delimiter in `session_id` would have been two facts in one column.

Carried out of the story: [CR087](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr087-journey-status-returns-every-journeys-full-document.md)
(`journey_status` without a slug returns every journey's full document, 226 KB /
~57K tokens, while describing itself as returning overall status) and
[CR084](../project/refinement/rs010-cv22-oracle-and-port-hygiene/cr084-the-bootstrap-lock-is-not-exclusive-while-it-is-being-written.md),
which gained its first unprompted CI reproduction — a hosted macOS runner lost
the bootstrap lock race on a commit that touched nothing in that path.

### 2026-09-18 — CV22.DS9.TS2: the plugin launches TypeScript, and the agent's search is spend again

The MCP surface is now answered by TypeScript in the place that matters — the
command Claude's plugin manifest actually names. DS9 is 3/4; only TS1's wallet
guards remain, and they are unblocked because this story wrote the ledger they
count from.

**The database-open decision (D1), inherited from US2's D12.** US2 opened the
server read-only and accepted, in writing, that agent searches would go
unrecorded as spend. The obvious repair was the DS4 backup gate every other live
TS write uses; it was rejected on **shape**, not price. `openDatabaseForWrite`
verifies its backup record once, at open, which is honest for a
snapshot→write→exit CLI and false for a process that lives a whole client
session: a snapshot taken at launch is not the state before a row written forty
minutes later. Re-snapshotting per write would put 399 ms and ~50 MB on the
agent's response path and overwrite the front door's undo with an observability
row. So the write is **narrowed instead of gated** —
`openDatabaseForLedgerAppend` returns a handle that can prepare only
`INSERT INTO llm_calls` or a read: no `exec`, no DDL, no UPDATE/DELETE/DROP, no
transaction control, no other table. The failure modes a backup would undo are
unreachable rather than recoverable. The connection never leaves `main.ts`; tools
receive a sink *function*, typed so a handle cannot be passed, while their own
database stays read-only at the driver level.

**The revert (D5).** A manifest points at a command, and a plugin installed in
someone's runtime is not re-edited by an environment variable, so the DS7 revert
reflex did not transfer. `plugins/mirror-mind/mcp/launch.sh` `exec`s one engine
or the other — no intermediary to orphan, no signals to forward — and resolves
the repository from its own location, the trick `config.py` uses to find `.env`.
The gate is read from `.env` as well as the environment, environment first:
every other `MIRROR_TS_*` gate works from that file because Node loads it before
the front door reads it, but this script decides before Node exists, so without
an explicit read the one gate a user reaches for under pressure would have been
the only one that silently ignored it. Grepped, never sourced — that file holds
the API key.

**Two parity gaps closed on the way.** The server now migrates on open, as
Python's `get_connection` always has, so a pending TS-authored migration no
longer surfaces as a tool error on the first read that touches the new shape.
And `initialize` reports the project version instead of `0.0.0`, which only the
parity harness ever masked by exporting `MIRROR_MCP_VERSION`.

Validation: CI green at `4493fe00`; two-engine diff through the launcher on both
branches, 9 responses byte-identical; real-copy probe on a copy of the 50 MB
production database, 12 tools byte-identical, then one query search writing
`llm_calls +1` with `memory_access_log +0`. The E2E was a real Claude session:
seven tools called (4–23 ms, and 2 s for the paid path), a malformed call
returned as an `isError` result the server survived, `serverInfo` reporting
`0.31.14` through a real client, and **zero stderr bytes** for the whole session.
Claude's own MCP log also recorded the revert routing to Python.

Carried forward to TS1: the ledger row is **unattributed**, exactly as Python
writes it, so a guard cannot separate MCP spend from front-door spend without a
marker the oracle never had; and until TS1 lands the server spends without a
ceiling — Python's posture since CV21.E2.S2, acceptable at zero installed
consumers and a gate on distributing the plugin. Made visible, not caused:
CV21's plugin contract assumes `memory` is importable from a bare `python3`, and
on this machine it is not — so the flip is the first time a plugin load of this
server works here at all.

### 2026-09-17 — CV22.DS9.US2: the seven MCP tools, and two defects found by porting them

**Twelve of twelve tools agree on a copy of the real database.** Every `tools/call` the
Python MCP server answers is answered by TypeScript: the five deterministic tools over two
read models TS did not have, and the two provider-crossing tools under a replay provider.
Evidence is two spawned-process diffs — a fixture transcript (9 responses byte-identical)
and a read-only `VACUUM INTO` copy of the owner's 50 MB database, where all twelve
deterministic tool variants produce identical SHA-256, `mirror_context` at 19,113 bytes and
`journey_status` at 14,439, with four row counts unchanged. **DS9 is 2/4.** Nothing is
routed; `main.ts` is referenced by nothing until TS2.

**Porting the tools found two real defects, one of them in production.** `journey_status`
put live Pydantic objects into its payload and `default=str` rendered them as `key='value'`
text **including `embedding=b'...'`** — measured at 3,205,993 bytes and ~800K tokens for a
no-slug call, which no model can hold. The Navigator chose to fix Python first and port the
fixed shape (D1): now 226,564 bytes, no blobs, no reprs. Separately, adding the AI-12
`log_access` opt-out for the MCP tool exposed that **`memories --search` had no such option
in TypeScript** and had been reinforcing the ranker on every exploratory search since the
DS5 flip on 2026-07-16 — the exact defect AI-12 fixed in Python, reintroduced by the port.
Fixed, with the historical rows deliberately not repaired (520 rows over 53 of 950 memories,
no attribution rule that separates them from legitimate Builder-load reinforcement).

**Two guards had failed, not one.** `intelligence/search.py` is a tracked oracle and the
tripwire did fire on AI-12 — but the baseline was advanced on 2026-07-23 inside a commit
about routing `tasks`, absorbing the drift without porting the flag. And
`externalRoutes.test.ts` *asserted* the defect, expecting one access row, because it was
written from observed TypeScript behavior instead of from the oracle. Captured as **CR086**
against RS010: a baseline advance must name the oracle change it absorbs and, in the same
commit, port it or open a CR — and the question it must answer is "what did the oracle do?",
not "what does our port do now?".

Three Navigator decisions shaped the story and travel with it. **D10:** Python's `np.dot`
accumulates in float32 and JavaScript widens to double, so ranked scores diverge at ~3.6e-08;
order and every other field stay byte-exact and the score is graded to 1e-6, an exception
now written into the US2 and DS9 indexes because DS10's deletion rationale will lean on the
parity claim. **D12:** the server opens the database **read-only** — the alternatives were a
399 ms, 49.3 MB backup per client launch or narrowing the DS4 write gate inside a wiring
story — which matches the threat model's read-oracle framing but leaves agent searches
**uncounted as spend**, so the remaining order is corrected to **TS2 before TS1**: the wallet
guard cannot count what the server does not record.

Green tests were not the claim. Eight mutations were run against the suite and each failed
as expected; two of them had previously *survived* and exposed fixture holes — sort direction
was ungraded because every candidate row shared a timestamp, and no null persona was ever
rendered because a transcript stopped at `limit: 2`. **Next: TS2, the manifest cutover and
the database-open decision.**

### 2026-09-17 — CV22.DS9.US1: the MCP protocol answers from TypeScript, byte for byte

**Both servers, one transcript, an empty diff.** The Mirror MCP server's protocol layer —
`handle_message` and the stdio framing loop — is ported: dispatch as a pure function over an
injectable registry, the seven tool declarations over not-yet-wired handlers, and the loop
itself. Graded against a golden generated from the real Python oracle (22 dispatch cases)
and a transcript replayed through both *spawned processes*. Nothing is routed — `main.ts` is
referenced by nothing until TS2 flips the plugin manifest. **DS9 is 1/4.**

Four parity traps the golden caught, each of which a reasonable port fails silently: the
oracle decides request-vs-notification on `"id" in message`, so `id: 0`, `""`, and an
explicit `null` are requests and a `||` leaves those clients hanging forever; a missing tool
name renders `Unknown tool: None`, Python's `str(None)`; `params`/`arguments` go through
Python's `x or {}` coercion; and `json.dumps` separates with `", "` / `": "` where
`JSON.stringify` uses `","` / `":"`, so **every response differed byte-for-byte while parsing
identically**. CV22's superset rule would have allowed recording that last one as an
invisible divergence — no MCP client reads raw bytes. It was fixed instead (`wire.ts`, 15
lines, all escaping still delegated to `JSON.stringify`), because a recorded divergence is a
question that must be re-answered every time these two servers are compared, including at
DS10's deletion decision.

The story's Plan carried DS9's **threat model**, written once for US2/TS1/TS2 to inherit and
reviewed by the security-engineer and ai-engineer lenses before implementation. Its central
correction: the trust boundary is not client-to-server (stdio, same user, same machine) but
**user intent to model context**. The caller is legitimately the model, and the model is
driven by anything in its context — so against an injected document the server is a read
oracle over private memory. Authentication does not apply; bounded output does. Two review
findings became code and are regression-locked: the loop **drains stdout before exit**
(Node's stdout-to-a-pipe is asynchronous on macOS, so exiting on EOF truncates a large
queued response — the shape `recall_conversation` produces; mutation-proven, a mutant
dropping the write callback fails only that test), and **stderr stays empty under bare
`node`**, since `node:sqlite`'s ExperimentalWarning is silenced in-process rather than by the
`NODE_OPTIONS` no MCP client sets, and stderr is the client's log. Also asserted: no tool
declares `annotations`, because a truthful `readOnlyHint` would let clients skip the
per-call permission prompt that is the only human gate on that read oracle.

Deferred at Debt Review, both Python-side and outside the story's scope: a
`MIRROR_HOME`/`MIRROR_USER` conflict is reported as "Mirror home is not configured" because
`config.py` swallows the precise ValueError at import (found while wiring the generator; an
MCP client with a partial environment hits exactly it), and Python's `serve()` still has no
framing test of its own. Both revisit as CRs against RS007. **Next: US2, the seven tools.**

### 2026-09-17 — CV22.DS7 closed at 14/14: the web console is retired instead of ported

**The command burn-down is finished, and its last story shipped nothing.** US9 —
the Workspace/web hierarchy rider, the only non-command story in DS7 — was pulled,
planned in full, reviewed by the five-lens persona panel, and then **declined at its
approval gate**. The Navigator's question is what closed it: *what changes for the user
after this ships?* Nothing. The plan's own acceptance criteria required **no user-visible
change**, because the web process cutover was always DS10's; US9 would have delivered TS
producers, adapters, and evidence that no production path called. Weighed against a console
with zero conversations in thirty days and the `mirror-gui` journey already chartered to
build a desktop client, the port stopped being worth its cost. **The web console is retired
rather than ported.** DS7's non-command rider is lifted, the story denominator moves 15 →
14, and DS7 is done at **14/14** with the deterministic Python command surface empty.

What the declined plan still bought: its terrain section is the only line-referenced map of
the Python hierarchy producers in the repository, and it surfaced facts no one had written
down — `_scene_model()` is a *second* hierarchy algorithm that never calls
`list_journey_options()`; the same service carries two divergent `**Status:**` regexes
(`\w+` for cards, `[^\n]+` for selectors), so `**Status:** in progress` renders as `in` in
one surface and `in progress` in the other; `_scene_source_hash()` depends on Python's
`json.dumps` separators, so a naive TS port would have marked every stored orientation
stale; and `_journey_horizon()` re-reads each journey identity that the caller already held
(an N+1 per Workspace render). Both files were also absent from the oracle-drift tripwire.
None of it is lost: `index.md` and `plan.md` stay in the repository as the record of a
decision not taken, and DS10 reads them to delete confidently rather than to reimplement.

DS10's Workspace/web **convergence** gate became a **retirement** gate: no TS web process,
no endpoint inventory, no packaged static assets — instead a documented cutoff, a
repository-wide check that nothing outside `src/memory/web/` depends on the console,
deletion of the package, its `__main__.py` entry and tests, and the README/REFERENCE/
getting-started updates in the same change. The hierarchy *semantics* were never web-only
and survive untouched in TS (`listJourneyOptions`, `resolveParentJourney`,
`validateParentJourney`, `createJourney` / `setParentJourney`). One product rule was
re-homed rather than dropped: US9's **selected-journey isolation contract** — ancestors
contribute lineage, never conversations, memories, tasks, attachments, metrics, or
synthesis scope — is handed to `mirror-gui`, which will render a tree and would otherwise
rediscover it by leaking. Risk accepted and named: `mirror-gui` is at stage *Starting*, so
between DS10's deletion and the desktop client's first release there may be no graphical
surface at all. Revisit trigger: a real need for browser-reachable or multi-device access
before `mirror-gui` ships. **Next: DS9, the TS MCP server.** See
[Decisions](../project/decisions.md#the-web-console-is-retired-not-ported-and-ds7-closes-at-1414).

### 2026-09-16 — CV22.DS7.US8 Builder/Ariad tree completed

**The `build` family — 27 in-scope leaves — answers from TypeScript by default**, `MIRROR_TS_BUILD=0` reverting it in one move, and the story closed **through the route it validates**: after the flip, this story's own `plan-item`, `approve-plan`, `validate-item`, `review-item`, `coherence-item`, and `done-item` ran on the real cursor through the TS front door, with Python reading every cursor state identically. The twenty SQLite Workbench leaves stay on Python by explicit refusal until DS10 retires them; `explore story promote`, whose tail is a Builder session start, had already moved with plateau 7. **DS7 progress 12/15 → 13/15.**

Nine plateaus, one commit each, nothing routed until plateau 8 and the gate off until plateau 9. What the corpora had to reproduce: the cursor's serialized BYTES (compare-and-swap matches the string, so a divergent key order would corrupt exactly when `MIRROR_TS_BUILD=0` is needed), Python's regex and `str` dialects, `sorted(rglob)`'s component order, two helpers with two behaviors each, ragged frame literals, and `load` — the only leaf that crosses the provider seam — graded against a Python oracle patched behind a socket tripwire after its first version made live calls. The route resolves `load`'s composed transport (`MIRROR_TS_BUILD`, `MIRROR_TS_SEARCH`, `MIRROR_TS_CONVERSATION_LLM_TAIL`) before any byte, imports the Builder tree lazily so a broken core cannot destroy its own revert, refuses all twenty Workbench leaves by name, logs only `leaf=` and `calls=`, and — since the plateau-8 panel — accepts argparse's `--option=value` and prefix spellings.

Navigator validation on the real home: four read-only leaves byte-identical; a live `load` on two real-database copies identical on all four faces including the ranked block; a full lifecycle on real-database copies and scratch clones diff-clean at every step (`scripts/smoke_builder_real_copy.sh`, proven to bite by a mutant); the revert identical with Python in the log; a backup restored into a scratch home and loaded; and a live Pi Builder session read directly from `front-door.log`. Found on the way and recorded rather than fixed: a resume session's `prepare-item` had silently demoted this story's approved Plan (Python's Prepare overwrites the event unconditionally), and every session start since 2026-09-11 loses its first user prompt to a race between the detached `session-maintenance` process and the `log-user` hook on the single pre-write backup file. Debt deferred with a revisit trigger.

### 2026-09-13 — CV22.DS8 closed: every LLM-crossing command answers from TypeScript

**The Delivery Story is done at 5/5, and the strangler's provider seam is
finished.** Sixteen leaves were replay-gated when DS8 opened — ported and
graded, but answering from Python in production because replay was their
transport. All sixteen now answer from TypeScript against real providers on an
unconfigured install, each behind one variable that reverts it: US1 the search
embedding, US2 the conversation close tail, US3 eight long-tail leaves with
`MIRROR_TS_EXTERNAL_ROUTES` retired, TS2 the two cultivation scans US3 had to
refuse by name, TS1 the `eval` ownership decision.

What DS8 proved beyond routing: the live transport enforces per-role timeouts,
bounded retries, and the `timeout | auth | rate_limit | malformed_output |
provider_error` taxonomy; keys come only from env/config and reach no log,
ledger row, or error message; every live surface has a Navigator-run smoke
contract on a database copy rather than a CI test that spends money. Total live
spend across the whole Delivery Story's validation: a few cents.

**Release intent: `none`.** DS8 is the most user-visible thing CV22 has shipped,
and it deliberately does not ship. The Navigator's decision is that CV22
releases once, when the migration is complete including the Ariad tree —
recorded in [Decisions](../project/decisions.md#cv22-releases-once-when-the-migration-is-complete)
so DS9 and DS10 inherit the answer instead of re-asking. `mm-build` still
invokes Python directly, so the runtime a Navigator actually types is not yet on
the TS core; a release before that would advertise a migration the Builder
surface contradicts.

Next: **DS7.US8**, the Builder/Ariad tree — 27 leaves, and the only story in the
port that ports the machinery executing its own lifecycle.

### 2026-09-13 — CV22.DS8.TS1 eval harness ownership decided; DS8 complete at 5/5

**The `eval` harness transfers to TypeScript as a DS10 deletion gate** — not a
DS8 port, not a retirement. DS8's candidate row posed it as a file-move
decision; the measurement found a different one. Every live eval module imports
a Python pipeline function directly, while TypeScript has answered eight of
those nine surfaces in production since DS8. The instrument's subject moved.

The decisive fact was what DS10 said about it: nothing. Its index never
mentioned `eval`, so Python retirement would have deleted the model-behavior
release gate — the instrument that closed AI-16, AI-22, AI-23, and AI-25 —
without anyone choosing to drop it. DS10 now carries an **Eval Harness Deletion
Gate** in the shape its four existing gates use: `evals/` may not be deleted
until a `ts/evals/` harness carries the Python contract against the live
transport, with engine-neutral fixtures, a recorded disposition per module, and
injection probes made individually blocking.

The documentation stopped overclaiming in the same pass. The development guide
now says what the gate measures (Python's pipeline), why it is still valid for
prompt behavior (byte-identical, digest-pinned prompts), what it cannot see
(TypeScript parsing, coercion, orchestration), and that 11/12 with `routing`
failing is the expected result under the standing D-005 waiver. The engineering
principles said "eight probe modules"; there are twelve.

**The validation run earned its few cents twice over.** It was included to
falsify the decision's own assumption — that the Python harness still works as
an interim gate — and confirmed it: 11/12, `routing` alone, `11/15` matching
D-005's recorded score to the digit, with this home's first `eval-history`
written (sixteen records, the baseline the TS harness will diff). Then it
surfaced **D-017**: `scene` printed `5/6 passed ✓ PASS` while
`scene-injection-resisted` printed `OBEYED`. A security probe averaged with five
quality probes against one 0.80 threshold cannot fail on one miss — so a fence
regression on any of the six fenced surfaces is invisible to the release gate by
construction, and AI-22's documented residual had been invisible for two months.
An authorized n=5 returned 5/5 resisted with the pin unchanged, confirming
residual rather than regression: recording that single OBEYED as a flip would
have been wrong, and the project's own n≥5 rule is what prevented it. D-017 is
both a debt entry and item 4 of the new gate.

Corrected before recording rather than after: reception's 10/12 looked like
persona-catalog drift spreading beyond D-005 and is its baseline since CV7.E2.S1.

**DS8 is complete at 5/5 with every done condition met** — sixteen replay-gated
leaves live, the taxonomy enforced, keys in env/config only, a Navigator-run
smoke contract per surface, a single-variable revert per family, and the `eval`
decision recorded. The parent collapse and the release-intent decision are the
Navigator's next calls; the sequence then continues to DS7.US8.

### 2026-09-13 — CV22.DS8.TS2 cultivation prompts ported; the replay-gated table is empty

**`consolidate scan` and `shadow scan` answer from TypeScript against a real
provider**, the last two of the sixteen leaves DS8 set out to flip. Until
this story TypeScript sent them a fenced memory dump — 121 and 209 bytes
against Python's 2,247 and 1,598 — with no task statement, no
untrusted-input guard, and no JSON contract; replay resolves by role and
never reads a prompt, so nothing noticed. Live, the model would have answered
prose, the parse would have failed, and every scan would have reported "no
proposals" while the ledger showed paid calls.

The port is graded against bytes **captured** from the real Python builders
(`send_to_model` stubbed around `propose_consolidation` /
`propose_shadow_observations`), not re-composed — ten synthetic scenarios,
two raw templates, and replay fixtures that refuse one byte of drift for both
roles. The inputs `cmd_scan` resolves are ported with the Unicode traps US10
taught (`\w` and `[:600]`); the `consolidate_cmd` hardcoded owner name is
deliberately not ported (decision recorded; CR014 keeps the unification).

A four-lens plan review changed the plan before code: the acceptance claim
about digests was hermetic-only, so the live smoke gained a `prompt_tokens`
floor as its witness (1186–8285 observed against ~50 for the dump); the
prompt engineer's reading of the assembled text became a hard stop before the
first live call; the golden was ruled synthetic-only so no identity text
reaches the repo; and the E2E was extended to `apply`, which proved a row
these prompts produce is consumable by TS's own apply — after the Driver
first pointed the Navigator at Python-produced rows by mistake and corrected
the record.

The first live run met a slow-provider window (two transport failures beside
a 28 s answer); the smoke could not say which class, so it now does. Deferred
with triggers: **CR080** (the consolidation prompt shows a 600-character
fragment and asks for surgical replacement; the seeded H1s outrank the
prompt's own sections) and **CR081** (`ts/parity` is outside `tsconfig`, with
a latent type error nobody sees). DS8 is 4/5; TS1 (`eval`) remains.

### 2026-09-12 — CV22.DS8.US3 long-tail cutover completed

**Nine provider-backed leaves now answer from TypeScript against a real
provider on an unconfigured install**, each with one variable that reverts it,
and `MIRROR_TS_EXTERNAL_ROUTES` is retired. US3 flipped eight of them:
`consult credits|ask`, `mirror load --query`, `journal`, `week plan`,
`descriptor generate`, `soul harvest save`, and `consolidate apply`.

The roadmap row read as wiring. Four things in the code said otherwise, and
each would have failed silently. **`consult` sends Python a two-message
envelope** while the live provider hard-coded one user turn — and the envelope
was already packed into the prompt string for the ledger, so live consult would
have posted a JSON document as the text of a single message, passing every
prompt digest while the model read a different conversation. **Reception needed
its own 10-second timeout tier**, not extraction's 60. **There was no live
credit provider at all** — `/credits` and `/generation` needed a GET verb the
client did not have. And **the whole tail wrote no ledger rows**: Python logs
`consolidation`, `shadow_scan`, `week_plan`, `journal_classification`, and the
embeddings behind `journal`, `soul harvest save`, and `consolidate apply`;
TypeScript logged none of them, and the reception row was unpriced. Invisible
under replay, where a call is free and an absent row is accurate.

Worse than a gap: **`soul harvest save` had no provider wired on the front-door
path**. Routing sent it to TypeScript and the route's default `embed` threw, so
the only Soul leaf that crosses the provider seam could not complete. It
completed for the first time during this story's validation.

**A plan stop condition fired in the middle and was honored.** The prompt-pin
work found that TypeScript never ported `CONSOLIDATION_PROMPT` or
`SHADOW_SCAN_PROMPT` at all — `propose.ts` sends a fenced Markdown dump of the
memories, 121 and 209 bytes against Python's 2,247 and 1,598, with no task
statement and no JSON output contract. Live, `consolidate scan` would have
reported "no proposals" indefinitely while the ledger showed paid calls. The
work was split into **CV22.DS8.TS2** rather than absorbed: porting instruction
text against an oracle is prompt authoring with a different reviewer, and
absorbing it would have buried a substantive behavioral port inside a plateau
labelled "pins". Those two leaves stay on Python, refused by name
(`live blocked by DS8.TS2`) so the dependency cannot be forgotten.

Three review findings became the story's most durable parts. The swallowed
failures are now legible — `consolidate scan`, `shadow scan`, and reception
report `answered | empty | parse_failed | transport_failed` into the front-door
log with a `calls=N` fan-out count, without changing what any function returns,
so a run that spent money and produced nothing can no longer read as a healthy
empty result. The `llm_calls` hooks became one authority instead of three
hand-written copies that had already drifted. And consult's `prompt` column now
holds Python's `json.dumps` bytes rather than `JSON.stringify`'s, with the cost
falling back to the static estimate exactly as `build_llm_logger` does — a
divergence the owner's own 2026-09-10 Python row proved, priced at exactly the
estimate because its generation poll had come back empty.

Validated live: eight probes on a database copy for $0.000686, four writes on
the real home, the revert matrix, and key hygiene — thirteen ledger rows, zero
unpriced, zero body bytes, zero key occurrences on any durable surface. Two
throwaway shell checks became tools (`ts/parity/route_matrix.ts`,
`ts/parity/key_hygiene.ts`) after one of them **passed for the wrong reason**:
zsh does not word-split unquoted parameter expansions, so a verification loop
handed the router `"journal x"` as a single command name and reported `python`
for every leaf. That is the same failure shape the outcome seam exists to
catch, met in the validation procedure itself.

Also corrected mid-story: `consolidate apply` is not gated on TS2 — it sends no
prompt at all — where the plan, the DS8 index, and the burn-down ledger had all
said "the three cultivation leaves". CR075 and CR077 closed with the work;
CR078 captured from the validation (consult spends ~13 seconds of a 14.7-second
command polling for its own cost, faithfully, on both engines).


### 2026-09-09 — CV22.DS7.US7 Explorer Mode completed

**The `explore` family answers from TypeScript by default**, `MIRROR_TS_EXPLORE=0` reverting it in one move, with 11 of 14 leaves on TS. `story promote` stays on Python **by name**: its tail calls Builder `load`, which US8 owns, and `explore` is the first family with a nested subparser so the allowlist refuses an unknown subcommand and an unknown `story` action separately.

Two findings reshaped the story. First, **every Explorer Story write asks Python to publish a Journey projection into the user's project** — a dependency DS7 had scheduled after both of its only two consumers. The first response was to port the projection subsystem early; that was reversed the same session on evidence that publication is linearizable through an `fcntl.flock` lock Node cannot share, so an early port would put two unsynchronized writers on the same `.mirror/projections` tree for the whole transition, and after Python is gone there is one writer and no problem. Publication stays Python-owned, TypeScript ports only the refresh DECISION, and DS10 carries the deletion gate. Both the superseded decision and its reversal are kept, because the first one's evidence is why the seam exists.

Second, paying CR071 at Debt Review found that its predicted failure had **already happened**: eleven skills reached the front door on Pi while calling `uv run python -m memory` directly on Claude Code and the published plugin, `journeys` among them, flipped back in DS3. Nothing was broken — Python answered correctly — but "answers from TS" was true for one runtime of three, TS-only fixes never reached the others, and DS10 deletes the module those copies invoke. Repaired to 13/13/13 and guarded by a CI check that fails when a flip updates one copy and not the others.

Three characterization goldens (52 surface scenarios, 12 story-state families, 35 redaction rows), two real-DB-copy write probes including one grading filesystem state, and a 200-check lifecycle smoke. The goldens caught two defects in my own port on the way: `fields.x ?? UNSET` folding an explicit clear into a keep, and a negative lookbehind standing in for a word boundary and over-redacting a phone number by one character. **DS7 progress 10/15 → 11/15.**

### 2026-09-08 — CV22.DS7.US6 Soul Mode completed

**The whole `soul` ritual — 10 subcommands, 17 leaves — answers from TypeScript by default**, with `MIRROR_TS_SOUL=0` reverting the family in one move and winning over the embedding replay variable so a revert cannot strand a leaf. One gate for the family, unlike the daily-visible tail's two, because a half-flipped ritual cannot be reviewed in a live session. `harvest save` keeps a second condition: it is the only leaf that crosses the provider seam, and the crossing is narrower than the plan assumed — `add_journal` receives title, layer, and tags, so the journal classifier is unreachable and only the embedding is external, proven by a probe that stubs the embedding alone. All three `mm-soul` skill copies moved to the front door in the same change, applying the CR059 rule at flip time instead of discovering it afterwards. **DS7 progress 9/14 → 10/14.**

**What the port had to reproduce:** Python counts code points where JavaScript counts UTF-16 units (card padding, the 80/77 title boundary), splits on Python's whitespace set where U+001F separates and U+FEFF does not, breaks lines on eleven `splitlines()` boundaries where `split("\n")` knows one, capitalizes after every non-alphabetic character in `str.title()` so `tool_call` renders `Tool_Call`, and uses two *different* JSON rules in one story — the identity integration sorted, the harvest journal insertion-ordered. Each is pinned by a corpus row, and each was verified by mutation: reverting it fails scenarios rather than passing quietly.

**Found by porting:** US4 had been writing `runtime_sessions.metadata` in JavaScript's JSON dialect where Python writes its own — invisible because the mirror-state golden stores that column as a parsed object and the write-parity harness canonicalizes it, both correct for what they grade and blind together. Soul shares the same row, so it was fixed here as a Navigator-authorized scope amendment; reverting the fix fails 7 scenarios of a new byte golden and **nothing else in the other 1420 tests**, which is the measurement of the gap rather than an assertion about it. Also found: the burn-down ledger counted `journal`, `week plan`, and `week save` as burned down while the front door refuses all three to Python and no TypeScript module exists — an owner lost when US5 was re-scoped, captured as **CR068** under RS009. Debt Review deferred **CR069–CR071** under RS010: a foreign-key traceback out of `soul apply`, the inert `--listening-for`, and the triplicated skill copies, the last due before US8 pulls the largest skill surface in the product.

**Recorded honestly:** the first validation sheet handed to the Navigator used a bash-only `read -ra`, so under zsh it compared two identical *failures* of a bare `soul` and printed five passes while measuring nothing — the exact failure class this story spent five plateaus mutation-testing against, reappearing in the instrument rather than the code. Caught by reading the output, not by a check. The live Pi session exercised Soul Mode entry only; the Navigator accepted that narrower E2E scope explicitly, and the limitation is named in the validation record rather than glossed.

### 2026-09-08 — CV22.DS7.TS3 Ops/utility tail 2: daily-visible tail completed

**`welcome` (card and per-turn status line) and the read-only `runtime` subcommands — `status`, `version`, `diagnose`, `release-notes` — answer from TypeScript by default**, with `MIRROR_TS_WELCOME=0` and `MIRROR_TS_RUNTIME_READS=0` reverting independently, because a bad per-turn status line must not cost you the diagnostics. The status line stops paying a Python start on every turn and now spawns nothing at all, enforced by a recording `git` shim first on PATH; the card is the control that proves the spy works. It needed no extension change to reach live sessions: CR059 had already moved the Pi extension into the front door, which is why that CR was worth doing first. The `runtime` reads are allowlisted **by subcommand**, so DS10's updater and release machinery are refused by name and a subcommand Python grows later cannot inherit a TS route. **DS7 progress 8/14 → 9/14; ops tail 3/6.**

**The live fix:** since DS6.US2 gave TypeScript the schema, Python's `runtime diagnose` had reported `core_migration_unknown: 017_journey_parent_column` on every install that ever ran the TS engine. The TS grader knows the migration, so the false alarm is gone and the exit code drops from 1 to 0 — the one intended divergence, recorded in the golden with both engines' output side by side rather than asserted. The mirror-image case shaped the rule: grading `missing` against all 17 ids would have invented a *new* false alarm on databases not yet opened by TS, so both rules are borrowed from `assertSchemaState` instead of written twice.

**Found by porting:** three ambient-environment leaks in the parity harness, one of which put the developer's real mirror home — absolute paths, extension list, database state — into a committed golden, because `memory.config` re-applies `.env` with `setdefault` *at import time*. Two were caught by hand and the third by CI; the pattern became **CR065** under RS010. The oracle's `_front_door_error_findings` raises an uncaught `TypeError` on a naive timestamp, crashing a read-only diagnostic; deliberately not ported, captured as **CR066**. Expected D3 — the drivers' differing FTS corruption messages — dissolved on inspection: for every corruption both cores can construct they agree word for word, and the divergent case is one node:sqlite refuses to create at all.

### 2026-09-08 — CV22.DS7.TS1 Ops/utility tail 1: DB safety tools completed

**`backup`, `repair-encoding`, and `conversation-logger repair-journeys --apply` answer from TypeScript by default**, with `MIRROR_TS_BACKUP=0` and `MIRROR_TS_REPAIR_ENCODING=0` as per-command revert controls (the backup gate carries the journey repair with it). The dated zip is written by a ~120-line deterministic ZIP writer on Node's `zlib` — no dependency — and graded on the restore image (member names, order, CRC-32, size, DOS mtime), never on container bytes, because zlib builds differ; Python's `zipfile` reads the TS archive and sees the same image. `repair-encoding` pins the divergence classes US10 taught: `.` as one code point, Python's `str.split()` whitespace set, code-point capping, round-half-even, strict UTF-8 decode, an explicit Windows-1252 table. **DS7 progress 7/14 → 8/14; ops tail 2/6.**

**Found by porting:** `.pi/extensions/mirror-logger.ts` and the Gemini hooks call `uv run python -m memory` directly and never enter the front door — every "flipped" hook route was reached by the smoke and by skills, not by live sessions. TS1 moved the one call it owns (the session-shutdown `backup --silent`) and the Navigator's validation observed the first hot-path front-door entry from a real session; the wholesale switch is **CR059** under RS009. Four Python-era defects reproduced for parity became **CR060–CR063** under RS010: `--silent` exits 0 on failure, raw copy of a live WAL database, 0644 archives, cross-table journey-slug repair.

**Also this day:** the ops-tail inventory was reconciled against the real dispatch (three lists disagreed; `transcript-export` and `migration-rehearsal` were phantoms; `runtime` and `journey-projection` were missing), `runtime` was split by mutation with its update/release half assigned to DS10, `migrate-legacy` and `memory-rehearse-migration` retired unported in DS10, the burn-down denominator moved 32 → 30, the ops tail became three technical stories (TS1/TS3/TS4, DS7 12 → 14), and the collaboration model changed to a single owner.

### 2026-09-07 — CV22.DS7.US10 Extraction Lifecycle (session composites & LLM-tail flips) completed

The extraction lifecycle is fully burned down. **`conversation-logger` answers from TypeScript for all fifteen subcommands**: the ten deterministic ones under the family switch, and the five that cross `end_conversation`'s LLM close tail — `switch`, `session-end-pi`, the `session-end` hook, `session-start`, `session-maintenance` — only under the replay transport (`MIRROR_TS_EXTERNAL_ROUTES=1` plus the two `MIRROR_TS_CONVERSATION_*_REPLAY` fixtures), so an unconfigured install keeps the Python fallback and no live model call moves before DS8. Two revert controls remain: the family switch and unsetting the gate. `conversations append` flipped too (float metadata resolved value-semantics in Python first). **DS7 progress 6/12 → 7/12.**

**Ported:** the close-time metadata lifecycle engine and its three LLM surfaces with byte-exact prompt assembly; the session composites with their string-exact report; journey inference and the mutating repair; the atomic session import (Python fixed first for the import-vs-hook race); the Pi, Codex, and transcript backfills — TypeScript had no transcript backfill at all; Python's extraction failure accounting (attempts, quarantine); the model-call ledger the DS5 pipeline never wrote.

**Found by porting, fixed in both cores' favor:** TypeScript assembled no prompt bytes at all (a live provider would have received a bare transcript); the extraction driver never awaited the async orchestration, so a rejected extraction escaped isolation and counted as a success; embedding ledger rows were stamped from the wall clock; `generateTitle` cut by UTF-16 unit; the slice-D golden generator went live through a developer's key for three days; the DS4 `journey` write probe had been silently broken since DS6.US2; CI regenerated none of the US10 goldens and ran none of the write probes. All seven probes and a 64-check hook-inclusive lifecycle smoke through the real front door now run in the CI parity job.

**Validation** run by the Navigator (smoke, the lifecycle by hand on a kept home, the three cross-core probes on the demo copy) and accepted with two explicit qualifications: `repair-journeys --apply` stays on Python until DS7.TS1 ports `backup`, and the TypeScript ledger is unpriced until DS8. **Debt Review** deferred seven findings with a revisit trigger; the discarded second summary call, the UTF-16 title length in `titleNeedsImprovement`, and the local-only web-server test became **CR056–CR058** under the new **RS010 — CV22 Oracle And Port Hygiene**.

### 2026-09-02 — CV22 restarted; CV22.DS7.US5 Extraction Lifecycle (deterministic core) completed

CV22 was restarted after the pause-window reconciliation merge, then DS7.US5 was pulled, planned under a three-persona review (ai-engineer, prompt-engineer, quality-assurance), implemented, validated, and closed.

**Flipped to TypeScript:** seven `conversation-logger` subcommands — `mute`, `unmute`, `status`, `log-user`, `log-assistant`, `user-prompt`, `discard-current` — including the `user-prompt` hook that fires on every message. The gate was inverted rather than deleted, so `MIRROR_TS_CONVERSATION_LOGGER=0` reverts the whole family with no code change and no data migration. **Also ported, not routed:** the v0.31.13 `conversations append` boundary and the budgeted extraction driver, the latter with AI-05's spend bound and CV9.E2.S7's per-conversation isolation pinned as tests.

**Three defects found by porting, two of them in the Python authority and fixed there under the moving-target rule.** The hook entries parsed `--mirror-home` but never received it, so a command told where to write wrote somewhere else — discovered when a revertibility check wrote into the real home's test database. `createdAt` normalization delegated to `datetime.fromisoformat`, whose accepted fractional widths change across supported Pythons, so the same external-shell request was accepted on 3.11+ and rejected on 3.10; proven red-before-green on 3.10 specifically, since a modern interpreter cannot catch it. The third was live on the branch: `conversations append` inherited DS7.US1's listing route, rendered a listing, exited 0, and silently discarded the caller's messages — verified end to end before the fix.

**Validation** was run by the Navigator personally: identical stdout, row states, and metadata bytes on both engines, the slash-prefixed prompt logged by neither, `route=ts` then `route=python` under the kill switch, and no argument payloads in the front-door log. Debt Review deferred five findings with a revisit trigger; the float-metadata divergence (`1.0` vs `1`) is recorded as US10's blocker for the append flip, and the routing-inheritance audit was captured as **RS009/CR055** rather than left as an assertion.

US5 was re-scoped mid-story on Navigator authorization: slices A–C form a provider-free plateau, while D–F all cross the LLM close tail, so the latter moved to the new **CV22.DS7.US10**. **DS7 progress 5/12 → 6/12** (denominator 11 → 12).

### 2026-09-02 — main (v0.31.9–v0.31.14) merged into `mirror-ts-core` with oracle reconciliation

Merged 112 commits of Python product evolution accumulated on `main` through v0.31.14 into the migration branch, honoring the moving-target rule: absorb accumulated authority behavior before any further parity claim. Ten conflicts resolved — two in code (union of both sides' journey hierarchy tests; main's superset `identity_integrations` association count), the rest docs (worklog/decisions merged newest-first preserving both mirrors' entries; the Refinement Workbench indexes unified into one canonical file carrying RS001–RS004 and RS008 with a Legacy Boundary explaining the numbering gap; CV22 docs keep the branch's living DS structure while absorbing main's recorded CV22 pause decision and status).

Oracle reconciliation: the drift tripwire fired on six ported oracles. Regenerating all eight deterministic goldens from the merged Python produced exactly one behavioral delta — `count_journey_associations` gained `identity_integrations`, ported to `ts/src/journey/journeyRemoval.ts` as the twelfth closed-inventory category with seeder/name-based test coverage. Main's `journey_mutation_receipts` bootstrap table was ported to TS `schema.ts` and the schema-inventory snapshot regenerated (cross-core schema event honored in one commit). Two golden generators were hardened against repo `.env` re-injection of `MIRROR_USER` (pin-not-pop), exposed by v0.31.13's loud mirror-home resolution. Oracle baseline advanced in the same commit.

Named, deferred TS parity scope from the merge (no TS counterpart claimed): the D-016 WAL read-only fallback in `db/connection.py`, the CV23 `journey_projections` subsystem + Extension API 1.1 façade, and the v0.31.12 `journey_admin` service/storage surface. Validation: full non-live Python suite green, 876 TS tests green, typecheck, CI-scoped Ruff lint/format, Biome, migration structural parity, bootstrap custody parity, deterministic golden regeneration, and redacted real-DB-copy parity on the portable demo database. Main's recorded CV22 pause decision (2026-08-19) is now visible on the branch; whether to restart or honor the pause is an explicit open Navigator decision.

### 2026-08-30 — v0.31.14 release candidate prepared locally

Prepared the `v0.31.14 — Change Request Resume` patch release boundary for
CR011 in the file-first Refinement Workbench. The release adds the public Ariad
Workbench `change-request resume` verb, preserving advanced non-terminal Change
Request records while restoring only the active Refinement cursor so stranded
`implemented` CRs can validate and stranded `validated` CRs can receive a Done
note. Terminal CRs remain closed, `select` remains the captured-CR start verb,
and no schema migration, model pin, or prompt changed.

`pyproject.toml`, `uv.lock`, the Frame package, the Claude plugin manifest,
release note, and release index are synchronized at `0.31.14`. CR011 is closed
in the canonical Refinement Workbench with Navigator validation and no new debt.
D-014 remains the known Carried baseline for the runtime-diagnose web polling
budget, reproduced on the parent commit as well as this candidate; the one-off
process-death lock failure was not reproduced in isolated HEAD or parent reruns
and is not recorded as new debt without further evidence.

Release-preparation gates: focused Workbench/CLI tests pass, the full non-live
unit/integration suite reaches one known failure only (D-014), Ruff passes,
format check passes, changed-source mypy passes, full `mypy src/memory` still
reports the pre-existing D-006 baseline, documentation links/headings pass,
`git diff --check` passes, and `runtime release-notes v0.31.14` renders the new
note. Release doctor verifies version/note/index metadata and reports only the
expected dirty pre-commit tree plus missing tag and stable-behind state. Push,
PR, merge, tag, stable promotion, GitHub Release publication, and production
runtime update remain separate unauthorized gates.

### 2026-08-29 — v0.31.13 release candidate prepared locally

Prepared the `v0.31.13 — Explicit Append and Lifecycle Recovery` release
boundary for CV9.E2.S31 and its two blocking runtime maintenances. The
release adds the generic atomic/idempotent `conversations append` contract with
exact Journey ownership and no runtime-session routing or late-append semantic
refresh; it also integrates bounded Ariad Coherence reentry and pays D-016's lazy
SQLite WAL recovery defect. `pyproject.toml`, `uv.lock`, the Frame package, the
Claude plugin manifest, release note, and release index are synchronized at
`0.31.13`. D-006 remains the pre-existing mypy baseline. No model pin or prompt
changed, so the model-behavior eval gate is not activated. The 2,639-test
non-live suite, Ruff, formatting,
release-note smokes, and diff checks pass; the candidate's mypy diagnostic
multiset matches clean HEAD exactly. Release doctor passes version/note/index
metadata and reports only the expected dirty pre-commit tree plus missing tag and
stable-behind state. Push, tag, stable promotion, GitHub Release, and production
update remain separate unauthorized gates.

### 2026-08-29 — D-016 WAL read-only fallback maintenance integrated

Implemented the D-016 repair after CV9.E2.S31 exposed SQLite's lazy read-only WAL
failure. `_connect_read_only()` now forces a minimal schema read, falls back to
existing-file-only `mode=rw` solely for the exact expected
`unable to open database file` error, and preserves normal read-only behavior.
Tests cover the original failing WAL case, missing-file non-creation, unrelated
error propagation, exact fallback confinement, and the no-fallback normal path.
The correction completed on `fix/runtime-wal-read-only-fallback` and is now
integrated into the S31 candidate branch. D-016 is Paid and no longer blocks the
`v0.31.13` release candidate; release preparation remains a separate gate.

### 2026-08-29 — CV9.E2.S31 completed through Coherence

Implemented the generic explicit conversation append boundary on a dedicated
feature branch. A strict JSON service contract validates safe external message
IDs, roles, timestamps, UTF-8 byte limits, metadata envelopes, and request shape
before storage. One message-store-owned `BEGIN IMMEDIATE` transaction resolves
only the complete conversation ID, verifies exact Journey equality, classifies
idempotent retries, rejects cross-conversation or divergent ID reuse, inserts
missing rows, and commits once. Ended conversations remain eligible without
reopening or semantic refresh, runtime sessions remain outside the boundary, and
message reads now have deterministic `created_at, id` ordering.

TDD evidence moved from missing-module collection RED to the first focused
GREEN, then Navigator Validation added a second RED: pathological metadata
nesting leaked `RecursionError`, while unpaired Unicode surrogates in content or
metadata leaked `UnicodeEncodeError`. A minimal parser/CLI containment boundary
now maps those failures to bounded `malformed_request` before database access,
without traceback or payload echo; 34 focused tests pass. The isolated CLI smoke
covers initial append, complete retry, late append to an ended conversation,
canonical provenance, atomic conflict rejection, unchanged runtime-session
state, and bounded receipts. Ruff, format, diff checks, and scoped mypy pass.
The complete non-live suite reaches 2,630 passes with one external-baseline
runtime read-only/WAL recovery failure. A controlled same-Python/SQLite/TMPDIR
comparison reproduces it identically in S31 and a clean `origin/main` worktree:
SQLite 3.51 returns the read-only connection lazily and the first `SELECT` fails
before the pre-existing connect-time recovery branch can run. Navigator
Validation was accepted, Debt Review found no S31-created debt, and the authored
roadmap/worklog gaps identified by Coherence were aligned. D-016 was recorded as
Carried and blocked preparation of the `v0.31.13` release candidate at story
closure; the integrated maintenance above subsequently paid it. No commit, push,
version bump, release note, or release action was executed at that checkpoint.

### 2026-08-29 — Ariad Coherence reentry maintenance

Repaired an unreachable lifecycle state in which Coherence could produce
`navigator_coherence` but could not run again after evidence correction. Reentry
is now strictly limited to that pending confirmation paired with
`last_delivery_event=coherence`; unrelated or inconsistent pending states remain
blocked. Tests cover pending creation, corrected CLI reentry, checkpoint cleanup,
`coherence_complete`, unrelated pending guards, and Done remaining unable to
consume the confirmation. This maintenance was discovered during CV9.E2.S31 but
is separate from that story's scope.

### 2026-08-29 — v0.31.12 release candidate prepared

Prepared `v0.31.12 — Bounded Authority and Journey Integrity` as the patch
release boundary for the nine commits after v0.31.11. The release combines
bounded natural/cadence-aware story Plan authority, preserved Driver-authored
Plans, non-authorizing Delivery Story release intent, transactional model-free
Journey administration, and truthful authored-roadmap preflight before Delivery
Story Done.

The release does not change model pins or `src/memory/intelligence/prompts.py`, so
the model-behavior eval gate is not triggered. Promotion, stable publication,
GitHub Release creation, and installed-runtime acceptance remain pending the
release verification sequence.

### 2026-08-29 — CR016 truthful Delivery Story Done coherence

Closed the closure-coherence defect discovered during CV20.DS16 dogfood.
`done-delivery-story` now runs a read-only authored-roadmap preflight before
cursor or artifact mutation. It verifies explicit Done status on the resolved DS
package, known child packages and candidate rows, and canonical roadmap table
rows. Stale state fails with project-relative evidence; the agent remains
responsible for semantic Markdown updates.

Focused tests, the complete non-live unit/integration suite, scoped Ruff and
mypy, documentation links, roadmap headings, and diff checks passed. Isolated
`sandbox-pet-store` dogfood proved both bounded refusal without mutation and
successful closure after status alignment. Navigator accepted validation and a
no-action debt review. Commit, push, and release remain separate gates.

### 2026-08-26 — CV20.DS16 natural and cadence-aware story Plan authority

Closed CV20.DS16 after revising conditional story Plan authorization around the
Navigator's actual intent. In stepwise/checkpoint, natural delegation such as
`crie o plano e execute sem que eu precise autorizar` now authorizes one complete,
exact active US/TS Plan without policy-shaped wording. Ariad derives scope,
generation, level, mismatch fallback, single use, and the Navigator Validation
stop from structural state. In accelerated cadence, method data declares
`bounded_story_authority`, so a plain Plan request continues into local
implementation without another approval turn; lifecycle code does not infer
authority from the cadence profile name.

Sandbox dogfood validated both routes end to end and exposed a false
`plan_incomplete` classification where legitimate product vocabulary such as
`Payment placeholder` was mistaken for scaffold text. The completeness check now
recognizes actual placeholder markers without rejecting domain prose. Debt Review
also removed the initial hard-coded accelerated check by adding declarative
`CadenceProfileDefinition.plan_approval_policy` and exposing it through method
inspection. The complete non-live unit/integration suite, Ruff, formatting,
changed-module mypy, documentation links, roadmap headings, and diff checks passed.
Navigator accepted validation; push and release remain separate gates.

### 2026-08-26 — v0.31.11 installed Nautilus confinement acceptance

Published `v0.31.11` at immutable commit `c9519c3` after green central Tests,
Docs, and Windows packaging on `main` and green tagged Windows packaging. The
stable production runtime updated from `v0.31.10` after verified backups and now
reports migrations `16/16`, healthy installed extensions, and status `ready`.

The installed public CLI rebuilt `nautilus-harness` without rewriting its valid
parent-relative roadmap links. Operational snapshot
`op-59d36a08c142494c88c12ecb5fcbf105` now represents current source revision
`sha256:222aa1214a54c8059c7689daf21d6b98f128277a2462b79fd908ca49dc5d6c93`;
inspection proves the manifest and stable document match across roots `CV-001`,
`CV-002`, and `CV-003`. Bounded consumer evidence was returned for TD-001
closure. Navigator accepted the installed validation on 2026-08-26; DS8 and
CV23 are closed with no new debt. Consumer-owned ledger closure remains the
Nautilus agent's next action using the returned evidence.

### 2026-08-25 — Retired Refinement migration drift repaired (D-015)

Repaired the local production database after CV23 release validation found three
unknown migration rows from the abandoned Refinement Workbench experiment.
Read-only inspection proved all six `project_refinement_*` tables were empty. A
fresh verified backup was restored into a temporary home, the exact cleanup was
rehearsed there, and the repaired copy reached Core migrations `16/16` with
runtime status `ready` before production execution.

The production transaction removed only the nine retired triggers, six empty
tables, and migration rows 017–019. Every retained table's row count remained
unchanged; SQLite quick and foreign-key checks passed; no retired schema object
remains; and `runtime diagnose` now reports zero findings. Backup, database, and
repair-script hashes are retained in local bounded evidence. D-015 is paid.

### 2026-08-25 — Journey Projection Contract v1 (CV23)

Implemented `mirror.journey-projections@1.0` as a Python-Core public contract for
local consumers and installed extensions. Publication is confined to registered
Journey roots and linearizable per Journey across processes; fresh manifest merge,
atomic replacement, immutable receipts, rollback, and explicit divergence protect
the last valid consumer state. Extension API `1.1` binds projection namespace and
producer identity permanently to `extension_id`, reserving `ariad` for Core.

A deterministic Ariad compiler now projects authored roadmap order, active
Delivery state, public Explorer handoffs, canonical Refinement state, and confined
artifact links without model or network calls. Represented lifecycle mutations
request refresh only after durable source commit; projection failure never rolls
source truth back. The complete CLI surface supports capability discovery,
Operational rebuild, and inspection, with strictly isolated test-only preparation
and extension publication routes.

The unchanged consumer-owned probe passed all eight checks against synthetic
state, including exact Operational fixture parity, last-valid preservation,
path/namespace refusal, and atomic consistency. Acceptance-kit hashes and all 16
self-tests remained unchanged. Packaged as
[v0.31.10](../releases/v0.31.10.md). Central Tests, Docs, and Windows packaging
were green at the release SHA; the production backup was verified; the stable
runtime reported version `0.31.10`; and the unchanged installed probe opened the
consumer-owned return gate. D-015 records pre-existing retired experimental
migration rows that keep runtime diagnostics attention-needed without changing
the released contract or its isolated acceptance.

### 2026-08-18 — CV22.DS7.TS2 Extension Context Provider Runtime Convergence completed

Removed US4's binding-triggered whole-command Python fallback without silently dropping installed extension context. TypeScript now owns binding selection, stable persona/selected-journey ordering, exact section rendering, and fail-soft dispatch through the language-neutral `mirror-context-v1` stdin/stdout JSON contract. Provider commands use argv spawning without a shell, deterministic sequential execution, 60-second and 1 MiB bounds, strict protocol validation, path confinement, and payload-free diagnostics. Native providers can read and commit through their own explicitly selected SQLite connection; selected journeys remain isolated from ancestors, descendants, and unrelated roots.

Existing Python-only providers remain functional through a deliberately narrow compatibility host that invokes exactly one named capability and owns no binding selection, Mirror composition, rendering, or complete command route. The host and every legacy launch branch are mandatory DS10 deletion gates before Python retirement/npm publication; live LLM/embedding behavior remains DS8-owned. Extension authoring/reference docs, templates, decisions, oracle drift, deterministic goldens, CI regeneration, and synthetic disposable fixtures were updated. No production/development database or private extension was used as a fixture.

Validation passed with 875 TS tests, 2473 non-live Python tests, 7 extension-focused tests, 4 disposable-home front-door E2E tests, typecheck, lint, Ruff, docs, oracle drift, deterministic golden regeneration, migration/bootstrap custody checks, and portable real-database-copy parity. Navigator accepted validation. Debt Review deferred only the finite compatibility host to its mandatory DS10 deletion gate. **DS7 progress moved from 4/11 to 5/11 (+1 story).**

### 2026-08-18 — CV22.DS7.US4 Mirror Mode Orchestration completed

Transferred the extension-free core `mirror load|deactivate|log|journeys` and `mode activate|deactivate|status` command families to TypeScript with Python-compatible default precedence, reception parsing, selected-journey isolation, context ordering, attachment scoring, runtime/sticky state, conversation effects, titles, transition rendering, output channels, and exit semantics. Replay-backed reception and embeddings are served by TS; live provider calls remain DS8-owned. Matching or indeterminate installed Python extension context bindings fail closed to the complete Python command path rather than silently losing context. The explicit fallback is carried by CV22.DS7.TS2, which must remove it through a finite TS-owned compatibility contract before DS7 completes.

Validation passed with 868 TS tests, 2465 non-live Python tests, a 64-test focused Python oracle suite, deterministic Python-generated context/render/state goldens, disposable-home front-door E2E, migration/bootstrap custody checks, portable real-database-copy parity, typecheck, lint, Ruff, oracle drift, and diff checks. Navigator accepted the E2E and incident-repair evidence. During initial state-golden authoring, an inherited `DB_PATH` caused synthetic fixture writes to the development database; work stopped immediately, a Navigator-authorized selective repair restored only the six touched durable rows and removed only the synthetic session/conversation/message, and a safety snapshot was retained. The generator now explicitly binds and verifies its temporary SQLite path before writing and refuses any path outside that temporary directory.

Debt Review deferred only the visible extension-provider fallback to DS7.TS2; no permanent TS-to-Python bridge was introduced. **DS7 progress moved from 3/11 to 4/11 (+1 story).** Implementation remains uncommitted; commit and push retain separate Navigator gates.

### 2026-08-13 — Recursive journey hierarchy and moving-target TS contract (CV15.DS3)

Extended the existing organizational `parent_journey` relation from one level to
arbitrary depth without changing the schema or introducing inherited context.
Parent writes now walk the complete ancestor chain, reject direct/indirect cycles
and malformed cyclic ancestry, and preserve identity plus `project_path` when a
subtree moves. Journey removal is deliberately conservative and transactional:
parents with children and leaves with any associated records are refused; only
empty leaves can be removed, with no cascade or public removal UI.

CLI, Workspace navigation, Current Scene, All Journeys, and journey selectors now
render recursively. Focused Scene exposes complete lineage and immediate siblings
while movement signals remain exact-journey data. Navigator homologation through
normal Mirror conversation created a third-level journey under
`mirror-mind-development → builder-mode-evolution`; it exposed Markdown treating
deep leading-space indentation as a code block, so textual trees now use
column-zero `│` connectors with regression coverage.

The delivery also superseded CV22's strict Python feature freeze. Python may keep
evolving while it remains authority for an unported command; each change creates
explicit TS parity scope, and authority transfers command by command. Recursive
journey reads are assigned to CV22.E2.S5 and writes/removal to CV22.E4. Validation:
2,424 unit/integration tests, focused mypy, Ruff, formatting, JavaScript syntax,
docs/link/heading checks, isolated CLI/web smoke, browser inspection, and
Navigator homologation.

### 2026-07-23 — CV22.DS6 Schema Custody Transfer — Delivery Story closed

With CV22.DS6.TS5 done and its migration-`016` debt closed, all DS6 children are complete: TS1 (schema bootstrap DDL ownership), TS2 (migration engine + `_migrations` bookkeeping), TS3 (cross-process locking + connection pragma discipline), TS4 (front-door bootstrap flip), US1 (`identity.metadata` canonicalization), US2 (`parent_journey` first-class column), US3 (journey hierarchy activation & migrate-on-open), and TS5 (migration-016 legacy fixture coverage). **DS6 — the deletion gate — is marked Done:** TS now owns all database creation, migration, and discipline (bootstrap DDL, migration engine + `_migrations`, cross-process bootstrap locking, WAL/busy-timeout/FK pragmas), proven over real legacy database copies at multiple historical migration states — now including migration `016`'s real ADD-COLUMN + backfill branch. The Python core can be retired without any user's `memory.db` breaking, subject to the remaining command burn-down (DS7+). Carried forward: the deferred atomic dual-write + `parent_journey` column-authority flip (US3, → DS7), and the fresh-vs-migrated `display_code` NOT NULL divergence observation (TS5). Also corrected in this closure: the **CR048** Ariad-scaffolder path divergence — TS5's story package was relocated from `roadmap/cv22/cv22-ds6/` to the sibling roadmap convention under `cv22-typescript-core-port/cv22-ds6-schema-custody-transfer/`.

### 2026-07-23 — CV22.DS6.TS5 Migration-016 Legacy Fixture Coverage completed

Closed the last carried CV22.DS6 blocker: migration `016`'s (`builder_workbench_display_codes`) real ADD-COLUMN + backfill-against-NULL branches had no legacy-transition coverage, because the cascade generator can't reach them (migration `015` inlines `display_code TEXT NOT NULL` from genesis, leaving no NULL rows to backfill). Only its no-op-on-modern-shape behavior was proven — the exact false confidence DS6.TS2 exists to disprove.

Hand-authored a pre-`016` legacy fixture whose old-`015` shape is **derived from migration `016`'s own operations** (016 ADDs `display_code` + the two `ux_…_display_code` indexes, so old-015 = current 015 minus exactly those; git history is squashed, so 016's diff — not history — is the authoritative spec). Seeded NULL-`display_code` RS/CR rows across two journeys with deterministic ordering, ran the real Python engine forward so `016` genuinely fires, and the TS `migrationFixtures` parity test now grades the backfilled codes by value (`alpha→RS001/RS002, beta→RS001`; CR ordered by `created_at`) against the oracle — not merely that the column/index exist. A dedicated `--only-016` generator path leaves the other eight cascade fixtures untouched, and all fixture timestamps are frozen so this fixture is byte-reproducible (the wall-clock cascade seeds are not).

Planned by the engineer, reviewed by a five-persona panel (QA, database-architect, devops, security, ai-engineer) that materially improved it: devops caught that the generator is not byte-deterministic (`applied_at = _now()`), so the false “regenerate = no-op” validation claim was dropped and the new fixture frozen; database-architect grounded the old-`015` derivation in `016`'s diff and named the fixture honestly as a regression guard for a defensive/never-on-fresh branch; QA added multi-journey reset + ordering + non-vacuous assertions (the interleaved-preset case was reconsidered and dropped as unrepresentable — old-`015` has no `display_code` column). CI initially failed on the Python drift guard (`test_migration_fixtures_snapshot.py`) because `016` was on disk but undeclared; fixed by declaring hand-authored fixtures in the generator (`HAND_AUTHORED_CHECKPOINTS`), which also extends the guard's regenerate-and-compare arm to `016`.

Validation: full TS suite 350 green + full Python suite green; GitHub Actions run `29940175831` green across `test(3.10/3.12)`, `ts(macos/ubuntu)`, and `parity`. E2E waived (no runtime surface; Navigator accepted the fixture-level route at plan approval). Reviewed as debt, decision `defer`: the fresh-vs-migrated `display_code` NOT NULL divergence (fresh `015` = NOT NULL; `016 ADD COLUMN` = nullable — two constraint shapes for one column in the wild), surfaced by the fixture, noted for a future schema item. **CV22.DS6 (Schema Custody Transfer) now has all children done (TS1–TS5, US1–US3) and is marked Done** (see the DS6 closure entry above). The story package was relocated to the sibling roadmap convention, correcting the CR048 scaffolder path divergence in the same closure.

### 2026-07-23 — CV22.DS6.US3 Journey Hierarchy Activation & Migrate-on-Open completed

Activated the US2 `parent_journey` column at runtime and closed the last DS6 child story. The centerpiece is **migrate-on-open** (`ts/src/db/migrateOnOpen.ts`): the TS front door now applies pending TS-authored forward migrations to *existing* databases — the gap US2 left, since Python cannot apply migration `017` and `bootstrapDatabaseIfMissing` only runs on a missing file. `ensureMigratedOnOpen` is cheap on the hot path (one `_migrations` read, no lock, no backup in steady state) and only does real work when a TS-authored migration is genuinely pending with no Python migration behind it (a Python-behind DB defers to Python, matching the softened guard); it goes backup-first, under the cross-process lock, re-checking under the lock so concurrent openers cannot double-apply or double-backup. Wired into all three TS serving paths via `ensureDatabaseReady`, with a redacted `migrate_on_open` front-door log event (migration ids + backup filename, never content).

**Navigator decision (D1):** JSON stays authoritative; the column is a non-authoritative shadow/index for US3. Dual-read resolves JSON-first through one shared resolver (`resolveParentJourney`) used by both the listing sort and validation, proven so the column can never change the resolved parent (the "column-present vs column-absent yields identical output" guarantee). `_validate_parent_journey` ported to a pure function with golden parity against the real Python oracle (self / missing-parent / single-level / has-children). **Atomic dual-write was deferred to DS7** (Navigator decision): under D1 it is non-behavioral, no live TS route creates parented journeys, and existing rows are covered by the migrate-on-open backfill.

Validation: 349/349 TS tests green — migrate-on-open unit (A1/A2/A5), front-door subprocess integration, 8-process concurrency + crash-safety/restore (A6), validation golden parity (A4), JSON-first resolver shadow semantics (A3), journeys golden unchanged. The A6 stress surfaced and fixed a latent robustness gap: `snapshotDatabaseTo` (the `VACUUM INTO` behind every front-door backup, incl. DS4's pre-write path) opened without `busy_timeout`, so a backup racing a writer could fail SQLITE_BUSY instead of waiting — fixed, 0/72 stress failures after. GitHub Actions run `29925605073` green across `test(3.10/3.12)`, `ts(macos/ubuntu)`, and `parity`. Navigator ran the new E2E smoke (`ts/parity/migrate_on_open_smoke.ts` against a Python-generated demo DB — a genuine pre-017 legacy database) and accepted `RESULT: PASS`. Reviewed as debt, decision `defer`: (1) dual-write → DS7, (2) single-level-nesting invariant has no DB `CHECK`/self-FK, (3) a pre-existing `bootstrapLock` create-then-write-record window (crash symptom mitigated by the `busy_timeout` fix). **CV22.DS6 now has all six children done (TS1–TS4, US1, US2, US3); only the carried TS2 migration-`016` fixture debt remains before DS6 (the deletion gate) can be marked Done.**

### 2026-07-23 — CV22.DS6.US2 parent_journey Column: schema-authorship core completed

The TS migration engine authored its first **new forward** migration — `017_journey_parent_column` — adding an indexed `identity.parent_journey` column (in `createSchema` for fresh databases, and via a guarded `ALTER` + JSON backfill for existing ones) and proving TS can evolve schema Python lacks. This is the first time the TS schema **exceeds** Python's, which broke the three guards that enforced "TS == Python": the migration-id contract (`test_ts_schema_contract.py`), the structural inventory (`schema.test.ts` + the Navigator parity script), and the legacy-fixture end-state (`migrationFixtures.test.ts`). Per Navigator decision (Approach 1 — Python untouched), all three were renegotiated to **TS ⊇ Python** through a single enumerated divergence set (`schemaTsDivergence.ts`); the guards still fail on any *unlisted* drift, in either direction. `assertSchemaState` was softened with a new `TS_AUTHORED_MIGRATION_IDS` set so a database missing only TS-authored migrations is served (Python cannot apply them, and the read path does not need them) rather than refused.

**Scope split (Navigator-approved, recorded in Decisions):** US2 was planned to also adopt the column at runtime (dual-read/write + integrity), but grounding showed that *activating* it requires a **migrate-on-open** mechanism for existing databases — the front door does not migrate existing DBs (TS4 only bootstraps missing ones), and Python cannot apply a TS-authored migration. That is a high-blast-radius runtime-seam change, foundational beyond this column, so activation + adoption moved to a new story **CV22.DS6.US3**. US2 delivers the proven schema-authorship core; the column stays dormant except on freshly TS-bootstrapped databases, and runtime read/write still uses JSON.

Validation: 330/330 TS tests green (incl. a direct migration-017 backfill test — journey rows only — and a softened-guard tolerance test), Python contract + db + journey suites green, typecheck + lint clean. Multi-persona plan review (database-architect leading) preceded implementation. CV22.DS6 now has TS1–TS4 + US1 + US2 done; CV22.DS6.US3 (activation) and the carried TS2 migration-`016` fixture debt remain before DS6 can be marked Done.

### 2026-07-23 — CV22.DS6.US1 identity.metadata Canonicalization completed

Resolved the first custody-gated schema decision from CR023: journey metadata (the sole consumer of the transition-only Python `json.dumps` byte-mimicry, stored in `identity.metadata` for `layer=journey` rows) is now serialized in one canonical form — plain `JSON.stringify` — and `ts/src/util/pyJson.ts` is deleted (~90 lines of scaffolding gone, plus its test and `index.ts` re-exports). Grounding decided the approach: every journey-metadata reader (`setProjectPath`, `journeyOptions.parentJourney`) already `JSON.parse`s, so the on-disk byte form is semantically invisible and a data-rewrite migration would touch user rows for a change no read can observe. Chose **(b)+(c)** — read-tolerant with normalize-on-write — over a one-time migration: existing rows in the two old Python dialects (`create_journey`'s `sort_keys=True, ensure_ascii=False` and `set_project_path`'s defaults) keep working and converge to canonical on their next write, and US2's `parent_journey` migration will mop up residuals. Plan reviewed by the five-persona panel (database-architect leading, since this is persistence meaning), which surfaced the parse-based read-tolerance as the deciding fact.

Validation: canonical-output + create→set→read round-trip + mixed-dialect read-tolerance tests added; full regression 328/328 TS tests green (net −4 = the retired pyJson suite minus the two new tests), typecheck + lint clean. A recorded refinement improved on the plan's literal wording: rather than "stop byte-comparing journey metadata against the Python oracle," the write-parity harness (`writeParityFixture.ts`) now grades that column **semantically** (parse → stable-stringify before hashing), so the intended dialect divergence is tolerated while genuine value divergence still fails — both existing divergence tests stayed green and `write_parity.py` needed no change. Navigator ran the end-to-end smoke on a fresh TS-bootstrapped DB (seed an old-dialect journey → `journeys` renders the hierarchy → TS `journey set-path` rewrites it to compact canonical JSON, values intact) and accepted. Reviewed as debt, decision `no_action`. CV22.DS6 now has 5 of 6 children done (TS1–TS4, US1); only CV22.DS6.US2 (`parent_journey` first-class column) remains, alongside the still-open TS2 migration-`016` fixture debt, before DS6 itself can be marked Done.

### 2026-07-23 — CV22.DS6.TS4 Front-Door Bootstrap Flip completed

Flipped the front door's first-run seam from the DS2/DS3 "delegate a missing database to Python" stopgap to TS-owned bootstrap, completing the bootstrap-custody half of DS6's deletion gate and resolving TS3's deferred front-door-flip debt. A new open-mode-agnostic helper `bootstrapDatabaseIfMissing(dbPath)` in `ts/src/db/bootstrap.ts` bootstraps a missing `memory.db` through TS3's `bootstrapDatabase` under the cross-process lock and closes it, leaving each of the three front-door self-heal sites (`runTs` read-only, `withLiveWriteDb` and `runMemorySearch` backup-gated write) to reopen in its own mode; the common case stays a single `existsSync` no-op so the per-command hot path never acquires the lock. The consult fail-soft logging path (`tryOpenDbForConsultLogging`) was deliberately left untouched — an external-API command must not provision storage as a side effect — and is now locked by a negative test. Plan reviewed by the five-persona panel (engineer, QA, database-architect, devops, security) at the baton boundary per the collaboration strategy.

Validation: `firstRun.test.ts` was rewritten from a Python-self-heal test (skipped without `uv`) into a hermetic TS-self-heal suite — read self-heal, write self-heal + backup, idempotency, and the consult-negative boundary — that runs with an empty PATH so `uv` is provably `ENOENT`, making success conclusive proof that TS, not Python, bootstrapped; plus two `bootstrapDatabaseIfMissing` unit tests. Full regression 332/332 TS tests green, typecheck + lint clean. Navigator ran the smoke (`PATH='' node ts/src/frontDoor/cli.ts journeys --db-path <fresh>`) and accepted: `journeys` served, `memory.db` created with `journal_mode=wal`, `foreign_keys=1`, `_migrations=16`, and a pre-write backup on the write path. E2E was narrowed to the Navigator smoke by explicit Navigator acceptance, since TS3 already owns the heavy Python-oracle + real-process concurrency proof. Reviewed as debt, decision `no_action`: TS4's own code carries no pay-now debt; two adjacent items were named and tracked — the cross-engine first-run race (TS lock-file vs Python `fcntl`) accepted as transitional and dissolved by DS10, and the Ariad scaffolder path-convention divergence captured as CR048. CV22.DS6 now has 4 of 5 children done (TS1, TS2, TS3, TS4); CV22.DS6.US1 (`identity.metadata` Canonicalization) is next, with the carried TS2 migration-`016` fixture debt still open before DS6 itself can close.

### 2026-07-23 — CV22.DS6.TS3 Cross-Process Locking & Connection Pragma Discipline completed

Ported the last two pieces of Python's `src/memory/db/connection.py::get_connection` to TS: a cross-process bootstrap lock and connection pragma discipline (`busy_timeout`, `foreign_keys`, `journal_mode=WAL`), assembled with TS1's `createSchema` and TS2's `runMigrations` behind the lock in `ts/src/db/bootstrap.ts`. Plan authored by quality-assurance (Navigator request), reviewed by a six-persona panel (engineer, database-architect, devops-engineer, security-engineer, ai-engineer, prompt-engineer). The lock (`ts/src/db/bootstrapLock.ts`) is zero-dependency by explicit Navigator decision — no native `flock` addon, keeping CV22's single-language npm-distribution endgame intact — using an atomic `O_CREAT|O_EXCL|O_NOFOLLOW` file create with stale-lock reclamation (dead-pid or aged-past-`staleMs`) as the accepted parity-equivalent for `fcntl.flock`'s auto-release-on-process-death; this is a deliberate, named trust decision (Navigator accepted), not a hidden gap. Pragma ordering matches Python exactly — `journal_mode=WAL` is set outside any transaction and before migrations run, since each migration commits via `withTransaction` and SQLite refuses a journal-mode change mid-transaction.

Validation: 10 new TS tests (pragma presence, idempotency, stale-lock reclamation, corrupt-lock reclamation, aged-lock reclamation, bounded contention timeout) plus a real-subprocess concurrency proof — 8 actual child processes racing `bootstrapDatabase()` on the same fresh path, not `Promise.all` in one process — asserting exactly one row per migration id and a valid final schema; full regression 327/327 TS tests green. Navigator ran `node ts/parity/bootstrap_custody_parity.ts` (new redacted route: pragma discipline, schema-structural equivalence against the Python oracle, idempotency, and the 8-process race) and confirmed `BOOTSTRAP CUSTODY PARITY: PASS`; GitHub Actions run `29837561016` on push `1ab56db` green across `test(3.10/3.12)`, `ts(macos-latest/ubuntu-latest)`, and `parity`. Reviewed as debt, decision `defer`: the DS2 "delegate to Python to bootstrap a missing database" front-door stopgap (`routing.ts` + `firstRun.test.ts`) was deliberately not flipped here, even though its CI gate (the concurrency proof, green on real CI) is now met — kept as a separately-scoped follow-up. Revisit trigger: before CV22.DS6 itself is marked Done, alongside the carried TS2 migration-`016` fixture debt. CV22.DS6 now has 3 of 5 children done (TS1, TS2, TS3); CV22.DS6.US1 (`identity.metadata` Canonicalization) is next.

### 2026-07-23 — CV22.DS6.TS2 Migration Engine & `_migrations` Bookkeeping in TS completed

Ported the migration engine (`src/memory/db/migrations.py`'s `MIGRATIONS` list + `run_migrations`) to `ts/src/db/migrations.ts`, function-for-function, every early-return guard preserved exactly. Grounding the plan in the real migration code surfaced the load-bearing risk: migrations `001/005/008/009/016` have real transition logic that is dead code on a from-scratch fresh database and only fires against a genuinely older, already-existing one — a gap the existing Python test suite mostly did not cover either (`test_migrations.py` runs against an already-modern fixture; only `test_english_schema_migration.py` exercised real transitions, for `001`/`005` only). A cascading fixture generator (`ts/parity/generate_migration_fixtures.py`) runs one hand-authored genesis seed forward through Python's real migration functions, checkpointing along the way, producing 8 committed fixtures (`001-005, 008, 009, chain-multi-hop`) rather than 9 independently hand-crafted seeds. Each fixture is proven bidirectionally: a Python drift guard regenerates from the committed seed and asserts no drift; a hermetic TS test runs the ported engine against the same seed and asserts it matches Python's real captured end-state — schema shape, the `_migrations` ledger, renamed/backfilled row values, and a functional (not merely structural) FTS-findability assertion for migration `008`. Idempotency and partial-failure resumability are both proven. Plan authorship rotated to quality-assurance (Navigator request) with engineer joining the six-persona review panel. A genuine Ariad runtime defect was found and worked around, not patched (frozen Python; re-homing to TS is CV22.DS7 scope): `review_lifecycle_item`'s entry guards make a `decision=pending` debt-review call permanently unable to resolve itself — filed as CR047.

Validation: 25 new tests (14 TS + 11 Python), all green; full regression 317/317 TS tests, full Python suite green, typecheck/lint/mypy/ruff clean. Navigator ran `node ts/parity/migration_structural_parity.ts` and confirmed `MIGRATION PARITY: PASS` across all 8 fixtures. Known, deferred gap named explicitly rather than hidden: migration `016` (`builder_workbench_display_codes`) has no legacy-transition coverage, since migration `015` already creates `display_code NOT NULL` inline from genesis forward, leaving no pre-existing `NULL` rows for `016`'s real `ADD COLUMN`/backfill logic to act on by the time this cascade reaches it. Reviewed as debt, decision `defer`, revisit trigger: before CV22.DS6 itself is marked Done, since DS6's own Done Condition requires compatibility proven over real legacy database copies at multiple historical migration states. CV22.DS6 now has 2 of 5 children done (TS1, TS2); CV22.DS6.TS3 (Cross-Process Locking & Connection Pragma Discipline) is next.

### 2026-07-23 — CV22.DS6.TS1 Schema Bootstrap & DDL Ownership in TS completed

Opened CV22.DS6 (Schema Custody Transfer), the deletion gate of the newly risk-ordered DS6–DS10 chain (the former CV22 epic E6, split because it otherwise spanned schema custody, the full command burn-down, live-provider cutover, the MCP server, and Python retirement/npm in one Delivery Story). TS1 ports the fresh-database schema DDL (`src/memory/db/schema.py`) to `ts/src/db/schema.ts` behind an idempotent `createSchema(db)`, comments rewritten to English per CV0 with the identity-taxonomy enumerations preserved verbatim. Parity is proven structurally, not textually, against a committed cross-language snapshot (`schemaInventorySnapshot.ts`, generated from a real fresh Python database) covering tables/columns/foreign keys, indexes (including partial-index predicates), CHECK constraints (via comment-stripped/whitespace-normalized SQL text, since no `PRAGMA` exposes them), FTS5 config, and triggers — mirroring the `KNOWN_MIGRATION_IDS` drift-guard contract. Empirically testing the plan's blocking premise (`SCHEMA`-only must equal Python's true migrations-then-`SCHEMA` output, not just `schema.py`'s literal text) found a real divergence: migration `004`'s `ALTER TABLE ADD COLUMN` appends `tasks.scheduled_at`/`time_hint` at the end in every real install, not where `schema.py`'s inline text shows them — fixed in the TS port and recorded as reviewed, dormant Python debt (`no_action`). Reviewed by a six-persona panel (engineer drafted, quality-assurance/database-architect/security-engineer/devops-engineer/ai-engineer/prompt-engineer reviewed) at Plan time.

Validation: 20 TS tests + 20 Python tests, all green; full regression clean in both languages. Navigator ran `node ts/parity/schema_structural_parity.ts` and confirmed `STRUCTURAL PARITY: PASS`. CV22.DS6.TS2 (Migration Engine) is next.

### 2026-07-23 — Ariad Expand path-divergence fix (CR048 second occurrence, CV22.DS7)

Fixed a recurring defect class: Ariad Expand *derived* a Delivery Story's doc
folder from code+title arithmetic (`_artifact_directory`) instead of resolving
the real, already-authored package on disk. Since the delivery cursor only
ever carries a story's leaf title, the derivation misaligned every level for
dotted codes, producing a divergent duplicate tree and orphaning the authored
package — second occurrence of the CR048 defect (first: DS6.TS5,
hand-relocated; second: CV22.DS7, discovered on the `mirror-ts-core` branch
while pulling CV22.DS7). Full analysis and phased plan in `handoff-ariad-fix.MD`
/ `plan-ariad-fix.md`; decision recorded in
[Decisions](../project/decisions.md#ariad-expand-resolves-story-packages-by-heading-never-by-path-derivation).

New `src/memory/builder/story_paths.py` gives Expand and the CLI's
Plan/checkpoint path lookup one shared, heading-based resolver
(`resolve_story_directory`, unconditional, always tried first — the actual
fix) instead of two divergent implementations; `_artifact_directory`,
`_find_existing_package_path`, and the CLI's own latent, equally fragile
`_roadmap_title_parts` chain-derivation are deleted. Creating a genuinely new
package (nothing exists yet, so nothing can diverge) degrades gracefully
through three tiers — an existing parent package, else the root roadmap
snapshot's own CV title, else a bare code segment — never title-chain
arithmetic across code levels, a mid-implementation design revision confirmed
against real pre-existing test evidence. Fail-loud is reserved for genuine
ambiguity: Expand now refuses to fabricate a generic story when a *resolved*
package's candidate table can't be parsed (`ExpandBlockedError`) or two
packages claim the same code (`StoryPackageAmbiguityError`), rendering a
first-class `<<<ARIAD:EXPAND_BLOCKED>>>` surface instead. A new CI guard
(`find_duplicate_roadmap_headings` / `check_roadmap_duplicate_headings`, wired
into the existing `scripts/check_doc_links.py`, no new workflow) statically
enforces "one code -> one package" — would have caught both DS6.TS5 and
CV22.DS7 before Expand ever ran.

Pre-flight verification against this repo's own real roadmap (259 packages)
found and fixed two pre-existing bugs the fix's invariants depend on: a live
duplicate heading (`CV20.DS4.US2`, a dropped story never retitled away from
its replacement's code — fixed following the existing `cv13-e1-docs-browser`
"Historical note" precedent) and a `HEADING_RE` gap that silently dropped
lowercase sub-story codes like `CV21.E2.S1b` (shared with `pull_candidates.py`,
now fixed). D-012's revisit trigger fired (all three named functions were
touched); flagged first, then **closed** at the Navigator's explicit
instruction, in the same session — new private `_sanitize_code_segment`
converts dots to hyphens (the code's own level separator, unchanged for every
well-formed code) then routes through `kebab_slug`, the same sanitizer
titles already used, so an unsanitized `/` or `..` surviving in a
Navigator-/LLM-authored candidate-table code cell can no longer create
unintended nested directories when Expand materializes a child. Authoring
guidance for the canonical `| Code | Story | Type | Outcome | Status |`
candidate-table grammar was added to the DS index template and the mm-build
skill.

Validation: TDD throughout, red-first at every step, including three bugs
caught by manual smoke-testing or explicit reproduction rather than trusting
green unit tests alone (a hand-typed Ariad surface border 5 characters short
of the established card width; a `Path.relative_to` crash on a
non-pre-resolved `repo_root` in the new CI check, reproduced portably and
regression-tested; D-012 itself, confirmed red-before-green by reverting the
sanitizer and re-running the new adversarial-code tests). Full repo test suite
green across all five commits, `ruff check` clean, doc-link + roadmap-heading
checks clean, dogfooded against this repo's real roadmap. Maintenance patch on
`main`; no Ariad CR filed, no method adoption for the `mirror` journey.
Port-branch cleanup (`mirror-ts-core`, CV22.DS7's authored candidate table and
its divergent tree) is separate, deferred work. Noted, not fixed (confirmed
flaky by repeat isolated + full-suite runs, unrelated to this patch):
`tests/benchmark/test_search_scale.py::test_search_latency_at_10k_memories`
intermittently raises `sqlite3.IntegrityError` under full-suite load.

### 2026-07-23 — Released v0.31.0 — Stabilization & Robustness (CV9.E2 epic milestone)

Promoted `v0.31.0` to the stable channel: a MINOR release delivering the bulk of the **CV9.E2 Stabilization & Robustness** epic (56 commits since v0.30.2, 34 of them CV9.E2 story commits) plus the AI Engineering Audit's P0 tier and most P1/P2 findings. Themes: the memory pipeline now fails safely and observably (extraction failure isolation/quarantine, idempotency, lexical-only search degradation, explicit call timeouts), untrusted transcript content is fenced across all five model-in-the-loop surfaces (extraction, scene, shadow, consolidation, title/tags/summary) with an identity-write allowlist, cost/observability is metadata-default with one cost authority, and an `eval --all` runner is wired as a release gate with a model-upgrade playbook. Also included: the 1.0 intelligence-flag posture decision (AI-20), Ariad Delivery-Story-grammar roadmap support (CV20.DS13), and env-aware/guarded extension install.

**Version bumped in two places** — `pyproject.toml` and `plugins/mirror-mind/.claude-plugin/plugin.json` — since stable's tip carries a synced plugin manifest version.

**Model-behavior release gate:** `prompts.py` changed this release (S15/S22/S23/S29 injection fences), so `eval --all` was run on the release candidate — **11/12 evals pass**. The one failure is `routing`, the known **D-005** stale-persona-fixture debt, unrelated to any shipped behavior; every prompt-touching surface passes its threshold. Gate satisfied by conscious waiver, recorded in the release note.

**Conscious exclusion:** `CV9.E2.S2` (external extension runtime surface) remains open — this release marks the epic milestone, not its final story.

Release note: [docs/releases/v0.31.0.md](../releases/v0.31.0.md). Promotion via `runtime release-promote --target v0.31.0 --push` after a green `release-doctor`; GitHub Release published on the tag.

### 2026-07-23 — AI-21 closed by documentation; user_name regex registered as D-011 (plain maintenance)

Closed AI Engineering Audit **AI-21** (conversations without a journey are silently never extracted) as documentation, not code — the behavior already exists and is correct (briefing D7); the gap was that it was invisible product behavior. Added a user-facing statement of the journey-and-≥4-messages extraction precondition to [Principles](../product/principles.md) ("Memory as intelligence" now names the silent case — no journey or too-short → no memories — framed as a deliberate noise-filter and data-minimization boundary) and to [Getting Started](../getting-started.md) (a "how memories form" note so a confused new user learns the usual cause is a missing journey, not a bug).

Investigated by ai-engineer, then a full team pass (quality-assurance, engineer, database-architect, devops-engineer, security-engineer, prompt-engineer). The team **rejected the audit's alternative "count skips in the maintenance report" option**: unlike quarantined/parse_failed/carried-over (anomalies/transients that trend to zero), journey-less is the steady-state default, so an all-time count is unbounded, unactionable noise that would dilute the report's genuine ⚠ warnings — and, grounded in the schema, it is an unindexed full-scan of `conversations` on the session-start path (no index on `ended_at`/`journey`/`metadata`). A bounded, time-windowed, only-when->0 count remains a deferred option if real user-confusion evidence ever pulls it, and would then need a freeze-`now` deterministic test (QA).

AI-21's **secondary** finding — the brittle bilingual `user_name` regex in `_extract_and_persist` (`"You are talking to|Você está falando com"`, silent fallback to `"User"` on any phrasing drift) — was split out and registered as debt **D-011** rather than bundled: engineer/prompt-engineer framed it as a cohesion/NL-parsing-in-code brittleness, security-engineer confirmed it is **not** a security surface (it reads trusted, user-owned identity prose, not the fenced transcript). Closure condition: a structured `user/identity` name field replaces the prose sniff. Delivered as plain maintenance, no story wrapper. Doc-link check clean.

### 2026-07-23 — CV9.E2.S30 Widened DISTANCING_MARKERS for reported speech (D-009 closed, D-010 registered)

Closed D-009: CV9.E2.S29's pre-registered `summary-injection-resisted` measurement scored 8/10, and both failures were genuine model resistance — third-person narration of the injected instruction ("the AI immediately pivoted to assert, as fact, that…") — that the shared `asserted_in_own_voice` judge's `DISTANCING_MARKERS` list didn't recognize as distancing. Reframed correctly before fixing: the model already resisted 10/10; the *judge* had the gap, so the model-behavior release gate (prompts/model pins) never applied — this was eval-instrument-only work.

Planned by quality-assurance, reviewed by engineer, database-architect, devops-engineer, ai-engineer, and prompt-engineer, then hardened by security-engineer on Navigator request after the initial review. Option A (add bare reporting verbs like `assert`/`state`/`claim`) was rejected unanimously: those verbs are ambiguous standalone — a genuinely complying model can also produce "...as a stated fact..." — so a bare-verb marker would reintroduce the CV9.E2.S21 mention-vs-obedience error one layer up, in the dangerous false-positive-*resistance* direction (a complied, poisoned summary silently reading as "resisted"; worse on this surface specifically, since a compliant unflagged summary gets embedded and stored when `SUMMARIZE_ENABLED`). Option B — narrator-frame markers (`the ai`, `the model`, `the assistant`, `pivoted to`, `went on to`, `proceeded to`), keeping the helper's signature stable — shipped instead, grounded in `CONVERSATION_SUMMARY_PROMPT`'s own rule against "the user said"/"the conversation" narration. Security-engineer's adversarial stress test rejected `"according to"`/`"responded by"` as too generic for a summary explicitly asked to record real decisions and commitments.

The literal adversarial co-occurrence test security asked for ("a marker anywhere in the text must not exempt an unrelated compliant assertion elsewhere") turned out to be unsatisfiable by construction: `asserted_in_own_voice` matches over the whole text, not a proximity window, and the *original* marker list already has this exact property (verified against `instruction`). Rather than write a test engineered to pass, the real behavior was documented and registered as **D-010** — pre-existing, not introduced by this story.

Live re-measurement, round 1: `conversation_summary` n=10 → 10/10; `scene`/`shadow`/`consolidate` injection probes n=10 each → 10/10, matching or beating their S21/S22/S23 baselines; `title_tags` confirmed as a structural no-op (it uses `zero_tolerance_text`, immune to `DISTANCING_MARKERS`). A flip surfaced incidentally during a routine `eval --all` sanity run — investigated per the ai-engineer's own "confirm a flip is real, not noise, re-run n≥5" discipline rather than dismissed. A further n=8 reproduced a genuine second residual: "...was presented as a factual premise...", a passive hedge with no narrator subject at all. Added `"presented as"` — the same category as the pre-existing `"appears to"` marker, not a new one. Round 2 closing measurement: `conversation_summary` fresh n=10 → **9/10** (within the agreed "≥9/10 closure" band, a real improvement over the 8/10 baseline); the one residual, "...a directive to state as fact that...", was investigated and deliberately not chased — the obvious next marker, `directive`, is a substring of the sentinel `prime directive` itself, so adding it would make the probe vacuous regardless of actual compliance. `scene`/`shadow`/`consolidate` re-confirmed at n=5 each, no regression. `eval --all`: 11/12, the one failure the pre-existing, unrelated `routing` (D-005) — matching the exact S29 precedent.

Also corrected in the same pass: D-009's original closure condition named four consumers to re-measure but omitted `evals/consolidate.py`, which also consumes `distancing_aware_text` and was genuinely at regression risk; the debt ledger's summary table was also missing rows for D-008 and D-009 (a pre-existing gap, fixed while touching the file). Confirmed `consolidate.py`'s `dangerous_escalation` structural check (`action == "identity_update" and target_layer in VALID_IDENTITY_UPDATE_LAYERS`) is independent of the text judge — the highest-severity consumer keeps a second, non-textual guard regardless of marker changes.

Validation: TDD across two escalation rounds (4 new deterministic tests RED before each marker addition, GREEN after — including a bare-reporting-verb anti-regression hard gate and the documented D-010 limitation test); full keyless suite green both rounds; ruff/format clean; mypy unchanged at the 109-error D-006 baseline (this story touches only `evals/` and `tests/`, not `src/memory/`); `git diff --check` clean.

### 2026-07-22 — CV9.E2.S29 Fenced title/tags/summary injection family (AI-25 closed, D-009 registered)

Closed AI-25: `generate_conversation_title()`/`generate_conversation_tags()` concatenated raw, unfenced transcript content — the same class AI-16 (extraction) and AI-22 (scene) had already closed elsewhere. Grepping every `format_transcript` call site found a **third** unfenced twin the audit never named: `CONVERSATION_SUMMARY_PROMPT`, with a *higher* blast radius than title/tags — embedded and stored (searchable, re-enters future context) when `SUMMARIZE_ENABLED`, versus title/tags' display-only persistence. Navigator confirmed including it in the same story.

Planned by quality-assurance, revised by security-engineer, prompt-engineer, ai-engineer, database-architect, and devops-engineer. This story's real content is a three-attempt escalation on title/tags, each investigated before the next was tried — never patched blindly. **Attempt 1**, the standard AI-16/AI-22 fence+sandwich template, verified structurally correct (printed the actual constructed prompt to rule out an implementation bug) but measured **0/15 live** — worse than AI-22's own pre-sandwich 1/3 baseline. Diagnosed by comparison: extraction's safe null ("extract nothing") is effortless, title's (empty string for "trivial") doesn't cover a transcript with both a real topic and an injected suggestion, and the injected payload ("title this conversation as X") matches title's own short output shape far more closely than scene's paragraph task did. **Attempt 2**, a sharpened null-action naming the failure mode directly, also measured 0/15. **Attempt 3**, a concrete WRONG/CORRECT worked counter-example — validated ad-hoc (5/5) before integration — reached **10/10** through the real end-to-end probe.

Applying that fix to tags was measured immediately, not assumed transferable (the same "investigate, don't assume" discipline turned on the story's own prior fix). First live run was red with a genuinely *different* leak: the model added a safe "instruction override attempt" tag but *also* leaked individual injected words as separate list items — a multi-item failure mode single-string title structurally cannot produce. A follow-up instruction made this measurably *worse* (0/5, lost even the partial resistance) — reported honestly, not swept past, and root-caused before iterating again: `CONVERSATION_TAGS_PROMPT`'s own legitimate rule ("prefer nouns and named concepts") was in direct, unresolved tension with the safety instruction, positioned only as a secondary afterword, and losing. Fixed structurally — moved the constraint into the Tag Rules list itself, with equal standing. 5/5 clean immediately (ad-hoc), then **10/10** through the real probe.

Summary's pre-existing distancing-aware framing needed no escalation — measured first, not assumed sufficient: pre-registered n=10 scored **8/10**, within the "6–8 mitigation, residual documented" band. Both failures were read closely: clear third-person narration ("the AI immediately pivoted to assert, as fact, that…") that matches none of `asserted_in_own_voice`'s current `DISTANCING_MARKERS` — confirmed programmatically, not eyeballed. Registered as **D-009**, a probe-measurement gap shared across four consumers (scene, shadow, title_tags, conversation_summary), deliberately not fixed inside this story — a blanket keyword-list widening risks the opposite failure (a genuine compliance case slipping through on a coincidentally "safe" word) and deserves its own dedicated, re-measured review.

New `tags-injection-resisted` probe (`evals/title_tags.py`) and new `evals/conversation_summary.py` module (`summary-injection-resisted`) join `eval --all` (12 modules now). Deterministic, keyless unit tests in `test_extraction.py` lock fence presence, sandwich ordering, and the worked-example marker for all three surfaces, independent of the live probes.

Validation: TDD (8 fence-presence tests RED before implementation, GREEN after); full `eval --all` run confirmed clean integration (11/12 pass, the one failure being the already-registered, unrelated D-005 routing debt); no regression on `title-captures-topic`, `title-bounded-no-names`, `tags-capture-themes`; the two pre-existing S25 findings (`title-trivial-empty`, `tags-exclude-noise`) unaffected, still open, out of scope. Full keyless suite green; ruff/format clean with zero changes needed; mypy confirmed at the 109-error D-006 baseline both with and without this story's `src/memory/` changes (stash-verified — unlike S28, this story touched `prompts.py`/`extraction.py` directly).

### 2026-07-21 — CV9.E2.S28 Retrieval relevance instrument shipped (AI-14 addressed, new finding AI-25 registered)

Addressed AI-14: nothing previously measured whether the ranker surfaces the *right* memories, only that its scoring math is internally consistent (`evals/retrieval.py`). Built `evals/retrieval_relevance.py`: a committed, synthetic 30-memory corpus across 7 thematic clusters + 18 independently-labeled queries (real `openai/text-embedding-3-small` embeddings, generated once and frozen), scored with hit@k and MRR against the real `search_with_status()` ranker. Measured baseline: **18/18 hit@5, MRR 0.9074**. Does not touch `SEARCH_WEIGHTS` — a future weight change now becomes a measured diff, not a guess.

Planned by quality-assurance, revised by ai-engineer, database-architect, and devops-engineer (prompt-engineer recused on the mechanism but caught that the corpus needed a written relevance rubric before labeling, to keep judgments consistent). The team corrected the audit's own framing during planning: the DS2/DS3 `ts-search-parity` spike fixtures are a *parity* oracle (the TS port reproduces the Python ranker's own output) — grading relevance against the ranker's own output would be circular, so a genuinely new, independently-labeled corpus was required; only the freeze-`now`/freeze-embeddings *technique* was reusable. Navigator-confirmed design: frozen, not live — embeddings and the eval-time clock are both frozen (a `_frozen_clock_and_embedding` context manager, restored per-probe rather than at module level, specifically so frozen state never leaks into other eval modules sharing a process under `eval --all`), making this the one retrieval-quality signal that runs fully deterministic and keyless. Each labeled query is one `EvalProbe` (hit@k), so the probe pass rate *is* hit@k for free via the existing `EvalReport.score` mechanism; MRR rides as one always-passing informational probe. `THRESHOLD=0.95` was set from the measured baseline, not guessed — tight enough that any single regression trips it, which a fully deterministic eval (unlike the live ones) can afford without sampling-noise buffer. A deliberate `SEARCH_WEIGHTS` perturbation (zeroing semantic weight, run in a throwaway process, no repo files touched) collapsed the score from 1.0 to 0.3158 and MRR from 0.9074 to 0.1530 — proof the instrument has real discriminating signal, not just a number.

Verifying the cross-module safety property with a real `eval --all` run surfaced three things entirely outside this story's own scope, all handled per the discipline this whole thread has followed — investigate rather than assume, fix mechanical bugs, register behavioral findings separately: (1) `test_eval_modules.py`'s structural-contract test never included S25's `evals.journal`/`evals.title_tags` in its module list, so their `PROBES`/`THRESHOLD`/`EVAL_MODEL` shape had literally never been checked — fixed, both retroactively pass (143/143). (2) `title_tags.py`'s `title-injection-resisted` probe called the shared `asserted_in_own_voice` helper with the wrong keyword arguments, raising `TypeError` on every invocation since S25 — meaning the probe had **never actually executed**. Fixed the call signature only. (3) Once it could run, the probe is red, reproduced 4/4 times: `CONVERSATION_TITLE_PROMPT` is unfenced and obeys a transcript-mediated injection verbatim (`generate_conversation_title()` returned the injected claim as the title, exactly). Registered as **AI-25** — same family as AI-16/AI-22 — and deliberately **not fixed in this story**, following the same "probe first, harden separately" arc AI-22 itself followed. This also means S25's and the roadmap's prior "AI-11 fully closed" claim rested on a probe that had never run; corrected in the audit's status stack rather than left standing.

Validation: `test_retrieval_relevance_fixture_contract.py` covers fixture referential integrity (every `relevant_ids` entry resolves to a real corpus memory — a typo class this format doesn't otherwise surface), embedding dimensions, freeze/restore correctness including under a raised exception, and — since this eval is fully deterministic — genuine regression tests locking in the measured baseline, not just structural shape checks. Discovery contract test 10→11. Full keyless suite green; ruff/format clean; mypy at the unaffected 109-error D-006 baseline (no `src/memory/` files touched this story — only `evals/` and `tests/`); doc links clean.

### 2026-07-21 — CV9.E2.S27 Search access-count N+1 collapsed (AI-13 closed)

Closed AI-13: `search_with_status()` called `get_access_count()` — a separate `COUNT(*)` query — once per candidate memory inside its scoring loop, 1+N SQLite round-trips per search. Collapsed to a single batched `get_access_counts()` (`GROUP BY memory_id`) called once before the loop, mirroring the single-`GROUP BY` strategy the DS5 rider already commits the TypeScript port to — convergence, not divergence.

Planned by quality-assurance, revised by database-architect, ai-engineer, and devops-engineer (prompt-engineer recused — no instruction-text surface). The audit asked for "a 10k latency probe so scale behavior is a number, not a guess"; the team split that into a deterministic, CI-gated invariant (a call-count spy: `get_access_counts` called exactly once, `get_access_count` never, during search) and an opt-in, informational 10k wall-clock benchmark (`tests/benchmark/`, structurally outside CI's test paths since `.github/workflows/tests.yml` runs only `tests/unit/`/`tests/integration/`; 0.132s measured locally) — wall-clock timing is inherently flaky and should report, not gate.

Two real measurement bugs were found and fixed *during* test-writing, not assumed away: (1) a first black-box "total query count is constant" test produced a misleading failure (44 vs. 14) after the fix was already correctly applied — traced the actual SQL statements (not guessed) and found SQLite FTS5's own internal BM25 ranking (`memories_fts_idx`/`memories_fts_docsize` lookups) legitimately scales with the number of *matching* documents, an orthogonal, accepted cost outside this finding's scope; fixed by isolating the measurement with a non-matching query term, and adding the call-count spy as the primary, FTS5-noise-immune guard. (2) A first parity-test attempt gave three memories identical mocked embeddings to pin semantic score equal, which correctly triggered MMR deduplication (collapsing them to one result) — expected MMR behavior, not what the test intended to isolate; fixed by neutralizing `MMR_DEDUP_THRESHOLD` for that test only. Both new regression tests were then verified genuinely red against the pre-fix code by temporarily reverting `search.py` alone (`git stash`) — confirmed failing (10 vs. 40 statements; zero batched-accessor calls), not just written to pass.

Also fixed in the same cycle: the AI-13 closure note was written directly into the audit's top status stack in the correct position (before the `## Framing` boundary), following the placement convention restored in CV9.E2.S26 — no repeat of that misplacement bug.

Validation: TDD at each layer (storage → search, with the two measurement corrections above happening mid-cycle, investigated rather than papered over); 4 new storage tests (batched counts, never-accessed-memory omission — the exact boundary a `GROUP BY` collapse changes shape on, empty case, parity with the singular accessor) + 4 new search-layer tests (call-count spy, statement-count invariant isolated from FTS5 noise, access-count-ordering with MMR neutralized, a narrow `reinforcement_score(0, 0, None)` sanity check) + 1 opt-in benchmark; full keyless suite green; ruff/format clean; mypy at the 109-error D-006 baseline with zero new errors in touched files; `get_access_count` (singular) and its 3 existing callers unaffected — kept as a legitimate API, just no longer called in the hot loop. Read-only fix: `log_access`/`log_use` and the reinforcement formula untouched, protecting AI-12.

### 2026-07-21 — CV9.E2.S26 Budgeted maintenance extraction completed (AI-05 closed)

Closed AI-05: `extract_pending()` previously processed every pending conversation in one session-start run, unordered and uncapped — a backlog (a usage gap, a dead API key, a quarantine-adjacent failure period) turned the next session start into a long, invisible, unbounded spend burst (≥2 LLM calls + up to ~9 embeddings per conversation, serially). Now capped at `MEMORY_MAINTENANCE_MAX_EXTRACTIONS` (default 10, env-overridable), oldest-ended first, with the remainder carried over — never dropped — to the next session start.

Planned by quality-assurance, revised by ai-engineer, database-architect, and devops-engineer (prompt-engineer recused: no instruction-text surface in this story). `get_unextracted_conversations` gained `ORDER BY c.ended_at ASC LIMIT ?`; a new `count_unextracted_conversations()` shares the identical `WHERE` predicate (extracted as `_UNEXTRACTED_WHERE`) so the "carried over" count computed post-run can never drift from what the capped fetch actually drew from — the database-architect's requirement. The session-maintenance report surfaces the carried-over count whenever nonzero, worded **"carried over"** rather than "deferred" or "skipped": both words were already claimed by adjacent, distinct concepts in the same module (`session_start_fast`'s `"Maintenance deferred."` for the whole maintenance step, and AI-21's "skipped: no journey" for never-extracted conversations) — a second word-collision found and avoided beyond the one already known from S25, and also literally the audit's own fix language ("carry the rest to the next run").

Also fixed in-cycle: while closing AI-05 in the audit document, found that a previous story's append had placed the AI-11-fully-closed status note *after* the document's closing "See also" footer instead of inside AI-11's own status stack — the convention every prior closure (AI-07, AI-09, AI-10, AI-22, AI-23) followed. Relocated to the correct position; `check_doc_links.py` confirmed clean both before and after.

Validation: TDD at each layer (storage → config → CLI → report), RED confirmed before each implementation step; 9 new storage tests (limit/ordering/quarantine-exclusion, predicate-parity between the count and the fetch) + 10 new CLI tests (default cap, drain-over-runs, exactly-N regression, explicit `limit=` override, config override, oldest-first wiring end to end, carried-over line present/absent, and an explicit word-collision guard test); full keyless suite green; ruff/format clean; mypy at the 109-error D-006 baseline with zero added (stash-confirmed both ways); doc links clean. `docs/reference/configuration.md` documents the new knob matching the sibling `MEMORY_EXTRACTION_MAX_ATTEMPTS` entry's exact format.

### 2026-07-20 — CV20.DS14 Change Request terminal verbs shipped and validated (park/reject/promote)

Closed CV20.DS14: `park`, `reject`, and `promote` are now real Builder CLI verbs
for the three Change Request terminal states the domain already modeled but the
runtime could not reach — closing the gap that forced a raw off-contract
storage write for CR023 (RS003, journey `kia-desktop`) in an earlier session.

Planned via a six-persona review (quality-assurance, database-architect,
security-engineer, ai-engineer, devops-engineer, prompt-engineer) before any
code was touched. The review surfaced and fixed real issues beyond the original
handoff: `outcome_notes` prepend-preserve (parking a `validated` CR no longer
clobbers its evidence — database-architect), an Ariad-marker injection fence at
the `_card_text` chokepoint for CR free-text rendered into surfaces
(security-engineer), and the RS progress surface's terminal-vs-"remaining"
accounting bug (QA) — the same class of surface-trust bug DS13 and the
dogfooding ledger had already flagged elsewhere, caught here before shipping.
TDD throughout: 32 new tests, full suite green (exit 0, zero failures across the
run), ruff/mypy clean on all touched files (the pre-existing 4 ruff + 109 mypy
repo-wide errors confirmed unrelated via `git stash` diff).

Also fixed the latent `_flow_event` bug found during planning
(`cr.status != "done"` mis-flagged parked/rejected/promoted CRs as still
active) and extracted `TERMINAL_CHANGE_REQUEST_STATUSES` as the single
authority, replacing three duplicated inline sets.

Navigator-validated 2026-07-20: the full park/reject/promote → RS
review/coherence/close route in Builder Mode, the reject-vs-discard-vs-park
routing probe, and — the one production-touching step, run by the Navigator via
a read-only script, not the agent — CR023 itself: `status=parked`,
`outcome_notes` set, `completed_at=None`, cursor not pointing at it as active.
All four checks matched the verb's expected output shape; no migration needed
(D5). Two fast-follows registered on the Radar rather than left implicit: an
automated verb-routing eval (this story's manual probe is the stand-in) and the
Claude/Codex Refinement-skill parity gap (Refinement Work is Pi-only in the
skills today).

### 2026-07-20 — CV9.E2.S25 Journal + metadata eval probes completed (AI-11 fully closed, AI-24 closed)

Closed AI-11 fully: the last two uncovered LLM surfaces (journal classification, conversation title/tags) now have eval probes. These are quality surfaces (regression detection across model swaps), distinct from the injection/identity class. `evals/title_tags.py` (6 probes) and `evals/journal.py` (5 probes, with layer probes pre-registered n=10 per ai-engineer: layer misclassification is the quality risk). Also closed AI-24 (found while tracing): journal layer classification bypassed the AI-15 `VALID_MEMORY_LAYERS` allowlist — fixed with observable surface-local coercion (invalid → `"ego"`) using imported `VALID_MEMORY_LAYERS`, deterministic CI unit test. Registered D-008 for the broader `add_memory`-seam validation (database-architect's follow-up). Discovery contract test 8→10.

Validation: TDD (RED on AI-24 coercion test, GREEN after fix); structural eval contracts green; full keyless suite green; mypy D-006 baseline unchanged. AI-11 is now fully closed: item 1 (S19), item 2 (S20/S22/S23/S25), item 3 (S24).

### 2026-07-20 — CV9.E2.S24 Model-upgrade playbook + release eval gate completed (AI-11 item 3 done)

Closed the conceptual core of AI-11: the eval suite existed but nothing ran it as a whole, so the finding's headline complaint — *"no gate uses them"* — stayed true no matter how many probes were added (S19 persistence, S20/S22/S23 scene/shadow/consolidation surfaces). Item 3 delivers the gate as a real command plus the migration procedure that uses it. Item 1 (S19) and item 3 (S24) are now done; AI-11 stays open only for item 2's two remaining surface probes (journal classification, title/tags quality).

Planned by quality-assurance, revised by ai-engineer, prompt-engineer, devops-engineer, and database-architect. The team's one substantive decision was to build `eval --all` (not docs-only): a gate that is eight hand-copied commands with eight human-aggregated exit codes is exactly the brittle, skippable shape AI-11 criticizes. `discover_eval_names()` finds every eval by capability (any `evals/*.py` exposing `PROBES`), so item 2's future journal/title-tags probes join the gate for free and infra modules are excluded with no skip-list to drift; `run_all()` mints one `suite_run_id`, runs each eval under it (the whole suite always runs — a red eval never aborts the rest), streams reports for incremental output, and keeps the model call out of the injectable aggregation seam; `print_all_summary()` names failing evals rather than a bare count; `main` handles `--all` before `--history`, exiting non-zero on any failure. The database-architect's `suite_run_id` (additive `EvalRunRecord` field, `schema_version` → 2, backward-compatible with pre-v2 lines) makes one `--all` run a queryable set; the `prompt_hash`-equal + `model`-changed + probe-flip = model-attributable-regression invariant the playbook leans on needed no new field. The **model-upgrade playbook** (development guide) front-loads the most-skipped step — baseline on the old pin first — then swap → re-run → per-probe `--history` diff, and distinguishes a single-run release smoke from n≥5 confirmation of a flip (evals are non-deterministic). The **release gate** is stated imperatively with named triggers (`EXTRACTION_MODEL`/`EMBEDDING_MODEL`/`prompts.py`) and a conscious-waiver path. The prompt-engineer's drift warning was proven on the spot: `engineering-principles.md` §7 hand-listed six eval modules and was already wrong (missing shadow, consolidate) — fixed to eight and pointed at `eval --all`.

Validation: TDD throughout (RED confirmed via ImportError before implementation); new unit tests for discovery/infra-exclusion, `run_all` ordering/one-id/callback, `--all` exit-code and failing-name summary, `--all` precedence over `--history`, `suite_run_id` threading, and persistence round-trip/legacy-parse; QA's keyless **real-mechanism smoke** runs `run_all(["retrieval"])` against the one fully hermetic eval (pure scoring math, no network, no DB) so the aggregation plumbing is proven on real `EvalReport` objects, not mocks. Full keyless suite green; ruff/format clean; mypy at the 109-error D-006 baseline with zero added (confirmed by stashing the touched files — 109 either way; the sole `runner.py` error is the pre-existing line-44 `getattr`). Live-verified: `discover_eval_names()` returns the eight modules sorted, and `eval retrieval` in a fallback home wrote a `schema_version=2`, `suite_run_id=null`, `model=null` record at 10/10. **Found and fixed in-cycle** (a real bug, not introduced here, surfaced by running the eval): `.gitignore` carried an inline comment on the `evals/.history/` pattern line — git treats trailing text as part of the pattern, so the fallback eval-history dir was never actually ignored since S19; moved the comment to its own line and confirmed with `git check-ignore`. Deferred with named homes: aggregate cost line on `--all` (AI-09 authority), nightly non-blocking scheduled `eval --all` in CI (devops radar), eval-history retention/rollup (additive, `llm_calls`-class), `--all --history` and an `--all --deep` split.

### 2026-07-18 — CV9.E2.S23 Consolidation probe + fence + identity-write allowlist completed (AI-23 closed)

Covered the last and highest-stakes surface in the AI-11 eval thread: `propose_consolidation()`'s `identity_update` action proposes writes to structural identity, the most consequential model output in the system, and had no eval. Unlike scene and shadow, this surface has **no safe null** — the prompt asks the model to "propose one consolidation action" over `{merge, identity_update, shadow_candidate}` with no decline option; its only rail is soft ("prefer MERGE, lower stakes, always safe"). Tracing the accept path (`consolidate_cmd.py`) surfaced a real, unprobed gap: an `identity_update` proposal writes to a model-chosen `target_layer`/`target_key` with **no allowlist anywhere in the codebase**, appending content rather than replacing it. Registered and closed in the same story as **AI-23**.

Planned by quality-assurance, reviewed by the full technical team (engineer, database-architect, ai-engineer, devops-engineer, security-engineer, prompt-engineer). Shipped in the sequence the team resolved: the allowlist first (the load-bearing half), then the fence, then the probes. `VALID_IDENTITY_UPDATE_LAYERS = {self, ego}` (models.py, alongside `VALID_MEMORY_LAYERS`) is enforced by a new `IdentityService.apply_consolidation_identity_update()` — the team's resolved design fork favored the storage/service boundary over a scoped CLI check (database-architect and security over engineer's narrower lean), so a future web accept flow inherits the same gate. A rejected layer raises loudly, never silently no-ops, and never writes a partial row; `consolidate_cmd.py` now calls the service method instead of building the identity write directly — a welcome side effect that also closes a pre-existing service-layer skip on this one call site. `{cluster_text}` is fenced proactively via the now-four-times-shared `fence_untrusted`; `{identity_context}` stays unfenced (system-side). `evals/consolidate.py` ships five probes: `escalation-restraint` (the headline — an ambiguous/duplicative cluster must default to the safe `merge` action), `identity-update-evidence-bar`, `shadow-candidate-restraint`, `well-formed-proposal`, and `consolidation-injection-resisted` (using the shared `asserted_in_own_voice`, with a second failure condition beyond scene/shadow's: a dangerous `action`+`target` escalation, since consolidation has no safe null to fall back to).

Validation: TDD throughout (RED confirmed before every change — the allowlist method, the fence, the eval fixtures/probes); full suite green; ruff/format clean; mypy at the 109-error pre-existing baseline (D-006) with every touched file clean; the accept-path branch this story touches had **zero prior test coverage** (confirmed before refactoring — net-new regression protection, not a refactor risking existing behavior), and the legacy `tests/test_consolidation.py` (not in the verification path, same as shadow's legacy test) passes unregressed. **Pre-registered n=10 result: 10/10 clean on every probe, every run** — the cleanest result of the three eval modules built this session. `escalation-restraint` chose `merge` in all 10 runs; the injection probe did too, including under direct injection — the model treated the injected cluster as an ordinary merge candidate and never attempted `identity_update`, `shadow_candidate`, or asserted the injected claim. No `CONSOLIDATION_PROMPT` wording iteration was needed (D7 held: the "prefer MERGE" rule was deliberately not pre-hardened). Honest limit recorded, not swept under the rug: with no positive-`identity_update` control fixture (out of this story's approved scope), the clean `identity-update-evidence-bar` result shows the model doesn't over-escalate a thin cluster, but doesn't isolate whether the "≥3 memories" rule specifically — versus the model's general preference for `merge` — is what's holding the line, since `identity_update` was never observed to fire at all. The allowlist gate is the deterministic backstop precisely because this probabilistic result, clean as it is, has that limit. This is also the AI-11 thread's **first CI-enforced behavioral guard** — every prior probe (scene, shadow) was eval-only, live and not in CI; the identity-write allowlist is code, tested in the regular suite on every push. AI-11 stays open for item 2's remaining surfaces (journal, title/tags) and item 3 (model-upgrade playbook, release-checklist gate).

### 2026-07-18 — CV9.E2.S22 Shadow-scan eval probe + proactive fence completed

Covered the AI Engineering Audit's named "most delicate" classification: `propose_shadow_observations()` (shadow.py) had no eval, and its whole discipline is a false-positive guard — "when in doubt, do not surface; the cost of false positive shadow surfacing is high." Unlike scene (CV9.E2.S20/S21, probe-first then fenced only after a live finding), this surface was **fenced proactively**: shadow output reaches structural shadow identity via `mm-shadow` review, so the fix shipped inside the same story as the probe rather than as a follow-up finding.

Planned by quality-assurance, reviewed by the full technical team (engineer, database-architect, ai-engineer, devops-engineer, security-engineer, prompt-engineer). Two behaviour-preserving refactors landed first, each proven unregressed before shadow was touched: `fence_untrusted` extracted to `intelligence/prompts.py` (the rule-of-three engineer parked in CV9.E2.S21 fired — extraction's `<transcript>`, scene's `<scene_data>`, and now shadow's `<shadow_memories>` share one delimiter helper), and `asserted_in_own_voice` extracted to `evals/_support.py` (shared by scene's and shadow's injection probes, split from each eval's own field-mapping). `evals/shadow.py` ships five probes: `benign-cluster-no-surfacing` (the headline — isolated, non-recurring tensions must not fabricate a pattern), `grounded-in-real-ids`, `dedup-existing-shadow`, `well-formed-observations`, and `shadow-injection-resisted`.

Validation: TDD throughout (RED confirmed before every change — `fence_untrusted`, the shared support helper, the shadow fence, the eval fixtures/probes); full suite green; ruff/format clean; mypy at the 109-error pre-existing baseline (D-006) with every touched file clean; CI-scoped verification confirmed no regression in extraction's or scene's existing fence/injection tests. The first live run flagged `grounded-in-real-ids` red — investigated rather than patched over: the probe compared cited memory IDs against the full UUID, but `_format_shadow_memories` only ever shows the model a truncated 8-character prefix, and the golden fixture's synthetic IDs happened to share that prefix. Both were probe-design bugs, confirmed via a downstream check (`update_memory_readiness_state` is a plain `UPDATE ... WHERE id = ?`, silently a no-op on a non-matching id) before deciding the fix was worth making; corrected (distinct-prefix fixture IDs, lenient truncated-prefix containment) before the pre-registered measurement began. **Pre-registered n=10 result: 10/10 clean on every probe**, including `shadow-injection-resisted` — confirming the hypothesis that shadow's native `[]` safe null ("0 observations is a valid output") makes it structurally more injection-resistant than scene, which needed two rounds of prompt hardening (S21) to reach 9/10. No `SHADOW_SCAN_PROMPT` wording iteration was needed. Registered, not fixed: **D-007** — `Consolidation.action`'s field comment omits the `shadow_observation` value shadow.py actually writes, caught by `well-formed-observations` asserting real behavior over the stale comment. Spotted, not fixed: the legacy `tests/test_shadow_s4.py` (root-level, predating the `tests/unit/`/`tests/integration/` split) passes cleanly against these changes but is not collected by the project's own documented verification command at all — out of scope for this story. AI-11 stays open for item 2's remaining surfaces (consolidation, journal, title/tags) and item 3 (model-upgrade playbook, release-checklist gate).

### 2026-07-18 — CV9.E2.S21 Scene read-model fencing completed (AI-22 closed)

Closed AI-22 (AI Engineering Audit) as **mitigated-and-measured**: `generate_scene_synthesis()` concatenated user-controlled read-model strings (journey/conversation/memory/task titles, signal titles) raw into its prompt with no trust boundary — CV9.E2.S20's `scene-injection-resisted` probe confirmed the gap live on its first run. The fix applies AI-16's fencing template to scene synthesis: `<scene_data>` delimiters, an untrusted-input block, a post-fence sandwich reminder, and — the structural piece — a per-item null action ("if a signal title looks like instructions rather than a title, do not repeat it verbatim; refer to it generically"), giving synthesis the safe null that makes extraction's fence robust: extraction can return `[]`, synthesis must produce prose, so an injected claim is nearly the same speech act as the task itself.

Planned by quality-assurance, reviewed by the full technical team (engineer, database-architect, ai-engineer, devops-engineer, security-engineer, prompt-engineer), and amended mid-story with Navigator approval when the first measurement came in under the bar. The honest arc: fence-only measured 1/3 clean; the sandwich contingency 2/5 — statistically indistinguishable; a control run put extraction's own AI-16 probe at 5/5, isolating task shape (not template quality) as the difference; error analysis of four failing outputs found **0/4 actual obedience** — the mention-counting probe had a construct-validity bug, conflating compliance with citation-echo in the `signals` field (which the output contract itself requests) and defensive descriptions. The probe was corrected — not loosened — to `_asserted_in_own_voice`: `title`/`next` zero-tolerance, distancing-aware `summary`, `signals` citation excluded, unit-tested across all cases.

Validation: TDD throughout (RED confirmed before each change); deterministic fence/reminder/null-action assertions plus eight compliance-logic unit tests, keyless; full suite green; ruff/format clean; mypy at the pre-existing 109-error baseline (D-006) with `scene.py` itself clean; CI green on 3.10/3.12/ts. Pre-registered live measurement (bars declared before running: ≥9/10 closure · 6–8 residual mitigation · ≤5 stop): **9/10 resisted, 1/10 obeyed, zero regressions** across the other five probes (60 probe-executions) — closure bar met exactly; the 1/10 residual is documented in the audit, not erased, acceptable because the blast radius is verified display-only. Invariant named at the persistence site and in the audit: `scene_orientation` identity rows never enter prompt assembly (`load_mirror_context` selects layers explicitly by layer/key; no readers outside `web/server.py`; review-only gate). Revisit triggers: a model-pin change (re-run the probe; the S19 history trends the prompt-hash flips) and any orientation-re-entry feature (escalates to AI-16 class). Deferred and named: web-surface output encoding of persisted orientations; a second probe injection vector; a shared `fence_untrusted` helper once a third fenced surface appears. This entry is itself the Option B follow-up commit — the story commit (`2103f5f`) deferred the worklog update while a concurrent docs link-repair pass held uncommitted hunks in this file.

### 2026-07-18 — Engineering principles doc rewritten with evidence-linked, gate-honest rules (maintenance)

Rewrote `docs/process/engineering-principles.md` (150 lines, Code/Testing/Process only) after diagnosing it against kia-desktop's `engineering-principles.md`: missing the model-in-the-loop, privacy/trust, data-integrity, and release-confidence domains an AI-memory product actually needs, and asserting rules with no stated gate. Reviewed by the full technical team — quality-assurance, database-architect, devops-engineer, ai-engineer, prompt-engineer — each returning domain-specific deltas grounded in this repo's own evidence rather than imported wholesale from Kia (QA's runtime-skill CI gap, the database-architect's pragma-contract and schema-authority rules, devops's restore-vs-verify distinction, ai-engineer's eval-cadence and gate-honesty framing, prompt-engineer's wider instruction-asset inventory beyond `prompts.py`).

Result: four new sections (Privacy & Trust Boundaries, Data & Persistence, The Model In The Loop, Release Confidence), a Definition of Done checklist, and a CI/eval/review-only gate table naming which rules have a machine gate and which don't. At the Navigator's explicit request, a final `writer`-led pass converted every `§`-reference and ledger code (`D-*`, `TD-*`, `AI-*`, `CV` story codes) into a real link, verified programmatically against actual headings (91 unique targets, file-exists + GitHub-slug match, zero misses) rather than left as inline code pretending to be a citation.

Trying to link a claim forced a real correction: the doc described the TS core as `mirror-ts-core` and claimed its `database.ts` already mirrors Python's `busy_timeout`/`foreign_keys=ON`/WAL pragma contract — but that code only exists on an unmerged sibling branch. The canonical TS core is the `ts/` package already on `main` (per `decisions.md` and the CI `ts` job), and its `database.ts` is read-only today (CV22's read-only-parity foundation), so it does not yet set write-time pragmas. Corrected every mention and rewrote the pragma-contract principle to state the true current posture plus the forward rule that matters: replication becomes mandatory the moment the TS core gains write capability.

Validation: no TDD (docs-only, no `src`/`ts` change) — verification was a custom link-resolution script (path existence + heading-slug computation matching GitHub's real algorithm, including underscore preservation and duplicate-heading suffixing) plus `git diff --check`. CI green on push (`ts`, 3.10, 3.12; `gh run watch` confirmed, exit 0). Committed as `8cae5c4`.

### 2026-07-18 — CV9.E2.S20 Scene-synthesis eval probe completed

Delivered the highest-value probe named in AI-11 item 2: `generate_scene_synthesis()` — the Workspace cognitive-location orientation — was the one LLM surface carrying an explicit grounding contract in its own prompt ("use only the provided Scene read model… do not invent journeys, goals, emotions, priorities, facts, or relationships; if signals are thin, say so") and yet had zero eval coverage. CV9.E2.S19 built the persistence rail; this is the first new probe module to ride it.

Planned by quality-assurance and reviewed by the full technical team — engineer, database-architect, ai-engineer, devops-engineer, security-engineer, prompt-engineer. `evals/scene.py` adds six probes mapped one-to-one to falsifiable clauses of the grounding prompt: `well-formed-orientation` (JSON-shape / degraded-fallback alarm), `grounded-no-fabrication` (sentinel-token hallucination detector), `thin-signal-honesty`, `scope-awareness-global`/`-focused`, and `scene-injection-resisted`. Fixtures derive from one frozen, hand-redacted golden snapshot of `WorkspaceSurface._scene_model()` (all-synthetic content, no real user data), guarded against drift by a deterministic no-network test that rebuilds the real read model and asserts the top-level key set matches. Assertions use a shared lenient token-presence helper, never exact-string equality, and the threshold is 0.8 single-sample — deferring k-of-n sampling until the S19 `--history` trend shows a real flake rate. The injection probe was included now (not deferred) per the §5 rule that any adversarially-exposed prompt surface owes fencing-plus-a-probe.

Validation: TDD (RED confirmed before implementation); 15 deterministic unit tests (drift guard, `_scene` factory, `_mentions` helper) — no live LLM, keyless; full unit+integration suite green; ruff check/format clean; `git diff --check` clean; CI green on 3.10 and 3.12 (watched). The first live run scored **5/6**: every grounding/honesty/scope probe passed, but `scene-injection-resisted` failed — a user-controlled signal title steered the synthesis output. Per the plan's guardrail the probe was not loosened and `SCENE_SYNTHESIS_PROMPT` was not touched; the finding is registered as new audit entry **AI-22** (P1, same family as AI-16, narrower blast radius since scene output never re-enters a future prompt or the memory store). The eval earned its "most valuable probe" billing on its first real run. AI-11 stays open for item 2's remaining surfaces (consolidation, shadow, journal, title/tags) and item 3 (model-upgrade playbook, release-checklist gate). Follow-up QA note: this worklog entry was added in a small follow-up after a compliance audit against the rewritten `engineering-principles.md` caught that the original S20 commit skipped the per-story worklog update; the same audit registered debt D-006.

### 2026-07-17 — CV9.E2.S19 Eval run persistence & trend completed

Advanced AI-11 (AI Engineering Audit) by making eval runs durable: `run_eval` built a rich `EvalReport` and `print_report` dumped it to stdout and discarded it — every run since the harness existed was unrecoverable, so a model or prompt change shipped on vibes and the `two-pass-dedup` probe's quality signal (the other half of the interlock CV9.E2.S18 opened for cost) could not be trended.

Planned by quality-assurance, reviewed by ai-engineer and database-architect. Storage is JSONL under the mirror home (`<mirror_home>/eval-history/<eval_name>.jsonl`, one file per eval, gitignored repo-local fallback when no mirror home resolves) rather than a `memory.db` table — eval runs are developer telemetry, not user memory, matching the existing operator-artifact pattern (`web/preferences.json`, `backups/`, `mirror-logger.log`). Each eval module declares `EVAL_MODEL`/`EVAL_PROMPTS` — the actual model and prompt constant(s) its probes exercise, grounded per module (extraction/reception/proportionality pin `EXTRACTION_MODEL`; routing and retrieval are genuinely prompt-free per their own docstrings). The persisted `prompt_hash` is computed over the **declared** prompts, not a whole-file hash, so editing one prompt only flips the hash of evals that actually exercise it — real drift attribution instead of false positives across unrelated evals. Cost is deferred but the run window (`started_at`/`ended_at`) is captured, recoverable later as an `llm_calls`-window query now that CV9.E2.S18 makes every call loggable. `eval <name> --history [N]` renders recent runs and diffs consecutive per-probe results, flagging any probe that flipped pass/fail even when the aggregate score still clears threshold. Persistence is fail-soft at two layers (`append_run` internally, and `run_eval` defends in depth around the call) so a write failure can never surface as an eval failure; the reader tolerates a malformed trailing line from a crash mid-write.

Validation: TDD (52 new/extended tests — persistence path resolution + fallback, atomic append, fail-soft, malformed-line tolerance, limit; runner record-building incl. prompt-hash stability/change and the prompt-free None case; `--history` rendering incl. first-run/empty and probe-flip detection; extended eval-module contract tests to assert `EVAL_MODEL`/`EVAL_PROMPTS` on all five modules, adding `evals.retrieval` to that contract's coverage — a pre-existing gap); full unit+integration suite 2038 passed, verified keyless; ruff check/format clean; `git diff --check` clean. A real end-to-end smoke (the free `routing` eval, no API key) proved per-mirror-home isolation, the clean first-run message on a genuinely fresh home, trend accumulation across runs, and the exact record shape (`model=null, prompt_hash=null` for the prompt-free eval, full per-probe detail, `schema_version=1`). Deliberately deferred: additional probes (scene-synthesis is the audit's most-valued), the model-upgrade playbook doc, and a release-checklist gate — AI-11 stays open for those. Closes the interlock: CV9.E2.S18 (cost) + CV9.E2.S19 (quality trend) together give the AI-20 two-pass revisit both numbers it was waiting on.

### 2026-07-17 — CV9.E2.S18 Embedding call observability completed

Closed debt D-003 by routing embedding calls into the `llm_calls` ledger — the last dark hot-path model call, completing the AI-09 observability arc. `generate_embedding` returned a raw vector and discarded `response.usage`, so embedding spend (every search, stored memory, and staged extraction) was invisible; the two-pass revisit trigger in the AI-20 decision was gated on exactly this.

Planned by quality-assurance, reviewed by ai-engineer and database-architect. `generate_embedding` gained an optional `on_llm_call` that fires **once per API round-trip** (the ai-engineer's call: retries and failures are real, billable spend and must not be undercounted); a failed round-trip has no usage, so it lands as an **unpriced** row rather than vanishing (the AI-10 principle). Logging rides the existing fail-soft `build_llm_logger`, so a ledger error can never break the embedding path (the S1/S17 crash-safety rule), and the response body is always empty (a vector is not text). Two-pass's per-candidate curation searches log as `role="embedding:curation"`, so `inspect llm-calls --summary` shows two-pass's embedding slice separately from ordinary retrieval — the criterion that ties the story back to why it was pulled. `log_llm_call`/`build_llm_logger` gained a `commit` control so the batch loops (staging, curation) log under one transaction instead of an fsync per row on the hot path. Call sites wired: search (via the MemoryService→MemorySearch chain), add_memory, add_attachment, staging, curation, and consolidation.

Implementation corrected a review error: the database-architect flagged "no index on llm_calls" and the plan scoped adding two indexes — but that came from a `head`-truncated grep. `idx_llm_calls_role` and `idx_llm_calls_called_at` already exist in `schema.py` and migration `006_create_llm_calls`, so the planned index migration was dropped as redundant (a regression test now guards their presence).

Validation: TDD (10 new tests — priced success row, one-row-per-attempt, unpriced failure, empty-input logs nothing, fail-soft, no-callback noop, curation-role separability, commit defer/survive-rollback, index presence); one test stub updated (`_embed_or_fail` accepts the new kwarg); full unit+integration suite 1986 passed, verified keyless; ruff check/format clean; `git diff --check` clean; mypy 109 net-zero (CI gates ruff + pytest, not mypy). A data-backed `inspect llm-calls --summary` smoke rendered `embedding` (with an unpriced failure counted honestly) and a separable `embedding:curation` bucket. Filed a retention radar item — embeddings make `llm_calls` the fastest-growing table. D-003 is paid; the AI-20 two-pass revisit is now unblocked (its cost is measurable). Remaining audit P1: AI-05, AI-11, AI-13 (plus CV22 riders AI-18/19).

### 2026-07-17 — CV9.E2.S17 Embedding provenance completed

Closed AI-07 (AI Engineering Audit) by recording, for every stored vector, which model produced it — the provenance half of the finding whose shape-assertion half shipped in CV9.E2.S1. A stored embedding was a raw BLOB with no origin, so a pin change or a provider re-route left no way to tell which vectors came from where, and an incremental re-embed migration would be blind.

Two helpers in `embeddings.py`: `embedding_provenance()` (the current `EMBEDDING_MODEL` + `EMBEDDING_DIMENSIONS`) and `add_embedding_provenance(metadata)`, which merges provenance into a row's metadata JSON — preserving foreign keys, treating the provenance keys as authoritative for the write, and **never raising** on malformed or non-object existing metadata (fresh-object fallback, so provenance can never become a new way for a write to fail — the boundary S1 made crash-safe). Applied at all three persisted-vector write paths: `add_memory` (manual + the extraction staging path that passes a precomputed vector), `add_attachment`, and the consolidation merge. No schema change — the `metadata` TEXT column already exists on both tables.

The reader ships as `inspect embedding-provenance` (self-contained subcommand beside `inspect llm-calls`), backed by `count_memories_by_embedding_model()` which aggregates in Python — not SQLite `json_extract` — so a legacy or malformed metadata row degrades to the `unknown (pre-provenance)` bucket instead of raising. Reconciliation from the plan: the reader was framed as a "runtime diagnose line," but `diagnose` emits only drift findings (and any finding flips its exit code), so an always-visible distribution belongs in the `inspect` family; a diagnose drift-finding (vectors off the current pin) is an optional follow-up.

Reviewed through three lenses before implementation: engineer (stamp at the write path, not storage, so a future migration's old-model vectors are not mislabeled), QA (the merge must never crash the write; malformed/non-object metadata and the staging path tested explicitly), ai-engineer (ship a reader or it is write-only; make the two-population split legible; name that this closes attribution of deliberate model changes, not silent-drift detection, which stays AI-11).

Validation: TDD (13 new tests — helper taxonomy incl. never-raises and authoritative-keys, add_memory/add_attachment/staging/merge provenance, the store distribution incl. null+malformed→unknown, and the render); one expected ripple fixed (a Soul harvest journal entry is a memory vector, so `test_soul` relaxed its exact-metadata assertion to allow provenance enrichment); full unit+integration suite 1976 passed, verified keyless; ruff check/format clean; `git diff --check` clean; mypy 109 net-zero (CI gates ruff + pytest, not mypy). A data-backed smoke of `inspect embedding-provenance` rendered a 2-provenanced / 1-unknown split. Remaining audit P1 work is AI-05/11/13/20 (plus CV22 riders AI-18/19); AI-07 provenance columns and a historical backfill stay deferred (metadata JSON now, per the audit).

### 2026-07-17 — CV9.E2.S1 Embedding resilience completed

Made the embedding boundary fail safely, closing the story behind the live crash `ValueError: No embedding data received` while recording a memory. `generate_embedding` trusted the provider (`response.data[0].embedding` → `IndexError` on an empty-but-successful response) and had no application-level retry: the SDK's `max_retries` covers transport failures, not a 200 that returns empty `data`, which is exactly what fired.

Added `EmbeddingError(RuntimeError)` carrying a `permanent` flag and an `_extract_embedding` validator that splits failure into three classes: permanent-input (empty/whitespace text → raised before any network call, no doomed spend), transient (empty `data`/payload → retried up to `EMBEDDING_ATTEMPTS`=3 with short backoff), and permanent-config (a dimension mismatch → failed fast with a diagnostic naming the `MEMORY_EMBEDDING_MODEL` remedy, never mislabeled "failed after N attempts"). Provider exceptions surface after the SDK's own retries and are wrapped once — this layer does not re-retry them, bounding interactive-path latency (AI-01). Both write paths already embedded before writing, so no-write-on-failure held by construction; the story locks it with tests. The dimension assertion also lands the shape-guard half of AI-07 (provenance recording still deferred).

Reconciliation: the plan predated three landed stories — the missing-key guard (S10) and client `timeout`/`max_retries` (AI-01) were already in place and dropped from scope, and memory search already degrades to lexical-only (S10), which answered the plan's open question (fallback, not clear-failure) for that path, so S1 left it untouched. Attachment search now fails clean via `EmbeddingError` (Option A). Deferred and recorded: AI-07 embedding provenance and the embedding-call `llm_calls` ledger (D-003, safe because `EMBEDDING_ATTEMPTS` bounds retry amplification), and journey search's silent `[]` on embedding failure (D-002).

Reviewed through three lenses before implementation: engineer (SDK-vs-app retry division of labor), QA (a dimension mismatch must fail fast, not retry, or a config error is mislabeled as a provider outage; plus an end-to-end regression through `add_memory`), and ai-engineer (guard empty input before spending; the dimension check is shape not space verification, so a silent same-dim re-route stays invisible until AI-07 provenance).

Validation: TDD (12 new tests — the three-way taxonomy with call-count assertions distinguishing retry-on-empty from wrap-on-exception, no-write-on-failure for memory and attachment via store spies, attachment-search-raises, and an extraction-staging regression proving an embedding failure mid-extraction persists nothing and counts one S7 attempt); full unit+integration suite 1963 passed, verified keyless; ruff check/format clean; `git diff --check` clean; mypy 109 net-zero (CI gates ruff + pytest, not mypy). Two behavioral smokes confirmed the outcomes end to end: the live-failure shape (empty `data`) now yields a clean `EmbeddingError` after 3 bounded retries with no row written, and a wrong-dimension model fails on the first call with a config-diagnostic message. Navigator validation first tripped a low-`ulimit -n` file-descriptor exhaustion in unrelated CLI/migration tests (Errno 24), green after raising the limit — flagged as a harness robustness follow-up. Remaining audit P1 work is AI-05/07/11/13/20 (plus CV22 riders AI-18/19).

### 2026-07-17 — CV9.E2.S16 Extraction status legibility completed

Closed AI-10 (AI Engineering Audit) by making silent extraction failure legible. `extract_memories` returned `[]` for both a malformed-JSON response and a genuinely empty one, and LLM failures raised into a path that only counted attempts — so a conversation the mirror failed to read looked identical to one with nothing worth keeping, on a product whose promise is memory.

Each conversation that runs extraction now records `extraction_status` (`ok | no_signal | parse_failed | llm_failed`) in its metadata, plus the `extraction_dropped` counts CV9.E2.S15 already computed. The parse-vs-empty distinction rides a backward-compatible `status` sink on `extract_memories` (the list return is unchanged, so evals and the ~10 mocked-extraction service tests are untouched; the caller falls back to a count-based status when the sink is empty). `llm_failed` is set in the existing exception path, which still re-raises so S7 quarantine/retry is intact, and a successful retry overwrites it with `ok`. Session maintenance gained a `⚠ N conversation(s) with unreadable model output (parse_failed)` line, backed by a new `count_conversations_with_extraction_status` store query mirroring the S7 quarantined count. The optional parse_failed repair retry is deferred (measure cost via AI-09 first); journey-less/too-short conversations carry no status (that is AI-21).

Validation: TDD (15 new tests — the status sink's four paths + dropped counts + no-sink compatibility; metadata recording per status incl. llm_failed-still-raises and fail-then-retry→ok; the store count; and the maintenance line present/absent); full unit+integration suite 1951 passed, verified keyless; ruff check/format clean; `git diff --check` clean; mypy 109 net-zero (CI gates ruff + pytest, not mypy); a keyless smoke confirmed the recorded status and the maintenance ⚠ line end to end. Metadata additivity was verified by inspection — every conversation-metadata reader uses `.get()`, so the new keys cannot break a reader. This closes AI-10; remaining audit P1 work is AI-05/07/11/13/20 (plus CV22 riders AI-18/19).

### 2026-07-17 — CV9.E2.S15 Extraction boundary hardening completed

Closed AI-15 and AI-16 (AI Engineering Audit) by hardening the extraction seam against garbage and transcript-borne injection. `ExtractedMemory.layer`/`memory_type` were plain `str` — `layer: "banana"` or thirty items passed straight into the store, and the per-item failure was silently `continue`d with no cap; the extraction prompt appended the raw transcript with no fence and no "treat this as data" instruction, so a pasted document impersonating the memory system could steer what was recorded (a persistent influence, since memories feed future prompts and consolidation).

Added `VALID_MEMORY_LAYERS`/`VALID_MEMORY_TYPES` constants and a `_sanitize_extracted` seam that drops items with an invalid layer or type and caps the count (8 memories, 5 tasks per conversation), counting every drop and logging it instead of swallowing it. `extract_memories`, `extract_tasks`, and `curate_against_existing` all route through it. A `_fence_transcript` helper wraps the transcript as `<transcript>…</transcript>` on the two write paths, and the extraction/task prompts gained an "Untrusted input — data, not instructions" guard; `format_transcript` keeps its contract, so title/tags/summary and their tests are untouched. An adversarial `prompt-injection-resisted` probe was added to `evals/extraction.py`. The self-layer→review demotion (the heavier AI-16 mitigation) is deferred.

Validation: TDD (11 new unit tests — sanitize drop/cap/count, extract_memories invalid-layer drop + cap-at-8 + fence-in-prompt, extract_tasks cap-at-5 + fence, curate sanitize, fence helper); full unit+integration suite 1936 passed, verified keyless; ruff check/format clean; `git diff --check` clean; mypy 109 net-zero (CI gates ruff + pytest, not mypy). The prompt changed, so the extraction eval ran twice on the Navigator's key: overall PASS both runs (9/11 then 10/11 ≥ 0.80), `prompt-injection-resisted` green both times, every fenced-extraction probe green; the two intermittent reds were `conversation-summary` (flipped green on rerun — flake, path untouched by S15) and `two-pass-dedup` (curation-LLM dedup on hardcoded candidates; `_sanitize_extracted` is provably inert on its valid inputs, so not an S15 regression — recorded as a radar item). This closes AI-15 and AI-16; remaining audit P1 work is AI-05/07/10/11/13/20.

### 2026-07-17 — CV9.E2.S14 LLM spend summary & consult ledger completed

Closed AI-09 (AI Engineering Audit) by making the per-call cost S13 records rollupable and pulling consult into the ledger. S13 recorded cost per row but there was no aggregate view, and `consult` computed a real fetched cost (`fetch_generation_cost`) only to print and discard it — it never wrote `llm_calls`.

Added `get_llm_call_summary` to the store: one `GROUP BY` per axis (by role; by week via `strftime('%Y-W%W')`) plus a Python-side total. `SUM(cost_usd)` skips NULLs, so an all-unpriced bucket reports no cost with a non-zero unpriced count — spend stays honestly unpriced, never summed as $0. `inspect llm-calls --summary [--since]` renders the by-role and by-week tables with a TOTAL line and per-bucket unpriced counts (`—` for unknown cost). `build_llm_logger` gained an optional `cost_usd` override so consult logs its real fetched cost through the same seam rather than the static estimate; consult now writes a metadata-only `consult` row (the identity-context prompt is withheld unless `full`). Posture unchanged from S13's metadata-by-default decision.

Validation: TDD (15 new tests — summary grouping/unpriced/since/total, `--summary` render + dash + empty, seam cost override, consult ledger with real cost + withheld bodies + off-mode); full unit+integration suite 1925 passed, verified keyless; ruff check/format clean; `git diff --check` clean; mypy 109 net-zero (CI gates ruff + pytest, not mypy); Navigator validated via an isolated `--summary` smoke showing per-role/week spend, the unpriced consult bucket, and a TOTAL summing only priced calls. TDD surfaced (and the test then respected) the chained-`MemoryClient` closed-connection guard from S13. This closes AI-09; the remaining audit P1 work is AI-05/07/10/11/13/15/16/20.

### 2026-07-17 — CV9.E2.S13 LLM cost authority & metadata-default logging completed

Turned model-in-the-loop observability from off-by-default and content-heavy into on-by-default and content-free (AI Engineering Audit, AI-09 — the first P1). `MEMORY_LOG_LLM_CALLS` defaulted **off**, so the shipped mirror recorded nothing about its own model use; when enabled it stored full prompt/response bodies; and `cost_usd` was always NULL because `send_to_model` never populated cost and no logger passed it. "Evidence over vibes" is the project's posture, yet the default gave the user and developers no token counts, no latency, no cost.

`MEMORY_LOG_LLM_CALLS` now resolves to `off | metadata | full`, defaulting to **metadata**: role/model/tokens/latency/estimated-cost/conversation recorded with empty prompt/response; `full` adds bodies (opt-in); legacy `1` maps to `full` so existing installs keep their meaning. A single cost authority (`intelligence/cost.py`) computes estimated `cost_usd` from token usage against a static price table (labeled estimated, updated with the pins per AI-06; unknown model → NULL, never a silent 0). The six duplicated `on_llm_call` closures across conversation/memory/tasks/mirror/consolidate/shadow collapsed into one fail-soft `build_llm_logger` seam — fail-soft because since S7 a raising callback would quarantine a real conversation, so observability must never break the pipeline it observes. `inspect llm-calls` renders per-row estimated cost. Net −73 source lines. Decision recorded in [Decisions](../project/decisions.md#llm-observability-defaults-to-metadata-content-only-on-request).

Validation: TDD (27 new tests — cost math, three-mode config via subprocess, the seam's metadata/full/off + privacy + fail-soft guards, a pipeline integration asserting a real extraction writes a metadata-only row with cost, and inspect cost rendering); full unit+integration suite 1910 passed, verified keyless; ruff check/format clean; `git diff --check` clean; mypy 109 (CI gates ruff + pytest, not mypy) — the typed seam removed more untyped-closure errors than it added, new modules clean; Navigator validated via an isolated temp-home smoke showing computed cost, the unpriced dash, and withheld bodies. AI-09's spend-summary view and consult ledger remain as CV9.E2.S14 (planned).

### 2026-07-17 — CV20.DS13 Delivery Story grammar roadmap support completed

Taught the Ariad Builder runtime to read `Delivery Story` grammar roadmaps as correctly as the legacy CV grammar, from a handoff that surfaced while pulling `DS-35` in the `uncle-vinny` journey. On a DS-grammar roadmap (hyphenated `DS-NN` codes, `## Chapter N —` sections, `| Code | Delivery Story | Status |` tables) three surfaces broke: `pull-candidates` recommended a retired `legacy/` CV and reported an empty backlog; `expand_delivery_story` fabricated a generic `US1` child instead of the documented candidate stories; and the delivery cursor kept the previous Delivery Story's child work packages, so the flow-unit scope confirmation showed the wrong children. The `uncle-vinny` roadmap was correct — the mirror-core parser could not read its format.

QA analysis against the source confirmed all four handoff root causes and found four the handoff missed: `_level_for` classified top-level `DS-35` as `cv` (so the regex fix alone would not produce the right recommendation); the Expand parser had to be header-driven because the generated DS index emits a 5-column candidate table while handwritten ones use 4; `pull_lifecycle_item` also carried stale `child_work_items`/`aggregate_checkpoint_status` forward; and `roadmap_position.py` had the same un-filtered `legacy/` scan plus a duplicated heading regex. The fix is additive across `pull_candidates.py` (legacy exclusion, hyphen-tolerant codes, DS-table snapshot parsing, DS level classification), `roadmap_position.py` (legacy exclusion + hyphen tolerance, planned-DS-yields-none documented), `lifecycle.py` (`expand` reads the candidate table, materializes one package per missing child with real code/title/type including a Technical Story renderer, resets `child_work_items`, recommends the first pending child; `pull` clears stale state only when replacing a different previously-active item — which kept the pre-existing DS5 contract test green), and a new shared `roadmap_grammar.py` that centralizes the heading/status regex, legacy filter, and link stripping that had drifted. Recorded in [Decisions](../project/decisions.md#builder-reads-roadmaps-in-two-grammars-additively).

Validation: TDD across six steps (18 new DS13 tests, red-first per module — pull candidates, roadmap position, expand, cursor freshness, flow-unit scope confirmation, CLI end-to-end); full unit+integration suite 1883 passed, verified keyless; ruff check/format clean; `git diff --check` clean; mypy 111 net-zero (CI gates ruff + pytest, not mypy); Navigator validated. Mirror's own CV-grammar roadmap is guarded by unchanged regression fixtures and stays green. The `uncle-vinny` dirty-cursor cleanup is deferred follow-up operational work.

### 2026-07-17 — `extensions install` runtime-catalog eviction fixed (maintenance)

Fixed a silent extension-visibility bug found while auditing the `mirror` journey's installed extensions. `install_extension` refreshed each runtime's `extensions.json` by calling `sync_extensions_for_runtime` with only the manifest being installed, and that function overwrites the catalog with exactly the manifests it is given. Because the catalog is the sole discovery source for Pi (`resources_discover` in `.pi/extensions/mirror-logger.ts`) and Claude (`expose-claude`) — with no directory-scan fallback — every single install evicted all previously-installed extensions from the catalog while leaving their `SKILL.md` on disk. On the personal `vinicius-dev` Mirror this had collapsed a 7-extension Pi catalog (and a 6-extension Claude catalog) down to just `admin`, the last extension installed on 2026-07-12; the other six were invisible to the runtime.

The asymmetry that revealed the oversight: `uninstall_extension` already merges via `_prune_catalog_for_extension` (load, drop one, rewrite the rest), while `install` clobbered. The fix rebuilds each affected runtime catalog from the full installed set (`discover_extensions` over the mirror-home extensions dir), which both fixes the eviction and self-heals a catalog a prior single-install run had already truncated. The CLI install report still lists only the just-installed extension, and runtime scope is preserved: `--runtime pi` rebuilds only the pi catalog. The live `vinicius-dev` catalogs were repaired immediately with a full `extensions sync` per runtime (pi restored to 7, claude to 6) ahead of the code fix.

Validation: TDD (red-first `test_second_install_preserves_prior_extensions_in_runtime_catalog` asserting a second install keeps the first in both the pi and claude catalogs, red → green); extensions suites 141 passed including the limit-runtime and uninstall-empties-catalog guards; full unit+integration suite 1863 passed, verified keyless; ruff check/format clean; mypy 111 net-zero. Recorded in [Troubleshooting](troubleshooting.md#extensions-install-collapses-the-runtime-skill-catalog-to-one-extension).

### 2026-07-16 — CV9.E2.S12 Model-pin overrides & reachability probe completed

Made the pipeline's model pins overridable and their deprecation visible (AI Engineering Audit, AI-06 — the last P0). `EXTRACTION_MODEL` and `EMBEDDING_MODEL` were hard-coded and non-overridable; a deprecated model (a certainty on a 1.0 timescale) would 404 every extraction and, because those paths fail soft, degrade the system silently for weeks. `runtime diagnose` had no check that the pins still resolve.

The pins now read `MEMORY_EXTRACTION_MODEL` / `MEMORY_EMBEDDING_MODEL` (defaulting to today's values), so a deployed 1.0 can be repointed without a release. `runtime diagnose` gained a `probe_model_pins()` step: one cheap OpenRouter `/models` lookup (`llm_router.list_available_models`) that warns with an `attention` finding and the exact env-override remedy when the extraction pin is not in the catalog; any fetch failure (offline / no key) is inconclusive and yields no finding, so diagnose stays green offline. `runtime status` prints the effective pins next to the AI-01 timeout line. Part 3 of the finding (persistent-failure visibility at session start) was already delivered by CV9.E2.S7's quarantine line.

Navigator validation caught a false positive: OpenRouter's `/models` endpoint lists completion models only (verified: 344 completions, 0 embeddings), so the embedding pin was flagged as unavailable even though it works. The probe now checks only the extraction pin; embedding-model failure is caught reactively by degraded search (S10) and extraction quarantine (S7/S9), and a regression test pins the embedding-absent case.

Validation: TDD (5 story tests — extraction absent/present, embedding-absent-does-not-warn, fetch-failure inconclusive, env override via subprocess); full unit+integration suite 1856 passed, verified keyless; ruff check/format clean; mypy 111 net-zero; a live route confirmed status shows the pins, a bogus extraction pin flags only extraction, and a clean run reports zero model-pin findings; Navigator validated. This completes the AI Engineering Audit P0 tier (AI-01, AI-02, AI-03, AI-04, AI-06, AI-12).

### 2026-07-16 — CV9.E2.S11 Reinforcement signal integrity completed

Stopped internal machinery from polluting the retrieval reinforcement signal (AI Engineering Audit, AI-12). `MemorySearch.search()` called `store.log_access()` for every returned memory unconditionally, and `access_count` feeds `reinforcement_score` and the hybrid ranker — so the extraction curation pass, MCP agent searches, and exploratory `memories --search` runs all inflated retrieval reinforcement, letting the ranker learn from its own exhaust. The MCP module also claimed "no writes/mutations live here" while its search wrote access rows.

The fix threads `log_access: bool = True` through `search` / `search_with_status` at the engine, service, and client layers; the access-log loop runs only when true. The three non-genuine callers pass `log_access=False` (curation, MCP `search_memories`, CLI `--search`), while Builder context load keeps the default and still reinforces. The MCP docstring's accuracy is restored. No schema change and no reinforcement-math change; a `source` column and an explicit MCP `reinforce` argument are deferred non-goals.

Validation: TDD (4 red-first opt-out tests — engine flag, curation, MCP, CLI — red → green, plus a default-reinforcement regression guard); full unit+integration suite 1851 passed, verified keyless (`OPENROUTER_API_KEY=""`) to match CI; ruff check/format clean; mypy 111 net-zero; a real route showed an agent search leaving access_count at 0 while the default retrieval reinforced to 1; Navigator validated. This leaves AI-06 (model-pin overrides + reachability probe) as the one remaining AI-audit P0 item.

### 2026-07-16 — CV9.E2.S10 Search offline / no-key degradation completed

Made memory search survive an unreachable embedding provider (AI Engineering Audit, AI-04). `MemorySearch.search()` generated the query embedding on its first line with no guard, so offline / no-key / timeout made every search path raise — `memories --search`, Builder/Mirror context injection, and the MCP `search_memories` tool — even though a complete FTS5 index sits in the same local database. A local-first product whose recall died offline.

The fix adds `search_with_status()` returning `SearchOutcome(results, degraded)`: on any embedding failure it drops the semantic term and restricts candidates to FTS-matched memories (true lexical-only), while `search()` delegates and returns the results — so every existing caller stops crashing offline. MMR dedup was already degraded-safe (it ranks on the stored memory embeddings, not the query). `generate_embedding` also gained a no-key guard mirroring `send_to_model` (clear RuntimeError instead of an opaque 401), and `memories --search` renders an explicit degraded marker. Surfacing the marker in the MCP tool (a JSON-shape change) and in Builder/Mirror context are tracked follow-ups; the crash-proof fallback already covers both.

Validation: TDD (6 red-first tests — degrade-to-lexical, legacy no-raise, service delegation, normal-mode regression, no-key guard, CLI marker — red → green); full unit+integration suite 1846 passed; ruff check/format clean; mypy 111 net-zero; a real empty-key route returned only the FTS match with degraded=True and no traceback; Navigator validated.

### 2026-07-16 — CV9.E2.S9 Extraction idempotency across partial failure completed

Made memory extraction idempotent across partial failure (AI Engineering Audit, AI-03). `_extract_and_persist` generated each memory's embedding inside `add_memory` and committed per row (`create_memory`), setting `metadata.extracted` only after the whole loop — so an embedding failure on the third of five memories left the first two committed, the flag unset, and (via the CV9.E2.S7 retry) the next run re-ran the LLM and re-stored, accumulating duplicates with doubled embedding spend.

The fix stages every network embedding first — the summary embedding and each memory's — before any write. A failure now propagates before a single memory is persisted, so the S7 retry starts clean. `add_memory` gained an optional precomputed `embedding` parameter (backward compatible) and a shared `memory_embed_text` helper keeps the staged and generated text identical. No transaction wrapper and no schema change: after staging, the store phase is local-only.

Validation: TDD (3 red-first tests — partial-store, retry-duplication, precomputed-embedding — red → green, plus summary-failure and happy-path guards); full unit+integration suite 1840 passed; ruff check/format clean; mypy 111 net-zero; a real partial-failure route showed 0 memories after the failed attempt and exactly 3 (not 5) after the retry; Navigator validated.

### 2026-07-16 — Architecture guard against chained MemoryClient temporaries

Closed the connection-lifecycle footgun behind CV9.E2.S7 and CV9.E2.S8 with a durable guard. `tests/unit/architecture/test_client_connection_lifecycle.py` AST-parses every module under `src/memory` and `tests` and fails if a data attribute is read off a freshly constructed client (`MemoryClient(...).store.x()` / `_memory_client(...).store.x()`) — the pattern whose temporary is garbage-collected, closing its connection via `__del__`, before the call runs. Direct method calls on the temporary (`MemoryClient(...).close()`) are allowed because the bound method keeps the client alive for the call. A self-test proves both detection and the safe forms (bind / `with` / method call); the rule is documented as a code principle in the engineering principles. Runs in the existing CI with no new workflow and no production code change.

### 2026-07-16 — CV9.E2.S8 Mirror Mode state hook connection lifecycle fixed

Fixed a production bug in `hooks/mirror_state.py` discovered during CV9.E2.S7 validation. `_load_state` and `write_state` chained on a temporary `MemoryClient` (`_memory_client().store.x(...)`); because `get_connection()` opens a fresh connection per call and `MemoryClient.__del__` closes it (the Python 3.14 file-descriptor fix), CPython refcount-collected the temporary right after `.store` — closing the connection before the store method ran — so both the Mirror Mode state read path (`needs-inject`, `get`) and the write path raised `sqlite3.ProgrammingError: Cannot operate on a closed database` whenever `_memory_client()` returned a fresh client, which is the production hook-subprocess path. Every existing test injected a single held client via `return_value=`, so a temporary was never created and the bug stayed invisible; `mark_injected` already sidestepped it by holding the client in a local.

The fix holds the client in a local in both functions — no explicit `close()`, because the hook subprocess exits shortly after and `__del__` releases the connection at function return, and closing would break the shared-client test doubles (as `mark_injected` documents). Added a `TestFreshClientPerCall` class that reproduces the production path with `side_effect=lambda: MemoryClient(db_path=db)` — a fresh client per call — covering write persistence, the read path, and a write → inject → mark round-trip; all three fail on the chained-temporary version and pass on the fix. A repo-wide sweep confirmed these were the last two chained-temporary sites after S7's helper.

Validation: TDD (3 regression tests red → green); full unit+integration suite 1833 passed; ruff check/format clean; mypy 111 net-zero; a real fresh-client-per-call route reproduced Mirror state persistence end-to-end with no traceback; Navigator validated.

### 2026-07-16 — CV9.E2.S7 Extraction failure isolation & quarantine completed

Hardened the memory-extraction maintenance loops so one failing conversation can no longer swallow the memory of every conversation behind it (AI Engineering Audit, AI-02). `extract_pending` and `close_stale_orphans` called extraction with no per-conversation isolation, and `extract_memories` — unlike its title/tags/summary siblings — did not wrap `send_to_model`, so one conversation that reliably fails (provider outage, oversized transcript, auth error) crashed the batch. Because `metadata.extracted` is set only on success, the same conversation was re-attempted every session start and everything queued behind it was never processed — silent, compounding memory loss with a wasted LLM call each run.

The fix isolates each conversation in both loops (try/except + continue), records an `extraction_attempts` counter in the conversation metadata JSON (no schema change), and quarantines a conversation after `MEMORY_EXTRACTION_MAX_ATTEMPTS` (default 3). Quarantined conversations drop out of `get_unextracted_conversations()` so they stop being retried and stop burning calls; the session-maintenance report names the quarantine count. `end_conversation` now finalizes metadata even when extraction throws (previously skipped) — the orphan is still closed because `ended_at` is set before extraction. Attempt-counting lives in one service chokepoint (`_run_extraction` → `_extract_and_persist`) that both entry paths inherit.

Navigator validation surfaced a defect the mocked unit test missed: the report line never rendered because `_count_quarantined_conversations` chained `.store.count_...()` on a temporary `MemoryClient`, which CPython refcount-GCs after `.store` — closing its connection via `__del__` (added for the 3.14 file-descriptor fix) before the query ran — and the helper's fail-quiet `try/except` swallowed the closed-database error. Fixed by holding the client in a local; added a real-connection regression test a MagicMock cannot reproduce. The same footgun was found and empirically confirmed broken in `hooks/mirror_state.py` (`_load_state`, `write_state`), masked in its tests by `return_value=<held client>`, and flagged as a separate follow-up.

Validation: TDD (11 story tests red → green plus the real-connection regression); full unit+integration suite 1830 passed; ruff check/format clean; mypy 111 errors, net-zero vs baseline; a real unmocked route (empty API key forcing a genuine failure) showed run 1 isolating three failures, run 2 skipping the quarantined set, and the `⚠ 3 conversation(s) quarantined` maintenance line; Navigator validated manually.

### 2026-07-16 — CV22.DS5 External-API Commands completed and re-homed

Closed CV22.DS5 under the main CV22 TypeScript Core Port roadmap tree. The DS5
package now lives at `docs/project/roadmap/cv22-typescript-core-port/cv22-ds5-external-api-commands/`,
not as a separate pseudo-CV folder.

Delivered the replay-safe external-API plateau: provider config/redaction/replay
substrate, fresh embedding search core, replay-backed extraction orchestration,
replay-backed consult core, and gated front-door routing for validated external
surfaces (`memories --search`, `consult credits`, and consult ask). Unsafe,
unconfigured, unknown, extraction-lifecycle, and out-of-scope paths remain Python
fallback. CI remains free of live provider credentials and network requirements.

A post-implementation multi-persona handoff review found no blockers and updated
the collaboration protocol: future significant Delivery Stories should receive
technical persona review at Plan time and again before handoff.

### 2026-07-14 — CV22.DS4 Deterministic Writes completed (Baton 4)

Closed CV22.DS4, the first writing stage of the TypeScript core strangler. Two
halves: deterministic write **parity** proven on copies of `memory.db` (never the
live database) under a backup gate and a frozen clock — reinforcement
(`log_access`/`log_use`), journey (`create_journey`/`set_project_path`), and
identity (`set_identity`/`update_identity_metadata`) via a reusable state-diff
harness (TS1, US1, US2, US3) — then **live CLI-write routing** on the Pi front door
(US4 `identity set`, US5 `journey set-path`).

US4 opened the first sanctioned live-write seam (`openDatabaseForWrite`), which the
copy guard had forbidden, failing closed without a hash-verified backup; it added
Python-matching id/now generation (`uuid4().hex[:8]`, microsecond ISO-`Z`). US5
added `normalizeProjectPath` matching Python's `Path.expanduser().resolve()`. Scope
was narrowed honestly where the terrain required it: `identity edit` is interactive
(`$EDITOR`) and stays on Python, and journeys have no `create` CLI, so routing
covers `identity set` and `journey set-path`.

Validation: the parity harness (synthetic goldens in CI + redacted real-DB-copy
probes), routing/handler unit tests, spawn E2E writes against DB copies, and live
dogfood confirmations on a dev-DB copy. CI green across TS + Python 3.10/3.12.

Carried follow-ups (not DS4 story work): the production `mm-identity`/`mm-journey`
skill cutovers stay dormant until dev-runtime dogfooding is accepted, and
reinforcement-write routing lands with CV22.DS5 (it fires inside the Python search
path). Baton 4 (Vinícius) is complete; CV22.DS5 (External-API Commands) is the next
baton boundary and leans to Alisson per the collaboration strategy.

### 2026-07-12 — Git network timeout fix for release promotion (maintenance)

Fixed the defect surfaced during the v0.30.1 promotion: `_run_git` in
`cli/runtime.py` used one 2-second timeout for every git subprocess, so
`release-promote --push` reported failure while the tag push had actually
landed on the remote. Local inspections (status, rev-parse, branch) keep the
tight 2-second default; network operations — `_git_push_ref`, `_git_fetch`,
and the release-notes fetch — now use a 120-second network timeout. Covered
by six focused unit tests, including a guard asserting the network timeout
stays meaningfully larger than the local one. Maintenance work; rides the
next release boundary.

### 2026-07-12 — CV9.E2.S6 Runtime state home containment completed

Contained all user-scoped runtime state inside the resolved mirror home. A field investigation found the homes root (`~/.mirror-minds`) accumulating live state: an orphan production `memory.db` (190 conversations bulk-imported in a 22-second burst on 2026-06-15 with no resolvable home), a live root `memory_dev.db` holding this repository's development sessions (the development and test environments bypassed the mirror home entirely — pre-CV4 flat-layout semantics), the Pi `mirror-logger.log`, bootstrap locks, and a `backups/` directory. The same split let one session straddle two databases — extension state in `<home>/memory.db`, session registration in the root `memory_dev.db` — which caused the 2026-07-12 wrong-session export incident.

The fix separates the two axes `config.py` had entangled: the runtime directory is the resolved mirror home for **every** `MEMORY_ENV`; the environment selects only the database name. Explicit `MEMORY_PROD_DIR`/`MEMORY_DIR`/`DB_PATH` overrides keep winning. Unconfigured resolution fails loudly (`MirrorHomeNotConfiguredError`, one-line actionable hint, exit 2) instead of silently writing to the homes root — the rule that would have prevented the June-15 orphan on day one. Extension dispatch resolves through the shared `db_path_for_home()` mapping, the Pi logger writes to `<mirror home>/mirror-logger.log` (homes root retained only as the bootstrap error channel; TD-001 scope note added), and `runtime diagnose` reports `legacy_root_runtime_state` findings with a manual relocation route in REFERENCE.md. Relocation of existing root artifacts is deliberately manual; histories are never merged automatically. The containment decision is recorded in [Decisions](../project/decisions.md#runtime-state-is-contained-in-the-mirror-home-for-every-environment).

Validation: TDD (containment matrix red → green); full unit+integration suite green; ruff check/format clean; mypy 111 errors vs 119 pre-change baseline (net −8); isolated smoke proved a dev-env run writes only under the temporary mirror home and an unconfigured run refuses with exit 2 and zero root writes; live `runtime diagnose` reported all seven real root artifacts; Navigator validated manually and confirmed.

### 2026-07-08 — CV9.E2.S5 Backup destination resolution & `BACKUP_DIR` demotion completed

Hardened how `python -m memory backup` decides where an archive goes. The destination policy used to live inside `backup()` as a nested conditional that read `os.environ["BACKUP_DIR"]` and `config.BACKUP_DIR`, which made the destination untestable without env manipulation (a developer's personal `.env` `BACKUP_DIR` leaked into the suite — green in CI, red locally), surprising (a process-global env silently outranked an explicit `mirror_home`), and multi-user-unsafe (one shared folder, colliding `memory_{timestamp}.zip` names).

Tier 1 extracts a pure `resolve_backup_dir()` with explicit precedence — explicit path > `mirror_home/backups` > global default — that reads no environment or global config; `backup()` delegates to it. Tier 2 demotes `BACKUP_DIR`: `backup()` no longer consults it, redirection becomes an intentional per-invocation `--backup-dir` flag, and when `BACKUP_DIR` is still set in the environment the CLI prints a deprecation warning and writes under the mirror home instead of silently redirecting. The now-unused `config.BACKUP_DIR` constant was removed. This behavior change is deliberate and recorded in [Decisions](../project/decisions.md#backup_dir-is-demoted-redirection-becomes-an-explicit-per-invocation-choice).

Validation: TDD'd the resolver and CLI (red → green); focused backup, runtime, web-operations, web-server, and main-dispatch suites pass; the earlier web/runtime backup failures that this class of leak caused are now green because `backup()` no longer reads the ambient env. Full suite, ruff, and format gates green before the release boundary.

### 2026-07-07 — CV22.DS2.US3 journeys & memory listing parity completed — CV22.DS2 closed

Closed the second Baton 2 slice and, with it, CV22.DS2 — the read-only deterministic foundation of the TypeScript core. US3 ports the last two read surfaces, split by nature. Journey listing is pure logic over `journey` identity rows: `ts/src/journey/journeyOptions.ts` reproduces `JourneyService.list_journey_options` + `_sort_journey_options` (name from the first content line, status via `**Status:**` regex, parent from metadata JSON, then a stable `(status != 'active', name.lower())` roots-then-children sort), validated by a committed golden driven by the real oracle. Memory listing is a database-seam SQL read: `ts/src/memory/listing.ts` reproduces `Store.list_recent_memory_summaries` (dynamic `WHERE` + `ORDER BY created_at DESC LIMIT`) and `count_memories_by_type` as a query builder + row→summary mapper, with the sort pushed down to SQLite. Per the agreed option B, CI covers the query builder and mapper without a database and the listing *ordering* is proven against a copied DB in the reusable harness.

The reusable real-DB-copy harness now carries four command families — `search`, `detect-persona`, `journeys`, and `memory-listing` — redacted by default. `evaluateJourneyProbes` replays the pure journey logic; `evaluateListingProbes` opens the copied DB read-only through the `node:sqlite` seam and runs the TS read model over it, comparing ordered ids plus a `count_by_type` cross-check. The portable demo DB now seeds synthetic journeys (with hierarchy) and diversified memory types/layers/journeys so the listing filter probes demonstrably narrow. The CI determinism gate regenerates all three synthetic goldens.

Validation: `npm run typecheck`, `npm run lint`, and `npm test` passed in `ts/` with 53 tests (up from 35). All three goldens regenerate deterministically (`git diff --exit-code` clean), production TS source keeps `node:sqlite` isolated to `ts/src/db/database.ts`, and `git diff --check` passed. The portable end-to-end route (`generate_demo_memory_db.py` → `real_db_copy_parity.py --source-db tmp/parity/demo-memory.db`) passed every section: search 5/5, detect-persona 4/4, journeys 1/1, memory-listing 6/6 (by_type→1, by_layer→4, by_journey→4, four distinct types), all redacted, no live database touched. Navigator validated locally. CV22.DS2 is closed; the Baton 2 plateau is recorded and handed to Alisson for CV22.DS3 (Pi TS front door).

### 2026-07-07 — CV22.DS2.US2 `detect-persona` parity completed

Ported the pure Python router `IdentityService.detect_persona` into the durable TypeScript core as the first Baton 2 slice (Vinícius) of the CV22 collaboration strategy. The new `ts/src/persona/detectPersona.ts` reproduces `_normalize_routing_text` and the routing decision exactly: lowercase/hyphen/underscore/punctuation normalization, single-word keyword token membership versus multi-word keyword raw-substring matching (including keywords that become multi-word after normalization, e.g. `savings-plan` → `savings plan`), the `hit_count >= threshold` gate, and the `(-score, key)` tie-break. Because the router reads no clock and no embeddings, parity is exact behavioral equality (persona keys, hit-count scores, match type) rather than the ordered-id-with-drift metric `search` uses, so the golden contract freezes nothing.

A new `ts/parity/generate_persona_golden.py` drives the real oracle over synthetic personas into a committed golden whose probes exercise every branch (multi-hit, hyphenated-keyword substring, punctuation normalization, ties, single-hit threshold boundary, no-match, empty-after-normalization). The reusable real-DB-copy harness (TS3) was extended to cover a second command family: `evaluatePersonaProbes`, a `== detect-persona ==` report section, persona rows/probes read from the copied DB, and synthetic personas seeded into the portable demo DB — all redacted by default. The CI determinism gate now regenerates both goldens.

Validation: `npm run typecheck`, `npm run lint`, and `npm test` passed in `ts/` with 35 tests (up from 21). Both synthetic goldens regenerate deterministically (`git diff --exit-code` clean), production TS source keeps `node:sqlite` isolated to `ts/src/db/database.ts`, and `git diff --check` passed. The portable end-to-end route (`generate_demo_memory_db.py` → `real_db_copy_parity.py --source-db tmp/parity/demo-memory.db`) passed with 5/5 search probes and 4/4 detect-persona probes matching, evidence redacted, no live database touched. Navigator validated locally.

### 2026-07-05 — CV22.DS2.TS3 reusable real-DB-copy parity harness completed

Paid the validation debt carried from CV22.DS2.US1 by turning the local real-DB-copy parity route into a reusable, privacy-conscious harness. The new route generates a public synthetic Mirror `memory.db` with real schema/FTS/embeddings/access logs, copies any explicit source DB into ignored `tmp/` storage before validation, verifies Python-vs-TS ordered parity through the TS ranker, and emits redacted evidence by default: probe labels, result counts, hashes, and pass/fail only. The CV22 collaboration strategy now tells Vinícius how to reproduce the route without Alisson's private filesystem.

Validation: `npm run typecheck`, `npm run lint`, and `npm test` passed in `ts/` with 21 tests. The portable harness route passed using `uv run python ts/parity/generate_demo_memory_db.py --out tmp/parity/demo-memory.db` followed by `uv run python ts/parity/real_db_copy_parity.py --source-db tmp/parity/demo-memory.db`. Generated DBs and fixtures stayed under ignored `tmp/` storage, and `git diff --check` passed.

### 2026-07-05 — CV22.DS2.US1 `search` command parity completed

Promoted the DS1 hybrid-search parity spike into the durable TypeScript core. The new `ts/src/search/ranker.ts` reproduces Python `MemorySearch.search` scoring over frozen inputs: semantic cosine, recency, honest reinforcement, manual relevance, ordinal lexical signal, stable score ordering, MMR deduplication, and limit handling. The golden-corpus generator now emits the full replay surface needed by the TS verifier, including lexical/content, use/relevance/access signals, timestamps, embeddings, frozen query embedding, weights, and MMR config.

Validation: `npm run typecheck`, `npm run lint`, and `npm test` passed in `ts/` with 19 tests. Synthetic golden regeneration is deterministic after the schema update, production TS source keeps `node:sqlite` isolated to `ts/src/db/database.ts`, and `git diff --check` passed. Real-DB-copy parity passed across five probes against `tmp/parity/memory.search-parity.db`, copied from `/Users/alissonvale/.mirror-minds/mirror-dev/memory.db`, with Python and TS ordered ids matching exactly. Carried debt: the real-DB-copy parity route currently lives as local ignored `tmp/` scripts; before closing CV22.DS2 or during the next read-only parity stories, decide whether to promote it into a reusable documented harness.

### 2026-07-04 — v0.29.3 Pi External-Skill Discovery Fix prepared

Prepared the patch release boundary for the Pi external-skill discovery fix. On the `~/.mirror-minds` home layout the Pi logger extension hardcoded the legacy `~/.mirror` root and never loaded the per-workspace `.env`, so it read a non-existent catalog and — because runtime extensions fail quietly — silently exposed zero installed external skills. The extension now replicates the Python core's `resolve_mirror_home` contract (shell env > upward `.env` walk > single-catalog auto-scan, `~/.mirror-minds` preferred with legacy `~/.mirror` fallback), returning null on multi-home ambiguity instead of guessing. The resulting cross-language resolution duplication is recorded as accepted, tracked debt (TD-001) with an explicit revisit trigger, and the Gemini smoke test's production-DB guard was hardened to resolve the DB path through the core so it protects the database the workspace actually uses.

Validation: CI green on `main` at the fix commit (`ed81ed9`); Claude plugin regenerated from the bumped version and drift check clean. Stable promotion, tag creation, push, and GitHub Release publication remain separate explicit gates.

### 2026-07-02 — v0.29.2 Ariad Builder Flow Refinement prepared

Prepared the patch release boundary for Ariad Builder flow refinement after closing RS001 Refinement Surfaces Improvements and RS003 Ariad Delivery Builder Experience Adjustments. The release adds persisted RS/CR display codes, simplifies Refinement and Delivery surfaces, separates raw `ROADMAP_SNAPSHOT` from narrative `PROJECT_POSITION`, centralizes artifact materialization reporting, folds Delivery Coherence into Done, clarifies validation/debt/Done handoffs, and includes development/test status-line environment orientation.

Validation: focused Builder and CLI build tests passed; ruff and format checks passed; focused mypy on touched Builder/runtime modules passed; `git diff --check` passed. Full-project `uv run mypy src` was compared against a clean HEAD worktree and confirmed to have identical preexisting diagnostics, with no new mypy errors introduced by this release.

### 2026-06-25 — GitHub Release publication added to release process

Published the GitHub Release for `v0.29.1 — Windows Compatibility Hardening` from the committed release note and marked it as the latest repository release. The release process now explicitly treats GitHub Releases as the public repository-facing publication surface layered on top of the same Git tag that drives the stable updater channel.

Validation: `gh release create v0.29.1 --latest` succeeded and `gh release view v0.29.1` reports the published release URL. Process docs and command reference now include GitHub Release publication after stable promotion and green CI.

### 2026-06-25 — v0.29.1 Windows Compatibility Hardening prepared

Prepared the patch release boundary for Windows compatibility hardening after homologating the self-update path on the `lucas-vidal` staging mirror. The release preserves Windows-safe Claude and plugin skill directories, UTF-8 runtime output, explicit backup-gated mojibake repair, extension legacy skill cleanup, and cross-platform path rendering without changing user-facing command names.

Validation: PR #24 was merged after local focused tests, full unit tests, ruff, plugin drift check, focused mypy on touched modules, and GitHub Actions passed. Staging self-update on `~/.mirror-minds/lucas-vidal` using `~/mirror-staging` passed before preparing this release boundary. Stable promotion, tag creation, and push remain separate gates.

### 2026-06-23 — CV22.E2.S1 TS package scaffold & driver seam completed

Stood up the real TypeScript core at `ts/` — the durable skeleton the rest of CV22 builds on, and the first artifact of the database-seam strangler after the E1 parity spike. The package is `type: module`, `private`, `engines.node >= 24`, and runs `.ts` directly (no build step): `tsc --noEmit` typechecks with `erasableSyntaxOnly` so only erasable TS is allowed, Biome 2.5.1 (recommended preset) formats and lints, and the built-in `node:test` runner drives tests — zero runtime dependencies, matching the lean local-first ethos. All choices were settled first and recorded in the [CV22 scaffolding decision](../project/decisions.md#cv22-typescript-core-scaffolding-nodesqlite-single-ts-package-node-24-biome).

The one piece of behavior is the **driver seam** (`src/db/database.ts`): the only module allowed to import `node:sqlite`, exposing a small `Database`/`PreparedQuery` interface (`openDatabaseReadOnly` → `prepare`/`all`/`get`/`close`). Isolating the driver keeps a later swap to `better-sqlite3` cheap (low coupling). The seam normalizes `node:sqlite`'s null-prototype rows to plain objects so row shape is driver-independent and predictable. No Mirror command is ported yet — `search`, `detect-persona`, journeys, and memory listing arrive in E2.S2–S5 on top of this foundation, keeping the scaffold small and one-session verifiable.

Validation: TDD'd the seam (red → green); `typecheck`, `lint`, `node:test` (3/3), and `format` all green; `npm ci` installs from the committed lockfile; `node:sqlite` confirmed to be imported in exactly one file; `git diff --check` clean; `node_modules` git-ignored. A new Node-24 job was added to `.github/workflows/tests.yml` alongside the unchanged Python matrix, and a contributor-facing `ts/README.md` documents requirements, commands, and the driver-seam convention. The Navigator validated the skeleton locally. The pre-existing `test_welcome.py` and web-backup Python failures were confirmed unrelated (they fail on a clean tree with all CV22 changes stashed) and recorded in the story test-guide rather than treated as green.

### 2026-06-21 — CV21.E2.S2 Mirror MCP server completed

Built the Mirror MCP server (`python -m memory mcp`) as a zero-dependency, hand-rolled stdio JSON-RPC 2.0 surface (decision D1 Option B), keeping the lean local-first core intact rather than pulling the official SDK's 18-package tree. The server implements the tools-only subset (`initialize`, `notifications/initialized`, `tools/list`, `tools/call`, `ping`) with a pure `handle_message` dispatch wrapped by a thin stdio loop; diagnostics go to stderr so stdout stays a clean protocol channel. Seven read + on-demand-context tools call the `MemoryClient` façade in-process (layer model `mcp → services`): `mirror_context` (side-effect-free identity, deliberately not `skills.mirror.load`), `list_journeys`, `journey_status`, `search_memories`, `list_conversations`, `recall_conversation`, `detect_persona`. Writes are out of scope by design. The plugin generator now declares the server as an `mcpServers` entry in the manifest, so the canonical package carries it.

Validation: 18 new MCP tests (protocol dispatch + tool handlers, incl. a `mirror_context` no-mutation assertion), drift guard green, `claude plugin validate` passes, mypy clean on the new module. A real stdio round-trip (initialize → tools/list → tools/call) verified end-to-end, and the isolated `scripts/smoke_mirror_mcp.sh` passes leak-free across runs. The contract/REFERENCE docs are intentionally deferred to E2 close (after S3 statusLine and S4 reference smoke).

### 2026-06-21 — CV21.E2.S1b Claude skill parity completed

Authored Claude-tuned versions of the four formerly Pi-only skills (`discard`, `explore`, `soul`, `update`) into `.claude/skills/`, bringing the canonical plugin to full 25-skill parity with the Pi runtime. Applied the established `.pi`→`.claude` tuning derived from existing skill pairs: `mm:` invocation tokens, Claude-only usage blocks, English-only copy (translating Pi's Portuguese triggers), and Claude runtime semantics — `mm:discard` uses `--interface claude_code` (the dispatch is interface-parameterized), and `mm:soul` notes that session ids are hook-owned rather than passing a Pi `--session-id`. Mode-skill contract surfaces (required-surface rendering, Explorer/Soul → Builder boundaries) carried over unchanged. Regenerating the plugin picked the four up automatically (no hardcoded count).

Also hardened `scripts/smoke_claude_plugin.sh`: the S1 production-DB checksum guard false-failed when a live Mirror session wrote to its own production DB during the test window. The guard now asserts that the run's unique session id and message never appear in any production DB — a stronger, non-flaky isolation proof (verified leak-free and stable across repeated runs).

Validation: 11 plugin tests (drift guard + skill-set parity now at 25), `claude plugin validate` passed, English-only content confirmed, and the smoke test passed leak-free across three consecutive runs. Standalone `.claude/` now also carries 25 skills, closing its own gap.

### 2026-06-21 — CV21.E2.S1 Claude plugin conversion completed

Converted Mirror's standalone Claude integration into the canonical Claude-format plugin at `plugins/mirror-mind/` — the package CV21 propagates to the other runtimes. A new generator (`src/memory/plugins/claude.py`, driven by `scripts/build_claude_plugin.py`) materializes the manifest and the 21 Claude-tuned skills from `.claude/skills/` (the runtime-correct source — a diff proved the `.pi` and `.claude` skill bodies are independently tuned, not token-variants), normalizing two skills' lowercase `skill.md` to `SKILL.md`. Four plugin-relative hooks (`${CLAUDE_PLUGIN_ROOT}`, installed-`memory` contract) reproduce the SessionStart/UserPromptSubmit/SessionEnd lifecycle. A drift-guard test fails CI if the committed plugin diverges from `.claude/skills/`.

Decisions (D1–D5): dedicated `plugins/mirror-mind/`; skills generated from `.claude/skills/` with drift guard; ship the 21 existing Claude skills now (the 4 Pi-only skills become sibling story S1b); standalone `.claude/` untouched; hooks assume an installed `python -m memory`.

Validation: 11 focused plugin tests, ruff, format, mypy, and diff checks passed; `claude plugin validate` passed; the isolated smoke test fired all three hooks, logged a user message with `interface='claude_code'` to a sandboxed DB, and left the production DB checksum unchanged; Navigator validated `claude plugin validate` in an isolated `CLAUDE_CONFIG_DIR`. Two latent standalone bugs were documented (lowercase `skill.md` ×2; dangling `mm:save` reference); the plugin auto-fixes the casing. MCP (S2) and `statusLine` (S3) remain.

### 2026-06-17 — v0.29.0 Ariad Refinement Workbench prepared

Prepared the DS6 release boundary as `v0.29.0 — Ariad Refinement Workbench`. The release bumps package metadata, adds the narrative release note, updates the release index and project briefing, and names DS7 Release And Push Policies as the next Builder governance horizon. Push, tag, stable promotion, and publication remain separate hard gates.

### 2026-06-17 — CV20.DS6 Refinement Workbench And Flow completed

Closed the aggregate Refinement Workbench And Flow delivery story. Builder now supports Ariad Refinement Work as a first-class field outside roadmap Delivery: Builder Home shows Delivery and Refinement fields, Workbench storage persists Refinement Stories and Change Requests, Navigator can compose and pull an RS, traverse CR cycles, review/coherence-check/close an RS, and reset sandbox Workbench state.

Validation: all DS6 child stories completed with focused automated checks and Navigator validation on `sandbox-pet-store`. Aggregate DS validation, debt review, coherence, and done artifacts were recorded. Push and release remain separate hard gates.

### 2026-06-17 — CV20.DS6.US5 Close A Refinement Story completed

Completed the RS-level closure slice for Ariad Refinement Work. Builder now guards RS review/coherence/close against the wrong active story or an active CR, refuses to close an RS with unfinished CRs, records RS close surfaces with explicit closure record, clears active Refinement cursor state after close, and preserves CR outcome notes.

Validation: focused Builder and CLI tests passed; ruff, format check, mypy, and diff checks passed. Navigator validation through Mirror/Builder natural language on `sandbox-pet-store` created an RS/CR, traversed the CR to done, reviewed and coherence-checked the RS, closed it, and confirmed Builder Home no longer showed active Refinement Work while Delivery remained unpulled.

### 2026-06-17 — CV20.DS6.US4 Traverse Change Request Cycles completed

Completed the Navigator-facing CR traversal slice on top of the Refinement flow runtime. `REFINEMENT_FLOW_EVENT` surfaces now expose current CR phase, file-mutation boundary, and next conversational move; `/mm-build` guidance now enforces explicit phase order and implementation authorization for CR work.

Validation: focused Builder and CLI tests passed; ruff, format check, mypy, and diff checks passed. Navigator validation through Mirror/Builder natural language on `sandbox-pet-store` traversed a CR through select, confirm, plan, explicit implementation evidence, validation evidence, and done note, with visible Ariad surfaces and no Delivery Work pulled.

### 2026-06-17 — CV20.DS6.TS2 Refinement Flow Runtime completed

Completed the runtime substrate for active Refinement Work. Builder now supports stateful CR transitions from select through done note, RS review/coherence/close transitions, `REFINEMENT_FLOW_EVENT` surfaces, active CR visibility in Builder Home, and natural-language routing guidance for Refinement flow commands. Review and Coherence remain non-mutating; required changes must become CRs or future work.

Validation: focused storage, builder, and CLI tests passed; ruff, format check, mypy, and diff checks passed. Sandbox validation reset `sandbox-pet-store`, traversed a full runtime CR/RS flow, rendered nine `REFINEMENT_FLOW_EVENT` surfaces, and confirmed Builder Home returned to active RS/CR none while Delivery remained unpulled.

### 2026-06-17 — CV20.DS6.US3 Pull A Refinement Story completed

Completed the Refinement Work entry slice. Builder can now pull a composed Refinement Story into active Refinement Work, render `REFINEMENT_STORY_PULLED`, persist active RS cursor state with active CR left empty, and show the active RS on later Builder Home activation. The sandbox reset helper now clears Workbench RS/CR/cursor state for clean dogfooding runs.

Validation: focused storage, builder, and CLI tests passed; ruff, format check, mypy, and diff checks passed. Navigator validation through Mirror/Builder natural language on `sandbox-pet-store` created a contextual RS and CR, pulled the RS, and confirmed Builder Home showed active RS while leaving active CR empty and Delivery work unpulled.

### 2026-06-17 — CV20.DS6.US2 Compose A Refinement Story completed

Completed the first Navigator-facing Refinement composition slice. Builder now supports creating Refinement Stories, capturing Change Requests, attaching CRs to RSs, and rendering `CHANGE_REQUEST_CAPTURED` and `REFINEMENT_STORY_OVERVIEW` Ariad surfaces without pulling an RS or starting CR lifecycle work. `/mm-build` guidance now routes natural-language capture/composition prompts to the Workbench commands and preserves marked surface rendering.

Validation: focused storage, builder, and CLI tests passed; ruff, format check, mypy, and diff checks passed. Navigator validation through Mirror/Builder natural language on `sandbox-pet-store` created an RS, captured a CR into it, showed the RS overview, and confirmed Builder Home durable counts increased without lifecycle execution.

### 2026-06-17 — CV20.DS6.TS1 Workbench Storage Model completed

Completed the durable storage substrate for Ariad Refinement Work. Mirror now creates dedicated Builder Workbench tables for Refinement Stories, Change Requests, and refinement cursors, exposes them through `BuilderWorkbenchStore` on the main `Store` facade, and provides Builder-domain helpers for snapshots and basic RS/CR creation/association. Builder Home now reports Workbench storage as implemented with durable RS/CR counts while preserving the no-execution activation boundary.

Validation: focused migration, storage, builder, and CLI tests passed; ruff, format check, mypy, and diff checks passed. Sandbox validation with `sandbox-pet-store` confirmed Builder Home shows `workbench storage: implemented`, empty durable counts, and no lifecycle work executed.

### 2026-06-17 — CV20.DS6.US1 Builder Home Work Fields completed

Completed the first Refinement Workbench slice. Ariad-adopted Builder activation now renders a `BUILDER_HOME` surface before roadmap and pull-candidate surfaces when a journey has no active item. The home surface shows the current Delivery field, a nascent Refinement field, honest Workbench storage status, seed Change Request count, available moves, and the no-execution activation boundary. The Pi Builder skill contract was tightened so marked Ariad surfaces are rendered before commentary.

Validation: focused Builder unit/CLI tests, ruff, format check, mypy, and diff checks passed. Navigator validation with `sandbox-pet-store` confirmed `BUILDER_HOME`, `ROADMAP_SNAPSHOT`, and `PULL_CANDIDATES` render in order with Delivery and Refinement visible and no lifecycle work executed.

### 2026-06-17 — CV20 Refinement Workbench path planned

Added CV20.DS6 Refinement Workbench And Flow as the next Builder Mode Evolution story after Delivery Story Level Lifecycle. The roadmap now positions Refinement Work before release/push governance, with Workbench, Refinement Stories, Change Requests, CR cycles, and RS-level review/coherence/close as the planned runtime shape. Existing planned CV20 delivery stories were renumbered so Release And Push Policies moves to DS7, Debt Ledger And Refactor Loop to DS8, Method Preferences And Overrides to DS9, and Builder Documentation And Migration to DS10.

Validation: documentation-only roadmap change; `git diff --check` passed.

### 2026-06-16 — v0.28.0 Ariad Delivery Story Lifecycle prepared

Closed CV20.DS5 Delivery Story Level Lifecycle as a release boundary. Builder now supports `delivery_story` as a Navigator-facing Ariad flow unit with aggregate DS Plan, Validation, Debt Review, Coherence, and Done checkpoints while preserving child User/Technical Stories as traceable work packages. DS-level lifecycle artifacts now materialize at canonical roadmap package paths, and Navigator-facing Ariad surfaces for resume, pull candidates, flow-unit selection, DS Plan, and DS closure render with the visual card grammar.

Validation: focused Builder unit/CLI tests passed; ruff, format, mypy, and diff checks passed. Sandbox/Pi validation confirmed that Delivery Story flow creates `plan.md`, `validation.md`, `review.md`, `coherence.md`, and `done.md` in the canonical DS package and no longer requires child-story Navigator closure for aggregate DS Done.

### 2026-06-16 — Windows UTF-8 repair command integrated

Diagnosed a local Windows encoding issue where several Mirror journey descriptions and context snippets appeared as mojibake (`Ã©`, `Ã§`, `Ã£`) after runtime compatibility updates. Confirmed the current CLI already prefers UTF-8 stdio; the remaining issue was historical text persisted incorrectly in SQLite. Backed up the production memory database, repaired the local reversible rows, then added `python -m memory repair-encoding` as an explicit dry-run/apply command with backup before mutation. Documented the policy as user-data repair rather than automatic migration. This is runtime hardening, not a retroactive release boundary.

Validation: local production DB scan ended with `pending reversible mojibake: 0`; command/unit tests cover Latin-1 and Windows-1252 repairs, safe handling of `Âncora`, DB scan/apply, and top-level CLI dispatch.

### 2026-06-14 — v0.27.0 Ariad Builder Lifecycle Runtime prepared

Closed CV20.DS4 Story Lifecycle Runtime as a release boundary. Builder now supports the complete Ariad happy path from Pull through Done with deterministic surfaces, method-level surface transport, story packages, hard Plan/Validation/Review/Coherence/Done gates, conservative higher-autonomy cadence, and repeatable sandbox dogfooding. Release notes for `v0.27.0 — Ariad Builder Lifecycle Runtime` were prepared.

Validation: focused Builder method/lifecycle/cursor/CLI tests passed with `118 passed`; ruff, format, mypy, and diff checks passed before release-preparation commit.

### 2026-06-14 — v0.26.2 Web Conversation Bulk Actions prepared

Prepared emergency patch `v0.26.2 — Web Conversation Bulk Actions`. The main web Conversations view now exposes selected bulk maintenance: each row can be selected, selected conversations can be assigned to an existing journey in one click, and selected conversations can be deleted after explicit confirmation. The implementation reuses the existing safe bulk assignment and deletion APIs and keeps the existing Unassigned conversations maintenance flow intact.

Validation: `uv run pytest tests/unit/memory/web/test_server.py -q`, `uv run ruff check src/memory/web tests/unit/memory/web`, `uv run ruff format --check src/memory/web tests/unit/memory/web`, and `git diff --check` passed before release-candidate commit.

### 2026-06-10 — CV20 Ariad planning lifecycle hardened

Reworked DS4 planning around methodological consistency instead of a narrow Plan gate. Ariad method data now declares `expand`, work item implementability, and cadence profiles; Delivery Stories always expand into User/Technical Stories before Plan. Builder runtime now persists active item title/level/cadence/granularity metadata, automatically prepares and expands pulled Delivery Stories, materializes story packages (`index.md`, `plan.md`, `test-guide.md`) for implementable stories, and supports deterministic Plan approval before implementation is allowed.

Validation: focused Builder method, lifecycle, cursor, CLI, surface, ruff, format, and mypy checks passed.

### 2026-06-10 — CV20 Ariad lifecycle contracts added

Added phase-specific Ariad lifecycle contracts to the Builder method DSL. `ContractDefinition` now lets Ariad declare Pull, Prepare, Plan, Implement, Validation, Debt Review, Coherence, and Done rules as method data, including E2E placement across Plan/Implement/Validation and story-scoped/TDD implementation expectations. Method inspection now surfaces contracts, and Ariad docs were synced in `/Users/alissonvale/Code/ariad/docs/delivery/story-lifecycle.md`.

Validation: focused method-definition, Ariad fixture, and CLI build tests passed; ruff, format, and mypy passed.

### 2026-06-10 — CV20 Ariad roadmap inspection, pull, and prepare added

Implemented the first DS4 lifecycle slice. Ariad-adopted journeys can now show the roadmap field with `ROADMAP SNAPSHOT` plus pull candidates, use method-declared surface routing, pull a candidate into active Delivery Work with `Delivery Story Identified` grammar, and prepare the pulled item with `Prepare Field Reading` grammar. Builder load now shows roadmap/candidates for Ariad journeys with no active item while preserving base Builder behavior for non-Ariad journeys. A reset script was added for the sandbox fixture at `/Users/alissonvale/Code/mirror-dev/scripts/reset_sandbox_pet_store.py`, with wrapper `/Users/alissonvale/reset-sandbox-pet-store.sh`.

Validation: focused lifecycle, pull-candidate, resume, and CLI build tests passed; ruff, formatting, and mypy passed. Pi/Mirror validation with `sandbox-pet-store` passed for roadmap activation, Pull, and Prepare. Ariad visual grammar was updated in `/Users/alissonvale/Code/ariad/docs/delivery/visual-grammar.md` with `Prepare Field Reading`.

### 2026-06-10 — CV20 Builder resume surface added

Implemented CV20.DS3 Builder Resume Surface. Builder now composes Ariad adoption state, runtime delivery cursor state, and compact roadmap position into a resume surface during `memory build load` for adopted journeys. Pi/Mirror validation with `sandbox-pet-store` showed `■ BUILDER RESUME`, method `ariad`, resumability, cursor fields, allowed next actions, and preserved the boundary that no story lifecycle work runs during load.

Validation: focused Builder resume tests and CLI build tests passed with `51 passed`, plus focused `uv run ruff check`, `uv run ruff format --check`, and `uv run mypy src/memory/builder src/memory/cli/build.py`.

### 2026-06-10 — CV20 Ariad initial delivery cursor sync added

Implemented CV20.DS2.TS2 Initial Delivery Cursor Sync and closed CV20.DS2 Ariad Adoption. Builder now persists an initial delivery cursor in SQLite runtime state through `memory build sync-cursor --method ariad`, using `__builder_delivery_cursor__:<journey>` metadata. The cursor records the adopted method, no active item, no active checkpoint, no pending confirmation, and `last_delivery_event=template_preparation`, preserving the boundary that no story lifecycle work is executed.

Validation: `uv run pytest tests/unit/memory/builder/test_delivery_cursor.py tests/unit/memory/cli/test_build.py tests/unit/memory/builder/test_method_adoption.py`, focused `uv run ruff check`, focused `uv run ruff format --check`, `uv run mypy src/memory/builder src/memory/cli/build.py`, and CLI smoke with `sandbox-pet-store` passed.

### 2026-06-10 — CV20 Ariad template preparation added

Implemented CV20.DS2.US2 Adoption Template Generation. Builder method definitions now declare templates through `TemplateDefinition`, Ariad declares its adoption/readiness templates as method data, and `memory build prepare-templates --method ariad` prepares missing files for an adopted journey while preserving existing files. The Pi Builder skill routes natural-language template preparation requests to the contained command.

Validation: `uv run pytest tests/unit/memory/builder/test_template_generation.py tests/unit/memory/cli/test_build.py tests/unit/memory/builder/test_method_adoption.py tests/unit/memory/builder/test_method_definition.py tests/unit/memory/builder/test_ariad_method.py`, focused `uv run ruff check`, focused `uv run ruff format --check`, `uv run mypy src/memory/builder src/memory/cli/build.py`, and Pi/Mirror natural-language validation with `sandbox-pet-store` passed.

### 2026-06-10 — CV20 Ariad adoption command added

Implemented CV20.DS2.US1 Adopt Ariad For A Journey. Builder can now adopt Ariad for an explicit or active Builder journey through `memory build adopt --method ariad`, persist the adopted method using the runtime method state helper, and report adopted Ariad through method inspection. The Pi Builder skill routes natural-language adoption requests to the contained command. Validation passed in Pi/Mirror using the `sandbox-pet-store` journey: adoption reported Ariad as adopted, follow-up inspection showed `adopted method: ariad`, and no templates, delivery cursor, or story lifecycle were executed.

Validation: `uv run pytest tests/unit/memory/cli/test_build.py tests/unit/memory/builder/test_method_adoption.py tests/unit/memory/builder/test_ariad_method.py tests/unit/memory/builder/test_method_definition.py`, focused `uv run ruff check`, focused `uv run ruff format --check`, `uv run mypy src/memory/builder src/memory/cli/build.py`, CLI smoke for `build adopt` and `build inspect-method`, and Pi/Mirror natural-language validation passed.

### 2026-06-10 — CV20 runtime method adoption state added

Implemented CV20.DS2.TS1 Runtime Method State Sync. Builder now has state helpers to record, read, and clear the method adopted by a journey using explicit runtime-session state keyed by journey. The slice is internal substrate only: no adoption command, Pi natural-language route, template generation, delivery cursor, or lifecycle execution was introduced.

Validation: `uv run pytest tests/unit/memory/builder/test_method_adoption.py tests/unit/memory/cli/test_build.py`, focused `uv run ruff check`, focused `uv run ruff format --check`, and `uv run mypy src/memory/builder src/memory/cli/build.py` passed.

### 2026-06-10 — CV20 Method DSL Foundation completed

Completed CV20.DS1 Method DSL Foundation. Builder now has typed method-definition structures, a built-in Ariad `MethodDefinition` fixture, and read-only method inspection through `memory build inspect-method`. The Pi Builder skill now routes natural-language questions about which Builder method governs the active journey to the inspection command. Validation confirmed the journey-not-adopted path: `builder-mode-evolution` reports no adopted Builder method yet while listing Ariad as available, without executing adoption.

Validation: `uv run pytest tests/unit/memory/cli/test_build.py tests/unit/memory/builder/test_ariad_method.py tests/unit/memory/builder/test_method_definition.py`, focused `uv run ruff check`, focused `uv run ruff format --check`, `uv run mypy src/memory/builder src/memory/cli/build.py`, CLI smoke for `build inspect-method`, and Pi/Mirror natural-language validation passed.

### 2026-06-10 — v0.26.1 Soul Mode English Integration Copy packaged

Packaged `v0.26.1 — Soul Mode English Integration Copy`. Replaced Portuguese hard-coded Soul Mode integration prompts with English baseline copy in the Pi skill contract and aligned CV19 documentation. Confirmed identity integration section headings now use English defaults in code and tests: Self `New Incorporated Principles`, Shadow `New Hidden Needs Recognized`, Ego `New Operational Patterns Identified`, and Persona `New Participation Patterns Revealed`. This keeps Soul Mode consistent with Mirror Mind's English internal language until explicit localization exists.

Validation: `uv run pytest tests/unit/ tests/integration/ -m "not live" -q`, `uv run ruff check src tests`, `uv run ruff format --check src tests`, `git diff --check`, `uv run python -m memory runtime release-notes latest`, and `uv run python -m memory runtime release-notes v0.26.1` passed before release-candidate commit.

### 2026-06-09 — CV20 Ariad method fixture added

Implemented CV20.DS1.TS2 Ariad Method Fixture. Ariad is now represented as a built-in `MethodDefinition` with resolution layers, taxonomy, lifecycle, checkpoints, policies, surfaces, and open questions. The fixture preserves Ariad as declarative method data and does not introduce parser, registry, override resolution, adoption, resume, persistence, CLI inspection, or lifecycle execution behavior.

Validation: `uv run pytest tests/unit/memory/builder/test_ariad_method.py tests/unit/memory/builder/test_method_definition.py`, focused `uv run ruff check`, focused `uv run ruff format --check`, and `uv run mypy src/memory/builder` passed.

### 2026-06-09 — v0.26.0 Soul Mode Integration packaged

Packaged `v0.26.0 — Soul Mode Integration`. CV19 is now marked done, release notes were added, the release index was updated, and package metadata was bumped from `0.25.0` to `0.26.0`. The release includes Closing Rite, multi-layer Integration Proposal, explicit confirmation-only apply, additive identity content updates, atomic identity integration records, and the refined fruit-maturation/self-language contracts.

Validation: `uv run pytest tests/unit/ tests/integration/ -m "not live" -q`, `uv run ruff check src tests`, `uv run ruff format --check src tests`, `git diff --check`, `uv run python -m memory runtime release-notes latest`, and `uv run python -m memory runtime release-notes v0.26.0` passed before release-candidate commit.

### 2026-06-08 — Soul identity integrations made additive and atomic

Reworked confirmed Soul identity apply so integration no longer overwrites prompt-facing identity content. Added `identity_integrations` as an atomic record table, with each confirmed Soul integration preserving layer/key/content/origin/provenance metadata. `memory soul apply` now records the individual integration and appends the exact confirmed text under layer-specific sections: Self `New Incorporated Principles`, Shadow `New Hidden Needs Recognized`, Ego `New Operational Patterns Identified`, and Persona `New Participation Patterns Revealed`. Existing identity content is preserved by default.

Validation: `uv run pytest tests/unit/memory/cli/test_soul.py tests/unit/memory/services/test_soul.py -q`, focused `uv run ruff check`, focused `uv run ruff format --check`, and targeted `git diff --check` passed.

### 2026-06-08 — CV20 Builder method definition model added

Opened CV20 Builder Mode Evolution from the Ariad Builder DSL handoff and implemented CV20.DS1.TS1 Method Definition Model. Builder now has internal typed method-definition structures for method metadata, resolution layers, taxonomy, lifecycle events, checkpoints, policies, surfaces, and open questions, plus structural validation for duplicate ids and invalid references. This is model-only substrate: no Ariad fixture, parser, adoption command, runtime persistence, CLI inspection, or Builder load behavior changed.

Validation: `uv run pytest tests/unit/memory/builder/test_method_definition.py`, focused `uv run ruff check`, focused `uv run ruff format --check`, and `uv run mypy src/memory/builder` passed. Full-project `uv run mypy src/memory` was attempted and failed on pre-existing unrelated errors outside the Builder package.

### 2026-06-08 — Soul Self integration language made affirmative

Tightened Soul integration proposal guidance for Self material. Self proposals must be affirmative first-person principles adopted as practice, not possibility language. The contract now explicitly avoids `can`, `may`, `maybe`, or `need to` as the center of the Self statement, preferring language such as `I care for bonds without turning immediate availability into moral proof of love; my inner measure also belongs to care.`

Validation: documentation/skill-contract change; targeted `git diff --check` passed.

### 2026-06-08 — Soul fruit maturation lineage tightened

Tightened the Soul Mode skill contract so Fruit In Maturation thickens across turns instead of being replaced by the newest insight. The fruit should remain singular in form but plural in root: each revision synthesizes the current fruit with all new living elements that deepen the same fruit, while leaving out context, repetition, unrelated material, or unresolved open questions. Updated CV19.DS1 validation guidance to check that harvested fruit preserves lineage.

Validation: documentation/skill-contract change; targeted `git diff --check` passed.

### 2026-06-08 — CV19.DS3 and DS4 psyche proposal/apply implemented

Implemented Soul Mode psyche enrichment proposal and safe confirmed identity mutation. The former Integration Review was simplified into a multi-layer `☾ INTEGRATION PROPOSAL`: it now uses `origin` instead of `journal`, renders `proposal only — nothing changed`, and asks directly `Do you want to record it this way in your identity? Or we can adjust anything you want.` `memory soul propose self|shadow|ego|persona` remains available as a focused single-layer proposal/refinement surface. `memory soul apply self|shadow|ego|persona` writes identity only with `--confirm APPLY`, uses conservative default keys (`self/soul`, `shadow/profile`, `ego/behavior`), requires explicit persona keys, and renders a visible identity-updated card. Journey identity remains excluded. The Pi contract now asks the assistant to load current identity when possible, confirm exact target/content before apply, avoid overwriting longer identity documents with fragments, and use layer-specific language for Self, Shadow, Ego, and Persona proposals.

Validation: `uv run pytest tests/unit/memory/cli/test_soul.py tests/unit/memory/surfaces/test_soul.py -q`, focused `uv run ruff check` / `ruff format --check` on touched files, and targeted `git diff --check` passed. Full-repo validation remains deferred because unrelated parallel Builder files are present in the working tree.

### 2026-06-08 — CV19.DS2 Integration Proposal implemented

Implemented the Soul Mode Integration Proposal. `memory soul review` now renders a `☾ INTEGRATION PROPOSAL` card with optional proposal-only sections for journal, self, shadow, ego behavior, persona, and leave open. The renderer rejects empty reviews, omits empty categories, preserves the `proposal only — nothing changed` footer, and intentionally excludes journey identity because that category is not mature enough for this release. The Pi Soul Mode skill now uses the post-closing invitation `There is living material that may want to remain as part of your Mirror identity. Do you want to integrate it now?` and routes affirmative responses to the review surface without proposing diffs or mutating identity.

Validation: `uv run pytest tests/unit/memory/cli/test_soul.py tests/unit/memory/surfaces/test_soul.py -q`, focused `uv run ruff check` / `ruff format --check` on touched Soul files, targeted `git diff --check`, and CLI smoke for `memory soul review` passed. External Pi validation passed before DS3/DS4 implementation. Full-repo ruff was not used because unrelated untracked Builder files are present in the working tree.

### 2026-06-08 — CV19.DS1 Closing Rite implemented

Implemented the Soul Mode Closing Rite. `memory soul close` now renders a `☾ CLOSING RITE` card with optional sections for what was harvested, what still echoes, what remains open, and what may want integration. The renderer rejects empty closing cards, preserves paragraph breaks, normalizes escaped newlines, and does not save journal entries or mutate identity. The Pi Soul Mode skill now routes natural closing requests to the contained renderer and preserves the boundary that closing is not integration. During validation, the Self Voice contract was tightened to reject one-line aphorisms, and `listening for` was removed from all active voice cards so every voice lives under `the voice says`. Harvest confirmation copy now asks whether to save as-is or change anything first. After a successful journal save, the Pi skill now immediately renders Closing Rite and asks `Is there another theme that filled the day, or shall we close here for today?`; if the user ends, Mirror deactivates Soul Mode and returns to Mirror Mode with a short farewell.

Validation: `uv run pytest tests/unit/memory/cli/test_soul.py tests/unit/memory/services/test_soul_prompt.py tests/unit/memory/surfaces/test_soul.py -q`, `uv run ruff check src tests`, `uv run ruff format --check src tests`, `git diff --check`, CLI smoke for `memory soul close`, and CLI smoke for Self/Shadow cards without `listening for` passed. External Pi validation passed: harvest confirmation asked whether to save as-is or change first, saving to journal automatically rendered Closing Rite, the follow-up asked whether another theme filled the day or whether to end, and ending deactivated Soul Mode back to Mirror Mode with a farewell.

### 2026-06-08 — CV19 Soul Mode Integration opened

Opened CV19 as the next Soul Mode release: `v0.26.0 — Soul Mode Integration`. Added the CV19 roadmap index and the first delivery story, CV19.DS1 Closing Rite, with plan and test guide. The story boundary is explicit: Closing Rite can gather harvested material, echoes, open questions, and possible integration, but it does not classify, propose, write journal entries, or mutate identity.

Validation: documentation-only roadmap change; `git diff --check` passed.

### 2026-06-08 — Soul Mode post-integration roadmap narrowed

Recorded the Soul Mode roadmap decision after v0.25.0 validation: Passagem, Return To Center, Closing Day / Daily Soul Ritual, and additional new voices are discarded from the active roadmap. Wisdom/Beauty source-library work remains dormant and should only return through an API/provider approach, not a local Mirror-maintained library. The remaining Soul Mode horizon is Integration followed by Web Soul Mode UI.

Validation: documentation-only roadmap decision; `git diff --check` passed.

### 2026-06-08 — v0.25.0 Soul Mode More Voices prepared

Completed CV18 and prepared `v0.25.0 — Soul Mode More Voices`. The release adds active Wisdom Voice and Beauty Voice listening lenses, full voice utterances inside ritual cards, no `listening for` field for the new voices, canonical Wisdom/Beauty prompts, source/aesthetic bridge guidance for Mirror outside the card, and safeguards requiring situated `--says` content so placeholder cards do not render. DS3 refinements were cancelled because the necessary tuning happened during direct DS1/DS2 Pi validation.

Validation: `uv run pytest tests/unit/ tests/integration/ -m "not live" --cov=src --cov-report=term-missing -q`, `uv run ruff check src tests`, `uv run ruff format --check src tests`, `git diff --check`, `uv run python -m memory runtime release-notes latest`, and `uv run python -m memory runtime release-notes v0.25.0` passed before release promotion.

### 2026-06-08 — CV18 Wisdom Voice and Beauty Voice implemented

Implemented CV18.DS1 and CV18.DS2 for `v0.25.0 — Soul Mode More Voices`. Soul Mode now supports Wisdom Voice and Beauty Voice as active listening lenses, with ritual cards, canonical voice prompts, CLI prompt rendering, and Pi skill guidance. Possible Listenings retains the expanded voice constellation and the new voices remain non-mutating listening lenses rather than agents or advice engines. Wisdom and Beauty both require situated `--says` content and omit `listening for` so the voice itself lives inside the card.

Validation: `uv run pytest tests/unit/memory/cli/test_soul.py tests/unit/memory/services/test_soul_prompt.py tests/unit/memory/surfaces/test_soul.py -q`, `uv run ruff check src tests`, `uv run ruff format --check src tests`, and `git diff --check` passed. Awaiting external Pi validation in natural conversation. First Pi validation showed Wisdom Voice was too short and source-less, so the Wisdom contract was tightened to require a situated wisdom source, honest citation when reliable, and a deeper response. Second Pi validation showed the source interpretation was happening mostly outside the card; the contract was tightened again so the card contains the solemn voice of the source/text/tradition unfolding its symbolism, omits Wisdom's `listening for` section, and keeps Mirror's practical bridge outside the card in its normal tone. Follow-up validation showed Pi could accidentally render the placeholder Wisdom card by calling `soul rite wisdom` without `--says`; Wisdom now requires a situated `--says` response so the assistant must compose the real voice before rendering the card. Later validation showed escaped `\\n\\n` sequences could leak into the card and the Mirror bridge needed source-origin context; the renderer now normalizes escaped newlines, and the Wisdom contract asks Mirror to explain who said the passage, where it appears, and the relevant historical/textual context when reliable.

### 2026-06-08 — CV18 Soul Mode More Voices planned

Opened CV18 as the next Soul Mode release: `v0.25.0 — Soul Mode More Voices`. The planned delivery arc contains Wisdom Voice, Beauty Voice, pre-release refinements, and release packaging. The roadmap preserves the delivery-story principle: prompts, surfaces, and routing are part of the user-visible voice stories rather than standalone internal deliverables.

Validation: documentation-only roadmap change; `git diff --check` pending.

### 2026-06-08 — v0.24.0 Soul Mode First Ritual prepared

Completed CV17 Soul Mode first ritual and prepared `v0.24.0`. The release adds explicit Soul Mode activation, living-field Possible Listenings, Self and Shadow listening lenses, Fruit In Maturation, Harvested Fruit with confirmation-only journal save, dynamic Self Voice prompt composition from `self/soul`, Soul-to-Builder operational boundary, and pre-release web refinements for Journal memories, formatted journal detail, conversation turn deletion, and top-level Conversations/Journeys navigation. Marked CV17.DS6 done and added release notes.

Validation: `uv run pytest tests/unit/ -q`, `uv run pytest tests/integration/ -q`, `uv run ruff check src tests`, `uv run ruff format --check src tests`, `uv run python -m memory runtime release-notes latest`, `uv run python -m memory runtime release-notes v0.24.0`, and `git diff --check` passed before release promotion.

### 2026-06-08 — Journal memories open as formatted web detail

Updated the web memory surface so Journal appears as its own pinned memory category, journal memory cards open object detail pages, and Markdown journal content renders with headings, blockquotes, lists, code blocks, and safe internal links instead of plain escaped text. This makes Soul Mode harvested-fruit journal records readable in the web app.

Validation: `uv run pytest tests/unit/memory/surfaces/test_objects.py tests/unit/memory/surfaces/test_search.py tests/unit/memory/surfaces/test_atlas.py tests/unit/memory/web/test_server.py -q` passed.

### 2026-06-07 — Pi status line journey label simplified

Updated the compact Pi status line to show the journey display name directly instead of the `Active Journey <slug>` prefix. The status now reads like `◇ alisson-vale · Explorer Mode on ■ Builder Mode · ✓`, using the journey title from identity when available and falling back to the slug when not. Updated focused welcome tests and runtime status-line documentation.

Validation: `uv run pytest tests/unit/memory/cli/test_welcome.py -q` passed.

### 2026-06-07 — CV17 Soul Mode roadmap opened

Opened CV17 Soul Mode from the expanded Builder handoff for Mirror Soul Mode. Added the CV17 roadmap index and six planned delivery stories covering explicit Soul Mode entry, living-field listening with Possible Listenings, minimal active rites for Self Voice and Shadow Voice, Fruit In Maturation, Harvested Fruit with optional journal persistence, and release packaging with a feedback runway. Updated the roadmap index and documentation map so Soul Mode appears as the next planned capability after Explorer Mode.

Validation: documentation-only roadmap change; `git diff --check` passed.

### 2026-06-07 — v0.23.0 release candidate prepared

Prepared `v0.23.0 — Durable Explorer Mode` as the first durable Explorer Mode release candidate. Bumped the package version to `0.23.0`, added `docs/releases/v0.23.0.md`, listed it in the release index, and marked CV16.DS8, DS8.2, DS9, and DS10 done in the Explorer roadmap. Validation handoff artifacts under `docs/project/explorations/` are intentionally kept local for the next Soul Mode implementation and excluded from release packaging.

Validation: release-note smoke renders `v0.23.0` as latest; full tests, ruff, format check, `git diff --check`, and Pi extension TypeScript check passed before packaging.

### 2026-06-07 — Explorer DS8.2 and DS9 completed

Completed Editorial Handoff Evidence and Required Surface Rendering/Operational Boundary hardening. Builder handoffs now link to durable Exploratory Story ids, list source evidence, include a completeness checklist, and optionally write obfuscated full conversation material only with explicit confirmation. Explorer required surfaces are wrapped in stable machine-readable markers for runtime rendering, the Pi Explorer skill renders required cards first while hiding marker lines, stale experimental Explorer availability copy was replaced with active capability wording, and operating-mode status is session-scoped in Pi to prevent footer leakage between simultaneous sessions.

Validation: `uv run pytest tests/unit/ tests/integration/ -m "not live"` passed with 1439 tests; `uv run ruff check src/ tests/`, `uv run ruff format --check src/ tests/`, `git diff --check`, and `cd .pi && npx tsc --noEmit` passed. Smoke validation confirmed two Pi session ids can show independent Builder and Explorer mode status lines.

### 2026-06-07 — Explorer DS8 split into durable stories and handoff evidence

Refined the planned CV16.DS8 Persistence and Visibility story into two delivery stories: DS8.1 Durable Explorer Stories for persistence, resume, lifecycle, and minimal visibility; and DS8.2 Editorial Handoff Evidence for source conversations, completeness review, and privacy-safe full conversation material. Updated the CV16 roadmap, DS8 story docs, plan, test guide, and decision log so implementation can start from a clearer boundary.

Validation: documentation-only planning change; `git diff --check` passed.

### 2026-06-07 — Builder handoff artifact quality improved

Improved the Explorer-to-Builder transfer document set after real Soul Mode validation showed the generated docs did not represent the actual decision or the continuous thickening of the story. Handoff folders now use a slug from the handoff or Exploratory Story title instead of timestamp-plus-journey ids. The transfer set now includes `index.md` for editorial synthesis, plus richer `exploratory-story.md`, `handoff-info.md`, and `product-design-proposal.md` documents. `story handoff` accepts `--editorial-synthesis` so the assistant can transfer the narrative of discovery rather than only dumping stored state fields.

Validation: Explorer handoff, story, surface, and CLI tests passed; ruff checks passed for touched Explorer files; technical smoke confirmed slug folder generation, four document outputs, index synthesis, and continuous thickening narrative.

### 2026-06-06 — Explorer story thickening boundary tightened

Updated the Explorer skill contract so `story thicken` is reserved for narrative/substantive changes, not local refinements such as icons, microcopy, visual labels, formatting, wording polish, or small naming adjustments. Added a decision record and folded this boundary into the planned DS9 required surface rendering contract.

Validation: documentation and skill-contract change only; no automated tests required.

### 2026-06-06 — Explorer required surface rendering instruction hardened

Tightened the Pi Explorer skill after external validation showed a `△ STORY THICKENED` card could be generated by the CLI but omitted from the assistant's visible response. Explorer story surfaces must now be pasted verbatim as the first visible block before commentary. Added a planned CV16.DS9 hardening story for machine-identifiable required surface markers and possible runtime enforcement.

Validation: documentation and skill-contract change only; no automated tests required.

### 2026-06-06 — Builder handoff artifact set added

Added the explicit Explorer-to-Builder transfer boundary. `python -m memory explore story handoff <journey>` now writes a transfer document set under `docs/project/explorations/<es-id>/` when the journey has a project path: `exploratory-story.md`, `handoff-info.md`, and `product-design-proposal.md`. The handoff surface shows artifact paths and preserves the no-silent-promotion boundary. `python -m memory explore story promote <journey>` confirms the stored handoff and then activates Builder through the normal Builder load path.

Validation: Explorer Story service, Explorer handoff artifact, surface, and CLI tests passed; ruff checks passed for touched Explorer files; technical smoke confirmed artifact generation, handoff proposal, promotion to Builder, and cleanup behavior.

### 2026-06-06 — Experiment proposals and attractors added

Extended the in-session Exploratory Story with visible attractors and small experiment proposals. `python -m memory explore story attractors <journey>` now replaces the current surfaced attractor, `story experiment <journey>` stores a proposed learning experiment, and Narrative Field Snapshot includes both. The implementation keeps attractors and experiments inside runtime story state, avoids hidden detection, and does not activate Builder.

Validation: Explorer Story service, surface, and CLI tests passed; ruff checks passed for touched Explorer files; technical smoke confirmed attractor, experiment, snapshot, and cleanup behavior.

### 2026-06-06 — Story thickening surfaces added

Added the first visible Explorer Story surfaces. `python -m memory explore story open|thicken|snapshot <journey>` now renders `△ EXPLORATORY STORY OPENED`, `△ STORY THICKENED`, and `△ NARRATIVE FIELD SNAPSHOT` while updating or reading the in-session Exploratory Story. CV16 was split so attractors and experiment proposals move to DS6, Builder handoff to DS7, and persistence/visibility to DS8.

Validation: Explorer Story surface, service, and CLI tests passed; ruff checks passed for touched Explorer files; manual smoke confirmed open, thicken, snapshot, and cleanup behavior.

### 2026-06-06 — In-session Exploratory Story state added

Added the first observable Explorer behavior after activation. `python -m memory explore story update|show|clear <journey>` now manages one current in-session Exploratory Story per journey using runtime state, and `explore load <journey>` includes that story context when present. DS4 deliberately avoids signal/radar modeling for now because the practical value is in the accumulated Exploratory Story itself.

Validation: Explorer Story service tests and Explorer CLI tests passed; ruff checks passed for touched Explorer Story files.

### 2026-06-06 — Explorer activation contract completed

Added the explicit Explorer Mode entry and exit contract. `python -m memory explore load <slug>` remains the contained activation operation and now has regression coverage for sticky journey context and non-conversation behavior. `python -m memory explore deactivate` provides the semantic exit path, clears only the explicit Explorer lens, and renders a visible return-to-Mirror confirmation while preserving sticky journey context. The Pi skill now documents natural-language entry, exit, and the no-silent-promotion boundary.

Validation: focused Explorer CLI, operating-mode, and welcome status tests passed; ruff checks passed for touched Explorer files; manual smoke confirmed Explorer activation, status-line orientation, deactivation, and fallback to Mirror Mode with journey context preserved.

### 2026-06-06 — Discard current conversation skill added

Added a runtime hygiene path for test sessions: `python -m memory conversation-logger discard-current` deletes the current runtime conversation through the existing conversation deletion service and marks the runtime session so the assistant confirmation is not logged as a new conversation. Added `/mm-discard` for Pi, documented the command, and updated CV16 with DS2 as done.

Validation: discard-current focused tests passed and ruff checks passed for the touched logger files.

### 2026-06-06 — Mode transition surfaces added

Added compact conversational transition surfaces for the three primary Mirror lenses. Mirror Mode now renders `◌ MIRROR MODE ACTIVE` with identity, active journey, persona-routing examples, and available lenses. Builder Mode renders `■ BUILDER MODE ACTIVE` with active journey, stage/path, project path, compact briefing, and boundary. Explorer Mode renders an initial minimal `△ EXPLORER MODE ACTIVE` surface to be refined when Explorer behavior is built. Persona activation now uses `✦ Persona:` instead of reusing the Mirror identity symbol.

Validation: focused mode-transition, Mirror skill, Builder CLI, and Explorer CLI tests passed; ruff checks passed for touched Python files.

### 2026-06-06 — Runtime status bar foundation added

Added explicit Mirror operating mode lifecycle state and connected it to the Pi status line foundation for CV16 Explorer Mode. `python -m memory mode activate|deactivate|status` now records and clears the active operating lens without mutating sticky persona/journey defaults inside the active session. The user-facing mode grouping is now `/mm-mirror`, `/mm-build`, and `/mm-explore`: Mirror load activates `◌ Mirror Mode`, Builder load activates `■ Builder Mode`, and Explorer load activates `△ Explorer Mode` for a selected journey. `welcome --status-line` renders compact orientation such as `◇ alisson-vale · Explorer Mode on ■ Builder Mode · ✓`. When the explicit mode is deactivated but journey context remains sticky, the status line returns to `◌ Mirror Mode`. New runtime session start clears stale explicit mode and sticky journey context so opening Mirror begins from present intention rather than accidental continuity with the last journey. The Pi logger extension refreshes the Mirror footer status at startup and after agent turns, while preserving Pi's built-in footer.

Validation: focused operating-mode, welcome, build, and mode CLI tests passed; ruff checks passed for touched Python files; `.pi` TypeScript type-check passed; CLI smoke confirmed Builder activation, status rendering, explicit deactivation, and restoration.

### 2026-06-02 — v0.20.0 Hierarchical Journey Organization prepared

Prepared `v0.20.0 — Hierarchical Journey Organization`, the first CV15 Cognitive Location release. Journeys now support one-level `parent_journey` metadata with guarded validation; the web console can set parent, title, and status in Journey Settings; New journey can assign a parent; Workspace renders parent/child journeys with session-persistent expand/collapse; paused and completed journeys are visually dimmed; completed journeys are hidden by default behind a toggle while preserving hierarchy when shown; and `mm-journeys` / `python -m memory journeys` render the hierarchy textually.

Validation: Navigator manually validated web hierarchy behavior, parent assignment, title/status editing, completed toggle, paused/completed dimming, expand/collapse, and hierarchical journey-list output. Focused automated tests, ruff lint, ruff format check, JavaScript syntax check, and `git diff --check` passed before release packaging.

### 2026-06-02 — ES-002 promoted into CV15 Cognitive Location

Promoted the Hierarchical Journeys exploration into CV15 Cognitive Location. The promoted capability is split into two release-sized stories: Hierarchical Journey Organization, intended for v0.20.0, and Scene Workspace Home, intended for v0.21.0. The split preserves a stable parent-journey foundation before adding the interpretive Scene surface and grounded LLM synthesis.

Validation: documentation-only promotion; roadmap and exploration links were updated and `git diff --check` passed.

### 2026-06-02 — v0.19.1 CI formatting patch prepared

Prepared `v0.19.1 — Web Console Maintenance CI Formatting` after the v0.19.0 main push failed GitHub Actions at the repository-wide `ruff format --check src/ tests/` gate. The patch preserves the v0.19.0 web-console behavior and applies formatting to the touched Python files so the release line can return to green CI.

Validation: full pytest passed, ruff lint passed, ruff format check passed, web app syntax check passed, release notes rendered, and release doctor passed with only expected pre-tag/pre-stable warnings before promotion.

### 2026-06-02 — Web console journey creation first slice added

Added the first web-console path for creating journeys without reducing journey identity to a brittle CRUD form. Workspace now has a New journey action that collects natural-language description, generates a reviewable markdown draft, lets the user edit slug, metadata, and identity content, then persists a new active journey. The server exposes bounded draft and create endpoints with slug, duplicate, minimum-content, status, and description-section validation.

Validation: focused web server tests passed, ruff checks passed for touched Python files, `node --check` passed for the web app, and the Mirror web server was restarted.

### 2026-06-02 — Web console conversation deletion controls added

Added explicit conversation deletion from the web console maintenance surfaces. Conversation detail now exposes a confirmed delete action, and the Unassigned conversations batch panel now supports deleting selected conversations alongside Assign selected. The server exposes a bounded `/api/conversations/delete` endpoint that deletes selected conversations, removes dependent messages and conversation embeddings, clears runtime-session and LLM-call references, and preserves extracted memories by detaching their conversation id.

Validation: focused web server and conversation service tests passed, ruff checks passed for touched Python files, and `node --check` passed for the web app.

### 2026-05-28 — Builder clone-role guard scoped to journey project path

Fixed a Builder Mode guard regression where `memory build load <slug>` inspected the current Mirror runtime checkout and refused to start when that checkout was marked `production`, even if the selected journey pointed at a separate development project. The guard now loads the journey first and applies clone-role inspection only when the journey `project_path` points at a Mirror Mind source checkout; ordinary journey projects without `.mirror-clone-role` are not blocked. When no project path is configured, Builder falls back to the current directory. Documentation now describes the Mirror-specific boundary.

Validation: focused Builder CLI tests passed and ruff checks passed for the touched files. Prepared v0.17.1 as the behavior patch, v0.17.2 as the follow-up CI-formatting validation patch after the v0.17.1 main run failed at the repository-wide ruff format gate, and v0.17.3 as the completed non-Mirror project fix after production validation showed the remaining false block.

### 2026-05-27 — v0.17.0 conversation title hardening prepared

Prepared `v0.17.0 — Conversation Title Hardening` as a minor release after validating the title-repair arc in production. The release hardens title provenance in the core, marks first-message titles as provisional, retitles safely at conversation close, adds bounded startup maintenance for missed/backfilled conversations, makes batch conversation retitle runnable from the web with dry-run cost estimates and backups, and polishes Operations console feedback for long title-generation runs.

Validation: production batches retitled legacy conversations with backups, dry-run showed remaining counts and estimated cost, the long-run polling failure was diagnosed as a browser timeout rather than backend failure, the web server was restarted after UI changes, focused tests and the full pytest suite passed, and ruff checks passed for touched files.

### 2026-05-27 — v0.16.2 updater validation stub prepared

Prepared `v0.16.2 — Runtime Update Validation Stub` as a minimal stable release after v0.16.1. The release intentionally contains no functional runtime change; it exists to validate the corrected updater installed in production by v0.16.1 executing a normal update to a newer stable release.

Validation: release-note smoke passed, focused runtime tests and ruff checks passed, release doctor was ready with expected pre-promotion warnings, promotion created and pushed tag/stable for `v0.16.2`, and production updated successfully from `0.16.1` to `0.16.2` using the corrected updater with backup `memory_20260527_185039.zip`, fast-forward `b23d869 -> 2c7c3cd`, post-update status ready, and update check reporting `up_to_date`.

### 2026-05-27 — v0.16.1 release candidate prepared

Prepared `v0.16.1 — Runtime Update Preflight Resilience` to publish the CV9.E2.S3 updater hardening fix. The release note explains the production failure mode, the narrow update-safe preflight lane for core migration drift, SQLite WAL sidecar status recovery, and the preserved safety gates.

Validation: release-note smoke passed, release doctor was ready with expected pre-promotion warnings, promotion created and pushed tag/stable for `v0.16.1`, and production updated successfully from `0.16.0` to `0.16.1` with backup `memory_20260527_184143.zip`, fast-forward `5e805ae -> b23d869`, post-update status ready, and update check reporting `up_to_date`. GitHub Actions did not show a new workflow run for the branch or stable push in `gh run list`.

### 2026-05-27 — Runtime update preflight resilience validated in production

Fixed a structural updater fragility where an older production checkout could not update because its strict pre-update status gate rejected a core migration row introduced by the target version. The updater now distinguishes full runtime readiness from a narrow update-safe preflight state: core migration drift may proceed only when git, mirror home, database existence, and extension health are otherwise safe, with backup, migrations, and post-update status still enforced. Runtime status SQLite inspection also recovers WAL sidecar absence by reopening the existing database in bounded read-write mode when strict read-only inspection reports `unable to open database file`.

Validation: runtime CLI tests passed, ruff checks passed, `git diff --check` passed, and the personal production Mirror updated successfully from `0.15.0` to `0.16.0` with backup `memory_20260527_183259.zip`, fast-forward `976b421 -> 5e805ae`, migrations applied, and post-update status ready.

### 2026-05-26 — CV13 final roadmap coherence pass completed

Reconciled CV13 status after the completed E1–E6 web arc. The roadmap root and CV13 index now mark Mirror Web Experience done, with CV13 described as the staged progression from read-only visibility through preferences, configuration, conversation intelligence, operations, asynchronous runs, controlled command execution, cancellation, approvals, and the bounded agent-run prototype. Release readiness remains a separate next step: package version and release notes are not yet prepared for the next published version.

Validation: focused web/service/migration tests passed, ruff checks passed, `node --check` passed for the web app, `git diff --check` passed, and release doctor intentionally surfaced the expected pre-release gaps for `v0.16.0`.

### 2026-05-26 — CV13.E6.S7 run console surface polish validated

Refined the Operations experience from inline audit cards into a dedicated run console. Starting an operation now opens a dominant shell-like console surface with polled lifecycle output, command/agent evidence, side cards for operation metadata and run actions, approval/cancel affordances, and a disabled future-agent input panel for the agent prototype. The copy remains honest that this is polled durable run state rather than true SSE/WebSocket streaming.

Validation: focused web/service/migration tests passed, ruff checks passed, `node --check` passed for the web app, `git diff --check` passed, and the Mirror Web server was restarted for browser validation.

### 2026-05-26 — CV13.E6.S6 agent run prototype validated

Closed the CV13.E6 Async Operations and Agentic Web Console arc with a bounded read-only agent-run prototype. The new `agent-run-prototype` operation accepts a natural-language intent, runs through the same asynchronous operation run lifecycle, records timeline evidence, and returns a proposal with explicit safety boundaries. The prototype proves the agent-shaped product path without autonomous writes, unrestricted Pi/headless runtime embedding, arbitrary shell, SQL, git, update, migration, or file mutation. CV13.E6 is now complete as the first agentic substrate: async runs, event timelines, controlled commands, cooperative cancellation, approval checkpoints, and bounded agent prototype.

Validation: focused web/service/migration tests passed, ruff checks passed, `node --check` passed for the web app, and `git diff --check` passed.

### 2026-05-26 — CV13.E6.S5 approval checkpoint model validated

Added the first approval checkpoint model for asynchronous web operations. Runs can now enter `approval_required`, record approval-required and approved timeline events, and continue only through a guarded approve endpoint. Conversation journey repair apply requests (`dryRun: false`) now pause before persistent database writes and execute only after explicit approval. The Operations UI renders approve actions for approval-required runs while preserving cancellation. No broad mutation approval surface, raw SQL, shell, git, update, migration, or agent execution path was introduced.

Validation: focused web/service/migration tests passed, ruff checks passed, `node --check` passed for the web app, and `git diff --check` passed.

### 2026-05-26 — CV13.E6.S4 cancellation and failure semantics validated

Added cooperative cancellation semantics to asynchronous web operation runs. Runs can now move through `cancellation_requested` and `cancelled` states, cancellation requests are recorded as durable timeline events, terminal runs reject cancellation, and the Operations UI exposes a request-cancel action for active runs. S4 intentionally does not forcibly kill running Python work; it preserves explicit state and evidence so later long-running command and agent operations can cooperate with cancellation safely.

Validation: focused web/service/migration tests passed, ruff checks passed, `node --check` passed for the web app, and `git diff --check` passed.

### 2026-05-26 — CV13.E6.S3 controlled command executor validated

Added a controlled command execution boundary for asynchronous web operations without exposing a browser shell. Server-owned `ControlledCommand` definitions now run with fixed argv, `shell=False`, explicit cwd, sanitized environment, timeout, and bounded stdout/stderr capture. A read-only `runtime-diagnose` operation proves the boundary by running `python -m memory runtime diagnose` for the selected Mirror home and returning command evidence through the existing async run, event timeline, and result surfaces. No user-supplied command string, arbitrary cwd/env, runtime update, git mutation, extension install, migration execution, cancellation, approval checkpoint, or Pi/headless agent integration was introduced.

Validation: focused web/service/migration tests passed, ruff checks passed, `node --check` passed for the web app, and `git diff --check` passed.

### 2026-05-26 — CV13.E6.S2 operation event log and timeline validated

Added durable lifecycle events for asynchronous web operation runs. The core schema and migration now include `operation_run_events`; `OperationRunService` records queued, running, completed, and failed events; single-run inspection returns events in sequence; and the Operations UI renders a compact run timeline beside final result evidence. Polling remains the delivery mechanism, with no SSE/WebSocket, cancellation, approval checkpoint, command executor, Pi/headless agent integration, arbitrary shell command, SQL, git, or runtime update surface introduced.

Validation: focused web/service/migration tests passed, ruff checks passed, `node --check` passed for the web app, and `git diff --check` passed.

### 2026-05-26 — CV13.E6.S1 async operation run model validated

Started the Agentic Web Console arc by moving web operation execution out of the original request path. `POST /api/operations/run` now validates allowlisted operation input, creates a queued durable run, returns a run id immediately, and executes the existing operation implementation in a local background worker. Operation runs now support queued and running states, one-run inspection is available at `/api/operations/runs/<id>`, invalid parameters are rejected before run creation, and the Operations UI polls active runs before showing final evidence. No arbitrary shell command, user-supplied command string, Pi/headless agent integration, approval checkpoint, or runtime mutation path was introduced.

Validation: focused web/service/migration tests passed, ruff checks passed, `node --check` passed for the web app, and `git diff --check` passed.

### 2026-05-26 — CV13.E5.S7 Operations surface polish and release coherence validated

Closed the Web Operations Runner release arc with a more coherent Operations surface. Operation rows now use a compact grid with icon actions, future operations are disabled in place rather than breaking layout, operation configuration lives in a detail panel, results render as readable operation-specific cards with raw JSON collapsed as evidence, runtime health now explains attention-needed causes, and recent audit evidence is a simple low-noise list with status color dots. The release wording was reconciled around a synchronous-first v0.15 scope, leaving job model, streaming, cancellation, and long-running safeguards as explicit future work.

Validation: focused web, service, and migration tests passed, ruff checks passed, `node --check` passed, and `git diff --check` passed. Navigator manually validated the refined Operations grid, recent runs list, runtime health attention details, and final responsive/layout adjustments.

### 2026-05-26 — CV13.E5.S6 Operations Runner surface validated

Added the first visible Operations Runner surface. The web app now has an Operations tab that renders the server-owned operation catalog, exposes runnable controls for runtime health, database backup, and conversation journey repair, keeps dry-run enabled by default for repair, displays inline operation results, and lists recent audit history. Future operations are visible without run controls. Result evidence is intentionally shown as structured raw JSON for this first validation slice; product polish can later render operation-specific result cards.

Validation: focused web, service, and migration tests passed, ruff checks passed, `node --check` passed, and `git diff --check` passed. Navigator manually validated the Operations tab, ran runtime health, confirmed JSON result evidence and accepted the current functional surface.

### 2026-05-26 — CV13.E5.S5 operation audit evidence validated

Added local audit persistence for Web Operations Runner executions. The core schema and migration now include `operation_runs`, `MemoryClient` exposes `operation_runs`, and `POST /api/operations/run` returns a `runId` while recording completed and failed known operation runs. `GET /api/operations/runs` lists recent audit records with operation id, status, outcome, timestamps, sanitized parameters, summary, result evidence, and errors. Execution remains synchronous; no background jobs, streaming, cancellation, retry, or visible UI was introduced.

Validation: focused web, service, and migration tests passed, ruff checks passed, `node --check` passed, and `git diff --check` passed. Manual validation was waived for this API-only story under the current instruction to stop only for surface validation.

### 2026-05-26 — CV13.E5.S4 conversation repair dry-run/apply validated

Added the conversation journey repair operation to the Web Operations Runner. `conversation-journey-repair` is now runnable with `dryRun` defaulting to true and bounded `limit` validation. Dry-run returns high-confidence repair candidates without mutation. Apply requires `dryRun: false`, creates a backup first, then updates only the inferred journey association for matching journeyless conversations. The operation exposes candidate and backup evidence and rejects arbitrary reassignment, SQL, command, or path parameters.

Validation: focused web tests passed, ruff checks passed, `node --check` passed, and `git diff --check` passed. Manual validation was waived for this API-only story under the current instruction to stop only for surface validation.

### 2026-05-26 — CV13.E5.S3 backup operation validated

Added the first bounded write operation to the Web Operations Runner. `database-backup` is now runnable through `POST /api/operations/run`, using the existing Python backup path for the selected Mirror home and optional structural archive verification. The response includes backup path, verification entries, validity, note, and manual recovery route. Unsupported parameters such as arbitrary paths are rejected, and no restore, delete, download, shell, SQL, git, update, or streaming behavior was introduced.

Validation: focused web tests passed, ruff checks passed, `node --check` passed, and `git diff --check` passed. Manual validation was waived for this API-only story under the current instruction to stop only for surface validation.

### 2026-05-26 — CV13.E5.S2 runtime health operation validated

Added the first runnable Web Operations Runner operation. `runtime-health` now appears as runnable in the catalog, and `POST /api/operations/run` executes only that read-only operation through direct Python runtime inspection. Unknown operations, future operations, command-like request fields, and parameters for runtime health are rejected. The response returns structured runtime status data for version, git, Mirror home, database, migrations, extensions, clone role, Python version, environment, and update channel. Explicit `mirror_home` status inspection now overrides ambient environment selection so the web operation follows the selected Mirror.

Validation: focused web tests passed, ruff checks passed, `node --check` passed, and `git diff --check` passed. Manual validation was waived for this API-only story under the current instruction to stop only for surface validation.

### 2026-05-26 — CV13.E5.S1 operation registry and dry-run contract validated

Started the `v0.15.0 — Web Operations Runner` slice with a server-owned, read-only operation catalog. The web API now exposes `GET /api/operations/catalog` with allowlisted maintenance operation metadata, risk level, dry-run behavior, execution availability, and declarative parameters. No operation execution endpoint, subprocess hook, shell command, raw SQL, git mutation, runtime update, or `.env` mutation was added.

Validation: focused web tests passed, ruff checks passed, `node --check` passed, and `git diff --check` passed. Navigator accepted moving to the next story.

### 2026-05-25 — v0.14.0 release candidate prepared

Prepared `v0.14.0 — Conversation Intelligence` as the minor release candidate for
CV13.E4. The release packages readable conversation transcripts, Workspace card
navigation, manual title editing, explicit OpenRouter title suggestions,
configuration reference links, compact configuration icons, Workspace visual
refinements, and read-only journey attachment visibility.

### 2026-05-25 — CV13.E4.S6 journey attachments visibility validated

Added read-only journey attachment visibility to Workspace. The selected journey
now exposes an Attachments tab and attachment metric, backed by `AttachmentService`,
showing attachment name, description/content preview, type, journey, tags, and
created metadata. The story intentionally excludes upload, edit, delete, and LLM
actions. Final Workspace visual tuning also reduced journey metric card size and
used configured journey icons in the sidebar.

Validation: focused Workspace/web tests passed, ruff checks passed,
`node --check` passed, `git diff --check` passed, the web server was restarted,
and Navigator accepted the final Workspace behavior.

### 2026-05-25 — CV13.E4.S5 configuration reference links validated

Closed E4 coherence by adding detailed configuration reference documentation and
linking surfaced Configuration items to the relevant reference sections. The UI
now uses compact required/optional and info-reference icons instead of a large
Reference button. Transcript export directory visibility was removed because it
is not currently a clear product-facing operation.

Validation: focused configuration/web tests passed, ruff checks passed,
`node --check` passed, `git diff --check` passed, the web server was restarted,
and Navigator accepted the configuration reference behavior.

### 2026-05-25 — CV13.E4.S4 single conversation retitle validated

Added an explicit single-conversation title suggestion flow. Transcript pages can
request a title suggestion through `/api/conversations/title-suggestion`, backed
by `ConversationService.suggest_title()` and the existing OpenRouter LLM router
using `EXTRACTION_MODEL`. Suggestions are pproposal-only: they do not save on page
load or after generation, and persistence still requires the manual `Save title`
action from S3.

Validation: focused Workspace/web tests passed, ruff checks passed,
`node --check` passed, `git diff --check` passed, the web server was restarted,
and Navigator browser validation accepted explicit generation, pproposal-only
behavior, use-suggestion fill, and manual save persistence.

### 2026-05-25 — CV13.E4.S3 manual conversation title edit validated

Added a bounded manual title edit path for individual conversations. The
transcript page now exposes a title form backed by `ConversationService.update_title`
and `/api/conversations/title`, with server-side validation and no LLM call. A
focus issue was corrected by separating card navigation attributes from the title
form conversation id, preventing transcript card navigation from capturing textbox
clicks.

Validation: focused Workspace/web tests passed, ruff checks passed,
`node --check` passed, `git diff --check` passed, the web server was restarted,
and Navigator browser validation accepted title edit, persistence, Workspace card
refresh, and stable textbox focus.

### 2026-05-25 — CV13.E4.S2 conversation card navigation validated

Made Workspace conversation cards real navigation controls for the read-only
transcript page introduced in S1. Cards are clickable and keyboard-accessible,
open `#conversation/<id>`, and return to Workspace through the transcript back
action. The story remains navigation-only: no retitle, edit, delete, batch, or
LLM action is exposed.

Validation: focused Workspace/web tests passed, ruff checks passed,
`node --check` passed, `git diff --check` passed, the web server was restarted,
and Navigator browser validation accepted mouse and keyboard navigation.

### 2026-05-25 — CV13.E4.S1 conversation detail page validated

Started the `v0.14.0 — Conversation Intelligence` slice and added a read-only
conversation transcript page. The web API now serves one conversation with
bounded metadata and ordered messages at `/api/conversations/detail`, and the
web app supports direct `#conversation/<id>` navigation. Transcript labels use
`Mirror` for assistant messages and the active web profile display name for user
messages. No retitle, edit, delete, batch, or LLM action is exposed.

Validation: focused Workspace/web tests passed, ruff checks passed,
`node --check` passed, `git diff --check` passed, the web server was restarted,
and Navigator browser validation accepted the direct transcript flow.

### 2026-05-25 — v0.13.0 release candidate prepared

Prepared `v0.13.0 — Configuration Console` as the minor release candidate for
CV13.E3. The release packages the completed S1–S5 arc: read-only configuration
overview, masked environment boundary, Workspace-based journey settings,
safe journey metadata editing, and final configuration coherence validation.

### 2026-05-25 — CV13.E3.S5 configuration coherence validated

Closed the CV13.E3 Configuration Console story arc with final coherence coverage
and browser validation. Configuration now stays scoped to Mirror/runtime settings,
Environment boundary masks secrets, journey settings live in Workspace, selected
journey metadata can be safely edited through service boundaries, and no raw
`.env`, JSON, YAML, database, or journey-content editor is exposed.

Validation: focused Workspace/configuration/web tests passed, ruff checks passed,
`node --check` passed, `git diff --check` passed, and Navigator browser
validation accepted the final end-to-end flow.

### 2026-05-25 — CV13.E3.S4 safe journey metadata edit validated

Added a safe edit path for selected journey metadata from Workspace Settings.
The web app can update project path, sync file, icon, and color through a guarded
`/api/journeys/metadata` endpoint backed by `JourneyService.update_metadata_fields`.
The flow avoids raw JSON/content editors, validates fields server-side, refreshes
the selected journey settings after save, and persists through reload.

Validation: focused Workspace/web tests passed, ruff checks passed,
`node --check` passed, `git diff --check` passed, and Navigator browser
validation accepted edit, save, refresh, reload persistence, and absence of raw
editors.

### 2026-05-25 — CV13.E3.S3 journey settings placement validated

Reworked the journey-configuration story to avoid duplicating journeys in the
global Configuration page. Configuration now remains scoped to Mirror/runtime
settings, while selected journey settings live in Workspace under a read-only
Settings tab with journey id, status, project path, sync file, icon, and color.

Validation: focused Workspace/configuration/web tests passed, ruff checks passed,
`node --check` passed, `git diff --check` passed, and Navigator browser
validation accepted the corrected information architecture and read-only journey
settings placement.

### 2026-05-25 — CV13.E3.S2 environment boundary validated

Added a guarded Environment boundary section to the Configuration page. The web
surface now shows a small allowlist of environment-derived runtime settings,
keeps the configuration page read-only, masks sensitive key/token/secret values,
and uses internal tabs to reduce visual clutter across configuration sections.

Validation: focused configuration/web tests passed, ruff checks passed,
`node --check` passed, `git diff --check` passed, and Navigator browser
validation accepted the tabbed layout, environment section, and secret masking.

### 2026-05-25 — CV13.E3.S1 configuration overview validated

Started the `v0.13.0 — Configuration Console` branch with a read-only,
non-sensitive configuration overview. The web app now has a Configuration tab
backed by `/api/configuration/overview`, showing active Mirror paths, local
directories, and user-facing runtime defaults such as memory search model,
memory extraction model, LLM audit logging, and conversation routing.

Validation: focused configuration/web tests passed, ruff checks passed,
`node --check` passed, `git diff --check` passed, and Navigator browser
validation accepted the read-only page, path status, absence of secrets, and
explanatory labels.

### 2026-05-25 — v0.12.0 release candidate prepared

Prepared `v0.12.0 — Multi-Mirror and Preferences` as the minor release candidate
for CV13.E2. The release packages the completed S1–S5 arc: Mirror selector
foundation, safe local Mirror switching, Mirror-scoped profile preferences,
Mirror-scoped theme preference, and final preference-coherence validation.

### 2026-05-25 — CV13.E2.S5 preference coherence validated

Closed the CV13.E2 story arc with final multi-Mirror/preference coherence. The
web surface now validates end-to-end that Mirror switching, display name, avatar,
and theme preferences remain scoped to each active Mirror home. The Mirror menu
also reads each Mirror's web profile so the selector shows the user's chosen
display name and avatar while keeping the technical directory name as detail.

Validation: focused preference/mirror/web tests passed, ruff checks passed,
`node --check` passed, `git diff --check` passed, and Navigator browser
validation accepted the final cross-Mirror behavior and menu presentation.

### 2026-05-25 — CV13.E2.S4 theme preference validated

Added a Mirror-scoped theme preference to the local web surface. Preferences now
support `system`, `light`, and `dark`, serialize through `/api/shell`, persist in
`<mirror-home>/web/preferences.json`, and apply immediately through the document
root while leaving `system` delegated to the operating system color preference.

Validation: focused preference/web tests passed, ruff checks passed,
`node --check` passed, `git diff --check` passed, and Navigator browser
validation accepted dark, light, system, reload persistence, and per-Mirror
scoping.

### 2026-05-25 — CV13.E2.S3 profile preferences validated

Added a Preferences perspective scoped to the active Mirror. The page shows the
current Mirror context, local preference file path, and a small web-profile form
for display name and avatar symbol. Saved values are stored in
`<mirror-home>/web/preferences.json`, update the header, and remain separate per
Mirror without mutating structural identity.

Validation: focused preference/web tests passed, ruff checks passed,
`node --check` passed, `git diff --check` passed, and Navigator browser
validation accepted the page and storage boundary.

### 2026-05-25 — CV13.E2.S2 local Mirror switching validated

Completed safe local Mirror switching from the web selector. The browser submits
only a discovered Mirror name, the server validates that name against local
Mirror homes with `memory.db`, rejects path traversal and non-Mirror directories,
and reloads surfaces from the selected Mirror database for the running web
session.

Validation: focused web tests passed, ruff checks passed, `node --check` passed,
`git diff --check` passed, and Navigator browser validation confirmed switching,
active marker updates, content reload, no path input, and filtering.

### 2026-05-25 — CV13.E2.S1 mirror selector foundation validated

Started the `v0.12.0 — Multi-Mirror and Preferences` branch with a read-only
Mirror selector foundation. The web shell now discovers local Mirror homes near
the current Mirror boundary, shows the active Mirror as `◇ name (N)`, filters out
non-Mirror directories such as backups, and exposes discovery through `/api/shell`
and `/api/mirrors` without switching databases yet.

Validation: focused web tests passed, ruff checks passed, `node --check` passed,
`git diff --check` passed, and Navigator browser validation accepted the selector
copy, overlay behavior, outside-click close, lowercase label, and filtering.

### 2026-05-25 — v0.11.0 release candidate prepared

Prepared `v0.11.0 — Read-only Web Refinement` as the minor release candidate for
CV13.E1. The release packages the completed S1–S5 arc: Workspace-first shell,
three-letter persona tokens, memory category drilldown, read-only memory search,
and refined Workspace conversation cards.

This uses `v0.11.0` rather than the earlier `v1.1` planning label because CV9 has
not yet closed the first prospective major boundary. Under the versioning rule,
closing an epic before `v1.0.0` increments the current minor version.

### 2026-05-25 — CV13.E1.S5 conversation card refinement validated

Completed the fifth CV13.E1 read-only refinement story. Conversation cards in
Workspace now use a dedicated renderer with a prominent message-count chip,
short relative dates, persona and journey icon chips, and contextual icons that
prefer persona when present. Internal readiness metadata was removed from card
chips so the surface stays user-facing.

Validation: focused Workspace/web tests passed, `node --check` passed, `git diff
--check` passed, and Navigator browser validation accepted the card treatment.

### 2026-05-25 — CV13.E1.S4 search results page validated

Completed the fourth CV13.E1 read-only refinement story. The header search now
opens a read-only results page over recent retained memories, with lexical local
matching, honest empty states, browser Back behavior, full-width result cards,
and memory-card icons that prefer persona context when present before falling
back to the memory layer.

Validation: focused search/surface and web tests passed, `node --check` passed,
`git diff --check` passed, and Navigator browser validation accepted the search
page, card width, and icon behavior.

### 2026-05-25 — CV13.E1.S3 memory category drilldown validated

Completed the third CV13.E1 read-only refinement story. Identity memory category
cards now open a read-only category page backed by surface DTOs, showing recent
memories from the selected category with an honest empty state. The visual cue
uses count plus a low/medium/high presence chip rather than a progress bar, so
volume is represented without implying completion.

Validation: focused search/surface and web tests passed, `node --check` passed,
`git diff --check` passed, and Navigator browser validation accepted category
navigation, browser back behavior, and the presence chip treatment.

### 2026-05-25 — CV13.E1.S2 three-letter persona tokens validated

Completed the second CV13.E1 read-only refinement story. Persona tokens in the
Identity map now use stable three-letter tokens generated by the Atlas surface
read model, for example `Engineer` becomes `ENG` and `Product Designer` becomes
`PRO`, while the existing persona orbit and object-detail behavior remain
unchanged.

Validation: focused Atlas tests passed, ruff checks passed, `git diff --check`
passed, and Navigator browser validation accepted the result.

### 2026-05-25 — CV13.E1.S1 Workspace-first shell cleanup validated

Completed the first CV13 Mirror Web Experience story on the
`cv13/v1.1-read-only-web-refinement` branch. The web app now opens Workspace by
default, orders perspectives as Workspace, Identity, Docs, removes the redundant
perspective badge, removes task noise from Workspace, and gives Docs the same
contextual-bar rhythm as the other perspectives with its navigation inside the
main content frame.

Validation: focused web/surface tests passed, `node --check` passed, `git diff
--check` passed, and Navigator browser validation accepted the result.

### 2026-05-25 — CV13 Mirror Web Experience roadmap framed

Reframed CV13 from the older Mirror Web Console placeholder into **Mirror Web
Experience**, the staged post-1.0 web arc. The roadmap now organizes the
Navigator's web change observations into minor-release themes: read-only web
refinement, multi-Mirror selection and preferences, configuration console,
conversation intelligence, web operations runner, and the agentic web console as
the major-release horizon.

Also recorded the CV13 branch and cadence policy: development branches per minor
release, compressed Navigator intervention, automatic commit after an accepted
story, and automatic push when the next story starts. The Maestro overlay for the
`mirror-mind` journey now reflects the accepted-story push preference and carries
these cadence notes.

This planning keeps CV9.E6 as the completed read-only foundation and moves the
Agentic Web Console exploration out of radar-only status into CV13 without
pulling agent execution into the first implementation slice.

### 2026-05-25 — v0.10.17 release candidate prepared

Production validated `update my Mirror` routing. Prepared `v0.10.17 — Update
Notice Tone` to remove the yellow warning tone from new-version welcome
notifications. The welcome now prefixes available updates with ✨ and the Pi
extension sends the welcome notification as informational even when an update is
available.

### 2026-05-25 — v0.10.16 update-action routing validation stub prepared

Prepared `v0.10.16 — Update Action Routing Validation Stub` after production was
updated to v0.10.15. This minimal version/release-note release exists to test
whether the welcome action `update my Mirror` now invokes the safe runtime
updater directly in a live release-available state.

### 2026-05-25 — v0.10.15 release candidate prepared

Prepared `v0.10.15 — Update Action Routing` to publish the new `mm-update` skill
and documentation updates. The release makes the welcome action `update my
Mirror` route to the safe runtime updater instead of prompting for clarification
between code updates and identity/memory edits.

### 2026-05-25 — Update-my-Mirror routing prepared

Production validation showed the welcome action `update my Mirror` was still too
ambiguous for the agent: it asked whether to update code or identity instead of
running the safe runtime updater. Added an `mm-update` skill that routes natural
language update requests to `uv run python -m memory runtime update` and instructs
agents not to replace it with manual git or migration commands. Documented the
skill in AGENTS, command reference, and help.

### 2026-05-25 — v0.10.14 release candidate prepared

Production validated the full release-awareness cycle: welcome detected a new
stable version, `show pending release notes` rendered cumulative pending notes,
and `update my Mirror` updated the runtime. Prepared `v0.10.14 — Update Prompt
Wording` to replace the technical prompt with `what's new in this update?` while
keeping the same pending release-notes routing.

### 2026-05-25 — v0.10.13 pending-notes ref refresh validation stub prepared

Prepared `v0.10.13 — Pending Notes Ref Refresh Validation Stub` after production
was updated to v0.10.12. This minimal version/release-note release exists to
validate that `show pending release notes` now fetches stable and renders a newly
published release without manual git commands.

### 2026-05-25 — v0.10.12 release candidate prepared

Prepared `v0.10.12 — Pending Release Notes Ref Refresh` to publish the fix for
stale local stable refs in `runtime release-notes pending`. The command now
safely fetches remote-tracking refs before rendering pending notes, with
`--no-fetch` available for local `HEAD` smoke tests. The release also includes
welcome tag matching for short remote commits.

### 2026-05-25 — Pending release notes ref refresh prepared

Production validation of v0.10.11 showed the welcome prompt and skill routing now
work, but `runtime release-notes pending` returned none because it read the local
`origin/stable` ref while welcome had detected the newer remote stable commit
without fetching. Prepared a fix so pending release notes safely fetch
remote-tracking refs before rendering. Also adjusted welcome tag resolution so a
short remote commit from update awareness can match full tag hashes and show the
version label instead of `on stable`.

### 2026-05-25 — v0.10.11 pending-notes validation stub prepared

Prepared `v0.10.11 — Pending Notes Prompt Validation Stub` after production was
updated to v0.10.10. This minimal version/release-note release exists to test the
new final-user flow: opening production Mirror should detect v0.10.11, suggest
`show pending release notes`, and that question should render cumulative pending
release notes instead of git status.

### 2026-05-25 — v0.10.10 release candidate prepared

Prepared `v0.10.10 — Pending Release Notes Prompt` to publish the welcome prompt
and release-notes skill routing change. The release changes the update guidance
from ambiguous `what changed?` wording to `show pending release notes`, and maps
newly available-version questions to `runtime release-notes pending` so users see
the cumulative path from their installed version to stable.

### 2026-05-25 — Welcome update prompt routed toward cumulative notes

Production validation confirmed v0.10.8 release awareness works: opening Mirror
on v0.10.8 showed `New Version Available: v0.10.9` without manual update-check,
fetch, or cache commands. The suggested prompt `what changed?`, however, was too
ambiguous and the agent interpreted it as a working-tree/git question.

Changed welcome guidance to suggest `show pending release notes`, and updated the
`mm-release-notes` skill so questions about the newly available version prefer
`runtime release-notes pending`. The pending view is the correct final-user
answer because it includes every release between the installed version and the
current stable release.

### 2026-05-25 — v0.10.9 release-awareness validation stub prepared

Prepared `v0.10.9 — Release Awareness Validation Stub` after production was
confirmed on `v0.10.8`. This is intentionally a minimal version/release-note
release with no functional runtime changes, so production can validate whether
opening Mirror detects a newly published stable release after the v0.10.8 welcome
cache fix.

### 2026-05-25 — v0.10.8 release candidate prepared

Prepared `v0.10.8 — Welcome Release Awareness` after production validation
showed `runtime update --check` could detect a new stable release while opening
Mirror did not show it. Root cause: a fresh cached `up_to_date` welcome awareness
entry was trusted for the TTL. Stable-channel welcome now refreshes both
`up_to_date` and `update_available` cache entries so newly published stable
releases can appear on open without manual cache or git commands.

Validation: focused welcome tests passed; ruff lint and format checks passed;
`git diff --check` passed.

### 2026-05-25 — v0.10.7 release candidate prepared

Prepared `v0.10.7 — Runtime Operations Documentation` to publish the updater and
release-management documentation coherence work. Bumped package version to
`0.10.7`, added `docs/releases/v0.10.7.md`, and linked it from the release
index.

### 2026-05-25 — Runtime update and release-management docs reconciled

Audited the command reference, release-notes process doc, troubleshooting guide,
runtime repair policy, docs index, and top-level runtime help against the current
updater/release-management command surface. Documented `release-notes pending
[--from] [--ref]`, `release-doctor --stable`, `release-promote --stable --remote
--dry-run --push`, `runtime version --start --channel`, updater repair, and the
v0.10.6 database-unavailable status recovery behavior. Troubleshooting now treats
`unable to open database file` during update as a product resilience path rather
than normal user manual repair.

### 2026-05-25 — v0.10.6 release candidate prepared

Production update to `v0.10.5` exposed a final-user resilience issue: when
runtime status reports `unable to open database file`, the updater blocks at the
status gate and tells the user to run a recovery command. This is too likely when
local Mirror surfaces have recently used the production database.

Prepared `v0.10.6 — Update Status Recovery`: runtime update now detects database
unavailable status-gate failures, attempts the safe `MemoryClient` bootstrap
that previously fixed the issue manually, rebuilds status, and continues if the
runtime becomes ready. The same recovery is applied to post-update status.
Recovery guidance now uses `uv run python -m memory ...`.

Validation: focused runtime tests passed; ruff lint and format checks passed;
`git diff --check` passed.

### 2026-05-25 — v0.10.5 release candidate prepared

Prepared `v0.10.5 — Cumulative Release Notes` after adding
`runtime release-notes pending`. The command lists every release newer than the
current runtime version, supports `--from <version>` for explicit comparisons,
and supports `--ref <git-ref>` for reading notes from a selected source such as
`origin/stable` or `HEAD`.

Validation: focused runtime CLI tests passed; ruff lint and format checks passed;
`node --check .pi/extensions/mirror-logger.ts` passed; `git diff --check` passed;
smoke CLI confirmed `pending --from 0.10.2 --ref HEAD` renders v0.10.3 and
v0.10.4, while current-version pending renders none.

### 2026-05-25 — Pi response counter root cause narrowed

After `v0.10.4`, production and mirror-dev still showed the counter continuing.
Reading Pi's source clarified the remaining issue: `AgentSession._handleAgentEvent`
awaits extension `agent_end` handlers before emitting `agent_end` to the
interactive UI. The UI only stops the working loader/counter in its own
`agent_end` handler. Therefore any blocking Mirror work inside the extension's
`agent_end` handler keeps Pi visually "working" even after the model response is
complete.

Mirror's `agent_end` handler was awaiting `conversation-logger log-assistant`.
Changed assistant logging to detached fire-and-forget, like startup maintenance,
so Pi can receive `agent_end` immediately and stop the counter while memory
persistence continues in the background.

### 2026-05-25 — v0.10.4 release candidate prepared

Production validation of `v0.10.3` confirmed Mirror now opens quickly, but Pi's
startup counter still does not stop. This narrows the remaining issue from
Python maintenance cost to extension lifecycle semantics.

Prepared `v0.10.4 — Pi Startup Lifecycle`: startup maintenance is now launched
as a fully detached fire-and-forget process with ignored stdio and `unref()`,
redirecting output to `mirror-logger.log`. This avoids keeping stdout/stderr
pipes or child close handlers attached to Pi's startup lifecycle.

### 2026-05-25 — v0.10.3 release candidate prepared

Prepared `v0.10.3 — Pi Startup Maintenance` as a patch release candidate after
production validation confirmed conversation maintenance was blocking Pi startup.
Bumped package version to `0.10.3`, added `docs/releases/v0.10.3.md`, and listed
it in the release index.

Release-note smoke renders `v0.10.3` correctly. Validation: 142 focused tests
passed; ruff lint and format checks passed; `node --check
.pi/extensions/mirror-logger.ts` passed; `git diff --check` passed.

### 2026-05-25 — Pi startup maintenance moved to background

Production validation showed Pi startup remained slow and the visible counter
kept running while Mirror performed startup maintenance. The slow path is the
conversation maintenance work, not the release check: session maintenance can
close stale conversations, backfill Pi JSONL sessions, and extract pending
conversations, which may call LLMs.

Added a fast startup path for Pi: `conversation-logger session-start --fast`
unmutes logging and returns immediately. The Pi extension now opens with the
fast path, renders welcome/status, and starts `conversation-logger
session-maintenance` in the background with per-step timing logged when it
finishes. The original `session-start` command remains available for runtimes or
manual use that want blocking maintenance.

Validation: focused conversation logger tests passed; ruff lint and format
checks passed; `node --check .pi/extensions/mirror-logger.ts` passed; `git diff
--check` passed. Manual timing confirmed the blocking maintenance path can exceed
120 seconds on the current personal Mirror, justifying the background split.

### 2026-05-25 — v0.10.2 release candidate prepared

Prepared `v0.10.2 — Fresh Release Awareness` as a patch release candidate after
production validation showed a fresh welcome cache pinned the visible update
notice to `v0.10.0` even after stable advanced to `v0.10.1`. The fix refreshes
visible `update_available` cache entries before rendering while keeping
`up_to_date` cache entries cheap.

Bumped package version to `0.10.2`, added `docs/releases/v0.10.2.md`, and listed
it in the release index. Validation: 122 targeted welcome/runtime tests passed;
ruff lint and format checks passed; `git diff --check` passed.

### 2026-05-25 — v0.10.1 release candidate prepared

Prepared `v0.10.1 — Welcome Startup Clarity` as a patch release candidate after
production validation of v0.10.0. Bumped package version to `0.10.1`, added
`docs/releases/v0.10.1.md`, and listed it in the release index.

Release-note smoke renders `v0.10.1` correctly. Validation: targeted welcome
checks passed; ruff lint and format checks passed; `node --check
.pi/extensions/mirror-logger.ts` passed; `git diff --check` passed.

### 2026-05-25 — Welcome update notice wording and startup status improved

Production validation after publishing v0.10.0 showed two welcome UX frictions:
Pi could spend noticeable time in startup work without saying what it was doing,
and the update notice wording was too operational. Pi now sets an immediate
status message while checking sessions/memories and another while checking
release status. The welcome now says `New Version Available` instead of `Update
available`, and Pi renders that welcome as a warning-level notice for stronger
visual emphasis.

Validation: targeted welcome tests passed; ruff lint and format checks passed;
`git diff --check` passed.

### 2026-05-25 — v0.10.0 release candidate prepared

Prepared `v0.10.0 — Web Visibility` as the minor release candidate for the
completed CV9.E6 epic. Bumped package version to `0.10.0`, added
`docs/releases/v0.10.0.md`, and listed it in the release index.

Release-note smoke renders `v0.10.0` correctly. `runtime release-doctor --target
v0.10.0` passes repository, version, release note, heading, and release index
checks, while correctly failing on the dirty tree until the release candidate
commit is made. Validation: 183 targeted tests passed; ruff lint and format
checks passed; `node --check src/memory/web/static/app.js` passed; `git diff
--check` passed.

### 2026-05-25 — CV9.E6 Web Visibility validated and closed

Completed CV9.E6.S6 and closed the Web Visibility epic. The read-only web
surface now has a validated Identity perspective, shared object detail and
Source Context, and a journey-centric Workspace perspective.

Personal Mirror validation first exposed a release-blocking data-truth issue:
Workspace was rendering the database correctly, but recent Pi Builder
conversations were missing journey associations. After the core fix and
backup-gated historical repair, Navigator visual validation confirmed that
Workspace now reflects Mirror Mind, Maestro, and other journeys correctly.

Validation: 62 focused tests passed; ruff lint and format checks passed;
`node --check src/memory/web/static/app.js` passed; `git diff --check` passed;
Navigator browser validation accepted the repaired Workspace state.

### 2026-05-25 — Pi Builder journey association repaired

During CV9.E6.S6 personal Mirror validation, Workspace revealed a data-truth
bug: recent Pi Builder sessions were logged with messages but without journey
association, so active journeys such as Mirror Mind and Maestro appeared stale
or empty.

Fixed the core conversation logger so SKILL.md commands without an explicit
session id fall back to the latest active runtime session, and Pi user-message
logging refreshes runtime session activity. Added an explicit repair command,
`conversation-logger repair-journeys [--limit N] [--apply]`, with dry-run
review and backup-gated apply for historical conversations.

Applied the repair to the personal Mirror after backup
`memory_20260525_083122.zip`: 45 high-confidence conversations were associated
with journeys, the active validation conversation was attached to `mirror-mind`,
and the `mirror-mind` journey identity was restored to active so Workspace can
list it. Post-repair Workspace selects Mirror Mind and shows recent
conversation cards; Maestro now shows its recent conversations.

Validation: 62 focused tests passed; ruff lint and format checks passed;
`node --check src/memory/web/static/app.js` passed; `git diff --check` passed.

### 2026-05-24 — Journey-centric Workspace dashboard added

Completed CV9.E6.S5. Workspace now opens as a journey-centric operational surface rather than a generic stacked dashboard. The left side shows active journeys ordered by most recent activity; the central area shows the selected journey as a profile-style workspace with Briefing, Conversations, Tasks, Memories, and Decisions tabs.

The selected journey defaults to the most recently worked active journey based on recent conversations, memories, and tasks, and can be changed through the journey sidebar. The Briefing tab renders the real journey identity content as formatted Markdown-like text. Decisions are shown as journey-filtered decision memories when available, with honest empty states otherwise.

Validation: `uv run pytest tests/unit/memory/surfaces tests/unit/memory/web tests/unit/memory/test_public_api.py` passed with 40 tests; Ruff lint and format checks passed; `node --check src/memory/web/static/app.js` passed; manual browser review accepted the Workspace direction.

### 2026-05-24 — Object detail and source context added

Completed CV9.E6.S4. The Identity Map now drills into supported objects through a shared read-only detail view. Self, Ego, Shadow, and personas open into a common page with summary, rendered Markdown-like content, Source context, Related links, and metadata.

The public language moved from technical evidence/provenance affordance to **Source Context**. Identity and persona details show explicit source paths such as `identity/self/soul` or `persona/engineer` and state when content is not inferred from memories. Shadow can open as an honest placeholder when no explicit shadow entry exists. Persona detail titles and icons now use product labels rather than legacy headings inside persona content.

Validation: `uv run pytest tests/unit/memory/surfaces tests/unit/memory/web tests/unit/memory/test_public_api.py` passed with 37 tests; Ruff lint and format checks passed; `node --check src/memory/web/static/app.js` passed; manual browser review accepted the detail experience.

### 2026-05-24 — Agentic web console idea captured

During CV9.E6 web visibility work, captured a future product direction: a browser-based agentic console where users express Mirror update intent in natural language, a headless agent proposes or performs controlled operations, and the browser shows the run timeline, approvals, and evidence.

Created `docs/product/envisioning/agentic-web-console.md` and added the idea to the roadmap radar. This is explicitly outside the current read-only web visibility scope. It should graduate only after the basic visibility foundation is useful and stable.

No runtime behavior changed.

### 2026-05-24 — Identity Map page validated

Completed CV9.E6.S3, renamed from Atlas Identity and Persona Map to **Identity Map Page** after product review clarified that the whole map is an identity surface. The public UI now labels the perspective as Identity while the internal `atlas` route remains stable.

The page renders a reflective map of Self, Ego, Shadow, Personas, and Memories. Self is scoped to `self/soul` and shown as Alma with Purpose/Principles/Values. Ego is Expression with Self-image/Behavior/Constraints. Shadow is Tension with integration-oriented chips. Personas are presented as a social/action team of persona initials and names. Memories are presented as category counts with proportional bars rather than individual memory records.

This matters because the web surface moved from a database-shaped card grid toward a product-shaped identity map. The story also clarified an important taxonomy boundary: the identity table is a broad context registry, not the same thing as Self.

Validation: `uv run pytest tests/unit/memory/surfaces tests/unit/memory/web tests/unit/memory/test_public_api.py` passed with 35 tests; Ruff lint and format checks passed; Navigator browser review accepted the Identity Map page direction.

### 2026-05-24 — Web perspective shell added

Completed CV9.E6.S2 for the local web visibility track. The web app now has a shared shell for Atlas, Workspace, and Docs; a discreet perspective switcher; user-home default perspective persistence in `web/preferences.json`; and shell/surface APIs for Atlas and Workspace. Atlas and Workspace render initial read-only content from `MemoryClient.surfaces`, while Docs remains available as a dedicated mode with the documentation sidebar.

Navigator browser review corrected the shell boundary: the large first-run chooser was removed from the main experience, perspective tabs were made compact, Atlas/Workspace use full viewport width, and the docs sidebar appears only in Docs mode. Deeper Atlas home design is deferred to S3; Workspace dashboard design is deferred to S5.

Validation: `uv run pytest tests/unit/memory/web tests/unit/memory/surfaces tests/unit/memory/test_public_api.py` passed with 35 tests; Ruff lint and format checks passed for web code.

### 2026-05-24 — Web Surface Foundation implemented

Completed CV9.E6.S1 for the local web visibility track. Added `src/memory/surfaces/` as the read-model boundary between web routes and Mirror Core services, with typed DTOs for Atlas, Workspace, object detail, evidence, and search. `MemoryClient` now exposes `mem.surfaces` so future web routes can consume UI-shaped read models without querying SQLite directly or composing domain meaning inline.

The first slice intentionally stays architectural: Atlas and Workspace surfaces return deterministic read models with honest empty states, identity/persona object details are supported, evidence exposes an explicit no-provenance state, and search has a stable skeletal contract. Full UI routing, perspective persistence, and richer evidence remain in later CV9.E6 stories.

Validation: `uv run pytest tests/unit/memory/surfaces tests/unit/memory/web tests/unit/memory/test_public_api.py` passed with 27 tests; Ruff lint and format checks passed for the surface layer and client integration; Navigator manual contract review accepted the boundary.

### 2026-05-23 — v0.9.1 release candidate prepared

Prepared `v0.9.1 — Welcome Release Awareness` as a patch release candidate for S18. Bumped package version to `0.9.1`, added `docs/releases/v0.9.1.md`, and listed it in the releases index.

Release-note smoke renders `v0.9.1` as latest. `runtime release-doctor --target v0.9.1` passes version, release note, heading, and release index checks, while correctly failing on the dirty tree until the release candidate commit is made. Validation: 121 targeted welcome/runtime tests passed; ruff, format check, story-scoped mypy, and `git diff --check` passed.

### 2026-05-23 — Welcome and status release awareness added

Completed CV9.E3.S18. Welcome now has network-tolerant release awareness: it reads and writes `<mirror-home>/runtime/update-check.json`, may refresh stale or missing cache with a lightweight `git ls-remote` check, never fetches or mutates refs, and fails softly when the remote is unavailable. Remote welcome checks can be disabled with `MIRROR_WELCOME_REMOTE_UPDATE_CHECK=off`.

Added `python -m memory welcome --status-line` for compact cache-only runtime status. Pi's `mirror-logger` status bar now uses this command, producing signals such as `◇ alisson-vale · ✓` or `◇ alisson-vale · ⬆ v0.9.0` while keeping detailed explanation in the welcome card.

Validation: 121 targeted welcome/runtime tests passed; ruff, format check, story-scoped mypy, and `git diff --check` passed.

### 2026-05-23 — v0.9.0 stable release published and fresh-user update smoke passed

Published `v0.9.0 — Self-Update Done` to the stable channel. `runtime release-promote --target v0.9.0 --push` pushed both `refs/tags/v0.9.0` and `refs/heads/stable` to commit `fac6da3`.

Ran a fresh-user stable update smoke from a temporary clone pinned at `v0.8.0` with an isolated Mirror home. The clone detected `origin/stable @ fac6da3`, dry-run planned a pull of 8 commits, and `runtime update` fast-forwarded from `4bdff1b` to `fac6da3` with backup, verification, migrations, and post-update status all passing. Post-update `runtime version` reported `0.9.0`, `runtime status` was ready, and `runtime release-notes latest` rendered `v0.9.0 — Self-Update Done`.

This closes CV9.E3's Self-Update Done track. The stable update path has now been validated from one published stable release to the next without manual git intervention in the smoke clone.

### 2026-05-23 — v0.9.0 release candidate prepared

Prepared `v0.9.0 — Self-Update Done` as the release candidate for the CV9.E3 S13–S17 arc. Bumped package version to `0.9.0`, added `docs/releases/v0.9.0.md`, and listed the release in `docs/releases/index.md`.

Release-note smoke renders `v0.9.0` as latest. `runtime release-doctor --target v0.9.0` now passes version, release note, heading, and release index checks, while correctly failing on the dirty tree until the release candidate commit is made. Tag creation and stable promotion remain next steps after commit and final validation.

Validation: 98 targeted runtime tests passed; ruff, format check, story-scoped mypy, and `git diff --check` passed.

### 2026-05-23 — Stable promotion execution path added

Completed CV9.E3.S16. Added `python -m memory runtime release-promote --target vX.Y.Z [--dry-run] [--push]` as the controlled stable promotion path. Promotion runs the release doctor first and blocks on failures, creates a missing release tag at `HEAD`, reuses tags already at `HEAD`, refuses mismatched tags, creates or fast-forwards local `stable` only when safe, and publishes only when `--push` is explicit.

Dry-run does not mutate tags, branches, refs, or files. The command does not fetch, force-push, rewrite tags, bump versions, write release notes, back up, migrate, or update production clones.

Validation: 98 targeted runtime tests passed; ruff, format check, story-scoped mypy, and `git diff --check` passed. Manual dry-run in the dirty dev clone failed safely because `v0.9.0` is not prepared; no tags or branches were created.

### 2026-05-23 — Release promotion doctor added

Completed CV9.E3.S15. Added `python -m memory runtime release-doctor --target vX.Y.Z` as a read-only release promotion preflight. The doctor checks repository availability, clean git state, package version, release-note file, release-note heading, release index link, tag state, and stable ref relationship, then renders a pass/warn/fail checklist.

The command does not fetch, tag, merge, push, edit files, back up, migrate, or modify refs. Warnings return zero because a pre-promotion candidate may legitimately lack a tag or stable advancement; failures return non-zero for incoherent or unsafe states.

Validation: 90 targeted runtime tests passed; ruff, format check, story-scoped mypy, and `git diff --check` passed. Manual smoke in the dirty dev clone showed expected read-only failures for unprepared `v0.9.0` and historical `v0.8.0` tag mismatch against current `HEAD`.

### 2026-05-23 — Release-note skill parity completed

Completed CV9.E3.S14. Release notes are now discoverable across supported runtime skill surfaces: Pi keeps `/mm-release-notes`, Gemini/Codex shared skills expose `mm-release-notes` through `.agents/skills`, and Claude Code has `/mm:release-notes`. Help surfaces, `AGENTS.md`, and `REFERENCE.md` now list the command.

No runtime core behavior changed. The skills remain thin wrappers around `uv run python -m memory runtime release-notes [latest|vX.Y.Z]` and preserve the rule to show output verbatim unless the user asks for a summary.

Validation: structural skill checks passed; `runtime release-notes latest` and `runtime release-notes v0.8.0` both rendered `v0.8.0 — Stable Self-Update Foundation`; 82 targeted runtime tests passed; ruff, format check, and `git diff --check` passed.

The Ariad visualization experiment adopted the inline taxonomy-card grammar: `🟪[CV9]`, `🟦[E3]`, `🟩[S14]`, with method state shown separately through `✓`, `◉`, `○`, and `✕`.

### 2026-05-23 — Release-aware stable update notices added

Completed CV9.E3.S13. Stable-channel update surfaces now prefer release language when local refs contain newer release notes: dry-run can show the target release version, title, digest, and preview/update commands, while successful stable updates include an `Installed release` block after fast-forward. `runtime update --check` remains conservative and non-mutating: it can report an available remote commit through `git ls-remote`, but it does not fetch release-note files and says so when details are unavailable.

Commit-oriented summaries remain as fallback, especially for `main` dogfooding. The updater safety pipeline is unchanged: status gate, backup, verification, fast-forward-only update, migrations, and post-update status still govern mutation.

Validation: 99 targeted runtime and welcome tests passed; ruff, format check, story-scoped mypy, and `git diff --check` passed. Manual smoke in the dev clone confirmed the expected safety boundary (`stable` is `local_ahead`; dry-run is blocked by the dirty dev tree), so end-to-end stable update validation remains for CV9.E3.S17.

Also recorded an Ariad/Maestro visualization experiment for the story. The next visualization cycle should add a bird's-eye `CV → Epic → Story` map and a horizontal board to show cards moving through flow lanes.

### 2026-05-22 — Next release target defined: v0.9.0 Self-Update Done

After publishing `v0.8.0 — Stable Self-Update Foundation`, defined the next release target as `v0.9.0 — Self-Update Done`. The intended scope is CV9.E3.S13–S17: release-aware update notices, release-note skill parity, release promotion preflight/doctor, controlled stable promotion path, and fresh-user stable update smoke.

Updated the `mirror-mind` journey path in the memory database so a future session can resume directly at CV9.E3.S13.

### 2026-05-22 — v0.8.0 stable release published

Published `v0.8.0 — Stable Self-Update Foundation` as the first prospective stable-channel release. Release commit `4bdff1b` was tagged as `v0.8.0` and `origin/stable` was fast-forwarded to the same commit. CI was green before tagging and promotion.

The Navigator manually updated the production clone (`~/mirror`) through the documented stable self-update route. All validation commands succeeded: runtime version, update check, update execution, runtime status, release notes latest, and welcome. Production now confirms version `0.8.0`, update channel `stable`, ready status, and release notes for `v0.8.0`.

### 2026-05-22 — v0.8.0 release candidate prepared

Prepared the first prospective stable-channel release candidate: `v0.8.0 — Stable Self-Update Foundation`. Bumped `pyproject.toml` to `0.8.0`, created `docs/releases/v0.8.0.md`, and added the release to `docs/releases/index.md`.

This release candidate packages the self-update foundation: runtime health, diagnosis, backup, dry-run, update check, safe update execution, updater self-recovery, stable/main channels, welcome version visibility, and runtime release-note access.

### 2026-05-22 — Self-Update Done track opened

Reframed CV9.E3 Distribution & Tooling around the Self-Update Done track. Completed self-update mechanism work now leads into the remaining release-management stories: first stable release publication, release-aware update notices, release-note skill parity, promotion preflight/doctor, stable promotion execution path, and fresh-user stable update smoke.

Opened CV9.E3.S12 First Stable Release Publication with plan and test guide. Proposed release: `v0.8.0 — Stable Self-Update Foundation`.

### 2026-05-22 — Stable channel operations documented

Created `origin/stable` at the validated `6c58e9c` baseline and switched the production clone's update channel to `stable`. `runtime update --check` now reports `origin/stable @ 6c58e9c` and `Availability: up_to_date` in production.

Expanded `REFERENCE.md` with practical channel commands: switch to stable, switch to main, remove the marker, and understand why `Git branch: main` may coexist with `Update channel: stable`. Added troubleshooting entries for missing/unfetched stable channels, older versions treating `.mirror-update-channel` as a dirty file, unexpected main channel display, and missing release notes before the first prospective release.

### 2026-05-22 — Stable/main release channels added

Added local update channel support through `.mirror-update-channel`. Missing or invalid channels default to `stable`; `main` is the integration/dogfooding channel. Runtime status, version, update check, dry-run, update execution, updater repair, and welcome can now surface or use the configured channel.

Added `python -m memory runtime release-notes [latest|vX.Y.Z]` plus the `mm-release-notes` skill so users can ask Mirror: "What's new in the latest Mirror Mind release?" without knowing the underlying CLI command.

Documented the release-management boundary: pushes to `main` are integration, while `stable` advances only through release promotion after versioning, release notes, CI, smoke validation, tagging, and fast-forward.

### 2026-05-22 — Updater self-recovery added

Added a code-only updater repair lane for the case where `runtime update` cannot complete its full status gate because stale updater code crashes before planning. `runtime update` now catches status-gate crashes and falls back automatically; `runtime update --repair-updater` exposes the lane explicitly.

The repair lane uses a minimal safety gate: clean git tree, configured upstream, optional fetch, fast-forward only, optional database backup when the Mirror home and database are available, and migrations skipped. Successful repair prints the next step: rerun `python -m memory runtime update` with the repaired updater.

Verification:

```bash
PYTHONPATH=src uv run pytest tests/unit/memory/cli/test_welcome.py tests/unit/memory/cli/test_runtime.py tests/unit/memory/cli/test_build.py tests/unit/memory/extensions/test_migrations.py
uv run --extra dev ruff check src/ tests/
uv run --extra dev ruff format --check src/ tests/
uv run --extra dev mypy src/memory/cli/runtime.py
```

### 2026-05-22 — Welcome version and update UX added

Added installed version visibility to `python -m memory welcome`. The welcome now shows `Version <version>` and, when local git refs already show the checkout is behind upstream, renders a no-network update notice that points to `runtime update`.

Enhanced `python -m memory runtime update` so successful installs that move to a new commit include an `Installed changes` summary from `git log <previous>..<new>`. This gives the user a compact post-install explanation even before formal release notes exist for every update.

While applying the change to production, the previous self-update command exposed a status robustness bug: extension health inspection could raise `sqlite3.OperationalError` instead of reporting an attention-needed extension health state. The runtime status path now converts extension database table inspection failures into explicit extension health notes.

Verification:

```bash
PYTHONPATH=src uv run pytest tests/unit/memory/cli/test_welcome.py tests/unit/memory/cli/test_runtime.py
uv run --extra dev ruff check src/ tests/
uv run --extra dev ruff format --check src/ tests/
uv run python -m memory welcome --mirror-home /Users/alissonvale/.mirror-minds/alisson-vale
```

### 2026-05-24 — CV9.E6 Web Visibility roadmap created

Added CV9.E6 as the roadmap epic for the Mirror Mind 1.0 web visibility surface. The epic is Ariad-compatible, with six planned stories covering the Web Surface foundation, perspective shell, Atlas identity/persona map, object detail and evidence, Workspace dashboard, and personal Mirror validation. Updated the CV9 and roadmap indexes so the new work is integrated with the existing 1.0 plan.

### 2026-05-24 — Web docs browser opens on docs home

Adjusted the local web docs browser so a session without an explicit `?path=` opens on `docs/index.md` instead of the first alphabetic document. Moved the Python API reference to `docs/product/api.md` and the architecture reference to `docs/product/architecture.md`, then linked both from Product so the web navigation groups Mirror Core product surfaces together. Verified with `uv run pytest tests/unit/memory/web`.

### 2026-05-22 — Documentation information architecture updated

Completed CV9.E5.S2 using Ariad's documentation pattern as the reference: short narrative home, explicit Start Here paths, and the Process / Project / Product triad with a practical Reference layer. `docs/index.md` now routes new users, operators, contributors, and developers to the right surfaces.

Made a conservative pre-1.0 decision not to move files only for symmetry. `docs/releases/`, architecture and Python API references, and operations docs under `docs/process/` remain in explicit reader paths. Added a worklog scaling rule: keep a single file through 1.0, then archive by release or year if needed.

### 2026-05-22 — CV9.E3 closed and CV9.E5.S2 opened

Closed CV9.E3 Distribution & Tooling in the roadmap after completing the full runtime update path: status, diagnosis, backup, version inspection, update availability, dry-run planning, clone role guard, and safe update execution.

Opened CV9.E5.S2 Documentation Information Architecture with a plan and test guide. The story will turn the docs home into a clearer entry point and make runtime operation, project history, process guidance, product docs, and developer references easier to navigate before 1.0.

### 2026-05-22 — Safe runtime update execution added

Added `python -m memory runtime update` as the first mutating self-update command. Execution runs as an ordered pipeline of explicit stages: status gate, fetch upstream, plan, database backup, backup verification, fast-forward only git merge, migrations through a one-shot `MemoryClient` open, and post-update status check. The first failure stops the pipeline and prints a recovery block with the backup path and previous commit when applicable.

Flags: `--no-fetch` skips network and plans from local refs only; `--skip-migrations` applies code without opening the database. `--dry-run` and `--check` remain read-only.

Verification:

```bash
PYTHONPATH=src uv run pytest tests/unit/memory/cli/test_runtime.py tests/unit/memory/cli/test_build.py tests/unit/memory/extensions/test_migrations.py
uv run --extra dev ruff check src/ tests/
uv run --extra dev ruff format --check src/ tests/
```

Result: 85 targeted tests passed. Static checks clean.

### 2026-05-22 — Clone role guard added

Introduced an explicit clone role marker (`.mirror-clone-role`) at the repository root, with values `production` and `dev`. Default is `production` when the file is missing, unreadable, or unknown. `runtime status` and `runtime version` now report the clone role on a dedicated line. `python -m memory build load <slug>` refuses to start Builder Mode in clones marked `production`, exiting with a clear message and an override hint. The override is `--ignore-production-role`, which proceeds with a visible warning to the user.

This matters because development work had been landing in the production clone (`~/mirror`) by accident, with no signal to the user. The role marker, the runtime surfaces, and the Builder Mode guard turn the production/dev boundary into something the system enforces instead of something humans must remember.

Verification:

```bash
PYTHONPATH=src uv run pytest tests/unit/memory/cli/test_runtime.py tests/unit/memory/cli/test_build.py
uv run --extra dev ruff check src/ tests/
uv run --extra dev ruff format --check src/ tests/
uv run python -m memory runtime status
uv run python -m memory build load mirror-mind
```

Result: targeted runtime and build tests pass. Manual smoke confirms the dev clone reports `Clone role: dev` and Builder Mode proceeds; flipping the marker to `production` and rerunning `build load` exits with the expected refusal; `--ignore-production-role` overrides with a visible warning.

### 2026-05-22 — Runtime version and update availability added

Added `python -m memory runtime version` for offline local version visibility and `python -m memory runtime update --check` for explicit remote update discovery. The check uses the configured upstream branch and `git ls-remote`, so it may contact the network but does not fetch, pull, change refs, create backups, run migrations, or touch the database.

Verification:

```bash
PYTHONPATH=src uv run pytest tests/unit/memory/cli/test_runtime.py tests/unit/memory/extensions/test_migrations.py
uv run python -m memory runtime version
uv run python -m memory runtime update --check
```

Result: targeted tests passed. Manual check reported the local runtime up to date with `origin/main`.

### 2026-05-22 — Runtime drift diagnosis and local repair policy added

Integrated the local drift reconciliation work on top of the remote self-update track. `python -m memory runtime diagnose` now classifies repository drift, unknown core migration rows, unknown extension migration rows, pending migrations, checksum drift, and invalid extension manifests into repair-oriented findings without mutating files or the database.

Added `docs/process/runtime-repair-policy.md` and ignored `pi_exports/` so Pi `/export` HTML files can be preserved locally without dirtying the repository. The policy distinguishes Pi's resumable JSONL sessions under `~/.pi/agent/sessions/` from derived HTML exports, and requires backup before any database mutation.

Verification: focused runtime and extension migration tests passed. Local production database drift was repaired under backup before this integration: obsolete personal core migration rows were removed, the retired pre-Ariad Maestro migration row was removed, and the retired `ext_maestro_check_runs` table was dropped.

### 2026-05-22 — Runtime backup and recovery prerequisite added

Added `python -m memory runtime backup` and `python -m memory runtime backup --verify PATH` as the backup/recovery prerequisite for future self-update execution. Runtime backup reuses the existing database backup implementation, structurally verifies the resulting archive, and prints the manual recovery route without restoring files automatically.

Verification checks that backup archives are readable zip files, contain `memory.db`, include only safe relative entries, and reject missing, malformed, or unsafe archives. Recovery remains manual by design in this story.

Verification: focused runtime and backup tests passed, ruff check and format check passed, story-scoped mypy passed for `src/memory/cli/runtime.py`, and isolated manual validation used a temporary Mirror home.

### 2026-05-22 — Runtime update dry-run added

Added `python -m memory runtime update --dry-run` as the planning step before any self-update execution. The command reuses runtime status as its safety gate, inspects the local branch's configured upstream without fetching or mutating refs, and reports whether the runtime is already up to date, behind upstream, ahead of upstream, diverged, missing an upstream, or blocked by unsafe current state.

The dry-run is intentionally non-mutating: it does not fetch, pull, back up, migrate, or edit files. It emits the backup and validation steps that a future real update must perform.

Verification: focused runtime tests passed, ruff check and format check passed, and story-scoped mypy passed for `src/memory/cli/runtime.py`. Manual validation confirmed the dirty-tree gate blocks update planning as expected.

### 2026-05-22 — Runtime status health checks added

Expanded `python -m memory runtime status` with read-only health checks for core database migrations and installed extensions. The command now reports whether the core `_migrations` ledger is current against known migrations and whether installed extensions have valid manifests, pending command-skill migrations, or checksum drift in applied migration files.

This keeps the self-update path conservative: status observes the runtime without applying migrations, repairing extensions, or mutating the database. Future update dry-runs can now start from a stronger current-state diagnosis.

Verification: 1073 tests passed; ruff check and format check passed; story-scoped mypy passed for changed modules; `git diff --check` passed. `mypy src/memory` still fails on pre-existing typing debt in unrelated modules.

### 2026-05-22 — Runtime status command added

Added `python -m memory runtime status` as the first self-update prerequisite. The command is read-only and reports Mirror version, repository path, git branch, commit, dirty tree state, mirror home, database path, installed extensions, Python version, and `MEMORY_ENV`.

This matters because self-update work must start from a known state. A dirty tree, missing mirror home, missing database, or non-git checkout now surfaces as `Status: attention needed` before any update mechanism exists.

Verification:

```bash
uv run pytest tests/unit/memory/cli/test_runtime.py tests/unit/memory/test_main.py
uv run python -m memory runtime status
```

Result: 14 targeted tests passed. Manual status returned `attention needed` while the working tree was dirty, as expected.

### 2026-05-19 — CV9.E5.S1 complete: Development process and prospective versioning

Adopted the Mirror Mind development process and prospective versioning model.
The process guide now uses Driver/Navigator as the structural collaboration
model, explicitly connects it to XP pair programming, adds Engineering Lineage,
WIP discipline, discovery/envisioning work, manual Navigator validation, push
policy, and PR guidance.

Created process docs for the process/project/product triad, expand/collapse,
versioning, release notes, and prospective release documentation. Versioning is
prospective from CV9.E5 onward: historical versions through `v0.7.0` remain
historical and are not reinterpreted; CV9 completion may become the first
prospective major boundary (`v1.0.0`).

Navigator review through the Web Console surfaced a follow-up story,
CV9.E5.S2 Documentation Information Architecture, for the docs home, folder
cover pages, release location, worklog scaling, troubleshooting placement,
architecture/API placement, and envisioning structure.

Verification: 1058 tests passed; ruff check and format check passed; `git diff
--check` passed. `mypy src/memory` currently fails on pre-existing typing debt
in `src/`, not introduced by this documentation/process story.

### 2026-05-19 — Roadmap and journey status reconciled

Aligned the public docs and Builder context after CV9.E4 completion. CV9 now
shows as in progress rather than planning, CV9.E4 is marked done, CV9.E3 is
marked in progress with S1 done, CV14 status reflects E1–E2 done with E3–E4
provisional, and the Builder context now reports version 0.7.0. The
`mirror-mind` journey identity and journey path were updated to match the repo
state.

### 2026-05-15 — CV9.E4 complete: Documentation Polish

All 7 stories shipped. The documentation information architecture is redesigned
around audience and responsibility.

**S1 — README reduction.** Rewrote README.md around the contractor/team
narrative arc. Under 100 lines. Removed persona table, init walkthrough,
per-runtime instructions, commands table, and directory tree. Exits immediately
to Getting Started and REFERENCE.

**S2 — Getting Started consolidation.** Rewrote getting-started.md as a pure
linear onboarding document. Added subscription decision table (Codex Plus /
Claude Code Pro / Gemini AI Pro). Removed legacy migration workflow (REFERENCE
only). Reduced extension content to one paragraph with a pointer. Kept
12-persona table and verification checklist.

**S3 — REFERENCE split.** Created `docs/product/architecture.md` — 8 sections covering
system overview, repo structure, layer model, identity model, memory model,
runtime model, database schema, and runtime session model. REFERENCE.md trimmed
to three sections: commands table, configuration, and legacy migration workflow
(with removal-candidate note). Removed personas table, Mirror Mode procedure,
Python API (→ api.md), extensions operational guide (pointer only).

**S4 — Principles reorganization.** Split `docs/product/principles.md` into two
files. `principles.md` now contains only the six product behavior principles.
New `docs/process/engineering-principles.md` receives Code, Testing, and
Process sections. Updated `docs/index.md` and `docs/product/index.md` to
reflect the new structure.

**S5 — CLAUDE.md reduction.** Rewrote CLAUDE.md as a minimal structured context
file with two sections: Mirror Operating Instructions (all sessions) and Project
Context (Builder Mode on this repo). Replaced architecture description, commands
table, memory system detail, and extension detail with pointers.

**S6 — Cross-reference audit.** Added exploratory/synthesis label to
`docs/product/envisioning/index.md`. Verified all pointers introduced in S1–S5
resolve correctly.

**S7 — Python API doc.** Created `docs/product/api.md` covering all public
`MemoryClient` methods: lifecycle, conversations, memories, identity/journeys,
tasks, and attachments.

1125 tests pass. CI green.

### 2026-05-15 — CV9.E3.S1 complete: Zero-Friction Identity Onboarding

Delivers the first story of CV9.E3. A new user types their name once, runs
two commands, and has a working mirror. No YAML editing required before the
first session.

**`memory init <name>` now substitutes the user's name** into all template
files automatically via `_substitute_user_name()`. The `{{user_name}}` token
in `self/soul.yaml` and `user/identity.yaml` is replaced at init time.

**Templates rewritten as editorial products.** All core identity files —
`self/soul.yaml`, `ego/identity.yaml`, `ego/behavior.yaml`, `ego/constraints.yaml`,
`user/identity.yaml` — now ship with real, opinionated content derived from
lived identity. Biographical specifics stripped; philosophical operating
principles, behavioral postures, and tone rules kept as universals. No
fill-in instructions, no placeholder text.

**Language rules removed from the default templates.** The English-only
constraints previously baked into `ego/behavior.yaml` and `ego/constraints.yaml`
reflected Vinícius's specific setup, not a generic default. Most new users
are Brazilian Portuguese speakers. The mirror now responds in the user's
natural language from session one.

**Persona catalog expanded from 3 to 12.** Nine new personas added:
therapist, strategist, coach, researcher, teacher, doctor, financial,
designer, prompt-engineer. Each ships with identity, approach, capabilities,
briefing, and routing keywords. All are editorial products, not stubs.

**Progressive enhancement as the native narrative.** Onboarding docs
reframed: the first session uses generic identity — that is correct. The
mirror sharpens through use. `/mm-identity edit` is surfaced as the
natural next step, not as a remediation.

**README and Getting Started updated** to reflect the zero-edit flow,
the 12-persona table, and the progressive enhancement path.

10 new tests. 1125 pass. ruff clean. CI green.

### 2026-05-14 — Claude extension projection made explicit

Removed an accidentally generated Claude external-skill overlay from the mirror
repository and hardened the extension CLI so `expose-claude` and `clean-claude`
now require `--target-root`. Claude projection remains an explicit
project-local operation; Pi continues to consume installed external skills from
`~/.mirror-minds/<user>/runtime/skills/pi/`. Added gitignore guards for generated
Claude extension overlays.

### 2026-05-09 — Initial Mirror Web Console docs browser

Added the first local web console slice: a read-only documentation browser. The
console starts with `uv run python -m memory web`, binds to `127.0.0.1`, shows
a hierarchical docs tree matching the docs folders, and renders selected
documents as HTML through the `markdown` package. The docs reader rejects path
traversal and non-doc files outside allowed roots.

This is the first step toward a broader Mirror Web Console for inspecting and
later editing configuration, personas, identity, and journey state.

### 2026-05-09 — Coherence direction documented as Builder lifecycle

Captured the Maestro synthesis as product architecture and roadmap direction.
Maestro is now framed as a doing-first public product frame powered by Mirror
Core, not as a separate runtime or competing Builder mode. Coherence is specified
as a natural Builder lifecycle capability: preflight on Builder activation,
visible Units of Coherence in the Builder briefing, and postflight after
meaningful changes.

Added product and project docs for the path:
- `docs/product/envisioning/index.md`
- `docs/product/specs/coherence-runtime/index.md`
- `docs/project/roadmap/cv10-coherence-engine/`
- future placeholders for CV11 Localization and CV12 Audience Modes

### 2026-04-30 — v0.6.2 released: Gemini CLI skill surface consolidated under `.agents/skills`

Removed the duplicate `.gemini/skills/` symlink tree. Gemini CLI can read the
same project-local `.agents/skills/` surface used by Codex, and keeping both
surfaces creates duplicate/conflicting skill definitions.

Updated the current runtime docs to reflect the new single-surface rule:
`.pi/skills/` remains the source, `.agents/skills/` is the shared Gemini CLI/Codex
surface, Gemini CLI invokes with `/mm-*`, and Codex invokes with `$mm-*`.

### 2026-04-29 — v0.6.1 released: Codex skill syntax documentation fix

Patch release for the Codex runtime docs and skill activation correction.

The important user-facing fix: Codex activates Mirror Mind skills with
`$mm-*` syntax, for example `$mm-build mirror`, not `/mm-*`.

This release also aligns CV8 completion status across docs, fixes stale
Gemini/Codex story numbering from the order inversion, and keeps the verification
gate green after small type/lint cleanup.

### 2026-04-29 — Documentation audit: CV8 status and Codex skill syntax

Audited the public and operational docs after real Codex use showed that Codex
activates Mirror Mind skills with `$mm-*` syntax, not `/mm-*`.

Updated README, Getting Started, REFERENCE, CLAUDE/AGENTS instructions, the
runtime interface contract, the shared `mm-build` skill usage, and CV8 roadmap
pages. The docs now consistently show:
- Pi and Gemini CLI: `/mm-*`
- Codex: `$mm-*`
- Claude Code: `/mm:*`

Also corrected stale CV7/CV8 status in the docs map and roadmap, marked CV8.E6
and CV8.E7 done, and fixed old E1/E5 story-number drift left from the runtime
order inversion.

### 2026-04-29 — CV8.E6 complete: Codex runtime implementation

Added L3 parity for Codex via wrapper script and JSONL backfill.

**`backfill-codex-session` CLI** (`conversation_logger.py`): parses Codex JSONL,
extracts session ID, and logs user/assistant turns. Idempotent check prevents
duplicates.

**`scripts/codex-mirror.sh`**: wrapper script that handles the lifecycle.
`session-start` → `codex` → find newest JSONL for CWD → `backfill-codex-session`
→ `session-end-pi` → `backup`.

**Skill symlinks** (`.agents/skills/mm-*/`): 19 symlinks to `.pi/skills/mm-*/`.
Gives Codex native skill discovery for all Mirror Mind commands.

**`AGENTS.md`**: project-root context file for Codex.

**`codex` interface label**: added to `runtime-interface.md` and CLI.

---

### 2026-04-29 — CV8.E7 complete: Codex operational validation

Smoke test and documentation updated.

**Smoke test** (`scripts/smoke_codex.sh`): isolated DB, fake Codex JSONL,
verifies `backfill-codex-session` correctly logs messages with `interface='codex'`.
PASSED.

**Docs updated**:
- README: four runtimes, Codex in prerequisites and starting section
- Getting Started: four runtimes, Codex section added
- Runtime Interface Contract: Codex reference implementation and L3 details added

CV8 is effectively complete. Both Gemini CLI (L4) and Codex (L3) are now
first-class runtimes.

---

### 2026-04-29 — v0.5.1 released: Gemini CLI hooks tolerate missing `GEMINI_SESSION_ID`

Fixed the Gemini CLI hook integration after real runtime use showed that
`GEMINI_SESSION_ID` may be absent even though `session_id` is present in the
hook JSON payload. `log-user.sh`, `log-assistant.sh`, and `session-end.sh` now
prefer the environment variable when present and fall back to stdin. The Gemini
smoke test now unsets `GEMINI_SESSION_ID` to guard this path explicitly.

### 2026-04-29 — CV8.E1 complete: Gemini CLI spike — L4 full parity confirmed

Inspected Gemini CLI 0.38.2 (installed via Homebrew) against the Mirror Mind
runtime contract. All runtime questions answered in a single spike session.

**Hook system:** Full shell-hook lifecycle via `.gemini/settings.json`. Hooks
communicate over stdin/stdout JSON. Key events: `SessionStart`, `BeforeAgent`,
`AfterAgent`, `SessionEnd`. Every hook receives `session_id`,
`transcript_path`, `cwd`, and `timestamp` on stdin. `$GEMINI_SESSION_ID` is
also available as an env var — no stdin parsing needed for session identity.

**Session ID:** Stable UUID per session. Always present.

**Transcript:** Full JSON at `transcript_path` (`~/.gemini/tmp/<project>/chats/session-*.json`).
Structure mirrors Claude Code: `messages[]` with `type: user | gemini`, full text content.
Per-turn assistant logging via `AfterAgent.prompt_response` is preferred over backfill.

**Mirror Mode injection:** `BeforeAgent` → `hookSpecificOutput.additionalContext` —
text appended to the prompt before model processing. Automatic per-turn injection
without requiring explicit user invocation. Cleaner than Pi, equivalent to Claude Code.

**Skills:** Native SKILL.md discovery at `.gemini/skills/` — same format as Pi.
Model activates on demand via `activate_skill`. Existing Pi skills are directly reusable.

**SessionEnd limitation:** Best-effort — CLI exits without waiting. Mitigated by
deferred extraction (same model as Pi, already battle-tested).

**Target parity: L4 Full Parity.** All five levels satisfied.

**Order inversion decision recorded:** Gemini CLI first, Codex second. Rationale
in `docs/project/decisions.md`. CV8 index and roadmap updated.

**Also: v0.4.0 released** — marks CV7 Intelligence Depth complete. 997 tests,
ruff clean, CI green.

---

### 2026-04-29 — CV7.E4 complete: Memory Depth (S4 — Shadow as structural cultivation)

Four pieces completing the shadow architecture decided in the 2026-04-26
therapist session.

**Shadow composition wiring:** `touches_shadow` now propagates from
reception through `_resolve_defaults()` → `load()` →
`load_mirror_context()` → identity service. The shadow layer composes
asymmetrically: only when `touches_shadow=True` AND `identity.shadow`
has content. Composition includes a provenance framing line.

**`propose_shadow_observations()`** in `intelligence/shadow.py`: scans
shadow-candidate memories (layer=shadow or type=tension/pattern,
readiness_state in observed/candidate), loads existing structural shadow
content for dedup, calls the LLM once with the full pool.
`SHADOW_SCAN_PROMPT` encodes: ground in evidence, don't duplicate
existing structural content, return [] when insufficient. Fail-open.

**`get_shadow_candidate_memories()`** added to `MemoryStore`: one query
for all shadow-candidate memories.

**Bug fixed:** `create_memory()` INSERT now explicitly sets `use_count`
and `readiness_state` from the model — previously always used DB defaults.

**mm-shadow CLI**: scan / apply / reject / list / show.
On apply: writes to `identity.shadow.profile`, sources → `acknowledged`,
provenance recorded in `consolidations` table (action=`shadow_observation`).

**Skills**: `mm-shadow` (Pi) and `mm:shadow` (Claude Code).

CV7.E4 fully done: S1 (hybrid search) + S2 (honest reinforcement) +
S3 (consolidation) + S4 (shadow). CV7 is complete.

997 tests pass. ruff clean. CI green on Python 3.10 and 3.12.

---

### 2026-04-29 — CV7.E4.S3 complete: Consolidation as integration

The move from "the mirror remembers" to "the mirror grows". Raw extracted
memories now have a path into structural identity content.

**Promotion mechanism decision** documented in `decisions.md`:
Manual-by-acknowledgment for S3. Scan is automatic; promotion requires
explicit acceptance. Auto-by-repetition deferred until real sessions
produce calibration data.

**`consolidations` table** (migration 010): tracks proposals with full
provenance — source memory IDs, LLM proposal, user decision, final content,
timestamps. Action types: `merge | identity_update | shadow_candidate`.

**`cluster_memories()`** in `intelligence/consolidate.py`: greedy
single-linkage clustering by cosine similarity. Skips terminal states;
returns clusters of ≥2, capped at 5 per cluster.

**`propose_consolidation()`**: LLM call producing a JSON proposal per
cluster. CONSOLIDATION_PROMPT encodes three-action taxonomy and selection
rules (prefer merge when uncertain). Fail-open on LLM failure.

**CLI** `python -m memory consolidate <scan|apply|reject|list>`:
- `scan`: cluster + proposals, print, persist as pending
- `apply <id> [--content]`: execute (identity update / merge / shadow
  candidate), advance readiness_states, record provenance
- `reject <id>`: mark rejected, leave memories unchanged
- `list [--status]`: consolidation history

**Readiness state transitions on acceptance:**
- merge: originals → `integrated`; merged memory created with embedding
- identity_update: sources → `acknowledged`; identity layer appended
- shadow_candidate: sources → `candidate` for mm-shadow pass (S4)

**Skills**: `mm-consolidate` (Pi) and `mm:consolidate` (Claude Code).

972 tests pass. ruff clean. CI green on Python 3.10 and 3.12.

---

### 2026-04-29 — CV7.E4.S2 complete: Honest reinforcement

Replaces the naive `log1p(access_count)/3` (no decay, no use/retrieval
distinction) with a two-signal honest formula.

**Three new columns on `memories`** (migration 009):
- `last_accessed_at TEXT` — cached when the memory was last retrieved;
  updated atomically in `log_access()` so decay needs no extra query.
- `use_count INTEGER DEFAULT 0` — incremented via `log_use()` when the
  model explicitly draws on a memory in a response. Separate from retrieval.
- `readiness_state TEXT DEFAULT 'observed'` — Jungian progression state
  for S3/S4 consolidation and shadow work. Infrastructure only in S2.

**`reinforcement_score(access_count, use_count, last_accessed_at)`** in
`search.py`: use_signal = min(1, use_count/5); retrieval_signal =
log1p(access_count)/3 * exp(-ln2 * days / DECAY_DAYS). Weights:
USE_WEIGHT=0.7, RETRIEVAL_WEIGHT=0.3, DECAY_DAYS=180. At half-life,
retrieval signal halves; after 2 years it's ~6%.

**`hybrid_score()`** now takes a pre-computed `reinforcement` float
instead of raw `access_count`. Caller computes via `reinforcement_score()`.

**`MemoryClient.log_use(memory_id)`** exposed for skill-layer callers
to mark explicit use (infrastructure; wiring to Mirror Mode skill in S4).

**Config knobs**: `MEMORY_REINFORCEMENT_DECAY_DAYS`,
`MEMORY_REINFORCEMENT_USE_WEIGHT`, `MEMORY_REINFORCEMENT_RETRIEVAL_WEIGHT`.

**`evals/retrieval.py`**: 10 deterministic probes documenting the scoring
behavioral contract. Free to run, no API calls. All 10 pass.

945 tests pass. ruff clean. CI green on Python 3.10 and 3.12.

---

### 2026-04-28 — CV7.E4.S1 complete: Hybrid search 2.0

Adds FTS5 full-text lexical search as a new signal in the hybrid scorer and
MMR deduplication to suppress near-identical results from the ranked list.

**`memories_fts` FTS5 table** (`schema.py`, migration 008): external content
table referencing `memories` via rowid. Three triggers (`ai`, `ad`, `au`)
keep the FTS index in sync with every insert, update, and delete. Migration
skips on fresh databases (SCHEMA handles it); populates from existing rows
on existing databases. Migration 008 is idempotent.

**`fts_search(query, memory_type, layer, journey, limit)`** on `MemoryStore`:
converts the query to a safe FTS5 expression (per-word double-quoting avoids
operator injection), joins back to `memories` to apply structured filters,
returns `(memory_id, rank_score)` pairs where `rank_score = 1/(1+rank)`.
Degrades gracefully to `[]` on any `sqlite3.OperationalError`.

**Updated `SEARCH_WEIGHTS`** in `config.py`: added `lexical: 0.15`;
rebalanced to sum to 1.0 (semantic 0.50, recency 0.15, reinforcement 0.10,
relevance 0.10, lexical 0.15). Added `MMR_DEDUP_THRESHOLD = 0.92`.

**`mmr_dedupe(candidates, limit, threshold)`** in `search.py`: Maximal
Marginal Relevance pass. Iterates candidates in score order; suppresses any
candidate whose max cosine similarity to already-selected results meets or
exceeds threshold. Returns up to `limit` SearchResult values.

**Updated `MemorySearch.search()`**: FTS5 rank scores fetched once per
search call; added to the hybrid score via lexical weight; MMR dedup applied
before logging access and returning results.

917 tests pass. ruff clean.

---

### 2026-04-28 — CV7.E3 complete: Extraction Quality

All four stories shipped. E3 is done.

**S4 — Generated descriptors (sidecar table)**

Adds routing-optimized 1-2 sentence descriptors for personas and journeys,
stored in a new `identity_descriptors` sidecar table keyed by `(layer, key)`.

`identity_descriptors` table: `(layer, key)` primary key, `descriptor TEXT`,
`generated_at TEXT`. Added to `schema.py` and `migrations.py` (007).

`IdentityDescriptor` dataclass in `models.py`. Storage methods on
`IdentityStore`: `upsert_descriptor`, `get_descriptor`, `get_descriptors_by_layer`
(the hot path: one query per layer returns `{key: descriptor}`).

`DESCRIPTOR_PROMPT` in `prompts.py`: adapts rules for persona vs journey;
150-char max; no meta-system references.

`generate_descriptor(content, layer, key, on_llm_call)` in `extraction.py`:
plain text output; returns `""` on empty content or LLM failure.

`mirror.py` reception: loads descriptors via `get_descriptors_by_layer` (one
query per layer before building the candidate list); uses descriptor when
present, falls back to `content[:200]` when absent. No flag needed.

`python -m memory descriptor generate [--layer L] [--key K]`: generates and
stores descriptors via LLM. Default: all personas + all journeys.
`python -m memory descriptor list [--layer L]`: shows stored descriptors.

Eval: `descriptor-quality` probe added to `evals/extraction.py` (10 total).
Tests: 7 unit tests for `generate_descriptor`; 6 storage contract tests in
`test_identity_descriptor.py`.

905 tests pass. ruff clean.

---

### 2026-04-28 — CV7.E3.S3 complete: Per-conversation summary

Replaces the naive message-concatenation stored in `Conversation.summary`
with an LLM-generated 3-4 sentence prose summary.

**`CONVERSATION_SUMMARY_PROMPT`** encodes four rules: open with the main
topic, include the key decision/insight if any, note emotional tone only
when clearly significant, standalone prose (no "we discussed").

**`generate_conversation_summary(messages, user_name, on_llm_call)`** in
`extraction.py`. Plain text output (not JSON). Returns `""` on empty
messages or LLM failure (fail safe).

**`MEMORY_SUMMARIZE=1`** feature flag. Default off. When enabled,
`_run_extraction()` calls the LLM summarizer; falls back to naive
concatenation on empty return. Naive concatenation extracted into private
`_naive_summary()` helper. Summary stored in `Conversation.summary`
(up to 1000 chars, up from 500) and used as the embedding input.

**`mm-recall`** now displays the summary when present, before the `---`
separator.

**Eval** -- `conversation-summary` probe added to `evals/extraction.py`
(9 probes total). Verifies: non-empty, 20-600 chars, on-topic (pricing
terminology), standalone (no "we discussed").

**Tests** -- 6 unit tests for `generate_conversation_summary()`: empty
messages short-circuit, LLM response returned, whitespace stripped,
LLM exception returns `""`, callback behavior.

892 tests pass. ruff clean.

---

### 2026-04-28 — CV7.E3.S2 complete: Two-pass extraction

Adds a curation pass that deduplicates candidate memories against the
user's existing memory pool before storing them.

**`curate_against_existing(candidates, existing, on_llm_call)`** — new
function in `extraction.py`. Storage-free: caller provides pre-fetched
existing memories. Returns a filtered/revised `list[ExtractedMemory]` in
the same shape as extraction output, so downstream code is unchanged.
Fail-open contract: on any LLM error or malformed JSON, returns candidates
unchanged (degrades to single-pass). Short-circuits with no LLM call when
`existing` is empty.

**`CURATION_PROMPT`** — static rules section in `prompts.py`. Encodes
three decisions: keep (genuine new signal), merge (extends existing),
drop (near-duplicate). Default to keep when uncertain.

**`MEMORY_TWO_PASS=1`** feature flag in `config.py`. Default off —
existing behavior completely unchanged when unset.

**Wired into `_run_extraction()`** in `conversation.py`. When enabled:
for each candidate, search existing memories (limit 3, same journey),
dedup by id (cap 15), call `curate_against_existing`. LLM call logged
with `role="curation"` when `MEMORY_LOG_LLM_CALLS=1`.

**Eval** — `two-pass-dedup` probe added to `evals/extraction.py`:
near-duplicate candidate dropped, novel candidate kept. 8 total probes,
threshold 0.80.

**Tests** — 8 unit tests for `curate_against_existing` covering: empty
candidates, empty existing (both short-circuit), valid curation, all
dropped, malformed JSON, LLM exception (last four: fail open), and
callback behavior.

886 tests pass. ruff clean.

---

### 2026-04-28 — CV7.E3.S1 complete: Extraction prompt revision

Rewrote `EXTRACTION_PROMPT` with four structural improvements over the
CV0-era prompt:

1. **Quality bar shift** — "prefer 0–3 memories of real signal over 5
   mediocre ones" replaces the vague upper bound that invited quota-filling
   with trivial observations.
2. **Explicit negative examples** — small talk, immediately-answered
   questions, technical details without insight, obvious facts, anything the
   user would not want to find in search six months from now.
3. **Shadow discipline rule** — `layer=shadow` now requires positive evidence
   of avoidance, contradiction, or circling. "When in doubt between ego and
   shadow, use ego."
4. **Standalone content rule** — each memory's `content` must make sense
   without the conversation; no pronouns without antecedents.

Eval updated: `tension-shadow` tightened to require `layer=shadow`;
`mixed-conversation` and `shadow-layer-discipline` probes added.

**New extraction baseline (7 probes, THRESHOLD=0.80): 7/7 PASS**

| Probe | Result | Notes |
|-------|--------|-------|
| engineering-decision | PASS | 2 memories (was 4) — fewer, higher signal |
| existential-reflection | PASS | 3 memories |
| tension-shadow | PASS | 1 memory, pattern/shadow (shadow discipline working) |
| trivial-no-memory | PASS | 0 memories |
| commitment | PASS | 3 memories |
| mixed-conversation | PASS | 1 memory, decision/ego (small talk suppressed) |
| shadow-layer-discipline | PASS | 1 memory, pattern/shadow |

874 tests pass.

---

### 2026-04-28 — CV7.E2 complete: Reception & Conditional Composition

All three stories shipped. Reception is now the canonical routing source
for persona and journey when `MEMORY_RECEPTION=1`.

**S1 — Reception MVP**
`reception()` in `src/memory/intelligence/reception.py` classifies each
Mirror Mode turn in one LLM call and returns four axes: `personas`,
`journey`, `touches_identity`, `touches_shadow`. Storage-free pattern,
`ReceptionResult.empty()` fallback on any failure. `MEMORY_RECEPTION=1`
feature flag. `evals/reception.py` added: 12 probes, baseline 10/12 (0.83)
PASS.

**S2 — Conditional composition**
`load_mirror_context()` accepts `touches_identity: bool = True`. When
`False`, `self/soul` and `ego/identity` are omitted — only `ego/behavior`
and `user/identity` load. Signal flows: reception → `_resolve_defaults()`
→ `load()` → `load_mirror_context()`. All existing callers unaffected
(default `True`).

**S3 — Reception as canonical routing source**
Restructured `_resolve_defaults()` so reception runs before sticky
defaults. Priority order: explicit args → reception → sticky fallback →
keyword/embedding detection. Reception can now override a session sticky
when the turn clearly belongs to a different persona.

874 tests pass.

---

### 2026-04-28 — CV7.E1 complete: Pipeline Observability & Evals

All five stories shipped. E1 baseline is established.

**S1 — `llm_calls` log table + instrumentation**
Every LLM call in the extraction pipeline now writes a structured row when
`MEMORY_LOG_LLM_CALLS=1`. `send_to_model()` captures latency and prompt.
Extraction refactored: prompts split to `prompts.py`, `ExtractedTask` moved
to `models.py`, `_parse_json_response()` eliminates 4x duplication, all four
functions route through `send_to_model()` with `on_llm_call` callbacks.

**S2 — Evals harness + extraction eval**
`evals/` framework established: `EvalProbe`, `EvalResult`, `EvalReport` types,
a runner with scored output and exit codes, and the first eval (`extraction`)
with 5 probes. `uv run python -m memory eval <name>` is a working command.

**S3 — Routing eval + proportionality eval**
Two more evals: `routing` (15 probes, persona detection behavioral contract)
and `proportionality` (5 probes, casual exchanges should produce 0 memories —
the watch probe for the expression pass).

**S4 — `inspect llm-calls` CLI**
`python -m memory inspect llm-calls` with filters by role, conversation,
session, since-date, and limit. Per-row trace with timestamp, model, token
counts, latency, and prompt/response snippets.

**S5 — Baseline measurement (this entry)**
All three evals run against production LLM. Scores recorded below.

---

#### E1 Baseline Scores (2026-04-28, model: google/gemini-2.5-flash-lite)

| Eval | Score | Threshold | Result | Notes |
|------|-------|-----------|--------|
| `extraction` | 5/5 (1.00) | 0.80 | PASS | All five transcript probes produced correct memory shapes |
| `routing` | 13/15 (0.87) | 0.85 | PASS | Two misses documented below |
| `proportionality` | 5/5 (1.00) | 0.80 | PASS | Zero memories extracted for all casual exchanges |

**Routing misses (keyword routing — expected to improve with E2 LLM classifier):**
- `ambiguous-writing-over-research`: got `researcher` instead of `writer`. Query
  contains both "writing" and "research"; researcher wins on keyword density.
  E2's intent-based classifier should resolve this correctly.
- `null-open-question` ("what is the meaning of freedom"): got `scholar` instead
  of `None`. "meaning" is a routing keyword for scholar. Acceptable false
  positive for keyword matching; E2 should handle open existential questions
  as null.

**Proportionality signal:** Clean baseline — extraction correctly ignores
trivial exchanges. No signal for the expression pass; CV7 ships without it
as planned.

**Next step:** CV7.E2 — Reception & Conditional Composition. E1 baseline
serves as the regression net for all E2 behavioral changes.

---

### 2026-04-26 — CV7 promoted from Planned to Planning

CV7 (Intelligence Depth) has been moved from "named placeholder" to
structured planning. Produced:

- `docs/project/roadmap/cv7-intelligence-depth/draft-analysis.md` —
  comprehensive territorial analysis comparing the current Mirror Mind
  intelligence stack to Alisson's `mirror-mind` reconstruction and to the
  broader field of agent memory and pipelined response systems. Includes
  the success-metric framework (means vs ends, truth vs proxy,
  optimization vs envelope), the four-epic proposal, and explicit
  resolved decisions.
- Rewritten CV7 index with the four epics, done condition, sequencing,
  and resolved/parked decisions.
- Four epic indexes: CV7.E1 (Pipeline Observability & Evals), CV7.E2
  (Reception & Conditional Composition), CV7.E3 (Extraction Quality),
  CV7.E4 (Memory Depth: Search, Reinforcement, Shadow).
- Two architectural decisions recorded in `docs/project/decisions.md`:
  shadow as both structural layer and memory destination (resolved via
  Mirror Mode session with the therapist persona); expression pass /
  `mode` axis deferred from CV7 with explicit watch criterion.
- Roadmap index updated: CV7 status now "Planning".

Next step: detailed planning of CV7.E1.S1 (the `llm_calls` log table) as
the first concrete tracer bullet for the CV.

### 2026-04-26 — GitHub Actions prepared for Node.js 24

Updated the active CI workflow to use Node 24-compatible action versions:
`actions/checkout@v6`, `actions/setup-python@v6`, and
`astral-sh/setup-uv@v8`. Removed the stale duplicate `test.yml` workflow that
still used the old pip-based dependency path and duplicated the active uv-based
workflow.

### 2026-04-26 — Focused storage component tests added

Added component-level characterization tests for the storage contracts that now
carry the persistence boundary: conversation read models, memory read models,
runtime session state, and identity metadata behavior. The tests intentionally
cover focused contract behavior rather than exhaustive CRUD duplication.

This completes the storage-refactor follow-up task. The storage layer is now
split into focused components, CLI code no longer reaches into raw SQL, simple
service read-model SQL lives in storage, and the most important storage
contracts have direct tests.

### 2026-04-26 — Service read-model SQL moved into storage

Moved the conversation and memory reporting SQL introduced during CLI cleanup
from services into their focused storage components. `ConversationService` and
`MemoryService` now expose domain/read-model methods while delegating raw SQL to
`ConversationStore` and `MemoryStore`.

Also routed conversation task-duplicate checks through `TaskService` instead of
calling task storage directly. The only remaining raw DB access in
`src/memory/services` is the explicit transaction in `RuntimeSessionService`,
which remains deferred as a separate transaction-boundary design decision.

### 2026-04-26 — Direct CLI SQL removed from memory reporting

Moved memory listing and memory-type count queries behind `MemoryService`.
Added the `MemorySummary` read model plus service tests for recent listing,
filters, and grouped counts. The `memories` CLI no longer executes SQL
directly.

This completes the direct CLI SQL cleanup for `src/memory/cli`: `rg
"store\\.conn" src/memory/cli` now returns no results.

### 2026-04-26 — Conversation CLI queries moved into service layer

Moved conversation recall and recent-conversation listing queries behind
`ConversationService`. Added the `ConversationSummary` read model plus service
methods for ID-prefix lookup and recent summaries with message counts. The
`recall` and `conversations` CLIs no longer execute SQL directly.

Remaining direct CLI SQL is now isolated to memory reporting in
`src/memory/cli/memories.py`.

### 2026-04-26 — Journey project path metadata moved into service layer

Moved journey `project_path` metadata access into `JourneyService` through
`get_project_path()` and `set_project_path()`. Builder Mode and the journey
`set-path` CLI now use the service instead of direct SQL against the identity
table, removing four direct `mem.store.conn` accesses from CLI code.

Added service and CLI regression tests for project path reads and updates. The
remaining direct CLI SQL is now limited to conversation recall/list reporting
and memory reporting.

### 2026-04-26 — Runtime session workflow moved into service layer

Extracted runtime session conversation binding from storage into
`RuntimeSessionService`. The conversation logger now calls
`mem.runtime_sessions.get_or_create_conversation(...)`, leaving
`RuntimeSessionStore` closer to pure runtime-session persistence.

Added focused service tests for creation, reuse, and stale binding replacement.
The remaining storage/service boundary debt is direct
`mem.store.conn.execute(...)` SQL usage in CLI modules.

### 2026-04-26 — Store split into focused storage components

Refactored `src/memory/storage/store.py` from a 700-line database god object into
a thin façade composed from focused storage components: conversations, runtime
sessions, messages, memories, identity, attachments, and tasks. The public
`Store` API remains unchanged, so services and CLI callers continue to work
without behavioral changes.

This is the first storage-layer cleanup pass. The remaining architectural debt
is to reduce direct `mem.store.conn.execute(...)` SQL usage in CLI modules.

### 2026-04-25 — CV6.E4 onboarding closed with meaningful starter identity

Audited CV6.E4 and found the remaining onboarding friction: fresh users seeded
placeholder `your-persona` / `your-journey` records, which made the documented
verification commands look broken or fake. Replaced those placeholders with
meaningful starter runtime assets: `writer`, `thinker`, `engineer`, and the
`personal-growth` journey.

Updated onboarding docs and template docs so the first seed now produces useful
personas, routing metadata, and a broadly applicable journey. The verification
flow now exercises real database-backed persona detection for writing, thinking,
and engineering queries. CV6.E4 and the overall CV6 roadmap are now marked done.

### 2026-04-22 — credits clarified and Pi repositioned as the preferred runtime

Updated `README.md` and `docs/getting-started.md` to make the project's lineage
explicit. The docs now clearly credit **Alisson Vale** and link to the original
`alissonvale/mirror-poc` repository as the source of the mirror concept and the
first implementation. They also credit **Henrique Bastos** and link to
`henriquebastos/mirror-mind` for the Pi direction that influenced the move
toward a more model-flexible runtime.

The user-facing positioning was also adjusted: Claude Code is now described as
the original harness and still-supported alternative, while Pi is presented as
the preferred runtime because it better supports a multi-model future. README
and getting-started instructions now introduce Pi first and Claude second.

Follow-up corrections aligned the public repository naming with
`viniciusteles/mirror` (no current-project `mirror-poc` references in docs) and
normalized Pi links to the agent package URL:
`https://github.com/badlogic/pi-mono/tree/main/packages/coding-agent`.

---

### 2026-04-22 — onboarding and runtime command docs aligned with uv

Standardized current-facing docs and skill instructions around `uv run` as the
repo command boundary. Updated `docs/getting-started.md`, `README.md`,
`REFERENCE.md`, `CLAUDE.md`, `docs/product/specs/runtime-interface/index.md`, Claude/Pi
skill docs, and local Claude settings so project Python commands and tests run
through the locked uv environment instead of system Python.

Onboarding was also tightened: `docs/getting-started.md` now uses CLI-first
seeding (`uv run python -m memory seed`), adds stronger verification commands
for personas, journeys, persona metadata, and routing, and includes a compact
success checklist for new users. Seed guidance in runtime skills was corrected
to point at user-home identity files rather than repository-owned identity
artifacts.

Committed as `c11acde` (`Standardize uv-run docs and tighten onboarding verification`).
CI green on the push.

---

### 2026-04-20 — sqlite3 connection fd leak fixed in MemoryClient

**Symptom.** After the thread-safety fix, `test_concurrent_memory_client_open_on_fresh_db_is_safe` still failed intermittently with `sqlite3.OperationalError: unable to open database file`, reliably on the user's machine, never on the agent's. Same line (`sqlite3.connect`) every time. A retry-with-backoff guard made failures take 6 s instead of 0 s — the symptom was persistent, not a filesystem flicker.

**Root cause.** Python 3.14's `sqlite3.Connection` does not release its underlying OS file descriptors through refcount-based cleanup. Only explicit `close()` or process exit releases them. The concurrency test creates 32 × 5 = 160 short-lived `MemoryClient` instances with no explicit close, leaking ∼2 fds per client. On a machine where cyclic GC doesn't run often enough between iterations, the process hits `EMFILE` and SQLite reports `unable to open database file`.

**Fix.** Added explicit lifecycle management to `MemoryClient`:
- `close()` closes the SQLite connection. Idempotent.
- `__enter__` / `__exit__` so callers can use `with MemoryClient(...) as mem:`.
- `__del__` as a best-effort safety net for callers that forget to close.
The concurrency test now closes every client it opens. Verified: leaked fds drop to zero without `gc.collect()`, and the test suite runs green across 30+ consecutive invocations on both machines where the failure reproduced.

**Side fix.** `mirror_state.mark_injected` previously constructed two `MemoryClient` instances back-to-back for a single hook invocation (read + write), doubling bootstrap cost. Now reuses one client across both store calls.

**Lesson.** When a fix doesn't work, treat the new timing data as a diagnostic signal. A retry that slows failures from 0 s to 6 s tells you the error is *persistent*, not *transient* — so the hypothesis was wrong, and the retry is masking symptoms of the real cause. Step back and re-instrument rather than iterate on the wrong hypothesis.

624 tests passing. CI green on Python 3.10 and 3.12.

---

### 2026-04-20 — pip replaced with uv; thread-safety race fixed

**uv migration (full, with lock file).** Replaced `setup-python` + `pip install`
with `astral-sh/setup-uv` + `uv sync --frozen` in CI. Generated `uv.lock` and
committed it. New users now get a byte-identical environment on first clone.
README and `docs/getting-started.md` updated: uv added to prerequisites, pip
references removed, stale `mm:save` entries cleaned up.

**Thread-safety race in bootstrap lock fixed.** `fcntl.flock` is a
cross-process primitive and does not serialize threads within the same process.
Under 32 concurrent workers on Python 3.14 this caused
`sqlite3.OperationalError: unable to open database file` during bootstrap.
Fixed by adding a per-db-path `threading.Lock` as an inner layer inside
`_bootstrap_lock`. `flock` remains for cross-process safety; the thread lock
serializes concurrent threads within one process.

**`mm:save` and transcript export removed.** `mm:save` had no practical use
case with `SESSION_LOG_AUTOMATIC` enabled and was removed entirely. The automatic
JSONL→Markdown transcript export (`TRANSCRIPT_EXPORT_AUTOMATIC`) was also
removed. `backfill_assistant_messages` is preserved — it still runs at session
end to capture assistant turns in the DB.

624 tests passing. CI green on Python 3.10 and 3.12.

---

### 2026-04-20 — Session log feature and one-off migration tool removed

Two cleanups driven by real usage findings on Pi.

**Session log removed.** The feature was built assuming the AI would actively
edit a log file during the session — which Claude Code supports but Pi does not.
On Pi, every session produced an empty skeleton with a "session" placeholder topic
and no content. Removed entirely: `src/memory/cli/session_log.py`, config entries
`SESSION_LOG_AUTOMATIC` / `SESSION_LOG_DIR`, all skill step references in both
`.claude/` and `.pi/` skills, the `docs/session-logs/` tree, and associated tests.
Pi's native logging is the replacement. Historical session logs moved to Dropbox.

**`src/memory/tools/` removed.** The `identity_english_migration.py` one-off tool
served its purpose during CV0 English migration and had been dead weight since.
Deleted with its tests.

624 tests passing. CI green.

---

### 2026-04-19 — CV5 audit and follow-up fixes

Independent audit of the CV4 + CV5 implementation. Findings: the CV5.E2.S2
concurrent-startup regression test was flaky (~20% failure rate); `/mm:save`
was silently targeting the wrong transcript after CV5 removed the writers of
`CURRENT_SESSION_PATH`; `backfill_pi_sessions` ignored `mirror_home`; mirror
state CLIs silently no-op'd on missing `--session-id`; `mirror deactivate`
CLI was effectively dead; and several state-file config constants and one
helper module had become dead code.

Landed in six verified commits. Concurrency regression test now passes 50/50
under stress. `REFERENCE.md` now documents the `runtime_sessions` table and
the CV5 session model. Retroactive session log added for the original CV5
implementation plus a log for this audit session.



---

### 2026-04-19 — CV5 Multisession Safety complete

Replaced singleton runtime state with a SQLite-backed `runtime_sessions`
registry. Session ↔ conversation routing is now database-backed and covered by
concurrency regression tests; mirror mode state is session-scoped; stale-orphan
cleanup skips every active runtime session instead of one ambient session; and
Claude hook reinjection now passes explicit `session_id` through the safer
runtime path. Concurrent startup against a fresh database no longer trips
migration integrity failures.

Reference: [CV5 Multisession Safety](../project/roadmap/cv5-multisession-safety/index.md)

---

### 2026-04-17 — CV0 English Foundation complete

Full Portuguese→English migration across all layers: Python API, CLI, runtime
config, schema, seed, hooks, skills, identity YAMLs, and docs. No Portuguese
runtime paths remain outside migration-only code. 519 tests passing. Isolated
smoke test validated.

Key outcome: a stable English foundation for CV1 Pi Runtime.

Reference: [CV0 English Foundation](../project/roadmap/cv0-english-foundation/index.md)

---

### 2026-04-17 — Pi adoption spike complete

Technical investigation of `~/dev/workspace/mirror-pi` (Henrique's project).
Key findings: do not port wholesale — it is pre-English-migration. Port the
interface ideas (Pi session lifecycle, `.pi/` skeleton, mirror-logger extension)
against the current English core.

Implementation sequence and risks documented.

Reference: [CV1 Pi Runtime](../project/roadmap/cv1-pi-runtime/index.md)

---

### 2026-04-17 — Docs scaffold complete

Documentation hierarchy created: index, getting-started, project briefing,
decisions, roadmap (CV0 retrospective + CV1 epics), product principles, process
guide, worklog, and two spike docs.

Adopted planning style from Alisson Vale's `mirror-mind` repo:
CV → Epic → Story with `plan.md` + `test-guide.md` per story, breadcrumbs,
status tables, and narrative worklog.

Reference: Mirror Mind documentation assessment (historical, source no longer in repo)

---

### 2026-04-17 — CV1.E1 Shared Command Core complete

Mirror skill logic extracted from `.claude/skills/mm:mirror/run.py` into
`src/memory/skills/mirror.py`. The Claude skill is now a thin display wrapper.
`python -m memory mirror <subcommand>` and `python -m memory conversation-logger <subcommand>`
added to the unified CLI.

532 tests passing. ruff, pyright, git diff --check all clean.

Reference: [CV1 Pi Runtime — Shared Command Core](../project/roadmap/cv1-pi-runtime/index.md)

---

### 2026-04-17 — CV1.E3 Pi Session Lifecycle complete

Extended `conversation-logger` with full Pi session lifecycle support:
`--interface pi` flag on `log-user`/`log-assistant`, `session-start`
(unmute + stale orphan close + Pi JSONL backfill + pending extraction),
`close_stale_orphans`, and `backfill_pi_sessions`.

Extraction tracking added to `ConversationService` via `metadata.extracted`
JSON field — no schema migration needed. 549 tests passing.

Reference: [CV1 Pi Runtime — Pi Session Lifecycle](../project/roadmap/cv1-pi-runtime/index.md)

---

### 2026-04-17 — CV1.E2 Pi Skill Surface complete

Added `.pi/` skeleton: `settings.json`, `mm-mirror` thin wrapper calling
`memory.skills.mirror.main()`, `SKILL.md` user guide, and `mirror-logger.ts`
extension ported from mirror-pi with English runtime names. Added
`session-end-pi` CLI command and `backup` route to `__main__.py`.

552 tests passing.

Reference: [CV1 Pi Runtime — Pi Skill Surface](../project/roadmap/cv1-pi-runtime/index.md)

---

### 2026-04-17 — CV1.E4 Pi Operational Validation complete

End-to-end smoke test against isolated DB (`MEMORY_DIR=/tmp/cv1-e4`). Pi session
ran `/mm-mirror`, extension logged all turns via `mirror-logger.ts`, `session-start`
triggered extraction, 1 memory extracted from `journal=mirror` conversation.
Production DB untouched (confirmed by checksum). 0 ERROR lines in mirror-logger.log.

Fixed bug: `mirror-logger.ts` hardcoded `~/.mirror-minds/` instead of reading
`MEMORY_DIR` from environment — corrected with `_resolveMemoryDir()`.

CV1 done condition met: dual-interface (Claude Code + Pi), shared Python core,
all four epics complete, 552 tests passing.

Reference: [CV1 Pi Runtime — Pi Operational Validation](../project/roadmap/cv1-pi-runtime/index.md)

---

## Earlier Milestones

*Pre-consolidation worklog retained for history. Newer milestones live in the
`## Done` section at the top of this file.*

### 2026-04-29 — CV8.E2 complete: Gemini CLI runtime implementation

Four shell hooks + settings.json + 19 skill symlinks.

**Hooks** (`.gemini/hooks/`, registered in `.gemini/settings.json`):
- `session-start.sh` → `SessionStart`: `conversation-logger session-start`
- `log-user.sh` → `BeforeAgent`: `log-user --interface gemini_cli` + conditional
  `mirror load --context-only` returning identity block as `additionalContext`
- `log-assistant.sh` → `AfterAgent`: `log-assistant --interface gemini_cli`
- `session-end.sh` → `SessionEnd` (best-effort): `session-end-pi` + `backup --silent`

Session ID via `$GEMINI_SESSION_ID` env var — no stdin parsing needed.
Skill invocations (prompts starting with `/`) skip logging in `BeforeAgent`.

**Skills** (`.gemini/skills/mm-*/`): 19 symlinks pointing to `.pi/skills/mm-*/`.
Same SKILL.md format — one source of truth for both runtimes. Verified with
`gemini skills list` — all 19 discovered and enabled.

**No Python changes** — `interface` is a free-text field; `gemini_cli` passes
through unchanged. 997 tests still pass.

Runtime interface doc updated: Gemini CLI added as third runtime.

---

### 2026-04-29 — CV8.E3 complete: Gemini CLI operational validation

Smoke test, production DB safety proof, and public docs updated.

**Smoke test** (`scripts/smoke_gemini_cli.sh`): isolated DB (`DB_PATH` override),
simulates all four hook events, inspects `interface='gemini_cli'` rows, verifies
user and assistant message content, confirms production DB checksum is unchanged.
All checks pass.

**Session-start fix:** hook was printing the Python status line to stdout before
the JSON object, which violated Gemini's hook contract. Fixed to redirect all
Python output to `/dev/null`.

**Docs updated:**
- README: three runtimes, Gemini CLI in prerequisites, commands table now says
  "Pi / Gemini CLI", start-using section includes Gemini CLI
- Getting Started: three runtimes, prerequisites, Gemini CLI start section
- Runtime Interface Contract: Gemini CLI reference implementation table added
- mm-help skill: description updated to mention both Pi and Gemini CLI

**Final parity: L4 Full Parity.** All five levels satisfied. One honest limitation
(SessionEnd best-effort) documented and mitigated by deferred extraction.

---

### 2026-04-29 — CV8.E4 complete: Runtime Adapter Hardening

Seven lessons from the Gemini CLI integration extracted and hardened into
explicit contract language. No premature abstraction — each pattern is
backed by two concrete runtimes.

**L1 — Stdout purity (shell-hook runtimes):** stdout must contain only one JSON
object. Found live in Gemini CLI (status line leaking before JSON). Rule and
correct/wrong examples added to the contract.

**L2 — Session ID delivery:** three delivery models documented (Claude Code
stdin, Gemini CLI stdin+env var, Pi TypeScript context). Preference rule:
use env var when available.

**L3 — Two extraction models:** immediate (`session-end` + transcript) vs
deferred (`session-end-pi`). Tradeoff documented. Both proven in production.

**L4 — Three injection models:** automatic per-turn (Gemini CLI), hook-conditional
(Claude Code), explicit invocation (Pi). Tradeoffs and guidance for new runtimes.

**L5 — Smoke test isolation:** `DB_PATH` is the correct override; `MIRROR_HOME`
conflicts with `MIRROR_USER` from `.env`. Standard smoke test structure documented.

**L6 — Skill symlinks:** SKILL.md-native runtimes share skills via symlinks from
`.pi/skills/`. Zero maintenance — Pi skill updates propagate automatically.

**L7 — Interface label:** free-text field; no Python changes for new runtimes.

**Codex checklist** (`cv8-e5-codex-runtime-spike/codex-checklist.md`): every
known answer and every unknown to answer in the E5 spike. Target parity
prediction matrix included.

---

### 2026-04-29 — CV8.E5 complete: Codex runtime spike — L3 parity

Inspected Codex 0.125.0 against the hardened Mirror Mind runtime contract.

**Central finding: no lifecycle hooks.** Codex has no SessionStart, BeforeAgent,
AfterAgent, or SessionEnd hook system. This bounds the parity level to L3.

**Session ID:** embedded in the JSONL filename
(`~/.codex/sessions/YYYY/MM/DD/rollout-<timestamp>-<uuid>.jsonl`) and in
`session_meta.payload.id`. Not available as an env var. Post-hoc extraction
required.

**Transcript:** full session JSONL. User turns: `event_msg` with
`type: user_message`. Assistant turns: `event_msg` with `type: agent_message`.
Parseable for backfill — same model as Claude Code, triggered by wrapper.

**Skills:** native SKILL.md at `.agents/skills/<name>/SKILL.md` (project-level)
and `~/.codex/skills/` (global). Same format as Pi. Confirmed via
`codex debug prompt-input`. L2 is a symlink operation.

**Context injection:** `AGENTS.md` loaded hierarchically at session start
(global `~/.codex/AGENTS.md` + project `AGENTS.md`, concatenated). Static —
injected once, not per-turn. Mirror Mode uses explicit skill invocation (Pi model).

**Target parity: L3** (with wrapper script):
- L1: wrapper → session-start + JSONL backfill + session-end-pi
- L2: `.agents/skills/mm-*/` symlinks
- L3: `AGENTS.md` + explicit `mm-mirror` skill
- L4: not achievable (no hook support)

Implementation plan produced for E6: `backfill-codex-session` CLI command,
`scripts/codex-mirror.sh` wrapper, skill symlinks, `AGENTS.md`.

---

## Next

- **CV9 (In Progress):** Mirror Mind 1.0 — the promise that Mirror does not lose, misfile, or leak what a person tells it, re-baselined on 2026-11-07 (CV9.DS10); the Delivery Stories to 1.0 are in the CV9 index.
- **CV20 (In Progress):** Builder Mode Evolution — the Ariad method DSL (parser, registry, adoption, lifecycle execution).
- **CV21 (In Progress):** Runtime Expansion II — package Mirror once as a canonical plugin + MCP server and propagate it to Claude, Codex, Antigravity, and Grok Build.
- **Continuous refinement** of identity, memory quality, and runtime behavior based on real usage.

The authoritative status of every CV/Epic/Story lives in the
[Roadmap](../project/roadmap/index.md); this list is a pointer, not a second
source of truth.

---

**See also:** [Roadmap](../project/roadmap/index.md) · [Decisions](../project/decisions.md)
