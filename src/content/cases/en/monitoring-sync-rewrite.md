---
title: 'Monitoring sync: long-running service → stateless cron'
short: Fewer moving parts, at the cost of matching by name
project: monitoring
type: architecture
period: 2025-04
stack:
- Uptime Kuma
- Python
- TypeScript
- MongoDB
- Docker
metrics: []
facts:
- an extra wrapper service removed
- sync without writing to the source database
- deletion only on an explicit status
- later a colleague added a guard against mass deletion
featured: false
order: 23
chosen: 2
---

## Context
- Project websites are put on uptime monitoring in Uptime Kuma automatically, from the list of active projects in the database.
- The first version had three services: Kuma, a thin HTTP wrapper over its API, and a long-running TypeScript service with a schedule inside.

## Constraint
- Kuma is managed through its socket API, not REST.
- The sync must not mass-delete monitors when reading the list fails.

## Options
- **Keep the long-running service** — plus: it already works; minus: schedule and retries inside the process, monitor ids written back to the database, deletion of everything "extra".
- **A one-shot script on a schedule, straight through the Kuma client library** — plus: no state and no extra service; minus: no updates, and matching by name.

## Decision and cost
- I rewrote the sync as a one-shot Python script and removed the HTTP wrapper.
- The script deletes only monitors of projects in an explicit "cancelled" status and adds the missing ones; the working address is found by trying the scheme and www.
- The sync no longer writes to the source database.
- Cost: a monitor is matched to a project by name — a rename leaves an orphan; an address change is not synced.

## What happened next
- A year later a colleague added address updates and extended deletion to all inactive projects — together with a guard: if no active projects are found, the sync does not run.
- An availability digest report was added.

## Result
- Fewer moving parts: two components instead of three, a sync with no state of its own.
- There are no metrics.

## What I'd do differently
- Store a stable project identifier in the monitor instead of relying on the name.
- Build in the empty-list guard and the update path from the start.
- Write the reasons for the rewrite in the README.
