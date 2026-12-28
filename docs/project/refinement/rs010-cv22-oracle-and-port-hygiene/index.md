[< Refinement Workbench](../index.md)

# RS010 — CV22 Oracle And Port Hygiene

## Framing

Porting the Python core one command at a time keeps finding things that are
not the port's to fix: a TypeScript fidelity gap under an already-validated
golden, a Python product defect the oracle has always had, a test that
behaves differently on a developer machine than in CI. A parity story is the
wrong place for any of them — the moving-target rule says the authority
changes first and the port follows, and a story graded by byte-equality
cannot change either side silently without breaking its own evidence.

Until now these findings lived as debt observations in story plans, which is
where they get forgotten. This story is their durable home.

## Outcome

Each finding surfaced by CV22 that is neither in-scope parity work nor a
DS8 live-cutover input has a Change Request that fixes one core first and
reconciles the other, with the golden or test that pins it, so the port's
evidence stays honest as both cores move.

## Boundaries

- Never fixed inside a parity story; each CR is its own bounded change with
  the moving-target rule applied (authority first, port second, oracle
  baseline advanced in the same commit).
- Not for DS8 inputs (spend bounds, pricing, re-close cost): those are
  planning inputs for the live cutover, recorded in US10's Debt Review.
- Not for routing correctness: that is RS009.

## Change Requests

- [CR056 — Measure title length by code point in titleNeedsImprovement](cr056-measure-title-length-by-code-point.md)
- [CR057 — Stop paying for the discarded summary in the close tail](cr057-stop-paying-for-the-discarded-summary-in-the-close-tail.md)
- [CR058 — Wait for completion, not a wall-clock budget, in the runtime-diagnose web test](cr058-wait-for-completion-in-the-runtime-diagnose-web-test.md)
- [CR060 — Fail loudly when a silent backup fails](cr060-fail-loudly-when-a-silent-backup-fails.md)
- [CR061 — Snapshot the live database consistently before zipping](cr061-snapshot-the-live-database-consistently-before-zipping.md)
- [CR062 — Write backup archives owner-only](cr062-write-backup-archives-owner-only.md)
- [CR063 — Keep journey slugs consistent across tables in repair-encoding](cr063-keep-journey-slugs-consistent-across-tables-in-repair-encoding.md)
- [CR065 — Make parity fixture generators hermetic by construction](cr065-make-parity-fixture-generators-hermetic-by-construction.md)
- [CR066 — Skip a naive timestamp instead of crashing the diagnosis](cr066-skip-a-naive-timestamp-instead-of-crashing-the-diagnosis.md)
- [CR069 — Fail cleanly when `soul apply` is given an unknown id](cr069-fail-cleanly-when-soul-apply-is-given-an-unknown-id.md)
- [CR070 — Render or remove the inert `--listening-for` argument](cr070-render-or-remove-the-inert-listening-for-argument.md)
- [CR071 — Collapse the triplicated skill command references](cr071-collapse-the-triplicated-skill-command-references.md)
- [CR073 — Refuse a mistyped stdin sentinel in `journey update`](cr073-refuse-a-mistyped-stdin-sentinel-in-journey-update.md)
- [CR074 — Harden the `week plan` pending file](cr074-harden-the-week-plan-pending-file.md)
- [CR075 — Route the journal embedding through the safety wrapper](cr075-route-the-journal-embedding-through-the-safety-wrapper.md)
- [CR076 — Collapse the three close-tail metadata calls into one](cr076-collapse-the-three-close-tail-metadata-calls.md)
- [CR078 — Stop spending thirteen seconds polling for a `consult` cost](cr078-stop-spending-thirteen-seconds-polling-for-a-consult-cost.md)
- [CR080 — Give the consolidation prompt an identity context it can act on](cr080-give-the-consolidation-prompt-an-identity-context-it-can-act-on.md)
- [CR081 — Typecheck the parity tools](cr081-typecheck-the-parity-tools.md)
- [CR083 — Path-normalization assumptions in the ported tree are untested, and one shipped wrong for two plateaus](cr083-path-normalization-assumptions-are-untested-in-the-port.md)
- [CR084 — The bootstrap lock is not exclusive during the window between creating it and writing it](cr084-the-bootstrap-lock-is-not-exclusive-while-it-is-being-written.md)
- [CR086 — A baseline advance must name the oracle change it absorbs](cr086-baseline-advance-must-name-the-oracle-change.md)
- [CR091 — `operation_runs` outlived its only consumer](cr091-operation-runs-outlived-its-only-consumer.md)
- [CR097 — New record ids are 32 bits because the oracle's were, and `messages` already collides](cr097-new-ids-are-32-bits-because-the-oracle-s-were.md)
- [CR098 — The Pi extension logs the first 80 characters of every prompt](cr098-the-pi-extension-logs-the-start-of-every-prompt.md)
- [CR099 — A `--global` capability binding is not idempotent](cr099-a-global-capability-binding-is-not-idempotent.md)
- [CR100 — The session resolver guesses "the session" from a table that holds three kinds of row](cr100-the-session-resolver-guesses-from-a-table-of-three-row-kinds.md)
- [CR101 — Explorer and Soul activation stamp their mode onto a guessed session](cr101-explorer-and-soul-activation-stamp-a-guessed-session.md)
- [CR102 — The Claude Code `mm-build` skill carries no activation boundary, journey binding, or Ariad section](cr102-the-claude-code-mm-build-skill-lacks-the-builder-and-ariad-sections.md)
- [CR106 — A Pi session started against a scratch Mirror home copies the whole Pi history into it](cr106-a-pi-session-in-a-scratch-mirror-home-copies-the-whole-pi-history-into-it.md)
- [CR108 — The Claude Code copies of other skills drift from Pi in behavior, and no guard compares them](cr108-the-claude-code-copies-of-other-skills-drift-from-pi-in-behavior.md)
- [CR110 — The doc-link checker reads a link inside inline code as a real link](cr110-the-doc-link-checker-reads-a-link-inside-inline-code-as-a-real-link.md)
- [CR120 — A failed Pi session import aborts the rest of session maintenance](cr120-a-failed-pi-session-import-aborts-the-rest-of-session-maintenance.md)
- [CR121 — A new home's first maintenance run imports the person's whole Pi history](cr121-a-new-home-s-first-maintenance-imports-the-whole-pi-history.md)
- [CR122 — The capture normalizer's word-boundary masks are inert under BSD `sed`](cr122-the-capture-normalizer-s-word-boundary-masks-are-inert-under-bsd-sed.md)
- [CR123 — The plugin smoke's missing-bin case cannot run on a machine with a global link](cr123-the-plugin-smoke-s-missing-bin-case-cannot-run-on-a-machine-with-a-global-link.md)
- [CR128 — The smokes' production guard checks no database in CI, and the plugin smoke never reaches it on a linked machine](cr128-the-smokes-production-guard-checks-no-database-in-ci.md)
- [CR129 — `mirror mcp` with no Mirror home prints a Node stack trace where every other failure is one line](cr129-mirror-mcp-with-no-home-prints-a-stack-trace.md)
- [CR130 — Double-encoded em dashes in the configuration reference, and nothing that catches them](cr130-double-encoded-em-dashes-in-the-configuration-reference.md)
- [CR131 — `runtime diagnose` does not say what the plugin's MCP entry would find](cr131-runtime-diagnose-does-not-run-the-mcp-locator.md)
- [CR132 — `release:promote` pushes with the two-second local git timeout, and stops half-promoted](cr132-release-promote-pushes-with-the-local-two-second-timeout.md)
- [CR133 — `runtime release-notes` reads the git repository above the package, so a Homebrew install finds no notes](cr133-release-notes-reads-the-git-repository-above-the-package.md)
- [CR134 — `release-notes pending` reads the cwd's git repository, so it answers for whatever project the person is in](cr134-release-notes-pending-reads-the-cwd-s-git-repository.md)
- [CR135 — The welcome card's update check asks the cwd's repository, not the install, and the status line keeps a stale verdict](cr135-the-welcome-card-s-update-check-asks-the-cwd-s-repository.md)
- [CR136 — The `release` environment takes a dispatch from any ref, so a branch's own copy of `publish.yml` can stage](cr136-the-release-environment-takes-a-dispatch-from-any-ref.md)
- [CR137 — The updater smoke's package lane fails on a machine that exports `MIRROR_USER`](cr137-the-updater-smoke-fails-on-a-machine-that-exports-mirror-user.md)
- [CR138 — `runtime status`, `version`, and `diagnose` read a clone's repository and channel from the cwd, so a healthy clone is `attention needed` outside its checkout](cr138-runtime-status-and-version-read-a-clone-s-repository-and-channel-from-the-cwd.md)
- [CR139 — A verdict that exits 1 is logged as a front-door `ERROR`, and `diagnose` counts it as a failure](cr139-a-verdict-that-exits-1-is-logged-as-a-front-door-error.md)
- [CR140 — The install's own path is read from `URL.pathname`, so a Mirror under a path with a space or an accent is `unknown`, and the updater refuses it](cr140-the-install-s-own-path-is-read-from-url-pathname.md)
- [CR141 — `init` takes any string as a user name, so `init ../escaped` creates a home outside `.mirror-minds`](cr141-init-takes-any-string-as-a-user-name.md)
- [CR142 — The plugin smoke's negative probe fails on a machine with a global `mirror-hook`](cr142-the-plugin-smoke-s-negative-probe-fails-on-a-machine-with-a-global-mirror-hook.md)
- [CR143 — The inject hook loads Mirror context on Grok, which discards it](cr143-the-inject-hook-loads-context-grok-discards.md)
- [CR144 — The DS7 routes remove agy's credential where 1.3.x kept it, and 1.4.2 keeps it elsewhere](cr144-the-ds7-routes-remove-agy-s-credential-where-1-3-x-kept-it.md)
- [CR147 — Three copies of the extension-id grammar, and two of them disagree](cr147-three-copies-of-the-extension-id-grammar-and-two-of-them-disagree.md)
- [CR148 — The front door dies with a stack trace when its stdout closes early](cr148-the-front-door-dies-with-a-stack-trace-when-its-stdout-closes-early.md)
- [CR149 — `bind` checks nothing it binds: a missing extension, an undeclared capability, or a persona that does not exist all report `bound`](cr149-bind-accepts-a-persona-or-journey-that-does-not-exist.md)
- [CR150 — `install` prints `suggested_personas` this home does not have, as if it did](cr150-install-prints-suggested-personas-this-home-does-not-have.md)
- [CR151 — The transcript backfill writes a session's replies into other sessions' conversations](cr151-the-transcript-backfill-writes-a-session-s-replies-into-other-sessions-conversations.md)
- [CR152 — Under `codex exec`, the plugin's Stop and SessionEnd hooks never reach Mirror](cr152-under-codex-exec-the-plugin-s-stop-and-session-end-hooks-never-reach-mirror.md)
- [CR153 — A home's Pi backfill imports another home's sessions](cr153-a-home-s-pi-backfill-imports-another-home-s-sessions.md)
- [CR154 — A home cannot list or remove the Pi conversations it imported rather than logged](cr154-a-home-cannot-list-or-remove-the-pi-conversations-it-imported.md)
- [CR155 — `runtime diagnose` does not read the Pi extension's error lines, so a session that never reached the core goes unreported](cr155-runtime-diagnose-does-not-read-the-pi-extension-s-error-lines.md)
- [CR156 — A home made by copying another's database is the same home twice, and the docs do not say so](cr156-a-home-made-by-copying-another-s-database-is-the-same-home-twice.md)
- [CR157 — `REFERENCE.md` lists `DB_BACKUP_PATH`, `EXPORT_DIR`, and `TRANSCRIPT_EXPORT_DIR` as settings, though nothing has read them since the Python core was deleted](cr157-reference-lists-path-settings-nothing-reads.md)
- [CR158 — A Pi catalog whose skill files are gone loads no extension, while the status line still counts them and nothing reports it](cr158-a-pi-catalog-whose-skill-files-are-gone-loads-no-extension-and-nothing-reports-it.md)
- [CR159 — The docs spell Pi's skills `/mm-<skill>`, which Pi registers as `/skill:<name>`, and the authoring guide's step 7a has lost two dashes](cr159-pi-skills-are-spelled-by-their-bare-name-and-step-7a-lost-two-dashes.md)
- [CR160 — A Pi skill invoked as `/skill:<name>` is logged as the skill's body, as if the person had said it](cr160-a-pi-skill-invoked-as-skill-is-logged-as-its-body.md)
- [CR161 — `.pi/` pins Pi's types at 0.70.0, and nothing type-checks the Pi extension](cr161-pi-types-are-pinned-at-0-70-and-nothing-type-checks-the-pi-extension.md)
- [CR162 — Startup maintenance retitles only the 50 most recently ended conversations, so an older weak title is never improved](cr162-maintenance-retitles-only-the-latest-conversations.md)
- [CR163 — The test suite leaves its temp homes behind, about 450 directories a run, and nothing notices](cr163-the-test-suite-leaves-its-temp-homes-behind.md)
- [CR164 — `pathsWalk.test.ts` can see a leaked absolute path only under a short root, so `builderWorld` must stay in `/tmp`](cr164-paths-walk-sees-a-leaked-path-only-under-a-short-root.md)
- [CR165 — Pi puts no Mirror context before the model, so Pi is L3 where the plugin runtimes are L4](cr165-pi-puts-no-mirror-context-before-the-model.md)
- [CR166 — A plain-language journey switch strands its turn: the prompt alone in a journey-less conversation, the reply lost](cr166-a-plain-language-journey-switch-strands-its-turn.md)
- [CR167 — The status line shows another session's journey beside Mirror Mode](cr167-the-status-line-shows-another-session-s-journey.md)
- [CR169 — On Antigravity the model's own `mirror` commands cannot name the session: the Builder switch guesses, and a self-started Mirror load leaves the doorman silent](cr169-on-agy-the-model-s-own-mirror-commands-cannot-name-the-session.md)
- [CR170 — An Antigravity execution with no new user input would hand the doorman the last prompt again](cr170-an-agy-execution-with-no-new-user-input-repeats-the-last-prompt.md)
- [CR172 — `smoke_claude_plugin.sh` fails its missing-hook step on a machine with a global `mirror-hook`](cr172-the-claude-plugin-smoke-fails-beside-a-global-mirror-hook.md)
- [CR173 — On Antigravity the doorman's steps accumulate, and agy's compaction has no hook to re-deliver the folder](cr173-agy-compaction-has-no-hook-to-re-deliver-the-folder.md)
- [CR174 — Getting Started's measured-on versions are not held to the parity matrix](cr174-getting-started-s-measured-on-versions-are-not-held-to-the-matrix.md)
- [CR175 — `runtime update` does not say which home it backs up and migrates, and an inherited `MIRROR_USER` silently picks another](cr175-runtime-update-does-not-say-which-home-it-backs-up-and-migrates.md)
- [CR176 — The front-door-errors finding counts every non-zero exit, its own included, so it cannot settle](cr176-the-front-door-errors-finding-counts-every-non-zero-exit-its-own-included.md)
- [CR177 — A Pi session in a clone also loads the installed Mirror package: 25 skill-collision warnings, and the extension twice](cr177-a-pi-session-in-a-clone-also-loads-the-installed-mirror-package.md)
- [CR178 — A configuration error counts as an extraction attempt, so a typo can quarantine conversations, and nothing releases a quarantine](cr178-a-configuration-error-counts-as-an-extraction-attempt-and-nothing-releases-a-quarantine.md)
- [CR180 — The summary prompt's opening rule invites the framing its standalone rule forbids](cr180-the-summary-prompt-s-opening-rule-invites-the-framing-its-standalone-rule-forbids.md)
- [CR181 — The ledger cannot say which reasoning effort a call carried](cr181-the-ledger-cannot-say-which-reasoning-effort-a-call-carried.md)
- [CR182 — The consult replay test writes a row into the developer's real home](cr182-the-consult-replay-test-writes-a-row-into-the-developer-s-real-home.md)
- [CR184 — The extraction eval's prompt hash excludes the summary prompt its probe sends](cr184-the-extraction-eval-s-prompt-hash-excludes-the-summary-prompt-its-probe-sends.md)
- [CR185 — A package with no Mirror home configured does not say where it looks, and the route Getting Started gives refuses an existing home](cr185-a-package-with-no-home-configured-does-not-say-where-it-looks.md)
- [CR186 — `runtime update` reads a clone's commits from `origin/main` as local work, and tells the person to push or reset](cr186-runtime-update-reads-main-s-commits-as-local-work.md)
- [CR187 — A missing `OPENROUTER_API_KEY` crashes `consult`, `journal`, and `week plan` with a stack trace that names no file, and the journal entry is lost](cr187-a-missing-openrouter-key-crashes-three-commands-with-a-stack-trace-that-names-no-file.md)
- [CR188 — A timeout, an outage, a rate limit, or a server error crashes the commands that call a model with a stack trace, and `journal` loses the entry](cr188-a-provider-outage-crashes-the-commands-that-call-a-model-with-a-stack-trace.md)
- [CR189 — A Windows package install cannot update itself: the apply runs npm inside the directory npm must rename](cr189-a-windows-package-install-cannot-update-itself.md)
- [CR191 — The Pi extension cannot find Node where the hook wrappers can, and says nothing when it cannot](cr191-the-pi-extension-cannot-find-node-where-the-hook-wrappers-can.md)
- [CR192 — The hook wrappers and the MCP locator accept a relative `MIRROR_NODE`, and say nothing about one they will not use](cr192-the-hook-wrappers-and-the-mcp-locator-accept-a-relative-mirror-node.md)
- [CR193 — The release doctor checks the package version and not the lockfile's, so a release commit that forgets `package-lock.json` passes it](cr193-the-release-doctor-does-not-check-the-lockfile.md)
- [CR194 — Text piped from Windows PowerShell reaches `identity set` and `journey update -` as UTF-16 or as ASCII, and is stored as it arrives](cr194-powershell-stdin-reaches-identity-set-as-utf-16-or-ascii.md)
- [CR195 — The test suite writes four lines into the developer's real `front-door.log` on every run, three of them `ERROR`](cr195-the-test-suite-writes-four-lines-into-the-real-home-s-front-door-log.md)
- [CR196 — A prompt typed while a turn runs loses its reply on Claude Code: the prompt hook fires at queue time, under the running turn's id](cr196-a-prompt-typed-while-a-turn-runs-loses-its-reply-on-claude-code.md)
- [CR197 — The hook wrappers and the MCP locator accept a relative `MIRROR_BIN`, so Node can run a JavaScript file from the project the session is in](cr197-the-hook-wrappers-and-the-mcp-locator-accept-a-relative-mirror-bin.md)
- [CR198 — `runtime diagnose` does not name a `MIRROR_NODE` that every reader refuses](cr198-runtime-diagnose-does-not-name-a-refused-mirror-node.md)
- [CR199 · `deliverMirrorContext` takes three to seven seconds before every Desktop turn, and the embedding explains one or two of them](cr199-deliver-mirror-context-takes-three-to-seven-seconds-before-every-desktop-turn.md)
- [CR200 · Delete a Journey with its records, after showing what will go](cr200-delete-a-journey-with-its-records-after-showing-what-will-go.md)
- [CR201 — A reply backfilled after the close misses the extraction that closed the conversation](cr201-a-reply-backfilled-after-the-close-misses-the-extraction-that-closed-the-conversation.md)
- [CR202 — A deleted journey leaves its extension bindings behind, and a new journey with the same slug inherits them](cr202-a-deleted-journey-leaves-its-extension-bindings-behind.md)
- [CR203 · Route a turn's persona by its subject, and let a turn have none](cr203-route-a-turns-persona-by-its-subject-and-let-it-have-none.md)
- [CR204 · Hand the host the persona's name with its id](cr204-hand-the-host-the-personas-name-with-its-id.md)
- [CR205 · Let the host read and edit a persona](cr205-let-the-host-read-and-edit-a-persona.md)
- [CR206 · Deliver a persona again when its prompt changed](cr206-deliver-a-persona-again-when-its-prompt-changed.md)
- [CR207 · Let the host create and delete a persona](cr207-let-the-host-create-and-delete-a-persona.md)
- [CR208 · The doorman delivers a matching attachment whole on every turn, however large and however often it was delivered before](cr208-the-doorman-delivers-a-matching-attachment-whole-on-every-turn.md)
- [CR209 · A journey cannot be set for one session: a load that names its session also moves the global default, and `mode activate` moves only the status line](cr209-a-journey-cannot-be-set-for-one-session.md)
- [CR210 · The installed package ships no command reference, and the operating instructions link a `REFERENCE.md` that is not there](cr210-the-package-ships-no-command-reference-and-agents-md-links-one.md)
- [CR211 · The operating instructions bound nothing about a task's size, so a small request can grow into an investigation nobody asked for](cr211-the-operating-instructions-bound-nothing-about-a-tasks-size.md)
- [CR212 · A conversation in Mirror Mode keeps receiving Mirror's deltas on coding turns, though the instructions say the mode follows the context](cr212-mirror-mode-deltas-keep-arriving-on-coding-turns.md)
- [CR213 · `AGENTS.md` describes the keyword persona routing CR203 replaced, and points the model at a command that still runs it](cr213-agents-md-describes-the-persona-routing-cr203-replaced.md)
- [CR214 · `mm-build` makes every journey read about 46 KB of Ariad protocol that applies only to a journey that adopted Ariad](cr214-mm-build-makes-every-journey-read-the-ariad-protocol.md)
- [CR216 · A Mirror load can move a host's Conversation to another journey, and a terminal's replies can land in it](cr216-a-mirror-load-moves-a-host-conversation-to-another-journey.md)
- [CR217 · A host cannot read a Journey's content whole, only its collapsed description](cr217-a-host-cannot-read-a-journeys-content-whole.md)
- [CR218 · A host cannot list a Journey's memories, so it reads the `memories` table itself](cr218-a-host-cannot-list-a-journeys-memories.md)
- [CR219 · A memory that no longer holds cannot be forgotten, only buried with its whole Journey](cr219-a-memory-cannot-be-forgotten.md)
- [CR220 · CI fails intermittently on two tests: one races a 40 ms timer against the runner, and a hook test fails for a reason not yet known](cr220-the-delay-knob-test-fails-ci-on-a-slow-runner.md)
- [CR221 · `mode activate` takes any word as a mode, and the doorman reads one it does not know as not Mirror Mode](cr221-mode-activate-takes-any-word-as-a-mode.md)
- [CR222 · A journey slug of one or two characters passes the identity grammar and is refused by the journey calls](cr222-a-short-journey-slug-passes-the-grammar-and-is-refused-by-the-journey-calls.md)
- [CR223 · A command given a `--mirror-home` that does not exist creates an empty home there and answers from it](cr223-a-mirror-home-that-does-not-exist-is-created-empty-and-answered-from.md)
- [CR224 · No test holds the `mm-journey` skill's stop after a deletion's preview](cr224-no-test-holds-the-mm-journey-stop-after-a-deletions-preview.md)
- [CR225 · `mirror init` creates a home that `runtime diagnose` reports as `loose_permissions`](cr225-mirror-init-creates-a-home-that-runtime-diagnose-reports-as-loose.md)
- [CR226 · A deleted journey's memories stay cited, and distilled, in pending consolidations](cr226-a-deleted-journeys-memories-stay-cited-and-distilled-in-consolidations.md)
- [CR227 · Full copies of the database land wherever `backups/` leads, a deleted journey's included, and nothing says it may be a synced folder](cr227-full-copies-of-the-database-land-wherever-backups-leads.md)
- [CR228 · `repair-encoding` scans `memories.layer` and `tasks.status`, which hold fixed values, as free text](cr228-repair-encoding-scans-two-columns-of-fixed-values-as-free-text.md)
- [CR229 · `build set-cadence` sends a slug that names no journey to `build adopt`, which refuses it](cr229-build-set-cadence-sends-a-slug-that-names-no-journey-to-build-adopt.md)
- [CR230 · A memory's persona is taken from a model's answer without checking that a persona has it](cr230-a-memorys-persona-is-taken-from-a-models-answer-unchecked.md)
- [CR231 · `runtime diagnose` tells a person to recreate a journey whose key is outside the grammar, which a rename now does without losing a record](cr231-runtime-diagnose-says-to-recreate-a-journey-a-rename-now-repairs.md)
- [CR232 · No test holds the `mm-journey` skill's rules for a rename](cr232-no-test-holds-the-mm-journey-skills-rules-for-a-rename.md)
- [CR233 · Mirror copies the whole database before every write, a logged prompt included, and archives a home when a session ends, not once a day](cr233-mirror-copies-the-whole-database-before-every-write-and-archives-at-session-end.md)
- [CR234 · Let the host delete a Conversation](cr234-let-the-host-delete-a-conversation.md)
- [CR235 · A turn whose log fails leaves no line saying so, unless the failure is a refusal](cr235-a-turn-whose-log-fails-leaves-no-line-saying-so.md)
- [CR246 · A session's end copies the whole database before it closes anything, inside a bound of about a second](cr246-a-sessions-end-copies-the-whole-database-before-it-closes-anything.md)
- [CR249 · Where the ledger is set to keep prompts, a deleted journey's words stay in the calls that name no conversation](cr249-a-deleted-journeys-words-stay-in-stored-prompts-of-unlinked-calls.md)
- [CR250 · Records are filed under names no journey has, and nothing shows them or sets them right](cr250-records-are-filed-under-names-no-journey-has.md)
