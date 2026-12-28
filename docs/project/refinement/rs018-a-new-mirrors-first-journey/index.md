[< Refinement Workbench](../index.md)

# RS018 · A New Mirror's First Journey

## Framing

A host's first-run assistant creates a person's first Mirror with `createHome`, which copies
the identity templates and seeds from that copy. The only Journey a new home holds is
Personal Growth, no persona of the templates knows the Mirror itself, a Journey template
cannot name its persona, and `createHome` takes no language. Nautilus for Mirror asked
(its request C14) that a new Mirror start in a Journey where the person asks the Mirror about
the Mirror, answered by a guide, named in the person's language.

## Outcome

A home created from now on starts in My Mirror ("Meu Mirror" in Brazilian Portuguese), whose
default persona is the Mirror Guide; `createHome` takes an optional language; and a Journey
template can name its default persona.

## Boundaries

- Every existing home keeps its own copy of the templates: neither opening it nor a later
  `mirror seed` adds My Mirror or the Guide, nor removes Personal Growth.
- Additive: `createHome` without `language` seeds English; `DESKTOP_API_VERSION` stays 1; no
  migration.
- The language decides only My Mirror's name, description and briefing. The Guide's text and
  every other template stay in English.
- The Journey's Language and Working Agreement sections are the host's, written by its setup.
- Keep document backlog status in the canonical [Workbench index](../index.md).

## Change Requests

- [CR252 · A new Mirror starts in Personal Growth, with no guide and in no language](cr252-a-new-mirror-starts-in-personal-growth-with-no-guide-and-in-no-language.md)
