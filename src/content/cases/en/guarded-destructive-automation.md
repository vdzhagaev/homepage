---
title: 'Guarding a destructive automation: one path, guards and a hash check'
short: The automatic run went around every guard
project: data-platform
type: reliability
period: 2026-09
stack:
- NestJS
- TypeScript
- MongoDB
- BullMQ
- per-environment configuration
metrics: []
facts:
- a ~43% cut to the list caught by a hash check before rollout
- unguarded path removed
- guard on shrinking and growth ±30%
- fail-closed configuration
- migration with a hash before and after
- a row per object instead of counters
featured: false
order: 21
chosen: 2
---

## Context
- Once a month the system sends each account's exclusion list to an external service. A wrong list silently breaks the settings for everyone at once.
- The manual run had a list snapshot, a hash check, a guard against a sharp cut and a run log.
- The monthly cron, ready to be switched on, took another path — without any of that and with no way to stop it.

## Constraint
- The action is destructive and bulk: the only rollback is the next run.
- Staging and production are built the same way, so "production only" cannot be told apart by the standard environment variable.

## Options
- **Add the guards to the cron path** — plus: fewer changes; minus: two paths to one action, and the next caller will find the unguarded one.
- **One use case for the operator and the cron, with explicit parameters** — plus: the guards are shared; minus: what the cron skips has to be separated carefully.

## Decision and cost
- The cron calls the same use case as the button; the old path is removed. Only the "the operator has seen this list" check is skipped, and a test pins that the shrink guard stays.
- The "no more than once a month" guard became an explicit parameter so it would not get lost in the move.
- It is switched on through a separate per-environment configuration layer; no layer means the job is off.
- Before that came a migration of old rows without a status. I was asked to move them to "review"; I computed the hash of the resulting list: it would have shrunk by about 43%. Instead they got the status they already meant; the hash before and after matched.
- Cost: there are now thresholds (±30%) that sometimes require manual confirmation.

## What happened next
- A bulk review of the queue could grow the list by tens of percent at once — I added a guard on growth too, and a "who and when" log.
- I replaced the run counters with a row per object: a job retry no longer counts as a "skip", and it is visible who did not get the file and why.

## Result
- A single path to the destructive action, with guards and a log; the list did not change during the migration (checked by hash).

## What I'd do differently
- Check every entry point of a destructive action at the very first release.
- Check the external integration live first, and only then switch on the automation.
