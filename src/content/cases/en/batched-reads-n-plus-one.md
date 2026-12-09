---
title: 'N+1 with a working index: sequential queries → three batched reads'
short: '~40 s for a 3 KB response: the index was not the issue'
project: data-platform
type: performance
period: 2026-08
stack:
- NestJS
- TypeScript
- MongoDB (aggregation pipeline, compound indexes)
metrics: []
facts:
- diagnosis before optimisation
- index checked
- read model instead of a partial entity
- explicit failure instead of silent degradation
- was ~40 s for a ~3 KB response
- 3 reads at any volume
featured: false
order: 12
chosen: 3
---

## Context
- The comparison overview endpoint returned a few kilobytes and took about 40 seconds.
- The first hypothesis was a missing index.

## Constraint
- The endpoint is called on every load of the overview page.
- The response had to stay the same for two consumers.

## Options
- **Add an index or a cache** — plus: no changes to the comparison code; minus: the index already existed and was used, and a cache would hide the cause.
- **Parallelise the queries** — plus: quick; minus: the same number of queries, just as a load spike.
- **Collect the reads into batched aggregations** — plus: the number of queries does not depend on volume; minus: the repository port and the returned data type change.

## Decision and cost
- I checked the index: it existed and was used. The time went into sequential round trips — the comparison did a `findOne` per record and waited for each.
- I replaced it with one aggregation over the whole set: filter, sort by the full index key, first record in each group — the index feeds the data already ordered, with no in-memory sort.
- The same for runs; the two reference sources load in parallel. The result is three reads for any number of clients.
- The read returns a read model with the needed fields, not a trimmed entity that would "lie" about what was read.
- Cost: a storage failure now fails the whole comparison instead of degrading row by row — otherwise an outage would look like "everything is clean".

## What happened next
- I added a filter by project: the cost is now proportional to what is actually rendered.
- Deferred: the frontend calls the endpoint even when the columns are hidden.

## Result
- The number of queries per call no longer grows with data volume — always three. There is no "after" timing in the repository.

## What I'd do differently
- Take the timing right after the rollout and record it next to the decision.
- Do lazy loading on the frontend in the same change.
