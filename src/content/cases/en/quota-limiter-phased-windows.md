---
title: 'Quota limiter: phased sliding windows instead of a token bucket'
short: An exact quota, and interactive never waits for batch
project: consistency-platform
area: gateway
type: architecture
period: 2026-10
role: Spec, decisions, review, deploy
stack:
- Go
- in-memory sliding window
- net/http
metrics: []
facts:
- sliding window with reservation
- phases object → batch (70%) → shared window
- the client sets the wait
- 429 + Retry-After
featured: true
order: 4
chosen: 3
timeline:
- date: 2026-10
  title: The client decides how long to wait for a slot
  decided:
  - First one deadline per request; rolled back the next day.
  - The client sends its max wait; past it — 429 with Retry-After, then a separate retry budget.
  why:
  - A person in the UI needs a fast "busy, retry in N s"; a batch run wants the gateway to hold the request.
  ledTo:
  - 'After a bulk approval the client first treated this 429 as an error — fixed: the edit waits for Retry-After.'
  rejected: Holding the connection until the client times out (it gets no Retry-After then).
  badges:
  - reversed
  - fixed
- date: 2026-10
  title: Sliding windows, slots taken in phases
  decided:
  - 'An exact sliding window: no more than N slots in any minute; future slots are reserved.'
  - 'Phases: per-object limit → batch window → global window.'
  why:
  - A token bucket with burst B lets B + N through in the first minute — over the quota; with a tiny burst it is exact but stretches edits out.
  ledTo:
  - Tests "an edit over the limit waits" and "batch does not starve interactive".
  rejected: x/time/rate (the token bucket from the spec).
  badges:
  - reversed
related:
- first-bulk-writes-platform-limits
---

## Context
- A gateway to an external API with "N requests per minute per project" quotas and a separate limit on edits per object per minute. Exceeding it means a 429 from the platform, and writes are not retried.
- The clients differ: a person in the UI and batch runs.

## Constraint
- The quota must not be exceeded in any minute. A batch run must not starve interactive requests.

## Options
- **Token bucket (`x/time/rate`), as in the specification** — plus: standard; minus: a burst B lets B + N through in the first minute, more than the quota. With a tiny burst it is exact, but it turns a batch of edits into one every few seconds.
- **Reserve all windows at once** — minus: a batch reserved minutes ahead stands in front of every interactive request.
- **An exact sliding window, with slots taken in phases** — plus: exact and fair; minus: own code and tests.

## Decision and cost
- The window: no more than N slots in any minute; future slots are reserved, and a cancelled one is returned.
- Phases: the object limit → the batch window (70% of the quota) → the shared window; the next phase only after the previous one. Batch enters the shared window when its turn comes, so interactive always finds room.
- How long to wait for a slot is decided by the client with a header; by default 10 s for interactive, 120 s for batch, capped at 300 s. If it does not fit — 429 with `Retry-After`, then a separate budget for attempts.
- Cost: the limiter is in memory, one replica; the interface allows moving it to Redis.

## What happened next
- At first there was one deadline per request; a day later I replaced it: a person needs a fast "busy", a run needs the gateway to hold the request.
- At first the client treated this 429 as an error — after a bulk approval some edits failed. It was fixed on the client: wait for `Retry-After` ([First bulk writes: platform limits, queues and 429](/cases/first-bulk-writes-platform-limits/)).

## Result
- Tests: "an edit over the limit waits", "batch does not starve interactive", a slot of a client that left is returned.

## What I'd do differently
- Design the quota protocol together with the client from the start: each side made one mistake.
