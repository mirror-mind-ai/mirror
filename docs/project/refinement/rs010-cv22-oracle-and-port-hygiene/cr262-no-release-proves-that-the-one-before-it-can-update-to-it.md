[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR262 · No release proves that an install of the one before it can update to it

## Problem

[Release Confidence](../../../process/engineering-principles.md#8-release-confidence) says that "a release is
not done until it is reachable from the previous release" through the updater. Nothing in the release route
looks. The updater's smoke runs in CI with a stand-in for npm, and the package smoke never reaches the
registry: both prove the code, and neither proves the release as published.

On 2026-12-31 v0.45.0 had passed every gate and was public when a scratch v0.44.2 was updated to it by hand.
On npm 12 it could not be ([CR261](cr261-the-updater-cannot-read-npm-12.md)). Every version since v0.32.1 had
gone out that way, and npm 12 was older than all of them.

## Expected Behavior

- Before the GitHub Release tells people to update, an install of the last stable version, taken from npm, has
  updated itself to the new one with its own updater, and its home's records are all there.
- It is done with the npm that comes with the lowest Node that Mirror supports, and with the newest npm.

## Impact

High when it is met, and nobody hears of it. Whoever has a broken updater has to update by hand, and no later
release can mend that for them.

## Plan Or Decision

Captured on 2026-12-31, at the Navigator's direction, from
[CR261's first decision](cr261-the-updater-cannot-read-npm-12.md#decision-required-at-approval), for
[CV9.DS16](../../roadmap/cv9-mirror-1-0/index.md#delivery-stories). Not selected.

What was done by hand that day, as a place to start: install the last stable version into a scratch prefix,
with a scratch `HOME`; make a home and write some records; run `mirror runtime update`; compare the version,
the status and the records. Then the same with the other npm.

Open, for its plan:

- **When it runs.** The updater follows `stable`, so it sees a version only once that version is public there.
  That is after the last step that can be undone, and still before the GitHub Release.
- **Who runs it:** a script the Driver runs, or a workflow.

## Evidence

- [CR261](cr261-the-updater-cannot-read-npm-12.md#evidence), found by this check.
- `scripts/smoke_runtime_update.sh`: its npm is a stand-in that prints the smoke's own file.
- `scripts/smoke_npm_package.sh`: after the install, every question to the registry meets a stub.

## Outcome

Pending.
