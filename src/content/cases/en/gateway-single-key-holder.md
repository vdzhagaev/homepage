---
title: The gateway as the only holder of keys to the external API
short: A transparent proxy with an allowlist, permissions and a log
project: consistency-platform
area: gateway
type: architecture
period: 2026-10 — 2026-11
role: Spec, decisions, review, deploy
stack:
- Go
- net/http
- chi
- Postgres
- Docker
- SSO edge (EdDSA, JWKS)
metrics: []
facts:
- path allowlist
- platform responses unchanged
- gateway errors in a separate field
- per-module permissions
- upload bound to an object
featured: false
order: 20
chosen: 3
flow:
  caption: 'A write through the gateway: slot, journal row before the call, outcome after.'
  steps:
  - label: Client request
    note: max wait
  - label: Sliding windows
    note: no slot → 429
  - label: Journal row
    note: before the call
  - label: External API
  - label: Outcome recorded
    note: or unknown
timeline:
- date: 2026-10
  title: A separate gateway instead of direct calls
  decided:
  - One service owns keys, quotas, retries and the write journal.
  - API responses pass through as is; the gateway's own errors go in a separate field.
  why:
  - Keys were loaded in four places, the quota is shared per project, and writes were coming.
  ledTo:
  - A client can tell "the platform says something about the write" from "the gateway is down".
  rejected: Mapping in the gateway (a second domain layer); a {status, body} wrapper.
- date: 2026-10
  title: Health always 200, no /ready, no alerts
  decided:
  - /health returns 200 while the process lives; dependency state goes in the body.
  - What cannot be returned to anyone is logged as ERROR with an alert field.
  why:
  - A restart cures neither a DB outage nor an unreachable registry; alerts would add noise.
  rejected: /ready (single replica), alerts from the spec, distroless (nothing to run a HEALTHCHECK with).
  badges:
  - reversed
- date: 2026-10
  title: Behind the SSO edge at once; per-module permissions
  decided:
  - Dropped the "no auth, internal network only" stage the same day; the token is checked in the gateway too.
  - 'Later: per-module permissions and a token per scope.'
  why:
  - With one role, a second consumer would get write access where only the main product writes. Done before it connected.
  badges:
  - reversed
- date: 2026-11
  title: Media upload as bytes through a gateway endpoint
  decided:
  - The gateway accepts only an upload name issued to this object within the last hour, once.
  - The journal stores size and sha256, not the bytes.
  why:
  - The upload path is not tied to an object, so the allowlist could not check it; the platform refused some formats by URL.
  rejected: Opening the raw upload path in the allowlist.
  badges:
  - reversed
related:
- quota-limiter-phased-windows
- write-log-before-call
---

## Context
- Several internal services called the external API directly, and keys were loaded in four places. The quota is shared per cloud project, and the services split it blindly. Writes were coming.

## Constraint
- The gateway must not become a second domain layer. Only one consumer should write.

## Options
- **Each service with its own keys** — minus: quotas and audit are unmanaged.
- **A gateway with mapping and DTOs** — plus: a "clean" API; minus: a second domain model.
- **Transparent proxy** (platform status and body as is, path allowlist) — plus: thin; minus: clients know the platform API.

## Decision and cost
- Platform responses are returned unchanged; the gateway puts its own errors in a separate field, so the client can tell from the body "the platform is talking about the write" from "the gateway is unavailable".
- The gateway went behind the SSO edge right away, but it also checks the token itself: the edge is the first line, not the only one.
- For the second consumer: per-module permissions and a token per scope, before it was connected, so that access would not have to be taken away later.
- Cost: every client knows the platform's API format.

## What happened next
- The platform refused to take some photo formats by URL. The upload path is not bound to an object, so it cannot be opened in the allowlist. The gateway accepts only an upload name issued to this object within the last hour, once, and sends it from the same account; the log gets the size and sha256.
- `/health` is always 200 with dependency state in the body; no `/ready` and no messenger alerts — the orchestrator catches those.
- Limits: [Quota limiter: phased sliding windows instead of a token bucket](/cases/quota-limiter-phased-windows/); the log: [Write log: a row before the call, the outcome after](/cases/write-log-before-call/).

## Result
- About a week from the stack decision to production. The client contract has not changed since the first reconciliation.

## What I'd do differently
- Add `/metrics` before the second consumer.
