---
title: 'A report you can trust: measure before changing, contract from the backend'
short: First count what will change, then change it
project: data-platform
type: process
period: 2026-09
stack:
- NestJS
- TypeScript
- Angular
- shared type contract
- Jest
metrics: []
facts:
- pure comparison function re-run over stored data
- feature dropped after measuring
- single order and sections from the backend
- enums checked against union types by the compiler
featured: false
order: 11
chosen: 2
---

## Context
- The service compares data from third-party pages with a reference; the report is read by operators and two frontends.
- There were hypotheses about "classes of false mismatches", and each one pulled a rework of the comparison along with it.
- The frontends computed row order, sections and field names on their own.

## Constraint
- The comparison is a pure function, but decisions about its rules affect what people fix.
- Changing the report shape affects two independent clients.

## Options
- **Change comparison rules based on a hypothesis** — plus: quick; minus: work based on an outdated sample.
- **Re-run the comparison over stored data and diff the verdicts** — plus: free and offline; minus: needs a separate tool.
- **Order and sections in each frontend** — plus: flexibility; minus: each one got it wrong in its own way.

## Decision and cost
- I wrote a script that re-runs the comparison over already stored data and exports all verdicts. It showed right away: half of the sample was outdated, and the "class of false URL mismatches" almost disappeared on live data — strict comparison stayed.
- I sized the planned feature (matching against a list of allowed values) by how many verdicts it would move, not by the number of input fields. The answer was zero; the feature was not built.
- Row order, sections and field labels are now decided by the backend and returned in the contract; the order is total, pinned by a test.
- Cost: the frontends were rewritten to "render what you are told"; customisation moved to the backend.

## What happened next
- The contract contained statuses that were not in the schema; the frontend held manual stubs for them. Now enum arrays are checked against union types by the compiler in both directions.
- I rolled back one field returned to the report the same day: "two lists side by side" was not a comparison.

## Result
- Decisions about comparison rules are made from a verdict diff; one feature was cancelled before development.
- After the change, no report row renders a section twice.

## What I'd do differently
- Write the re-run script from the very beginning, together with the comparison.
- Make the report contract the single source of its shape right away.
