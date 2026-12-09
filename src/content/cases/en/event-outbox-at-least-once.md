---
title: Domain events on MongoDB and at-least-once duplicates found in a dress rehearsal
short: A rehearsal on a prod snapshot found duplicates tests missed
project: data-platform
type: reliability
period: 2026-09
stack:
- NestJS
- TypeScript
- MongoDB (change streams, transactions, replica set)
- Jest
metrics: []
facts:
- outbox on change stream + polling
- claim only of "stale" events
- unique index on eventId
- autoIndex off in production
- dress rehearsal on a production copy
featured: false
order: 17
chosen: 3
---

## Context
- A use case saves an aggregate and its domain events in one transaction; the events go into an outbox collection.
- Handlers subscribe to a change stream; polling picks up what was missed, and on startup everything unfinished is picked up; events of one entity are processed sequentially.
- Before rolling out a large migration, I ran the whole flow on a local production copy.

## Constraint
- The contract is at-least-once: the process can crash mid-processing, and the event has to be picked up.
- There are several instances, all listening to the same change stream.

## Options
- **Change stream only** — plus: instant; minus: gaps on disconnects and restarts.
- **Polling only** — plus: simple; minus: latency.
- **Both, plus an atomic event claim** — plus: speed and recovery; minus: needs a rule for who owns an event.

## Decision and cost
- The rehearsal showed: price history was duplicated — every record appeared three or four times.
- The cause: the claim allowed taking an event that was already being processed. A second instance or a restarted process took it again.
- The fix: an event in processing can be taken over only when its claim is "stale" — the same rule by which polling selects it.
- Plus protection on the handler side: history rows carry the eventId under a unique index, and a duplicate key counts as success.
- Cost: handlers still have to be idempotent; I left a neighbouring handler with the same weakness unchanged — there were no duplicates in production there, and I did not want to change it blindly.

## What happened next
- It turned out that in production indexes from schemas are not created (autoIndex is off), while in the rehearsal it was on. Without a script, the unique index — the idempotency key — would simply not have appeared. The rollout script now creates all required indexes; the rule is written down in the documentation.
- The local environment would not start on a standalone MongoDB — I moved it to a single-node replica set.

## Result
- The duplicates were eliminated in the rehearsal before the rollout; the same rehearsal found several more import defects invisible in unit tests.

## What I'd do differently
- Check claiming and polling with one rule and a two-instance test from the very beginning.
- Run the rehearsal with the same index settings as production.
