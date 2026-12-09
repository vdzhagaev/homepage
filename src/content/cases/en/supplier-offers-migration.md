---
title: Rebuilding the supplier and price model on a live database
short: Separate price collection, archive not delete, 38 → 5 s
project: data-platform
type: architecture
period: 2026-09
stack:
- NestJS
- TypeScript
- MongoDB (transactions, partial unique index)
- migration scripts with dry-run
metrics:
- merge dry-run 38 s → 5 s
headline: 38 s → 5 s
facts:
- cost measured before changing the model
- archive instead of delete
- idempotent migration scripts
- uniqueness at the database level
- bounded concurrency
- price read +1–6 ms per page
featured: false
order: 38
chosen: 2
related:
- event-outbox-at-least-once
---

## Context
- Supplier prices were stored as an array inside the object record; one supplier under different spellings counted as several.
- Deleted records were physically erased after 30 days by TTL — together with the order history.
- I had to introduce suppliers as an entity, a price history and import of supplier spreadsheets — on a live database.

## Constraint
- The embedded array had been chosen at some point to avoid `$lookup` in the grid and in recalculations.
- The migration runs in production; running the scripts again must be safe.

## Options
- **Keep the embedded array** — plus: one read; minus: no uniqueness at the database level, a write overwrites the whole array without a version check.
- **A separate offers collection** — plus: uniqueness by (object, supplier, rate), an atomic write of a single price, queries by supplier through an index; minus: an extra read.

## Decision and cost
- First I measured: a separate price read costs 1–6 ms per page with data growth up to ×100 — the `$lookup` argument did not hold.
- Offers moved into their own collection; the old array stayed as a projection written in the same transaction.
- Deletion became archiving; the TTL indexes were dropped by a separate script, because removing them from code does not remove the index in the database.
- Merging supplier duplicates went one object at a time. The objects are independent, so I enabled bounded concurrency (8): the merge dry-run went from 38 to 5 seconds; the first error stops new work, and a re-run finishes the rest.
- Cost: more scripts and indexes that have to be created by hand.

## What happened next
- The "one live object per key" uniqueness was held only in the import. I added a partial unique index; I had to write null into a field that old records did not have at all: a partial filter does not see a missing field.
- Duplicates were merged, not deleted: references move to the oldest record, the rest are archived with a link to it.
- The dress rehearsal of the rollout: see [Domain events on MongoDB and at-least-once duplicates found in a dress rehearsal](/cases/event-outbox-at-least-once/).

## Result
- The model is live in production; re-running each script in dry-run mode changes nothing.

## What I'd do differently
- Put uniqueness in the database from the start, not in the import code.
- Not skip the staging run before production.
