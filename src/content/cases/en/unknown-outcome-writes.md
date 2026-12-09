---
title: 'A write with an unknown outcome: check it, do not assume it failed'
short: A "checking" status instead of duplicates on timeouts
project: consistency-platform
type: reliability
period: 2026-10
stack:
- NestJS
- Postgres
- BullMQ
- Redis
metrics: []
facts:
- compare-and-set
- sweep
- reconcile at 10/60 min
- retries with backoff
featured: true
order: 2
chosen: 3
related:
- write-log-before-call
- field-lock-advisory
---

## Context
- The service publishes approved edits to an external API through a gateway with quotas: field edits, posts, photos, replies.
- I sped up the implementation with AI agents; the write rules, the decisions and the review were mine.

## Constraint
- A write to the external API is not idempotent: repeating a post or a photo creates a duplicate.
- A timeout, a dropped connection or a crashed worker does not tell whether the write went through.

## Options
- **"It failed — let a person resend it"** — plus: simple; minus: the person does not know the outcome and publishes twice.
- **Blind automatic retry** — plus: no people involved; minus: the same duplicates.
- **Ask the platform itself** — plus: the outcome becomes known; minus: each write type needs its own reconciliation.

## Decision and cost
- Every write is recorded before the call and after the response. When the outcome is unknown, the edit goes into a "checking" status, with reconciliation against the platform after 10 and 60 minutes. If it is not found twice, it is sent again.
- An edit is claimed with a single SQL update, then only compare-and-set; a sweep every 5 minutes picks up lost jobs; jobs are deduplicated in the queue.
- Cost: separate reconciliation logic for each write type.

## What happened next
- The same day it turned out that background jobs ran inside the API: the delayed checks lived in memory and did not survive a restart. I moved them to a worker with Redis; production does not start in inline mode with writes enabled.
- A month later a 503 during validation blocked an edit for a day. Where nothing has been saved yet, I added retries with backoff (1 min … 24 h). A write that has an id stays on the reconciliation path.
- Foundation: the gateway's write log, see [Write log: a row before the call, the outcome after](/cases/write-log-before-call/); one edit per field — [One unfinished edit per field under an advisory lock](/cases/field-lock-advisory/).

## Result
- A resend sends only what is missing; duplicates from retries are ruled out by construction.
- Edits stuck in the old status were stopped by a migration and marked "look at the write first".

## What I'd do differently
- Introduce the worker and the reconciliation before the first external write, not on the day writes were switched on.
- Separate "before saving" and "after saving" errors right away, not a month later.
