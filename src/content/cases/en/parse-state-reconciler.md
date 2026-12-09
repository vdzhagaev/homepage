---
title: Background work state lives in the database; the queue only executes
short: A reconciler instead of three patches over the queue
project: data-platform
type: reliability
period: 2026-10
stack:
- NestJS
- TypeScript
- MongoDB
- BullMQ
- Redis
metrics: []
facts:
- idempotent slices instead of counters
- claim-before-requeue (CAS)
- independent review
- decision reversed the same day
featured: false
order: 26
chosen: 3
---

## Context
- A parsing run is split into "object × source" jobs in a queue.
- Only the queue knew whether a page had been parsed. A job that ran into a check on the site's side finished as "skipped" and disappeared.
- Operators saw three different bugs as one: "progress is frozen".

## Constraint
- The browser session can "cool down" in the middle of a run and wait for an operator.
- A Redis reset or a manual queue cleanup must not lose work.

## Options
- **Three targeted patches** — plus: fast; minus: the queue stays the source of truth.
- **A new collection of state rows, with the checker as the only dispatcher** — plus: a clean model; minus: a second store next to the existing run slices, and one start per tick for a big sweep.
- **State in the existing run slices plus a reconciler** — plus: one store, the dispatcher does not slow down; minus: work starts on the reconciler's tick.

## Decision and cost
- A run is an aggregate: a plan plus a slice per source; slices are overwritten, not incremented, so a repeated delivery does not double the count.
- The status is derived from the plan and the slices; transitions are recorded with a conditional update, so exactly one job publishes the "completed" event.
- Every 5 minutes, and on the "session warmed up" event, the reconciler queues what is pending, claiming the slice first (CAS on the attempt number).
- In the morning I chose the new collection; while implementing it the same day I dropped it in favour of the existing slices.
- Cost: work starts on a tick, not instantly.

## What happened next
- An independent review found a dependency cycle (the module would not start), double enqueueing and orphaned retries — unit tests on fake queues did not see them.
- The first production run still hung: jobs of "cooled-down" sources were parked in a paused queue. I fixed it the same day.

## Result
- Runs complete, and work waiting for an operator is visible as a list; four open bugs were closed by one change.
- There are no before/after metrics.

## What I'd do differently
- Run the new module with a real queue and real wiring before the review.
- Add an alert on slices that have used up their attempts right away.
