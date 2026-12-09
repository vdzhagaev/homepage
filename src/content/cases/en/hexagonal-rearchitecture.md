---
title: Moving a live NestJS service to hexagonal architecture
short: Ports, Result and invariants in factories, with no downtime
project: data-platform
type: architecture
period: 2025-11
stack:
- NestJS
- TypeScript
- pnpm monorepo
- MongoDB (Mongoose)
- Jest
metrics: []
facts:
- two stages
- rich domain model
- value objects
- Result instead of exceptions
- explicit port registry
- unit tests without a database
- data moved by scripts
featured: false
order: 22
chosen: 3
related:
- event-outbox-at-least-once
---

## Context
- The service had grown out of a flat structure: controllers, services of several hundred lines each, Mongoose schemas and sockets in one folder.
- Business rules lived in services and schemas, and could only be checked with a database.
- New domains and background processes were coming.
- The main goal was to separate module responsibilities: each module should depend on ports, not on other modules' implementations.

## Constraint
- The service is used every day; the frontend API changed along with the move.
- The rewrite had to happen alongside the current tasks.

## Options
- **Clean up the old services gradually** — plus: no big change; minus: the boundary between domain and infrastructure would never appear.
- **A completely new service** — plus: a clean slate; minus: two systems and a long transition.
- **Rewrite in a monorepo in two stages, with its own data layer and data moved by scripts** — plus: one service, verifiable steps; minus: a big one-off change and a temporary slowdown of features.

## Decision and cost
- Stage 1: a monorepo of applications (API, scheduler, background handlers) and libraries; repositories and mappers with tests; data moved by one-off scripts.
- Stage 2: four layers — domain, application, infrastructure, configuration. The domain has no Nest and no Mongo: entities, value objects, domain events; invariants are checked in factories.
- A use case returns a `Result` instead of throwing for business errors; the controller turns it into an HTTP response.
- An explicit port registry: each application wires only the adapters it needs; a forgotten port is an error at startup.
- Cost: the old API was removed, and the frontend was moved together with the backend; several weeks with almost no new features.

## What happened next
- Domain events through an outbox were built on this frame — see [Domain events on MongoDB and at-least-once duplicates found in a dress rehearsal](/cases/event-outbox-at-least-once/).
- New domains (import, data reconciliation, browser processes) were added as new slices without changes to the core.
- Now it pays off directly: the service is being split in two, and modules move by swapping port implementations, not by rewriting logic.

## Result
- Domain logic is tested without a database; on this architecture the service grew to dozens of use cases and background queues.
- The split into two services is done by replacing adapters, without rewriting domain logic.
- There are no before/after metrics.

## What I'd do differently
- Write down the decision and the alternatives in a decision log before starting — I started such a log later.
- Do the second stage right away, instead of rewriting the data layer twice.
