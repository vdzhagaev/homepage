---
title: A report that waits for CRM automation instead of saying "success"
short: Wait not for an empty value, but for the initial one
project: forms-integrations
type: integration
period: 2026-08
stack:
- Laravel
- PHP
- Laravel queues
- CRM REST API
- PHPUnit
metrics: []
facts:
- report reschedules itself
- does not fail when the CRM is down
- gradual rollout via config
- scenario test
- stage changes after ~50 s
featured: false
order: 16
chosen: 3
---

## Context
- After each lead the team got a report in chat where the CRM part said only "success".
- It needed to show that the CRM knows about the lead: a link to the contact, the page where it was created, and the funnel stage.

## Constraint
- The stage is set by CRM workflows after the submission, with a delay.
- CRM downtime must not break the report.

## Options
- **Read the stage right away** — plus: no delay in the report; minus: it shows an intermediate value.
- **Wait a fixed time** — plus: simple; minus: the workflow delay varies.
- **Reschedule the report while the stage is intermediate** — plus: the exact value; minus: the report arrives later.

## Decision and cost
- The report reads the contact back from the CRM and never throws: on failure, details are lost, not the report.
- Custom stage names arrive as numeric ids — labels are taken from the property description and cached.
- Until a workflow sets the stage, the report job reschedules itself; if the submission failed, the wait is skipped.
- The rollout is limited by a list of projects in the config.
- Cost: the report arrives a minute or two later.

## What happened next
- The next day it turned out the stage is never empty: the form sets an initial one right away, and the workflow changes it about 50 seconds later. The "empty" check never fired once.
- Now we wait while the stage is still one of the initial ones; the list is in the config, by raw values, because labels get renamed in the CRM.
- Stages that a person changes hours later are deliberately not awaited.

## Result
- The report shows the lead's real stage instead of "success"; the behaviour is pinned by a test.

## What I'd do differently
- Before writing code, look at the stage change history of a real lead.
- Update the test together with the fix.
