---
title: 'First bulk writes: platform limits, queues and 429'
short: What the first real write run exposed
project: consistency-platform
type: incident
period: 2026-11
stack:
- NestJS
- BullMQ
- Redis
- Postgres
metrics: []
facts:
- Retry-After
- separate notification queue
- '"no change" edits forbidden'
- moderation "pending" rather than "rejected"
- 198 s sync → once per version pair
- 108 s settings save → instant reply
featured: false
order: 19
chosen: [2, 4]
related:
- quota-limiter-phased-windows
---

## Context
- After a month on staging in read-only mode, the system wrote approved edits to the external platform for the first time; then a large batch of replies was approved at once.

## Constraint
- The platform has its own validation rules and a limit on edits per object per minute; the moderation result becomes visible with a delay.

## Options
- **Sort out rejections by hand** — plus: nothing to build; minus: they will repeat on every run.
- **Turn platform limits into checks before an edit is proposed** — plus: a rejection is visible in advance; minus: you have to know the limits.
- **Retry a gateway 429 right away** — minus: misses the quota again.
- **Wait for `Retry-After` on a gateway 429** — plus: the gateway already knows when a slot will free up.

## Decision and cost
- Platform limits became checks: an edit is not proposed if the platform will not accept it. An edit is not proposed for a check that passes, nor for a value equal to the current one.
- I moved notifications into their own queue: syncs stood in front of writes in the shared queue, and approved edits waited an hour and a half.
- A 429 with `Retry-After` keeps the edit in publishing and restarts it at the given time; other rejections are errors.
- "Reply not visible yet" means waiting for moderation for up to 30 days; text translated by the platform is compared by the original; unread is not a rejection.
- Cost: the quota protocol is now split between the gateway and the client, and both sides have to be kept consistent.

## What happened next
- Runs started creating "no change" edits — the rejection became common to all fields.
- Heavy recalculations (198 s of sync, 108 s to save settings) were moved to "compute once" and to the background.
- The gateway side: [Quota limiter: phased sliding windows instead of a token bucket](/cases/quota-limiter-phased-windows/).

## Result
- Approved edits no longer fail on the quota or wait behind service jobs; there are no false "rejected" results.

## What I'd do differently
- Keep the first bulk run small and with a dry run, and split queues by priority from the start.
