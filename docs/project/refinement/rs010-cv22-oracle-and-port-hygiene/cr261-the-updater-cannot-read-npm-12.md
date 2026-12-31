[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR261 · On npm 12, `runtime update` finds no version to update to, and nothing says that there is one

## Problem

A package install asks npm which version its channel is at: `npm view mirror-mind dist-tags --json`. Up to
npm 11 the answer is an object with the tags. Since npm 12.0.0 it is a list that holds that object. The
updater reads the list as an object, finds no tag in it, and stops:

```text
[✗] plan: no dist-tag 'stable' for mirror-mind

Recovery:
- Could not resolve the 'stable' dist-tag for mirror-mind.
- Check network access to the npm registry, then retry runtime update.
```

The tag is there and the network is fine. `runtime update --check` stops at the same place, and the welcome
card says nothing about a new version. `runtime release-notes pending` stops there too, and would stop again
one step later: `npm pack --json` changed in npm 12 as well, from a list to an object keyed by package name.

## Expected Behavior

- An update, its check, the welcome card and the pending notes give the same answer on npm 11 and on npm 12.
- An answer that Mirror cannot read is called that, and the person is told how to update without the updater.

## Impact

High for who has it. No package install with npm 12 can update itself, or hears that it could. Nothing is
lost: it stops at the plan, before the backup and before anything is installed. Every version published
since v0.32.1 has it.

Node 24 and 26 come with npm 11, so today it takes an npm upgraded by hand, or one that came with Homebrew's
Node, as on the Navigator's machine. The previews of Node 27 already come with npm 12.

## Plan Or Decision

Captured and pulled on 2026-12-31, at the Navigator's direction, for v0.45.1. It was found by updating a
scratch v0.44.2 install to v0.45.0, once that was public.

**Mirror reads both formats, in one place.** Neither format is guessed from npm's version: the answer itself
says which one it is.

### Decision required at approval

1. **Should every release prove that it can be reached?** Today's check was a script that is gone: install
   the last stable version from npm, and update it with its own updater, on the oldest and the newest npm.
   Nothing in the release route does it, and it is what found this.
   *Recommended: yes, captured as a Change Request of its own for
   [CV9.DS16](../../roadmap/cv9-mirror-1-0/index.md#delivery-stories), and not built here.*
   *Alternative:* it stays a thing the Driver does by hand, when he remembers.

**Navigator, 2026-12-31:** the plan as reviewed, with all of the review's changes. Decision 1: yes, as
[CR262](cr262-no-release-proves-that-the-one-before-it-can-update-to-it.md).

### Scope

1. `ts/src/runtime/npmAnswers.ts`, new: what `npm view --json` and `npm pack --json` answer, in both formats.
2. `ts/src/runtime/strategies/package.ts`: `readDistTags` and `packTarball` read through it. An answer with
   no tag in it is `npm view returned no dist-tags`, and not a missing `stable`. When the channel cannot be
   resolved, the recovery gains a line:

   > If it still fails, update with npm itself: mirror runtime backup --verify, then npm install -g mirror-mind@stable

3. `ts/src/guards/packContents.ts`: `parsePackDryRun` reads through it too, and drops its own copy.
4. Tests: the stand-ins for npm in `packageStrategy`, `update`, `pendingReleaseNotes` and
   `installUpdateCheck` answer in both formats, and so does the one in `scripts/smoke_runtime_update.sh`.
5. `docs/releases/v0.45.0.md`: the line that its GitHub Release already has. `REFERENCE.md`: the same route,
   beside the updater, for v0.45.0 and earlier.

### Acceptance

1. In both formats: `update --check`, `update`, `release-notes pending`, the welcome card and the status line
   give the same answer.
2. An answer with no tag in it stops at the plan, before a backup, and is called what it is. The recovery
   names the route through npm, with the channel the install follows.
3. In both formats, a channel that has no tag, a tag that is not a plain version, and a file name with a path
   in it are refused as they are now.
4. On the real npm 11 and the real npm 12, against the registry, a package built from this branch updates
   itself to the published version, and its records are all there.
5. The full gate and CI are clean, and each rule is broken once on purpose and caught.

### Validation

The Driver runs acceptance 4 and reports it. Nothing needs the Navigator but his acceptance.

### Exclusions

- **Installs up to v0.45.0 on npm 12.** What fails is in the version they have, so no release can reach
  them. They update once by hand, and the GitHub Release of v0.45.0 says how.
- **Asking the registry without npm.** The person's own npm settings, such as a company's registry or a proxy,
  would stop applying.
- **Reading npm's text instead of its JSON.** npm documents no format for it.
- **A real npm 12 in CI.** It is decision 1's question.

### Authority boundaries

Approval covers the branch `cr261` and its push with a pull request, driven by the Navigator. It covers
neither the merge nor v0.45.1. Nothing here is paid.

### Review, 2026-12-31

Five lenses, on a prototype that was run on both versions of npm and thrown away: engineer,
quality-assurance, devops-engineer, security-engineer, product-designer. The first draft made the two readers
accept both formats. What they changed:

1. **Engineer: one place knows npm's formats.** The release route met npm 12's `pack` on 2026-10-10, and only
   the guard that had failed was taught it. `readDistTags`, written the day before, stayed as it was, and
   `packTarball` was written five days later with the old format. Copies would leave the next change to be
   found one reader at a time.
2. **Engineer: an answer without a tag is not a missing `stable`.** A published package always has `latest`.
   The old message is what made this look like a fault of the registry.
3. **Quality assurance: the stand-ins answer what npm answered.** All of them speak npm 11, written by hand to
   suit the reader, so today's tests pass with the fix and without it. Taught npm 12's format, 21 of the 69 in
   those four files fail without the fix, and none with it.
4. **Quality assurance: acceptance has a real npm in it,** and not only stand-ins. It takes the updater from a
   package to the registry and back.
5. **DevOps engineer: the failure carries the way around itself.** An installed updater cannot be mended from
   outside. The one thing it can do for the person is to name the other route when it stops.
6. **Product designer: the network is not the only suspect.** The recovery sent the person to look at a
   network that was fine, and offered nothing else. The `mm-update` skill shows it as printed, so the new line
   reaches who updates by asking an agent.
7. **Security engineer: the two checks at the registry's boundary stay where they are,** after the reading: a
   version must be a plain version, and a tarball's name a bare file name. The channel in the new line is one
   of the two that Mirror knows.

## Evidence

Measured on 2026-12-31, on macOS with Node 26.15.1.

- **The format, by version of npm.** `npm view mirror-mind dist-tags --json` answers an object on 10.9.2,
  11.0.0, 11.6.2 and 11.21.3, and a list on 12.0.0, 12.1.0, 12.2.0, 12.2.1, 12.2.2 and 12.2.3. npm's changelog
  says it of `view` ("now always returns an array") and of `pack` and `publish`.
- **What comes with Node,** from nodejs.org's own index: npm 11.21.3 with 24.24.0 and 26.15.1, and npm 12.2.3
  with 27.0.0-alpha.0.6.0. Homebrew's Node 26.15.1 brought npm 12.2.3 to the Navigator's machine on 2026-12-29.
- **v0.44.2 to v0.45.0, in a scratch prefix.** With npm 11.21.3 the updater did it, and the home kept its
  records. With npm 12.2.3 it stopped at the plan. `runtime backup --verify` and then
  `npm install -g mirror-mind@latest` did it on npm 12.2.3, and the home kept its records.
- **The other commands, as released.** On v0.44.2 with npm 12.2.3, `release-notes pending` answers `Pending
  releases: unknown`, for the same reason, and the welcome card shows no new version. On v0.45.0,
  `update --check` answers `Availability: unresolved`.
- **Who reads npm's JSON:** `readDistTags`, `packTarball` and the guard's `parsePackDryRun`, and nobody else.
  `release:promote` reads the text of `npm publish --dry-run`, whose lines are the same in both.
- **The prototype,** labelled 0.44.3 so that v0.45.0 was an update to it. On npm 12.2.3 and on 11.21.3, the
  check, the pending notes and the welcome card named v0.45.0, and the update went through. On npm 12.2.3, a
  task written before the update was there after it.

### Implementation, 2026-12-31

Built on the branch `cr261`, tests first. Without the fix, 26 of the 95 tests in the five files that ask npm and
in the new one fail, and 26 of the updater smoke's 107 checks. With it, all pass.

**The real npm, on both versions.** A package built from the branch at `a0768f78`, labelled 0.44.3, on npm
11.21.3 and on 12.2.3, against the registry and with the demo home:

- the check, the pending notes, the welcome card and the status line named v0.45.0;
- `runtime update` passed its 8 stages and installed it;
- the 90 rows of the home's 28 tables were the same before and after.

**The tests answer as npm 12, and as both where the answer is the subject.** To run every one of them twice would
have re-indented twelve tests that all read through one function. Each of the four files the plan names asks both
at least once, and a test holds the two formats to what npm really printed.

**The updater smoke had a check that could not fail.** Its second welcome card, from another directory, was
served by the verdict that the first had cached. The cache is cleared between the two now.

**The gate,** on Node 26.15.1: 4,426 tests, 4,423 pass and 3 are skipped, the same with no `mirror` on the PATH.
The repository checks, the custody proofs and the smokes pass, but `smoke_claude_plugin.sh`, not run here for
[CR172](cr172-the-claude-plugin-smoke-fails-beside-a-global-mirror-hook.md)'s reason. Thirteen rules were broken
on purpose, and a test caught each: either format of either answer not read, a list inside the list taken for the
tags, an answer with no tag read as a missing channel, the new line gone, without the backup, or naming `stable`
on `main`, a tag that is not a version, a file name with a path, an empty inventory graded, and a stand-in that
stops answering as npm 12.

### Debt and validation, 2026-12-31

1. **The status line shows `✓` when no check got an answer.** Captured as
   [CR263](cr263-the-status-line-says-up-to-date-when-nothing-answered.md).
2. **`release:promote` says `packed`, and never the tarball and its number of files.** npm prints them to stderr,
   which the npm runner drops when the command succeeds. Left as it is: only who releases Mirror sees it.

**Accepted by the Navigator on 2026-12-31,** on what the Driver reported of the real updater on both versions of
npm. Nothing needed his eyes.

## Outcome

Done on 2026-12-31, delivered by [PR #95](https://github.com/mirror-mind-ai/mirror/pull/95), for v0.45.1.
