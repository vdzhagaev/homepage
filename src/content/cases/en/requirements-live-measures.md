---
title: Requirements and success metrics computed live
short: From "will be measured" to a live metrics page
project: consistency-platform
type: process
period: 2026-11
stack:
- NestJS
- Postgres
- MCP
metrics: []
facts:
- product owner's requirements draft
- metrics from stored evaluations
- counting rules confirmed by the owner
- stats page 0.18 s in production
featured: false
order: 33
chosen: 3
related:
- single-stored-evaluation
---

## Context
- After six weeks of development I was made the owner of the system on a call: plans, reports, progress.
- The decisions were in the log, but there was no single document on why the system exists and how we measure success.

## Constraint
- The goals have to be approved by the business side; a metric must not re-run the checks or contradict the screens.

## Options
- **Build a roadmap right away** — minus: it is unclear what counts as success.
- **Metrics in a separate BI tool** — plus: flexible; minus: a second counting logic.
- **Requirements, then a metrics page that counts only from stored data** — plus: the same numbers everywhere; minus: depends on how complete the stored evaluation is.

## Decision and cost
- I wrote a requirements draft from the decision log and the calls: purpose, system boundaries, data, settings, what it cannot do, success metrics with open targets, questions. Next steps: event storming with the business, architecture, roadmap.
- The same day, a metrics page: it counts only stored verdicts, without re-running checks; 30 or 90 days; the same access through MCP. An agent formulated the counting rules, and I confirmed each one.
- The first cold request on a production copy took 19 s. I chose a server-side cache per period (5 minutes; a stale answer is served at once, one read runs behind it) and a warm-up on API start.
- Cost: metrics lag by up to 5 minutes.

## What happened next
- The roadmap goals went onto the same page: start, current value, target, how it is counted.
- One metric is deliberately not counted until its rule is agreed.
- Foundation: [One evaluation, stored; screens only display it](/cases/single-stored-evaluation/).

## Result
- Success metrics are never "measured later": they are on the page for everyone.

## What I'd do differently
- Write the requirements and metrics before the first screens.
