---
title: 'Bulk write: from 7–21 minute hangs to bounded time'
short: Chunks, idempotent upserts and a missing index found
project: data-platform
type: performance
period: 2026-05
stack:
- NestJS
- TypeScript
- MongoDB (bulkWrite, maxTimeMS)
- BullMQ
metrics:
- 7–21 min hangs → bounded time
headline: 7–21 min → bounded
facts:
- idempotent upserts
- classification of transient errors
- retries at two levels
- queue split dropped after measuring
- '~40 s save: missing index'
featured: false
order: 14
chosen: 3
related:
- event-outbox-at-least-once
- redis-oom-job-results
---

## Context
- A background pipeline exports a large report from an external source and saves it with a single bulk write.
- One write held the connection longer than the socket timeout; on failure the job hung for 7–21 minutes and failed without a retry.

## Constraint
- A partial write already lands in the database, so a retry has to be safe.
- Program errors must not be masked by retries.

## Options
- **Increase the timeouts** — plus: one line; minus: the hang gets longer, not shorter.
- **Split the pipeline into two queues (collect and save)** — plus: the browser is freed sooner; minus: more complex, and it is unclear whether it treats the cause.
- **Chunks with a server-side time limit and retries of transient errors only** — plus: time is bounded; minus: needs idempotency.

## Decision and cost
- The write is split into chunks of 500 rows with a server-side limit of 60 seconds per chunk: an unresponsive node aborts the chunk instead of holding the socket.
- The upsert is idempotent, so retrying a failed chunk becomes an empty update.
- A separate function tells transient errors (network, primary change, codes from the retryable writes spec) from program errors; the step and the job are retried up to three times.
- Cost: the worst case is hours rather than "forever"; a normal run, according to the commit, takes seconds.

## What happened next
- Three weeks later, step timings showed: saving one batch takes ~40 s, and it is a COLLSCAN. The unique index from the schema did not exist in production — automatic index creation is turned off there.
- I postponed the queue split: index first, then a new measurement, and only if it is still slow — architecture.
- The same class of error later showed up in a migration — see [Domain events on MongoDB and at-least-once duplicates found in a dress rehearsal](/cases/event-outbox-at-least-once/). The same day I was fixing a Redis overflow — see [Redis filled up with background job results — three times](/cases/redis-oom-job-results/).

## Result
- The 7–21 minute hangs were replaced by bounded time and automatic retries.
- The index was created and is used in production; the "after" save time was not measured.

## What I'd do differently
- Look at the query plan first, and only then change the write mechanics.
- Make the "after" measurement part of the task.
