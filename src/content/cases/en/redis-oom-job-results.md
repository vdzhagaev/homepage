---
title: Redis filled up with background job results — three times
short: 'Redis OOM: job results are no place for data'
project: data-platform
type: incident
period: 2026-05
stack:
- BullMQ
- Redis (maxmemory, noeviction)
- NestJS
- MongoDB
metrics: []
facts:
- production incident
- recurring incident
- root-cause analysis
- rule in the architecture docs
- manual recovery
featured: false
order: 30
chosen: 3
---

## Context
- Background pipelines run in queues on Redis; one Redis serves all queues.
- Redis is configured without eviction: when memory runs out, it rejects all writes.
- In production Redis started answering OOM — and all queues stopped, including retries and re-enqueueing of jobs.

## Constraint
- Work had to be restored quickly, without losing the data already in the main database.
- Pipeline retries must get the source data.

## Options
- **Increase Redis memory** — plus: instant; minus: growth just postpones the next failure.
- **Turn on eviction** — plus: Redis will not stop; minus: the queue can lose jobs.
- **Do not keep bulky data in the job result and limit job history** — plus: fixes the cause; minus: every place where it happens has to be found.

## Decision and cost
- Root cause: the whole pipeline result, including the parsed rows (megabytes per job), was serialised into the job result in Redis; completed and failed jobs were kept forever.
- I limited job history by count and age; removed the rows from the result after a successful write, but kept them on error so a retry gets them.
- A one-off cleanup of the queue keys by a script.
- Cost: some debug information from the job result was lost; the full log stayed in the job log.

## What happened next
- A month later the incident recurred: the processor still returned the whole pipeline result. I removed it from the return value entirely — nobody read it.
- Four months after that the same thing turned up in another service's processor. Then I wrote the rule "a processor does not return bulky data" into the architecture docs, together with recovery instructions.

## Result
- The queues are restored; in every processor the job result is a short summary.
- There are no before/after metrics.

## What I'd do differently
- After the first case, go through all processors, not just one pipeline.
- Add a result-size check to a test or a shared processor wrapper, not only a rule in the docs.
- Set up an alert on Redis memory usage.
