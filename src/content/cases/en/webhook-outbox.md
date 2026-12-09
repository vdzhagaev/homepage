---
title: 'Reliable webhook delivery: a transactional outbox on MongoDB'
short: An outbox instead of fire-and-forget, without a broker
project: editorial-service
type: reliability
period: 2026-06
role: Diagnosis, design, implementation
stack:
- NestJS
- TypeScript
- MongoDB (transactions, replica set)
- TTL indexes
metrics: []
facts:
- production incident
- design doc before code
- at-least-once
- lease
- exponential backoff with jitter
- dead-letter
featured: true
order: 5
chosen: 3
flow:
  caption: The event is born in the same transaction as the status change.
  steps:
  - label: Status change
  - label: One transaction
    note: flag + event
  - label: Immediate send
  - label: Leased retries
    note: backoff + jitter
  - label: Dead-letter
    note: after the limit
timeline:
- date: 2026-04
  title: The original fire-and-forget send (context, not mine)
  decided:
  - 'A colleague built it: the request handler sent the webhook immediately without waiting.'
  why:
  - A quick way to integrate.
  ledTo:
  - No retries, no stored events; data readiness unchecked; sending tied to the controller.
  badges:
  - new problem
- date: 2026-06
  title: Two production bugs traced to one cause
  decided:
  - First I wrote the diagnosis and rules in a design document, then fixed.
  why:
  - A status transition fired before content was attached — the workflow received empty fields.
  - When the receiver was down, the event vanished without a trace.
  ledTo:
  - Rules agreed before code; implementation the next day.
  rejected: Fixing the symptoms separately.
  badges:
  - fixed
- date: 2026-06
  title: 'Emission rules: completeness gate, deferred send, collapsing'
  decided:
  - An event goes out only once the required fields are filled; otherwise I record a "debt" until the edit that completes the record.
  - Several status changes collapse into one event; every request carries an event id.
  why:
  - Incomplete data broke the receiver, and retries without an id cannot be deduplicated.
  ledTo:
  - At-least-once; deduplication stays on the receiver side.
  rejected: Making an optional field part of the gate.
  badges:
  - open
- id: outbox
  date: 2026-06
  title: Transactional outbox in the same MongoDB
  decided:
  - The debt flag is set in the same atomic update as the status; one transaction claims the flag and inserts the event.
  - The first attempt is immediate and non-blocking; an emission error never breaks the record update.
  why:
  - '"The event must go out" is recorded together with the state change; concurrent edits cannot send twice.'
  ledTo:
  - 'Documented risk: if the transaction fails, the event is created on the next edit. Requires a replica set.'
  rejected: A separate broker — none in the stack, and the database is enough for one stream.
  badges:
  - fixed
- date: 2026-06
  title: 'Delivery: lease, backoff with jitter, dead-letter'
  decided:
  - A lease, so the immediate send and the poller never send one event in parallel.
  - Exponential backoff with jitter; after the attempt limit — dead.
  why:
  - Receiver downtime must not lose events.
  ledTo:
  - At-least-once; dead events are visible only in logs for now.
  rejected: The framework's decorator scheduler — reused the app's timer pattern with overlap protection.
  badges:
  - open
- date: 2026-07
  title: A second status-write path bypassed the outbox
  decided:
  - Bulk auto-approval changed statuses directly; I added event emission after the bulk write with the same payload builder.
  why:
  - The same state changed through two paths, and only one was protected.
  ledTo:
  - Bypass closed.
  - 'This path is weaker than the main one: not transactional, no deferred send for incomplete records.'
  badges:
  - fixed
  - new problem
  see: outbox
- date: 2026-08
  title: Removed premature status transitions — and introduced a regression
  decided:
  - Only the main status change can open the approval stage; picking a reference value no longer sends an empty record.
  why:
  - 'The same cause as the first bug: status ran ahead of data.'
  ledTo:
  - A week later one task type stopped moving through the process; I fixed it via the review stage.
  - Later a colleague found my fix only fired on a stage the real process skips, and closed that case.
  rejected: Keeping the transitions with extra conditions.
  badges:
  - new problem
  - fixed
related:
- status-flow-regression
---

## Context
- A record's status change triggered an external automation workflow through a webhook.
- The webhook was sent straight from the controller, without waiting for a response and without storing it.
- In production this caused two failures: the event went out before the record's data was ready, and when the receiver was down it was lost without a trace.

## Constraint
- The stack has only MongoDB, no broker.
- The event triggers publication: a silent loss means the record gets stuck and nobody knows.
- A send error must not break saving the record.

## Options
- **Fix the symptoms separately** — plus: quick; minus: both failures follow from one way of sending.
- **A message broker** — plus: ready-made guarantees; minus: a new component for one event stream.
- **An outbox in the same database** — plus: the event is recorded together with the state change; minus: needs a replica set and an own delivery worker.

## Decision and cost
- First I described the diagnosis and the rules in a design doc, then implemented them.
- The "event must go out" flag is set in the same update as the status; a transaction takes the flag and inserts the event.
- The event is created only when the required fields are filled; several status changes collapse into one.
- Delivery: the first attempt immediately, then a poller with a 2-minute lease, backoff from 30 s to 1 h with jitter, dead after 8 attempts.
- Cost: at-least-once, deduplication stays with the receiver; if the transaction fails, the event is created on the next edit.

## What happened next
- Three weeks later I found a bulk operation that changed statuses around the outbox, and connected it.
- That fix is weaker than the main path: no transaction and no deferred send.
- A related regression in the status flow: see [A regression in the status flow: removed one bug, created another](/cases/status-flow-regression/).

## Result
- Both classes of production failures are closed; the bypass was found and moved onto the outbox.
- At-least-once delivery with an event id; no "after" metrics.

## What I'd do differently
- Find every path that writes the status before implementing, not only the main service.
- Make emission one function for all paths.
- Write tests for the lease and the backoff right away, and add an alert on dead events.
