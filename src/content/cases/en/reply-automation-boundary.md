---
title: 'LLM auto-replies: enabled, rolled back after an audit, returned per client'
short: Reply automation with a kill switch and an audit
project: consistency-platform
type: ai
period: 2026-10 — 2026-12
stack:
- NestJS
- BullMQ
- Postgres
- LLM
metrics: []
facts:
- audit of sent replies
- kill switch
- per-client modes
- delay
- 7 defects found by review before merge
featured: false
order: 32
chosen: 3
reverted: [2]
related:
- ai-boundary-mcp
---

## Context
- The system replies to public comments on the platform: an LLM draft or a template, approved by a person.
- The business wanted to take people out of the routine of replying to positive comments.

## Constraint
- A reply is public and almost irreversible. For some client categories the reply must not confirm that the author was a client at all.

## Options
- **Everything goes through a person** — plus: safe; minus: the routine stays.
- **Auto-publish LLM replies to positive comments** — plus: speed; minus: risk of leaking context.
- **Per-client modes, templates for sensitive categories, a delay and a kill switch** — plus: the risk is dosed; minus: more settings and code.

## Decision and cost
- First I enabled auto-publishing for positive comments; negative ones always go to a person.
- An audit of what had been sent showed that the LLM confirmed the author was a client, and once addressed an abbreviation nickname as a name. The rule was in the prompt, but the "answer to the point" style overrode it, and the code checked only a couple of phrases.
- I rolled it back: sensitive categories get templates only, names only when clearly human, auto-publishing off.

## What happened next
- I brought it back per client: modes, positive comments only, a delay from the comment's creation, a global kill switch, only new comments after it is switched on.
- Two independent reviews found 7 defects before merge: the switch did not stop scheduled replies, a light read overwrote stored data, the rating was changed before sending, and others.
- On the same principle, auto-applying safe edits is built but off by default, with a daily limit and a dry-run.
- Approval: [A boundary for AI: MCP on top of our own API and invoice-style approval](/cases/ai-boundary-mcp/).

## Result
- In 2026-12 the global switch is on in production; the auto-reply mode is set separately for each client by the person responsible for that client. One flag switches it off.

## What I'd do differently
- Not enable auto-publishing before an audit on real data; a deterministic check must cover the rule itself.
