---
title: How I run AI agents on a production system
short: Decision log, reviews and push rules for agents
project: consistency-platform
type: process
period: 2026-10 — 2026-12
stack:
- AI coding agents
- git worktrees
- CI
- Vitest
- e2e
metrics: []
facts:
- append-only decision log
- '"to confirm" marker'
- independent reviews
- guard tests
- push only after a green check
featured: false
order: 10
chosen: 3
related:
- value-normalisation
- rules-as-data-policy-layers
- reply-automation-boundary
---

## Context
- I took the system from prototype to production in seven weeks. To make it, I optimised the work with AI agents: several sessions in parallel, each in its own worktree.
- I set the tasks, define the business rules and the architecture, review, investigate production issues and own the result.

## Constraint
- A push to master is a production deploy. An agent confidently invents a rule if nobody stops it.

## Options
- **Agent as autocomplete, everything by hand** — minus: pace.
- **Full autonomy** — minus: business rules get invented, mistakes reach production.
- **Agents write code under explicit process rules** — plus: pace and control; minus: documentation discipline.

## Decision and cost
- Business rules are mine. If an agent needs an assumption, it goes into an append-only decision log marked "to confirm", and I confirm or correct it.
- Questions for me go in a short numbered block at the end of the report. Objections are welcome, but the decision is mine.
- Sessions work in their own worktrees; the main one reviews and merges. Risky features go through two independent reviews.
- Writes to the production DB only after an explicit "yes" and with a backup table. After a deploy I check the image, migrations, worker errors and the feature's effect.
- Cost: time spent on the log and reviews.

## What happened next
- An agent objected to my list-comparison rule, and it was right ([Value normalisation: identifiers exact, text by meaning](/cases/value-normalisation/)). In another case I rejected an agent's proposal to check unbound records.
- I stopped an agent's rulebook generator the same day ([Rules as data: a pause for architecture and a stopped generator](/cases/rules-as-data-policy-layers/)).
- Two reviews found 7 auto-reply defects before the merge ([LLM auto-replies: enabled, rolled back after an audit, returned per client](/cases/reply-automation-boundary/)).
- A session pushed master before the full check had finished → rule: "push only after a green check".

## Result
- Decisions and their reasons can be traced through the log; agent mistakes are caught by reviews, tests and CI, not by users.

## What I'd do differently
- Add guard tests for architecture rules and a boot check from day one.
