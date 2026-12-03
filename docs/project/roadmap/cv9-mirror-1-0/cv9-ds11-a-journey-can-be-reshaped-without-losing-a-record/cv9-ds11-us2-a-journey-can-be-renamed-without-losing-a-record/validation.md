# Validation — CV9.DS11.US2

## Status

Passed

## Automated Checks

- npm test: 4010 tests, 0 failed, 3 skipped
- npm run typecheck and git diff --check: clean
- npm run lint: 1 warning, in ts/test/scripts/testTempHomes.test.ts, which this story does not touch
- checkRetiredSurfaces, checkPackContents, checkDocLinks, checkSkillCommandParity, buildClaudePlugin --check: clean
- conversation_lifecycle_smoke: all checks passed; builder_lifecycle_smoke: every sequence reached its end

Checks status: passed

## E2E

Decision: required

Evidence: Navigator run, 2026-12-03 11:09 CET, clone at 2418015c with the route uncommitted (committed unchanged as 5a904685), Mirror 0.44.2, Node v26.13.1: route.sh setup, one, copy, two and untouched each ended with every check passed, and stale showed every writer refusing a slug no journey has. Route 2 ran on a copy of the production home, 98 MB, 39 journeys, 199 count lines, 39 tables: kia-desktop (2057 records), kia (3 child journeys) and kia-backend (134 extension rows) were renamed there and back, two children with their parent; after the renames back the tree, all 199 count lines and all 39 tables' rows equalled the baseline, but the renamed journeys' and their children's updated_at; the write lock kept other writers waiting 13 to 70 ms, against 30 000. Driver run on 2026-12-02: the route in full, route 2 on a copy of the development home.

## Navigator Validation

Route: From the clone root, run the story package's route.sh: probe, setup, stale, one, copy, two, untouched, clean. The commands and what each step checks are in test-guide.md, Navigator Validation. copy and two run on a copy of ~/.mirror-minds/vinicius.

Navigator accepted: yes

Expected observation: Each step ends with: every check passed, and stale with: measured, every writer refusing. one prints the dry run and the rename in full, and the rename back names the seed file. two picks three journeys by shape, prints each dry run in full, renames each there and back, and reports each rename's wait beside 30 000 ms.

Pass condition: setup, one, copy, two and untouched each end with every check passed; stale shows every writer refusing ds11-gone and leaving nothing; the printed dry runs and renames read as complete.

Fail condition: Any FAIL line; a count that changed; a journey or a child under the wrong parent; a record left under an old slug; a dry run back that differs from the dry run there; a table that differs from the baseline after the renames back; or untouched reporting a change in a real home.

## Missing Evidence

- none
<!-- ariad-seal sha256:372f711c259246b433d2b8b7e2a541cb5133f7c222ed56f8a5aad8b736c87f9b — Ariad wrote this file and rewrites it only while this line matches the text above it. Edit the file and Ariad will leave it as it is. -->
