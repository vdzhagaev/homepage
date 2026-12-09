---
title: 'Gateway registry: 72 s → 8 s and a refresh storm in the first hour of production'
short: Background refresh, negative cache and broken only on 401
project: consistency-platform
area: gateway
type: performance
period: 2026-10
role: Spec, decisions, review, deploy
stack:
- Go
- goroutines
- x/oauth2
metrics:
- '[live API] 72 s → ~8 s'
facts:
- background refresh on a miss
- a one-day negative cache only after a full load
- 403 ≠ a broken account
featured: false
order: 31
chosen: 2
timeline:
- id: registry
  date: 2026-10
  title: 'Registry: 72 s → ~8 s, refresh in the background'
  decided:
  - Delegates load in parallel, accounts in groups of 4.
  - A miss triggers a background refresh at most once a minute; the client gets 404 at once.
  why:
  - A full sequential registry load took 72 s, and a miss held the client for the whole budget.
  - 'Checked on the live API: 403 is a per-object refusal, not a per-delegate one.'
  ledTo:
  - '**72 s → ~8 s**; a delegate is "broken" only on a failed token exchange or 401.'
  badges:
  - fixed
- date: 2026-10
  title: 'First hour in production: a negative cache'
  decided:
  - A miss confirmed by a full load is remembered for a day — 404 at once, no refresh.
  why:
  - Clients asked for objects no delegate can see, and every miss could trigger a full reload once a minute.
  ledTo:
  - A scheduled refresh removes the object from the cache if it appears.
  badges:
  - new problem
  - fixed
  see: registry
---

## Context
- The gateway knows which service account can see each object: an "object → account" registry. A full load is a series of API requests across all accounts.

## Constraint
- The API quota is shared; a client must not wait longer than its budget (40 s). A refusal for one object must not take down the whole account.

## Options
- **Synchronous refresh on a miss (as it was)** — minus: the sequential load took 72 s, the client waited its whole budget and dropped off.
- **Refresh in the background, 404 right away** — plus: the client does not wait; minus: a new object is found only on a retry.
- **Per the specification, mark the account broken on 401/403** — minus: a check on the live API showed that 403 is a refusal for one object.

## Decision and cost
- Accounts are loaded in parallel, their sub-accounts 4 at a time: 72 s → ~8 s.
- A miss starts a background refresh at most once a minute; the client gets a 404 right away. An account that failed during the refresh keeps its previous list.
- "Broken" only on a failed token exchange or a 401; the request goes through another account that can see the object.
- Cost: a new object is not visible right away.

## What happened next
- In the first hour of production the client asked for objects that no account could see, and every miss could start a full load once a minute — extra full loads at the expense of the shared quota. A consequence of my own decision to "refresh on a miss".
- I added a one-day negative cache, but only if a full load confirmed the miss: a failed account could have been the one that sees the object. The scheduled refresh every 45 minutes removes the object from the cache if it appears.

## Result
- A full load takes ~8 s instead of 72 s; misses do not spend quota; an object with no access is logged once, for whoever grants access.

## What I'd do differently
- Run the registry on real misses before the first production release: the storm was predictable.
