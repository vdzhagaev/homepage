---
title: One unfinished edit per field under an advisory lock
short: How two edits of one field stopped overwriting each other
project: consistency-platform
type: architecture
period: 2026-10
stack:
- NestJS
- Postgres
- Drizzle
metrics: []
facts:
- advisory lock
- 409 field-busy
- waiting status
- transaction
featured: false
order: 18
chosen: 3
related:
- unknown-outcome-writes
---

## Context
- An edit to a record is proposed by a person, by the system, or by a chain of changes from the source of truth. After a write, the platform holds the change in moderation.
- The platform marks the field as "pending" but does not say whose change it is.

## Constraint
- If two edits of one field are in flight, the second can overwrite the first before moderation decides, and then it is no longer clear whose edit is pending.
- The fields an edit touches are known only from its payload.

## Options
- **Partial unique index** — plus: a guarantee at the DB level; minus: the fields come from the payload, and a published photo has to stay busy even after completion.
- **A check in code without a lock** — plus: simple; minus: a race between two inserts.
- **A check under an advisory lock on the object in the same transaction that inserts the edit** — plus: atomic and flexible; minus: the rule lives in code and has to be tested.

## Decision and cost
- A field is busy while its edit is being published, reconciled or in moderation. A person's edit to a busy field gets a 409 with a link to the edit holding it.
- System edits do not fail; they wait in the `waiting` status and continue by themselves once the field is free.
- Approval checks the rule again — a safeguard for edits proposed before the rule existed.
- Cost: a new status, serialised writes per object, and a rule to keep in mind for every new edit type.

## What happened next
- A "pending field" on the platform became unambiguously ours, and reconciliation of unknown outcomes could rely on it ([A write with an unknown outcome: check it, do not assume it failed](/cases/unknown-outcome-writes/)).
- The order of approved pending edits remained an open question.

## Result
- Competing edits of one field are ruled out at the transaction level; a person sees which edit holds the field.

## What I'd do differently
- Build "field busy" into the edit model from day one, not after the first race on staging.
