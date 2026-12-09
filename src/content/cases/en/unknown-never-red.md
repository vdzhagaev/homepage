---
title: '"Unknown" is never red: a cache rollback and a crash loop'
short: Not read ≠ empty ≠ broken data
project: consistency-platform
type: incident
period: 2026-11
stack:
- NestJS
- Postgres
- BullMQ
- zod
metrics: []
facts:
- rollback within 15 minutes
- one door to the source
- three link states
- crash-loop hotfix
- 'cache refresh: 2 requests, 8.8 s (local)'
- ~2 requests/min at rest
featured: false
order: 39
chosen: 3
reverted: [1]
---

## Context
- The checks compare the platform's data with an external system that is the source of truth. We do not copy it: a copy goes stale and becomes a second truth.
- The old source was frozen, and we had to move to a new API with a per-account limit on requests per minute.

## Constraint
- The limit is shared by the API, the worker and the sync.
- A read error must not turn into "there is no data".

## Options
- **An in-memory cache with reads on demand** — plus: quick to build; minus: the burst on startup hits the limit.
- **A copy in our own database** — plus: independence; minus: a second truth.
- **One door: a cache table in Postgres that only the worker refreshes with batch requests** — plus: predictable load; minus: the data lags by a minute.

## Decision and cost
- I rolled back the in-memory cache after 15 minutes: the startup recalculation got 429, and "not read" was treated as "no data". The sync unlinked records in bulk, and the evaluation created false requests to people.
- I built one door: only the worker may read the source, an index plus batch requests. There is no limiter of our own — a 429 itself says when to retry.
- The principle: every external link has three states — known, known empty, unknown. Unknown gives no red, no edit and no notification. A suspicious response (empty, or 20% less than the previous one) overwrites nothing.

## What happened next
- Five days later the API went into a crash loop on startup: for one client a list field arrived as an empty string. "Not read" was covered, "read but broken" was not.
- Hotfix: unreadable data is also "unknown", the error goes to the log, the checks are grey. Specs for both cases.

## Result
- A failure or garbage in the external source no longer brings the service down or produces false actions.

## What I'd do differently
- Separate "not read", "empty" and "broken data" from day one, and validate external data with a schema at the boundary.
