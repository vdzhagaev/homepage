---
title: 'Gateway: NestJS, a week later Go'
short: Why a stack is not chosen by a ready-made package
project: consistency-platform
area: gateway
type: architecture
period: 2026-10
role: Spec, decisions, review, deploy
stack:
- Go
- net/http
- chi
- x/oauth2; NestJS (cancelled); TypeScript in the neighbouring service
metrics: []
facts:
- reversal within a week
- Nest skeleton deleted
- 3 days from decision to production
featured: false
order: 25
chosen: 2
reverted: [1]
---

## Context
- A gateway to an external API with a quota of a few requests per second. The team writes TypeScript/NestJS.
- Nest had a ready-made auth package for the SSO of the time.

## Constraint
- The bottleneck is the platform quota, not CPU. The service must be a thin proxy with a limiter and a log.

## Options
- **NestJS** — plus: the team's stack, ready-made auth; minus: guards are bypassed by proxy middleware, GET retries are awkward.
- **Go without a framework** — plus: a static binary, stdlib router and HTTP client, OAuth delegation out of the box; minus: a second language in the team.
- **Rust** — minus: expensive with no gain.

## Decision and cost
- I chose Nest first: "runtime performance doesn't matter", a ready-made package.
- A week later the company moved to a new SSO edge with no direct service-to-service flow. The package was no longer needed, the main argument was gone, and the proxy problems in Nest remained. I switched to Go: `net/http`, chi only for the middleware chain and custom 404/405.
- Cost: a thrown-away skeleton and TS scripts that lost their dependencies; a second language to maintain.

## What happened next
- Three days from the decision on Go to production.
- The neighbouring main service stayed on TypeScript with the same "we are bound by the quota" argument. There the real reason is different: the check rules run on both the frontend and the backend from one package.

## Result
- A thin service without a framework; the contract for clients did not change.

## What I'd do differently
- Not choose a stack by a ready-made auth package: an external component changes faster than the architecture.
