---
title: 'Rules as data: a pause for architecture and a stopped generator'
short: Principle first, then the builder
project: consistency-platform
type: process
period: 2026-11
stack:
- TypeScript
- Postgres
- zod
- YAML
- golden tests
metrics: []
facts:
- three kinds of rules
- layers global → client → object
- byte-for-byte golden test
- generator stopped the same day
featured: false
order: 34
chosen: 3
---

## Context
- The system proposed to "fix" records according to the platform's rules. But the company breaks some of those rules on purpose, so the system proposed to undo people's manual work.
- Thresholds and per-client exceptions were piling up at the same time.

## Constraint
- Business rules belong to the product owner, not to an agent. The behaviour of a running system must not change during a refactoring.

## Options
- **Local exceptions in each check** — plus: quick; minus: the rules sprawl.
- **A rule editor in the UI right away** — plus: flexibility; minus: building an editor before the model is decided.
- **A pause and a policy model** — plus: one model; minus: a week without new features.

## Decision and cost
- I stopped text generation until the practices were agreed.
- I paused the work for architecture: three kinds of rules — platform rules (a reference, not editable), settings (thresholds), practices (deliberate deviations). Each is switched on in layers, the more specific layer wins; a change re-checks only what it affects.
- The foundation went in without changing behaviour: the golden test matched byte for byte, new cases were added as separate golden files.
- Cost: a pause in features and text generation switched off.

## What happened next
- An agent session started building a generator for the rulebook from table rows. I stopped it the same day: the principle had not been decided. I wrote down the working rule "principle first, then the builder".
- The rule model: part of the record, standard, source, how the system acts, how it checks, automation boundary, why. A list of rules in YAML with a strict zod schema; I rejected TOML, JSON, CUE/Pkl.
- The rulebook is postponed with no date: goals with a measurable effect come first.

## Result
- Practices are taken into account explicitly, and the system does not argue with people; agents follow the rule "principle before the builder".

## What I'd do differently
- Separate platform rules from practices before the first edit proposals.
