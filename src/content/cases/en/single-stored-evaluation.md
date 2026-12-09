---
title: One evaluation, stored; screens only display it
short: A guard test that only shrinks
project: consistency-platform
type: architecture
period: 2026-11
stack:
- NestJS
- Angular
- Postgres
- Vitest
- shared rules package
metrics: []
facts:
- verdict per field
- finding codes + one renderer
- NOT_YET guard test
- 7 stages with a deploy each
featured: false
order: 36
chosen: 3
related:
- requirements-live-measures
---

## Context
- The address check said "everything matches", while the fix dialog parsed the address again, highlighted the street in red and proposed to write what was already there. The user read it as "the system wants to change the address".
- An inventory found the same second logic in every fix dialog, the change planner, the health row and the table colouring. A record's status was computed in five places.

## Constraint
- The screens were built quickly, each with its own comparison. Rewriting everything at once on a live production system was not possible.

## Options
- **Fix each dialog** — plus: quick; minus: the mismatches come back.
- **A shared comparison function called everywhere** — plus: less code; minus: it is called in different ways with different data.
- **One stored evaluation, everything else only displays it** — plus: one place of truth; minus: migrating every consumer and storing a detailed verdict.

## Decision and cost
- The check stores per field: the source value, the platform value, the target, "differs/why" and the proposal. A finding is a code + parameters, one renderer draws the text, exceptions are tied to codes.
- No screen, MCP tool or planner compares or normalises again. Aggregates are stored together with the evaluation too.
- A guard test scans the server, the web app and the packages and keeps a "not migrated yet" list that only shrinks.
- Cost: a week of stages, a deploy per stage, and a one-off backfill in production (dry-run by default, a backup table).

## What happened next
- The list was empty within a week. The statistics page could compute metrics only from stored data ([Requirements and success metrics computed live](/cases/requirements-live-measures/)).
- The rule became a working one: if a screen and the check disagree, the fact moves into the verdict; the screen is not patched.

## Result
- Contradictory hints to the user are gone by construction; the test catches new workarounds.

## What I'd do differently
- Introduce "one evaluation, stored" and the guard test on day one, before the first screens.
