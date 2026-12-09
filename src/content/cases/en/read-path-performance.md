---
title: 'Heavy screens: from 24–36 s to ~1 s in production'
short: Memoised evaluation and scoped invalidation
project: consistency-platform
type: performance
period: 2026-11
stack:
- NestJS (Fastify)
- Angular
- Postgres
- SSE
metrics:
- '[prod] p50 24 s → 1.8 s → 0.59 s'
- '[prod] p50 36 s → 2.1 s → 0.54–1.09 s'
- '[prod] unbound screen 5.5 s → ~0.14 s'
- '[prod] card 10.5 s → 0.03 s'
- '[prod] health endpoint, max 32 s → 83 ms'
- '[prod] bundle 665 kB → 158 kB gzip'
- '[local] 120 services 1.9 s → 0.28 s'
headline: '[prod] 24–36 s → ~1 s'
facts:
- profiling on a production dump
- key = hash of inputs
- LRU on the frontend
- scoped events
- br/gzip
- 'navigation: 18 requests → 9'
- overview from cache 21–31 ms
- overview 1.46 MB → 72 kB br
featured: true
order: 1
chosen: 2
---

## Context
- Overview screens took ~15 s on a production dump; in production itself p50 was up to 36 s, p95 ~40 s, and the event loop was blocked.
- I profiled on a restored production dump.

## Constraint
- The check logic must not change, and the data must stay current: the user sees the result of their own action right away.

## Options
- **Store the evaluation result on the server and invalidate on events** — plus: fast; minus: it is easy to miss an invalidation.
- **Memoise by a hash of all evaluation inputs** — plus: nothing to invalidate, a new input is a new key; minus: memory, which I capped at 2,000 keys.
- **Move the computation to the background** — minus: stale screens.

## Decision and cost
- ~12 s of the 15 went to the service rules: every text was split into shingles again for every pair. Shingles, name cores and regexes are now computed once.
- The evaluation against the platform's version is memoised by the hash of its inputs; the category reference is cached for an hour.
- Change events became scoped (topics, clients, objects); the frontend keeps an LRU cache by URL and re-reads only what was touched; closed edits load page by page.
- Cost: the reference can lag by up to an hour; the behaviour is confirmed by all specs and a parity test.

## What happened next
- A week later the overview was slow again: 3.8 s on the server + 1.4 s to download 1.46 MB uncompressed (production). The causes: raw snapshots on every request, ~1,100 small queries, quadratic loops.
- One query per source, a 10 s cache dropped by any change, br/gzip.
- Production measurement after this round (2026-12): the overview 0.54–1.09 s on the server without the cache and 21–31 ms from the cache, 72 kB br instead of 1.46 MB; the main screen p50 0.59 s.
- The same measurement found the last slow screen — 5.5 s on the server: data was read one client at a time. I moved it to one read per source: ~0.14 s on the server, ~0.3 s in the browser. Static files are now served pre-compressed: the main bundle 665 kB → 158 kB.
- CI: e2e on every branch, deploy only after a green check.

## Result
- Production, 15 minutes of live traffic after the first round: p50 24 s → 1.8 s and 36 s → 2.1 s, the detail card 10.5 s → 0.03 s.
- Production after the second round: heavy screens ~0.5–1.1 s on the server, whole screens in a new tab 1.0–2.0 s; health endpoint, max 32 s → 83 ms.

## What I'd do differently
- Measure every screen in production before and after every round, not only the first.
