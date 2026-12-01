[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR223 · A command given a `--mirror-home` that does not exist creates an empty home there and answers from it

## Problem

Every front-door command readies the database before it runs. When the database file is
missing, `ensureDatabaseReadyForCli` (`ts/src/frontDoor/cli.ts`) creates it: the first-run
contract of CV22.DS6.TS4, written for a home that `init` made and no command has opened
yet.

The same code runs when `--mirror-home PATH` or `--db-path PATH` names a place where there
is no home at all. The command creates the directory, an empty `memory.db`, and a
`front-door.log`, and then answers from the empty home it just made:

```text
$ mirror journey delete billing --mirror-home /tmp/x/typo-one
Error: no journey was deleted: there is no journey 'billing'. Run `mirror journeys` to list this home's.
$ ls /tmp/x/typo-one
front-door.log  memory.db  memory.db-shm  memory.db-wal

$ mirror journeys --mirror-home /tmp/x/typo-two
No journeys found.
$ ls /tmp/x/typo-two
front-door.log  memory.db  memory.db-shm  memory.db-wal
```

A read does it too. The answer is true of the home that was created and says nothing
about the mistake: the person meant another home, and is told their journey does not
exist.

## Expected Behavior

- A command that names a home explicitly and finds none there refuses in one line, says
  that no home is at that path, and creates nothing.
- A home that exists and has no database yet is still readied on first use, as today:
  `mirror init` creates the identity folder and leaves the database to the first command.
- Which commands may create a home at a path they are given (`init`, and whether `seed`)
  is for the plan.

## Impact

- A mistyped path answers "No journeys found" or "there is no journey", exit 0 or 1, as if
  the person's home were empty. An agent reading that may conclude the data is gone.
- Each typo leaves a directory with a database in it.
- Found by accident: a test split a printed command on spaces, the home's path kept its
  shell quotes, and `journey delete` created a directory named `'` in the repository root
  with two empty databases under it.

[CR124](cr124-init-ignores-mirror-home-and-leaves-a-home-under-mirror-minds.md) is a
different `init` and `MIRROR_HOME` defect, and
[CR095](../rs009-cv22-front-door-routing-correctness/cr095-journey-status-renders-an-empty-document-for-an-unknown-slug.md)
is the same kind of answer for an unknown journey slug.

## Plan Or Decision

Captured, unassigned, 2026-12-01, at the Navigator's direction, from
[CV9.DS11.US1](../../roadmap/cv9-mirror-1-0/cv9-ds11-a-journey-can-be-reshaped-without-losing-a-record/cv9-ds11-us1-a-journey-can-be-reshaped-without-losing-a-record/index.md)'s
Debt Review. Current Focus unchanged.

Not planned.

## Evidence

Reproduced on 2026-12-01 with `mirror` 0.44.2 from this checkout (`04de3b3b`), in a scratch
directory, with `HOME` and `XDG_CONFIG_HOME` in the scratch and `MIRROR_USER`,
`MIRROR_HOME`, and `DB_PATH` empty: the two commands above, each against a path that did
not exist. Both directories were created at mode 700 with `memory.db` at 600.

Code:

- `ts/src/frontDoor/cli.ts`: `runTs` and `withLiveWriteDbAt` both call
  `ensureDatabaseReadyForCli` before they open the database, and
  `ts/src/frontDoor/journeyCallsRoute.ts` calls it through its `ensureReady`.
- `ts/src/frontDoor/dbPath.ts`, `resolveDbPath`: `--db-path`, then `--mirror-home`, then
  the environment. It resolves a path and does not ask whether a home is there.

## Outcome

Open.
