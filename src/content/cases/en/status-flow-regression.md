---
title: 'A regression in the status flow: removed one bug, created another'
short: How a status fix broke the process twice
project: editorial-service
type: incident
period: 2026-08
stack:
- NestJS
- TypeScript
- MongoDB
- Jest
metrics: []
facts:
- own regression
- tests on status transitions
- review of the real process
- fix by a colleague
featured: false
order: 37
chosen: 2
related:
- webhook-outbox
---

## Context
- In the editorial service a record goes through a chain of statuses; the "Checked" transition opens client approval and triggers an external workflow.
- Picking a value from a reference list automatically moved the record to "Awaiting approval", even if there was no text yet.
- As a result, an empty record was sent to the client.

## Constraint
- Transitions have many sources: a manual edit, defaults from the site settings, record creation.
- The "no proofreading" task type means "skip one stage", not "the text is ready".

## Options
- **Keep the automatic transitions with extra conditions** — plus: fewer changes; minus: several sources of truth for one status.
- **One source: only a change of the main status opens approval** — plus: a simple model; minus: every task type has to be walked through the process again.

## Decision and cost
- I removed three automatic transitions; approval opens only on the "Checked" transition.
- I pinned the rules with a spec on status transitions.
- A cost I did not see right away: records of the "no proofreading" type stopped moving at all.

## What happened next
- A week later I fixed my regression: such a record goes to the checking stage, and from there the usual cascade follows.
- The fix fired only on entering a stage that the real process skips.
- A few weeks later a colleague found this and moved the rule into a shared helper for create and update.
- Link: the same class of error, "status ahead of the data", as in [Reliable webhook delivery: a transactional outbox on MongoDB](/cases/webhook-outbox/).

## Result
- Empty records no longer go out for approval.
- Each of the three changes is pinned by transition tests.
- No numbers; the full fix cycle took about two months.

## What I'd do differently
- Walk the real route of records with the people who manage them before the change, not just read the code.
- Build tests from user scenarios, not from code branches.
- Check which records got stuck in the meantime and fix them.
