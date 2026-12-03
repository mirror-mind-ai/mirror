# Review — CV9.DS11.US2

## Status

Reviewed

## Debt Findings

- CR228: repair-encoding scans memories.layer and tasks.status, which hold fixed values, as free text (CR063's other half)
- CR229: build set-cadence sends a slug that names no journey to build adopt, which refuses it
- CR230: a memory's persona is taken from a model's answer without checking that a persona has it; the development home holds 61 such memories
- CR231: runtime diagnose tells a person to recreate a journey whose key is outside the grammar, which a rename now does without losing a record
- CR232: no test holds the mm-journey skill's rules for a rename
- No action: the rename counts a document's mentions of the old slug as whole words, so a slug that is also a word is counted in prose; the line only points at the document
- No action: every build load starts a new conversation in its session; the development home holds 42 empty conversations of 972, so they do not pile up
- No action: the rule for writing a list in prose is in three places, each tested

## Debt Decision

defer

## Defer Reason

Captured as CR228 to CR232 in RS010, unassigned. None blocks this story. The three other findings need no action.

## Revisit Trigger

CR228 at the next change to repair-encoding. CR229 at the next change to Builder's refusals. CR230 at the next change to extraction. CR231 at the next change to runtime diagnose's identity findings, or when a persona can be renamed from the CLI. CR232 before the next change to the mm-journey skill's rename section.

## Missing Decision

- none
<!-- ariad-seal sha256:b80e141f462a6151ec1985d342a49523bd191e3e1ffd8ae1d133772a05b4fda3 — Ariad wrote this file and rewrites it only while this line matches the text above it. Edit the file and Ariad will leave it as it is. -->
