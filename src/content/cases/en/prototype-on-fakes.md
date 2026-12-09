---
title: The whole prototype on fakes in two days
short: Ports and fake adapters instead of waiting for six systems
project: consistency-platform
type: architecture
period: 2026-10
stack:
- NestJS
- Angular
- Postgres
- ports & adapters
- fake gateway
metrics: []
facts:
- all prototype screens on a real backend in 2 days
- parity test against the prototype code
- contract replaced the next day
featured: false
order: 28
chosen: 3
---

## Context
- There was a clickable HTML prototype and six external systems, none of them ready for integration: the gateway to the platform, the source of truth, auth, the LLM and others.

## Constraint
- The gateway did not exist yet. Waiting meant not showing the product to users for weeks.

## Options
- **Wait for the integrations** — minus: idle time.
- **A full skeleton up front** — plus: "the right way"; minus: building what is not known yet.
- **One vertical, then the whole prototype on a real backend, each external system behind a port with a fake** — plus: the product is visible right away; minus: fakes can lie.

## Decision and cost
- First one vertical through all layers, then all screens of the chosen prototype variant.
- The fake gateway returns saved real API responses. A parity test runs the prototype code and compares statuses with the backend.
- Cost: the fake gateway's write contract was guessed and marked as a guess.

## What happened next
- The next day I read the gateway documentation and replaced the guessed wrapper with the real contract; along the way I found a method missing from the gateway's allowlist and put it back.
- I removed the demo mode: development moved to restored copies of real data.
- The fake hid pagination: on the real gateway, reading all pages of one large object hit a protective limit, and a full run took tens of minutes. I introduced a rule to read only the recent part.

## Result
- All screens on a real backend in two days; a week later, a staging environment on real data in read-only mode.

## What I'd do differently
- Build the fake with real volumes and pagination, and check the contract against the gateway's specification before the first adapter.
