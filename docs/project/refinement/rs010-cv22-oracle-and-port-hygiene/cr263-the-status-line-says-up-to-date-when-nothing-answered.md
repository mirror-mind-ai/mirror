[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR263 · The status line shows `✓` when Mirror could not check for an update

## Problem

The status line ends with `⬆ v0.45.0` when an update is known, and with `✓` in every other case. Up to date is
one of them. That the check got no answer, never ran, or is turned off are the others, and nothing on the line
tells them apart. A person reads `✓` as "up to date".

On npm 12 no check of a package install got an answer, up to v0.45.0
([CR261](cr261-the-updater-cannot-read-npm-12.md)). The line said `✓` all along.

## Expected Behavior

- `✓` is there only when a check found the install up to date.
- With no answer, the line claims none. Whether it then shows nothing or a mark of its own is the plan's to
  decide.

## Impact

Low while the check works. When it does not, the one line that is always on the screen says that all is well,
and hides the failure.

## Plan Or Decision

Captured on 2026-12-31, at the Navigator's direction, from
[CR261's debt review](cr261-the-updater-cannot-read-npm-12.md#debt-and-validation-2026-12-31). Not selected.

## Evidence

- `ts/src/welcome/statusLine.ts`: a cached `update_available` that still applies shows `⬆`, and everything else,
  no cache at all included, shows `✓`.
- **Run on 2026-12-31:** v0.44.2 on npm 12.2.3, in a scratch home, with v0.45.0 published. After a welcome card
  that got no answer, the line was `◇ tester · ◌ Mirror Mode · ✓`, and the home had no
  `runtime/update-check.json`.

## Outcome

Pending.
