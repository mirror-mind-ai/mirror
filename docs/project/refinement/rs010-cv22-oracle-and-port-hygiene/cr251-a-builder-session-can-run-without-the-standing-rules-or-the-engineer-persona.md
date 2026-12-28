[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR251 · A Builder session can run without the standing rules or the engineer persona, and nothing says so

## Problem

`build load` delivers a Builder session's context as one long output, once. In order: the
mode card and Ariad's surfaces, the standing rules (`ego/constraints`), the identity
layers, the engineer persona, the journey, the recent memories, and `project_path=` as
the last line. For a journey with a roadmap that is about 45,000 characters. The rules
are near the beginning and the persona is near the end.

The text is lost in two ways:

- **The output is cut.** The model runs the command in its shell tool, so the session
  gets only what the model asked to see and what the tool lets through. `| head -200`
  keeps the rules and loses the persona. `| tail -200` loses the rules and the
  beginning of the persona. An output over Pi's 50 KB limit loses its beginning, where
  the rules are.
- **The conversation is compacted.** The text arrives as a tool result, so a compaction
  replaces it with a summary. Nothing delivers it again.

Nothing reports either loss. `build load` exits 0, the card says Builder Mode is active,
and the session goes on without rules that its owner believes are in force.

Mirror Mode has neither problem. Since
[CV9.DS8](../../roadmap/cv9-mirror-1-0/cv9-ds8-one-doorman-mirror-s-context-before-the-model-on-every-runtime/index.md)
the doorman puts the context before the model, and delivers it whole again after a
compaction. For a session in Builder Mode it delivers nothing.

## Expected Behavior

- A Builder session has the standing rules and the engineer persona whole before its
  first answer, whatever command the model writes around `build load` and whatever the
  runtime's output limit is.
- It still has them after a compaction.
- When they cannot be delivered whole, the session says so.
- Decided when this is planned, among: the doorman delivers them in Builder Mode, as it
  does in Mirror Mode; `build load` prints only the surfaces and the rules arrive by
  another route; or Mirror writes them where the runtime loads its own instructions.

## Impact

High, because it is silent and common. Standing rules are what a person writes when
something must hold in every session. From 1 to 28 December 2026, both texts reached the
session whole in 22 of the Navigator's 55 Builder sessions on Pi. Fifteen of the 55
planned, validated or closed Ariad work; both arrived whole in six of those.

One effect was visible. On 25 November the Navigator added a rule to the engineer
persona, so that he would no longer have to ask for the validation steps. In December he
had to ask four times. Each time, the rule was not in the session: three times a
compaction had removed it, and once the session had been opened before the rule existed.

## Plan Or Decision

Captured, unassigned, 2026-12-28, at the Navigator's direction, from a measurement of how
he uses Ariad. Current Focus unchanged.

CR249 and CR250 are taken on the branch `cr226-cr227`, so this is CR251, the next number
unused on every branch.

Not planned.

Related: [CR214](cr214-mm-build-makes-every-journey-read-the-ariad-protocol.md) is about
the size of the `mm-build` skill. This is about the command's output, and stands on its
own.

Revisit trigger: `build load` or the doorman is planned next, or another standing rule is
found not followed in a Builder session.

## Evidence

Counted on 2026-12-28 in the Navigator's Pi session logs, from 1 December: 60 loads in 55
sessions. "Whole" means that the first and the last line of a text are both in the
output the model received.

| What happened to the output | Loads | Rules whole | Persona whole |
|---|---|---|---|
| Not cut | 21 | 19 | 19 |
| The model kept the beginning (`head`) | 20 | 12 | 0 |
| The model kept the end (`tail`) | 11 | 0 | 0 |
| Over the 50 KB limit | 6 | 3 | 6 |
| The model kept a middle part (`sed`) | 2 | 0 | 0 |
| **All** | **60** | **34** | **25** |

By session, counting every route by which the text can arrive, a Mirror Mode load
included:

- both whole: 22 of 55;
- the rules never whole: 17;
- the persona never whole: 30.

Compaction: ten of the sessions were compacted. Six had received the rules before their
last compaction, and four of those never received them again.

One uncut load, 45,245 characters: the rules run from 4,141 to 8,320 and the persona from
27,970 to 41,033. A `head -200` ended near 10,000. The six loads over the limit came from
three of the Navigator's journeys.

Read at `18a1fdc4`:

- `ts/src/builder/load.ts`: the order of the output, with `project_path=` last.
- `ts/src/mirror/context.ts`: the rules are the first part of the identity context.
- `ts/src/mirror/doorman.ts`: `readDoormanSessionState` counts a session as active only
  in Mirror Mode, so `decideDoorman` returns `nothing` in Builder Mode. In Mirror Mode a
  `refresh` after a compaction returns the full folder.

A likely reason the model cuts the output, not tested: the `mm-build` skill asks it to
render the first part of the output and to parse the last line.

Not measured: Claude Code, Codex, Antigravity and Grok Build; Explorer and Soul Mode;
and what else the model did differently without the rules.

## Outcome

Open.
