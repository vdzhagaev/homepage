---
title: 'Write log: a row before the call, the outcome after'
short: '"Outcome unknown" is visible, not a silent gap'
project: consistency-platform
area: gateway
type: reliability
period: 2026-10
role: Spec, decisions, review, deploy
stack:
- Go
- Postgres
metrics: []
facts:
- insert-before / update-after
- write id in a response header
- gateway starts without the database
- writes closed until the backup was verified
featured: false
order: 41
chosen: 2
related:
- unknown-outcome-writes
---

## Context
- The gateway to the external API is the only place writes go through. The write log is kept forever and is needed for audits and investigations.

## Constraint
- A write to the external API cannot be undone. The log must not lose a trace even if the database disappears in the middle of a request.
- Reads must not depend on the log database.

## Options
- **Check the database, call the API, insert a row after the response (the first spec version)** — plus: one insert; minus: if the database disappears between the check and the insert, the write went through without a trace.
- **Insert a row before the call, update it after** — plus: no row means no call; minus: two database queries per write and an "unfinished" state.
- **Do not start without the database** — plus: simple; minus: all reads fail too.

## Decision and cost
- The row is inserted before the call (after the quota slot is obtained, so a quota refusal leaves no rows). No row — the client gets 503 and there is no call.
- After the response the row is updated with the outcome and the account that answered, even if the client has already gone. A failed update leaves "unfinished" — a visible unknown outcome.
- The write id is known before the call and goes to the client in a header.
- The gateway starts without the database: migrations run in the background, reads work, writes get 503.
- Cost: an extra database query per write, and incomplete rows that have to be sorted out.

## What happened next
- On this id the client built the "checking" status and the reconciliation of unknown outcomes ([A write with an unknown outcome: check it, do not assume it failed](/cases/unknown-outcome-writes/)).
- Write access was granted only after restoring the log backup had been verified.

## Result
- Every external write has a trace in the log before it happens; losing the trace is impossible by construction.

## What I'd do differently
- Decide right away where the log backups go: that question stayed open.
