[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR225 · `mirror init` creates a home that `runtime diagnose` reports as `loose_permissions`

## Problem

A mirror home is meant to be owner-only: directories `0700`, data files `0600`
(REFERENCE, Data at rest). `mirror init <user>` creates the home with whatever the
process's umask gives, which under the usual `022` is `755`:

```text
$ mirror init probe
$ stat -f '%Lp %N' ~/.mirror-minds ~/.mirror-minds/probe ~/.mirror-minds/probe/identity
755 ~/.mirror-minds
755 ~/.mirror-minds/probe
755 ~/.mirror-minds/probe/identity
$ mirror seed
$ mirror runtime diagnose
[attention] loose_permissions: ~/.mirror-minds/probe is group/other-accessible (mode 755)
Repair route: chmod 700 ~/.mirror-minds/probe
```

So Mirror's own `init` makes a home that Mirror's own `diagnose` then asks the person to
repair. The posture is enforced where the database is bootstrapped, and the bootstrap
tightens a directory only when it creates it. Here `init` created it first.

`createHome`, the call Mirror Desktop uses, stages the home at `0700` and does not have
this problem.

## Expected Behavior

- `mirror init` creates the home and its identity folder owner-only, so a fresh home is
  clean under `runtime diagnose`.
- What it does to the homes root, `~/.mirror-minds`, and to the identity files' own
  modes, is for the plan.
- A home that already exists is not changed: `diagnose` already reports it with the
  command to run.

## Impact

- On a machine with more than one user, another user can list a new home and read its
  identity files: the person's identity text, as YAML. The database is `0600` either way.
- A first `runtime diagnose` on a new home reports attention needed for something the
  person did not do.

## Plan Or Decision

Captured, unassigned, 2026-12-01, at the Navigator's direction, from
[CV9.DS11.US1](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us1-a-journey-can-be-reshaped-without-losing-a-record/index.md)'s
Debt Review. It was seen in the scratch home of that story's route. Current Focus
unchanged.

Not planned.

## Evidence

Reproduced on 2026-12-01 with `mirror` 0.44.2 from this checkout (`04de3b3b`), on macOS,
umask `0022`, in a scratch directory with `HOME` and `XDG_CONFIG_HOME` in the scratch and
`MIRROR_USER=probe`: the commands above. `memory.db` was `600`.

Code:

- `ts/src/init/init.ts`: `mkdirSync(destinationHome, { recursive: true })`, then
  `cpSync(templatesRoot, identityRoot, { recursive: true })`, with no mode.
- `ts/src/db/bootstrap.ts`: `chmodSync(parentDir, 0o700)` only for a directory it
  created.
- `ts/src/init/createHome.ts`: `mkdirSync(staging, { mode: 0o700 })`.
- `ts/src/runtime/diagnose.ts`, `loosePermissionFindings`.

Not measured: the modes of the identity files `init` copies.

## Outcome

Open.
