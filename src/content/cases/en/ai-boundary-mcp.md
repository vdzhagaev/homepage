---
title: 'A boundary for AI: MCP on top of our own API and invoice-style approval'
short: The LLM prepares and collects; only a human approves
project: consistency-platform
type: ai
period: 2026-10 — 2026-11
stack:
- NestJS
- MCP
- OAuth
- zod
- LLM (one-shot CLI, JSON schema)
metrics: []
facts:
- in-process MCP through the HTTP API
- OAuth under a personal account
- tools by role
- approval batches
- generation budget
featured: true
order: 3
chosen: 3
related:
- reply-automation-boundary
---

## Context
- Staff work with the system both through screens and through an assistant with MCP. The LLM writes text drafts.
- Every outbound edit goes through human approval.

## Constraint
- If the assistant approves by itself, the approver in the log becomes the LLM or a service account.
- The LLM subscription limit is shared with staff — generation must not eat it up; text quality has to be checked.

## Options
- **MCP straight into use cases** — plus: faster; minus: its own permissions and responses, drifting from the screens.
- **Approval via an MCP tool or a confirmation in chat** — plus: convenient; minus: it is still the LLM that confirms.
- **MCP as a client of our own HTTP API under the caller's identity** — plus: roles and rules are shared; minus: an extra layer.

## Decision and cost
- MCP calls the API in-process with identity headers; a linter forbids imports below the API layer. A person connects with their own account through OAuth. A tool is hidden if the role cannot call all of its routes; the server checks anyway.
- Invoice-style approval batch: the agent collects edits and returns a link, and a person approves on a screen under their own name. A batch lives 24 h.
- Drafts: one question, one answer against a JSON schema, without tools or a session. Re-checked by the same deterministic rules, one attempt to fix itself, at most 2 in parallel, an hourly and a daily budget. When the limit runs out there is an explicit pause, with no silent fallback to a template.
- Cost: a human is always in the loop, so bulk work is slower.

## What happened next
- In a mixed batch, a reply to a fake negative comment was approved together with many positive ones. Now a batch holds one group, and a "no change" edit is rejected for any field.
- The system rewrites a draft under the same id, so approval applies to the version the person saw (409 if it changed).
- Reply quality is a separate story: [LLM auto-replies: enabled, rolled back after an audit, returned per client](/cases/reply-automation-boundary/).

## Result
- Every assistant action goes through the same permissions and rules as the screens; the log shows a real person.

## What I'd do differently
- Build batch grouping by type and tone in from the start.
