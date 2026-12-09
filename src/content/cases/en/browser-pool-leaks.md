---
title: 'Silent stalls in a browser context pool: leaked semaphore permits'
short: Two permit leaks, and all collection stops without errors
project: data-platform
type: incident
period: 2026-09
role: Diagnosis, implementation
stack:
- Node.js
- TypeScript
- Playwright (CDP)
- NestJS
- Jest
metrics:
- context hold 25 min → ≤ 2 min
headline: 25 min → ≤ 2 min
facts:
- my own regression
- diagnosis from production logs
- '"the next request runs" tests'
- FIFO semaphore
- 11-min stall fixed within the hour
featured: false
order: 13
chosen: 2
flow:
  caption: The pool slot comes back whatever happens.
  steps:
  - label: FIFO semaphore
    note: fair queue
  - label: Tab in context
    note: 30 s limit
  - label: Work
    note: 2 min limit
  - label: Tab close
    note: 10 s limit
  - label: Slot free
timeline:
- date: 2026-04 → 05
  title: A browser with a persistent session as a separate service
  decided:
  - One long-lived browser with a session an operator confirms by hand.
  - Jobs connect over CDP; losing the session pauses the queue.
  why:
  - The session cannot be obtained automatically, and repeated logins are expensive.
  ledTo:
  - The pattern was later reused for a second collection stream.
  rejected: Moving a session snapshot between processes.
- date: 2026-05
  title: The browser owns the session, not the tasks
  decided:
  - Replaced periodic runs inside each task with one background service that works while the session is alive and stops when the operator is needed.
  why:
  - Tasks should not think about the session; periodic bursts left long gaps.
  ledTo:
  - Session logic in one place, covered by tests.
  rejected: A separate session-keeping pipeline — rolled back the next day.
  badges:
  - reversed
- id: pool
  date: 2026-07
  title: A FIFO semaphore and a context pool
  decided:
  - 'All workers share a small context pool through a fair FIFO semaphore: the permit is handed straight to the next waiter.'
  why:
  - A context is expensive; a slow source should make others wait for a slot, not block them.
  ledTo:
  - A fair queue with no starvation — but with a small pool every permit leak is critical.
  badges:
  - new problem
- date: 2026-09
  title: 'Incident 1: a context held for 25 minutes'
  decided:
  - A limit on total context ownership (2 minutes by default); the permit comes back no matter what.
  why:
  - 'The operation hung after the page had responded: the navigation timeout did not help, and the crawl stopped without a single error.'
  ledTo:
  - 'Permits are no longer lost in work. The cost: an abandoned rather than cancelled operation.'
  rejected: 'Per-step timeouts: it can hang anywhere.'
  badges:
  - fixed
- date: 2026-09
  title: A tab in the live session instead of a session copy
  decided:
  - Each load opens a tab in the already warmed context, not a clone built from cookies.
  - 'Invariant: "the tab closes, the context never does".'
  why:
  - The clone carried only cookies and localStorage, so the site saw every visit as new; for weeks the cause was looked for in the wrong place.
  ledTo:
  - The right session — but two regressions the same day.
  rejected: 'Clone isolation: it solved a problem that did not exist.'
  badges:
  - fixed
  - reversed
  - new problem
  see: leaks
- id: leaks
  date: 2026-09
  title: 'Incident 2: my regression, two permit leaks'
  decided:
  - Tab close races a 10 s timeout.
  - Tab open is one step with a 30 s limit that rethrows, so the semaphore returns the permit.
  why:
  - An hour after the deploy a run stood still for 11 minutes with no errors.
  - Closing in a live context may never finish — `.catch()` does not help; the leaks hid before the `try`.
  ledTo:
  - 'Tests pin the main thing: after any failure the next request runs.'
  - Both leaks came from my previous commit.
  rejected: Silently swallowing the failure.
  badges:
  - fixed
- id: reconciler
  date: 2026-10
  title: Parse state in the database; the queue only executes
  decided:
  - Each object × source pair in a run has a state row in MongoDB.
  - A reconciler, every 5 minutes and on a "session ready" event, claims the row (CAS on the attempt number) and enqueues what is waiting.
  why:
  - 'Only the queue knew whether a page was parsed: a task that could not finish vanished as "skipped", and runs froze.'
  ledTo:
  - 'Work waiting for the operator is visible as a list. The cost: start on a tick, not instantly.'
  rejected: Three targeted patches (the queue stayed the source of truth); "the checker as the only dispatcher".
  badges:
  - fixed
  - reversed
- date: 2026-10
  title: An independent review before production
  decided:
  - After review I fixed a five-provider dependency cycle, double enqueueing, orphaned retries and a job id format the queue rejects.
  why:
  - Unit tests with fake queues saw neither module wiring nor queue rules.
  ledTo:
  - The module boots and passes a live run.
  badges:
  - fixed
- date: 2026-10
  title: First production run still hung on cold sources
  decided:
  - Stopped parking jobs for cold sources in paused queues.
  why:
  - 'The reconciler was not a clean final fix: the first production run after it stalled on sources waiting for the operator.'
  ledTo:
  - Runs no longer hang on sources waiting for the operator.
  badges:
  - new problem
  - fixed
  see: reconciler
related:
- parse-state-reconciler
---

## Context
- Data collection through a browser with a persistent session: parallel workers share a small pool of contexts through a FIFO semaphore.
- A context is expensive, and each extra one raises the risk of checks on the site's side, so the pool is small.
- With a pool this size, a couple of permits not returned stop all collection.

## Constraint
- A stall produces no error: a promise that never settles is never rejected, and `.catch()` does not catch it.
- The shared warmed-up context must not be closed — only a tab.

## Options
- **Timeouts on individual steps** — plus: targeted; minus: it can hang anywhere, including acquire and release.
- **A limit on the whole time the resource is held** — plus: the permit always comes back; minus: the work is abandoned, not cancelled.
- **Silently swallow a close failure** — plus: quiet; minus: nobody would see abandoned tabs pile up.

## Decision and cost
- Incident 1: a probe held a context for 25 minutes, and the scheduled crawl stopped without a single error. I introduced a limit on the whole holding time (2 minutes) — it races the work and returns the permit in any case.
- Then I moved page loads into tabs of the live session instead of a copy of the session — and got two regressions the same day.
- Closing a tab races a 10 s timeout; opening together with browser preparation is one step with a 30 s limit that rethrows the error so the semaphore returns the permit.
- Cost: an abandoned tab with an error-level log is better than a lost pool.

## What happened next
- As the next step I moved the parse state from the queue into the database — see [Background work state lives in the database; the queue only executes](/cases/parse-state-reconciler/).
- Abandoned tabs pile up in the context; there is no metric for them.

## Result
- Context holding is capped at two minutes instead of 25; an 11-minute stall was diagnosed from logs and closed within an hour of the deploy.
- Tests pin the main thing: after any failure, the next request runs.

## What I'd do differently
- From the start, limit the whole time the resource is owned, including acquire and release.
- Before the change, ask about every `await` outside `try`: what happens if it never finishes.
- Add a metric for abandoned tabs right away.
