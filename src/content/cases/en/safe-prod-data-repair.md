---
title: 'Safe production data repair: scripts with checks before writing'
short: The script refuses to write if the result changes
project: editorial-service
type: incident
period: 2026-09
stack:
- NestJS
- TypeScript
- MongoDB (views, aggregation)
- class-validator
metrics: []
facts:
- dry-run by default
- before/after comparison on live data
- rollback via --restore
- fix on every write path
featured: false
order: 35
chosen: 3
related:
- multi-domain-undo
---

## Context
- Two tables of an internal tool showed different values for the same objects: the person responsible, the staff member's name, the word count.
- One of them read a MongoDB view created by hand in the database: its definition was not in the repository.
- A manual edit of a numeric field silently turned a nested object into a number, and the edit "did not save".

## Constraint
- The changes go straight into production data that people use every day.
- Not a single row or assignment of the person responsible may be lost.

## Options
- **Fix the view by hand in the console** — plus: a minute of work; minus: no record, no check and no rollback.
- **A migration without checks** — plus: reproducible; minus: an error in the aggregation shows only after it is applied.
- **A script that compares before writing** — plus: it writes only when the result is proven; minus: more code for a one-off operation.

## Decision and cost
- The cause was in the view: when an object belonged to two owners, the grouping took whichever record came first. Now the data is merged across all owners — the same way as in the second table.
- The script first computes both definitions on live data and refuses to write if the row count changes or anyone loses the person responsible. The old definition is kept for rollback.
- For the numeric field: normalisation on both write paths, including restore from undo, and a separate repair script, dry-run by default.
- Cost: the one-off change took more code than the fix itself.

## What happened next
- The view definition still lives outside the repository; the script is the only record of the change.
- The conflict check when undoing an edit had to accept both forms of the value (see [Undo/redo across several domains: from the API contract to the UI](/cases/multi-domain-undo/)).

## Result
- The row count before and after matched, no object lost its person responsible; the tables stopped disagreeing.
- The cause of "the edit does not save" — a DTO interface that validation did not check — is closed by the normalisation.

## What I'd do differently
- Move the view definition into code with a migration instead of leaving it in the database.
- Check the other endpoints for the same class of validation gap.
