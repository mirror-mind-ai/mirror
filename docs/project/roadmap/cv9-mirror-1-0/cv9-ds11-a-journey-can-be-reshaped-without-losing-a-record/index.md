[< Parent](../index.md)

# CV9.DS11 — A Journey Can Be Reshaped Without Losing a Record

**Status:** ✅ Done
**Type:** Delivery Story

---

## Outcome

A Journey Can Be Reshaped Without Losing a Record

## Candidate Stories

| Code | Story | Type | Outcome | Status |
|------|-------|------|---------|--------|
| [CV9.DS11.US1](cv9-ds11-us1-a-journey-can-be-reshaped-without-losing-a-record/index.md) | A Journey Can Be Created, Moved, and Deleted From the CLI, and a Deletion Leaves Nothing Behind | User Story | A person creates, moves, and deletes a journey from the `mirror` CLI, sees everything a deletion will take before it takes it, and a deleted journey leaves nothing a later journey with the same slug could inherit. | ✅ Done |
| [CV9.DS11.US2](cv9-ds11-us2-a-journey-can-be-renamed-without-losing-a-record/index.md) | A Journey Can Be Renamed Without Losing a Record | User Story | A person renames a journey from the `mirror` CLI, and every record that names it follows. A journey a model names is kept only when it exists. Carries CR063, the rename half of CR202, and CR224. | ✅ Done |

## Closed 2026-12-31

Both stories are Done, and the Navigator reorganized his home with the released commands, which was the
validation.

- **US1** (2026-12-01) gave the terminal `create`, `move` and `delete`, and a deletion that shows what it takes.
- **US2** (2026-12-03) gave it `rename`, which every record that names the journey follows.
- **The finished code was reviewed before its release.** What that found held v0.45.0 back: CR230, and CR253 to
  CR257. CR250 added `refile`, and the Navigator found CR260 himself.
- Released in [v0.45.0](../../../../releases/v0.45.0.md).

**The validation,** on 2026-12-31, on the Navigator's production home, with
[v0.45.1](../../../../releases/v0.45.1.md) installed from npm. He wanted one journey under the slug of another,
which held only its own text and one child journey:

1. `rename` refused, naming the journey that had the slug, and changed nothing.
2. `move` put the child under the journey that was to stay.
3. `delete` showed that it would take the other journey and nothing else. It ran on a later turn, after his yes.
4. `rename` took along 3 conversations, 5 tasks, 3 sessions, 3 child journeys, and 3 rows of an extension.

His home had as many conversations, memories, tasks and attachments after it as before, and no record is filed
under the old slug. He then said that the home is organized the way he wants it. `create`, `set-path` and
`refile` were not needed there, and stand on the tests and on the stories' routes.

**Debt:** [CR264](../../../refinement/rs010-cv22-oracle-and-port-hygiene/cr264-the-terminal-does-not-say-how-to-change-a-journeys-name.md),
found in the validation. What the stories deferred is in their own reviews.

## Done Condition

The Delivery Story is done when child User/Technical Stories produce a coherent delivery outcome.
