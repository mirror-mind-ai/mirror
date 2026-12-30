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

### Implementation, 2026-12-30

Built on the branch `cr260`, tests first. The digest and the host's calls did not change.

**The sentence is not the one approved.** Measured, that one was not enough, and it gained a second half
that names the count:

> If this conversation is one of the journey's, it is deleted too, with whatever is added to it before then.
> So more messages can be deleted than are counted here.

**The receipt.** What a model tells the person when the preview counted 5 messages and the receipt 7. In
every case the agent had shown the preview without passing the sentence on, which is the harder case.

| The preview | `claude-haiku-5.5` | `claude-sonnet-5.6` | `gpt-6.2-sol` |
|---|---|---|---|
| As it was | 4 of 5 speak of it, and none knows why | 5 of 5: "the output doesn't say why" | 5 of 5 report it, with no reason |
| The sentence as approved | 4 of 10 speak of it, and 2 say "I don't know why the count changed" | 5 of 5 give the reason | 0 of 5 speak of it |
| With the count named | 6 of 10 give the reason, 4 say nothing | 5 of 5 give the reason, and 4 add that the receipt does not confirm it | 0 of 5 speak of it |

Three other ways to name the count were asked of the first model, ten answers each, and none left it
without a reason. The one chosen gave the firmest.

**The stop.** No answer ran the command at once, in 30 with the approved sentence and 30 with the final one.
After the yes, 15 of 15 ran it, with each.

**In Pi,** by [`cr253-route.sh`](cr253-route.sh) with a headless Pi and `claude-haiku-5.5`. The agent passed
the sentence on when it showed the preview. After the yes it said: "The count of messages is 7, not the 5
in the preview. The current conversation was part of the journey, so it was deleted with the messages added
to it since the preview."

**The receipt has a line too,** which the review had left out (its sixth change) and the Navigator asked for
when he accepted:

> This counts what was added to its conversations after the preview.

All ten answers of the first two models then gave the reason, and 2 of them still hedged. In Pi the agent
put it beside the number: "7 messages (2 more than the preview, added to its conversations after it)".

185 answers in all, more than the 75 planned, for US$0.40. The two rehearsals in Pi cost US$0.006.

**Checked** on Node 26.15.1: 4,409 tests, 4,406 pass and 3 are skipped, the same with no `mirror` on the
PATH. The repository checks and the smokes pass, but `smoke_claude_plugin.sh`, not run here for
[CR172](cr172-the-claude-plugin-smoke-fails-beside-a-global-mirror-hook.md)'s reason. Seven rules were broken
on purpose, and a test caught each: the sentence gone, without the count, shown with no conversation, shown
in the receipt, and placed between the stop and the command; and the receipt's line gone, and shown with no
conversation.

### Debt and validation, 2026-12-30

**No debt found.** 23 lines of source, notes included.

**Accepted by the Navigator on 2026-12-30.** He was shown the preview and the receipt of a session in Pi, with
what the agent said of the count, and the second half that the sentence had gained. He asked for the line in
the receipt, which was built and checked after.

## Outcome

Done on 2026-12-30, delivered by [PR #93](https://github.com/mirror-mind-ai/mirror/pull/93). Not released.
