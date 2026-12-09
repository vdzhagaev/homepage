---
title: 'A day of production problems: boot-check in CI and no hacks'
short: Tests are green, but the server does not start
project: consistency-platform
type: incident
period: 2026-11
stack:
- NestJS
- TypeScript (ESM)
- Vitest
- Angular
- CI
metrics: []
facts:
- deploy rolled back with no downtime
- boot-check verified on the old code
- edits reissued with a backup
featured: false
order: 27
chosen: [2, 4]
related:
- read-path-performance
- unknown-never-red
---

## Context
- A push to master is a production deploy. Several problems surfaced in one day; the rule of the day: write down every problem and its fix.

## Constraint
- The tests (Vitest) compile modules their own way and do not catch what breaks in the built server.
- Production data is touched only with an explicit "yes" and a backup.

## Options
- **Startup crash: one more unit test for this particular cycle** — minus: it catches only this case.
- **Startup crash: a CI step that imports the built modules without env and database** — plus: catches the whole class; minus: one more minute in the pipeline.
- **Expiring approvals: a timer workaround for old edits** — plus: fast; minus: a hack forever.
- **Expiring approvals: reissue the pending edits with a new date** — plus: honest; minus: a write to the production database.

## Decision and cost
- The built API crashed at startup: an ESM cycle read by TypeScript decorator metadata at class definition. The deploy rolled back, and production stayed on the previous image with no downtime. I changed the import to type-only.
- I added a `boot-check` to CI: loading the built API, worker and feedback service without environment and database. I checked that the step fails on the old code.
- New approval deadlines would have mass-rejected the pending edits on deploy. I rejected the timer hack and reissued the pending edits with the current date and a backup table.

## What happened next
- The worker's internal events got 401 at the SSO edge, while e2e ran without it. The route checks its own token, and an e2e case with the edge was added.
- Tabs opened before a deploy stopped navigating (old chunks were deleted). Now on a lost chunk the page reloads, at most once a minute.
- The slow overview — [Heavy screens: from 24–36 s to ~1 s in production](/cases/read-path-performance/). Four days later, another class of startup crash — ["Unknown" is never red: a cache rollback and a crash loop](/cases/unknown-never-red/).

## Result
- A crash of the built server is caught in CI before deploy; no user lost pending edits.

## What I'd do differently
- Add `boot-check` and e2e with real auth to CI from day one.
