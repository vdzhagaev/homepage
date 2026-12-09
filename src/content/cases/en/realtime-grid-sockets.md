---
title: A realtime layer for shared editable tables and shared event types
short: From sockets in every service to a typed contract
project: internal-frontend
type: frontend
period: 2026-03
stack:
- NestJS WebSockets
- Socket.IO
- Redis adapter
- ws
- Angular
- RxJS
- npm package with types
metrics: []
facts:
- reconnect on heartbeat and tab visibility
- fan-out between instances through Redis
- a shared event types package for backend and frontend
- versioning with changesets
featured: false
order: 29
chosen: 3
reverted: [1]
related:
- multi-domain-undo
---

## Context
- Several people edit server-side tables at the same time; edits and comments must appear for the others without a reload.
- At first every entity had its own gateway, and event names and shapes were duplicated on the backend and the frontend.

## Constraint
- Connections drop: a laptop sleeps, a tab goes to the background, a deploy happens.
- The API runs as several instances — an event must reach a client connected to any of them.

## Options
- **Generate docs and types from decorators (AsyncAPI)** — plus: automatic; minus: the generator turned out to be incompatible with the framework version.
- **Describe events by hand on each side** — plus: no infrastructure; minus: mismatches are found at runtime.
- **A separate package with the event map, imported by both backend and frontend** — plus: the compiler catches a mismatch; minus: it has to be versioned and published.

## Decision and cost
- I merged the separate gateways into one generic module; fan-out between instances goes through the Redis adapter.
- On the client I rewrote the connection logic: reconnect with a delay on a drop, an error, a missed heartbeat reply, and on returning to the tab.
- I removed the generator and moved the event map into a package; the backend notification port re-exports the types from it.
- Cost: every new event is a new package version.

## What happened next
- Publishing the package from CI did not work (the token lacked permissions) — versions were published by hand, and the frontend temporarily declared a new event locally.
- Background operation progress and undo/redo were built on top of this layer — see [Undo/redo across several domains: from the API contract to the UI](/cases/multi-domain-undo/).

## Result
- Backend and frontend use the same event types; a change in an event's shape breaks the build, not a user's screen.
- There are no delivery metrics.

## What I'd do differently
- Pick one transport for all services and write down why.
- Check publishing the package from CI before the first version.
