---
title: Inbound CRM webhooks with an undocumented delivery format
short: Signature and format from a live delivery, token from code
project: forms-integrations
type: integration
period: 2026-07
stack:
- Laravel
- PHP
- OAuth 2.0
- HMAC-SHA256
- Laravel queues
- Vue
metrics: []
facts:
- format reverse-engineered from a live delivery
- cause of the nightly refresh token loss
- re-fetch rejected
- plan with data before code
- rollout runbook
- ~40% of lead re-fetches → 404
featured: false
order: 15
chosen: 2
---

## Context
- The lead intake service distributes leads through plugins to other systems. I needed to accept new leads from an external CRM via webhook and send them down the same path.
- The CRM documentation described the webhook subscription, but not the delivery format, the signature header or retries.

## Constraint
- The receiver has to respond quickly and not depend on token health or API availability.
- Access tokens live for a day, and the refresh token rotates.

## Options
- **Receive only the id in the webhook and re-fetch the lead via the API** — plus: full data; minus: the intake depends on the API.
- **Take everything from the delivery body** — plus: the receiver is independent; minus: only what the vendor sent.

## Decision and cost
- I reconstructed the format and the signature from a live delivery: a different signature header (because of it every delivery got 401) and an envelope with the lead itself inside.
- I found why the refresh token died every night: the new token was saved into a column with the wrong type, the write failed, and a nightly cron force-refreshed the token — destroying the working one. Now there is one refresh, ahead of time, based on token lifetime.
- I checked on a sample: about 40% of repeat requests for a lead returned 404 a few days later — the lead gets converted or deleted. So the re-fetch was rejected, and everything is taken from the delivery body.
- Cost: some fields arrive only as ids; the dictionary of their names is pulled separately and stored in settings.

## What happened next
- My own decision not to spam-check inbound leads turned out to be wrong: spam from a public form went straight through. A fix and deduplication of repeat deliveries are planned but not done yet.
- The duplicates turned out to be cross-channel, not transport-level; we decided to classify them in the system that sees all channels.

## Result
- Deliveries pass signature verification, the token is no longer lost overnight, and the field dictionary refreshes on a schedule.
- There are no tests for the inbound path.

## What I'd do differently
- Start by logging the raw delivery, not with code written from the documentation.
- Not make the inbound stream "trusted" without checking the data.
