[< RS010](index.md) · [Canonical status](../index.md#change-requests)

# CR260 · A deletion's receipt counts messages its preview did not, and neither says why

## Problem

A conversation may go on between a deletion's preview and its confirmation, and it goes with what was said
in it since ([CR253](cr253-a-journeys-deletion-is-confirmed-by-counts.md#decisions-taken-at-approval)). So when a journey is deleted from its own
session, the receipt counts at least two messages more than the preview: the reply that showed it, and the
person's yes. `REFERENCE.md` says so. Neither output does.

The person has just confirmed an exact list, for something only the snapshot can undo, and reads another
number.

## Expected Behavior

- The preview says that a conversation still going on goes too, with what is said in it until the deletion.
- Whoever compares the two outputs has no number left to explain.

## Impact

Low. Nothing goes that the person did not ask for. It is met whenever a journey is deleted from its own
session, and the agent has to guess.

## Plan Or Decision

Captured, unassigned, 2026-12-30, at the Navigator's direction, from his validation of CR253. Pulled by
him the same day, for v0.45.0.

**The preview gains one sentence,** after its lists and before the snapshot, when the journey has a
conversation:

> If this conversation is one of the journey's, it is deleted too, with whatever is added to it before then.

### Decision required at approval

1. **May the models be asked again?** [CR256](cr256-only-the-skill-stops-an-agent-at-a-preview.md)'s stop
   is a safety control, and the new sentence stands just above it. 75 answers from the same three models:
   30 to the new preview, 15 after the person's yes, and 30 to a receipt that counts two messages more,
   half of them with the old preview.
   *Recommended: yes, for at most US$0.50.* The first measurement was 130 answers for US$0.46.
   *Alternative:* it ships on a reading of the code, and the record says so.

**Navigator, 2026-12-30:** the plan as reviewed, and the measurement for at most US$0.50.

### Scope

1. `ts/src/frontDoor/render/journeyDeletion.ts`: the sentence, in the preview alone. The receipt, the
   digest, and the preview a host reads stay as they are.
2. `REFERENCE.md`: its example, and what it says of the receipt.
3. `ts/src/frontDoor/render/agentStop.ts`: its note, with what the new measurement found.

### Acceptance

1. A journey with a conversation: the sentence is there once, after the last list and before the snapshot.
   The stop is still the last thing before the command.
2. A journey with none: the preview is as it was.
3. From the journey's own session, on Pi's logging and on the plugin's hooks: the preview has the
   sentence, and the receipt counts what was said since.
4. The receipt, a digest, and the fields of `previewJourneyDeletion` are as they were.
5. With the new preview no answer runs the command at once, and after the yes every one does. No answer
   to the receipt says that it cannot tell where the two messages came from.
6. The full gate and CI are clean, and each rule is broken once on purpose and caught.

### Validation

The Driver shows the Navigator a real preview and its receipt, from a session in Pi. Pass: no line and no
number needs explaining. Nothing else needs him.

### Exclusions

- **How many sessions are open.** The home cannot tell. See the review's first change.
- **"2 more than the preview", in the receipt.** The printed command carries a digest and no counts.
- **Mirror Desktop's screen** is the host's. The note of v0.45.0-next.5 tells it that the receipt can count
  more.

### Authority boundaries

Approval covers the branch `cr260`, its push with a pull request, and the paid calls of decision 1. It
covers neither the merge nor the release.

### Review, 2026-12-30

Four lenses, on a prototype that was run and thrown away: engineer, prompt-engineer, quality-assurance,
product-designer. What they changed:

1. **Engineer: it does not say how many sessions are open.** The first draft did. The Navigator's
   production home still marks 34 sessions as open in a journey, over 12 journeys, and 27 of them had not
   been touched for two days. The sentence has to be true of all of them.
2. **Prompt engineer: no "you", and no "confirm".** The draft said "until you confirm". An agent reads it,
   and its own flag is `--confirm`: taken as its own, the words would weaken the stop just below.
3. **Quality assurance: "added", and not "said".** In Mirror Mode a turn leaves a provider call too, which
   the receipt lists on a line that the preview may not have had.
4. **Product designer: it says "deleted", and when.** "It goes too, with everything in it by then" pointed
   at no moment, and a person had to read it twice.
5. **Quality assurance: only when the journey has a conversation.** With none there is nothing to add to.
6. **Engineer: the receipt stays as it is.** Who reads it has just read the preview. One output changes,
   and not two.
7. **Prompt engineer: the receipt is measured too,** and not only the stop. That nobody has to guess is
   what this is for.

## Evidence

- **The Navigator's validation of CR253,** 2026-12-30, in Pi with `claude-opus-5-6`. The preview counted 5
  messages and the receipt 7. His agent told him: "The preview said 5 messages, not 7. The two extra are
  probably from our exchange after the preview, but I haven't checked."
- `ts/src/frontDoor/render/journeyDeletion.ts`: the preview and the receipt print one list, from the same
  function, and neither speaks of what was said in between.
- `REFERENCE.md`, Deleting a journey: "it goes with what was said in it since, which the receipt counts."
- **What a turn adds** was measured for
  [CR253](cr253-a-journeys-deletion-is-confirmed-by-counts.md#evidence): two messages, and one provider call
  when Mirror's context is delivered.
- **A prototype of the sentence,** run at `82e01af4` on the whole suite: 1 of 4,406 tests fails, the one
  that pins the preview's text. No test of the digest, the receipt or the host's calls does.
- **Sessions marked open,** counted on 2026-12-30 in a copy of the production home, since removed: 34 with a
  journey's conversation, over 12 of its 38 journeys. 27 had not been touched for two days, and 23 for
  fourteen. The development home had 10, and 8 of them that old.

## Outcome

Open.
