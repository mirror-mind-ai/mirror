# Validation — CV9.DS11.US1

## Status

Passed

## Automated Checks

- npm test: 3956 tests, 0 failed, 3 skipped
- npm run typecheck and git diff --check: clean
- npm run lint: 1 warning, in ts/test/scripts/testTempHomes.test.ts, which this story does not touch
- checkRetiredSurfaces, checkPackContents, checkDocLinks, checkSkillCommandParity, buildClaudePlugin --check: clean
- conversation_lifecycle_smoke: all checks passed; builder_lifecycle_smoke: 60 of 60

Checks status: passed

## E2E

Decision: required

Evidence: Navigator run, 2026-12-01 19:24 CET, clone at 04de3b3b, Mirror 0.44.2, Node v26.13.1: route.sh setup, one, copy, two and untouched each ended with every check passed. Route 2 ran on a copy of the production home: 39 journeys, five moved under kobana with kia-backend, kia-desktop and kia-videos still under kia, all 199 count lines equal, and the kobana-sales preview matched the copy. Driver run the same day at 1b33650e: route 1 in full, and route 2 on a copy of the development home.

## Navigator Validation

Route: From the clone root, run the story package's route.sh: probe, setup, one, copy, two, untouched, clean. The commands and what each step checks are in test-guide.md, Navigator Validation. copy and two run on a copy of ~/.mirror-minds/vinicius.

Navigator accepted: yes

Expected observation: Each step ends with: every check passed. one runs 61 checks and prints a deletion preview in full. two puts the listed journeys under kobana with the children of kia still under kia, finds every count equal, and prints the preview for kobana-sales.

Pass condition: setup, one, copy, two and untouched each end with every check passed, and the two printed previews read as complete.

Fail condition: Any FAIL line; a count that changed; a journey under the wrong parent; a kind the copy holds that the preview omits; or untouched reporting a change in a real home.

## Missing Evidence

- none
<!-- ariad-seal sha256:68cca5da3db90d8962eb8f74f2d20551872d0869beb7fccba0ca1b8d13976acc — Ariad wrote this file and rewrites it only while this line matches the text above it. Edit the file and Ariad will leave it as it is. -->
