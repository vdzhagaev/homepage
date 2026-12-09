---
title: Data-consistency platform
short: Records on an external platform are checked against the source of truth; edits go out only after a person approves them.
period: 2026-10 — 2026-12
role: Architecture and development (with AI agents), production
stack:
- NestJS
- Fastify
- Angular
- Postgres
- BullMQ
- MCP
- Go
description:
- Specialists checked records on an external platform against the source of truth by hand; rules diverged, mistakes came back.
- A service evaluates records once, proposes edits for approval and writes them through the quota gateway.
- Prototype to production in 7 weeks; heavy screens in production **24–36 s → ~1 s**; unknown outcomes are verified, not duplicated.
- The external API is reached only through my own quota-aware gateway in Go.
metrics:
- '[prod] 24–36 s → ~1 s'
- '[live API] registry 72 s → ~8 s'
flow:
  caption: 'The path of an edit: from snapshot to a verified write.'
  steps:
  - label: Snapshot records
    cases:
    - unknown-never-red
  - label: Evaluate once
    note: stored
    cases:
    - single-stored-evaluation
    - value-normalisation
    - read-path-performance
    - rules-as-data-policy-layers
    - requirements-live-measures
  - label: Propose edit
    cases:
    - first-bulk-writes-platform-limits
    - field-lock-advisory
  - label: Human approves
    note: via link
    cases:
    - ai-boundary-mcp
    - reply-automation-boundary
  - label: Write via gateway
    cases:
    - gateway-single-key-holder
    - nest-to-go-reversal
    - quota-limiter-phased-windows
    - registry-refresh-storm
    - write-log-before-call
  - label: Verify outcome
    note: if unknown
    cases:
    - unknown-outcome-writes
timeline:
- date: 2026-10
  title: A separate TypeScript service, not a module and not Go
  decided:
  - A separate NestJS (Fastify) + Angular service in one repo, Postgres + Drizzle.
  - Shared zod contracts for back end and front end.
  why:
  - Releases in the existing system were slow.
  - Rules must run on the server and in the UI from one source; the bottleneck is the API quota, not CPU.
  ledTo:
  - One shared rules package for server and web.
  rejected: Go (no gain when you hit the quota); a module inside the old system.
- date: 2026-10
  title: The whole prototype on fakes first
  decided:
  - Every external system behind a port with a fake adapter; the fake gateway replays recorded API responses.
  - A parity test compares statuses with the clickable prototype.
  why:
  - The gateway did not exist yet; I did not want to wait for six external systems.
  ledTo:
  - All screens were ready in two days.
  - The fake gateway's write contract was guessed — replaced with the real one the next day.
  rejected: Building the full skeleton up front.
- date: 2026-10
  title: The MCP server is a client of the app's own HTTP API
  decided:
  - MCP calls the app API with the caller's identity; a lint rule forbids imports below the API layer.
  - Tools the role has no rights for are not even listed.
  why:
  - Roles and rules cannot drift from the screens.
  - Approving through an assistant would make the LLM the approver.
  ledTo:
  - One permission declaration for routes; the server still checks.
  rejected: A separate entry into use cases; approving edits through MCP tools.
- date: 2026-10
  title: Worker and Redis instead of jobs inside the API
  decided:
  - A BullMQ worker with separate queues for statuses and data snapshots.
  why:
  - On staging, delayed checks lived in API memory and did not survive a restart; the daily snapshot never ran at all.
  ledTo:
  - Production refuses to start in inline mode while writes are enabled.
  badges:
  - fixed
- id: verify
  date: 2026-10
  title: An unknown write outcome is verified, not treated as failed
  decided:
  - Every write is recorded before the call and after the response.
  - No response → the edit goes to "verifying" and is checked against the platform twice; not found twice → resend.
  why:
  - An unknown outcome used to count as an error, and a manual resend could publish twice. Ask the platform, not the person.
  ledTo:
  - Three review rounds in one day; a resend now sends only what is missing.
  rejected: '"It failed — let a person resend."'
  badges:
  - fixed
- date: 2026-10
  title: One pending edit per record × field
  decided:
  - 'A field with an edit in flight is occupied: a new human edit gets 409 with a link to the occupying one.'
  - Checked under a Postgres advisory lock in the same transaction.
  why:
  - Two edits to one field could overwrite each other before moderation, and it was unclear whose was pending.
  rejected: A partial unique index (fields come from the payload).
- date: 2026-10
  title: 'Normalisation: identifiers exactly, text by meaning'
  decided:
  - Identifiers (links, numbers, ids) compare exactly; text ignores case, punctuation and plurals.
  - Normalise only for comparison; the edit carries the source value as is.
  why:
  - An audit of snapshots showed most "red" results came from the rules, not the data.
  ledTo:
  - 'The agent objected to my own rule "extra list items are fine" — I accepted: "the same items, no more, no less".'
- date: 2026-10
  title: 'LLM drafts: one question, one answer, re-checked, on a budget'
  decided:
  - An LLM with no tools or session, answering to a JSON schema; drafts re-checked by the same deterministic rules.
  - At most 2 in parallel; daily and hourly budget.
  why:
  - 'The subscription is shared with people: quality and spend need control.'
  ledTo:
  - When the budget runs out — a visible pause, no silent template fallback.
  rejected: An agent SDK for chat; bulk generation as a service job.
- id: autopub
  date: 2026-10 → 12
  title: 'Auto-publishing replies: on, rolled back, back per client'
  decided:
  - First the system published replies to positive public comments by itself.
  - 'Rolled back to templates only, then brought it back per client: per-client modes, a delay and a global kill switch.'
  why:
  - 'An audit of sent replies: the LLM stated things it could not know; the style instruction overrode the prompt rule, and code checked only a couple of phrases.'
  ledTo:
  - Two independent reviews found 7 defects in the per-client version before the merge.
  - In 2026-12 the global switch is on in production; each client's mode is set by the person responsible for that client — the per-client rollout is ongoing.
  badges:
  - reversed
  - open
- date: 2026-11
  title: Approval batches "like an invoice"
  decided:
  - The agent collects edits into a batch and returns a link; the person approves in their own name, in one go.
  - A batch lives 24 hours.
  why:
  - Approving through chat would make the LLM the approver.
  ledTo:
  - 'New problem: a reply to a fake negative comment got approved inside a large batch of positive ones.'
  - 'Fixed: one group per batch, no-op edits rejected, approval of the version the person saw (409).'
  badges:
  - new problem
  - fixed
- date: 2026-11
  title: 429 after a bulk approval
  decided:
  - A 429 with Retry-After keeps the edit in publishing and restarts it at that time.
  - Other refusals stay errors.
  why:
  - After approving a batch, some edits failed on the gateway's 429 — the gateway had called nothing and said when a slot frees up.
  ledTo:
  - '"Reply not visible yet" counts as waiting for moderation, not a refusal.'
  badges:
  - fixed
- id: sot
  date: 2026-11
  title: 'Source of truth: in-memory cache rolled back in 15 minutes'
  decided:
  - 'One door: a Postgres cache table that only the worker refreshes with batched requests.'
  - '"Not read yet" ≠ "empty"; the 429 says when to retry.'
  why:
  - 'The first cache read everything one by one, hit the source''s rate limit, and "not read" was treated as "no data": records got unlinked en masse and people received false requests.'
  ledTo:
  - Rolled back within a quarter of an hour and rebuilt.
  badges:
  - reversed
  - fixed
- date: 2026-11
  title: Read performance
  decided:
  - The evaluation is memoised by a hash of all inputs; reference data cached for an hour.
  - Targeted change events, an LRU cache on the front end.
  why:
  - Heavy screens took ~15 s, production p50 up to 36 s, the event loop was blocked.
  ledTo:
  - 'Production p50: **24 s → 1.8 s** and **36 s → 2.1 s**; record card 10.5 s → 0.03 s.'
  - CI runs e2e on every branch.
- date: 2026-11
  title: 'A pause for architecture: a three-layer policy'
  decided:
  - Platform rules (reference), settings (thresholds) and team practices (deliberate deviations).
  - 'Global → client → object: the most specific wins; a change re-checks only what it touches.'
  why:
  - The system suggested "fixing" what people broke on purpose. Text generation paused until practices are agreed.
  ledTo:
  - Foundation shipped with no behaviour change (byte-for-byte golden test).
  badges:
  - open
- date: 2026-11
  title: Platform failures before saving are retried with backoff
  decided:
  - Where nothing is saved yet (re-read, validation) — retries from a minute up to a day.
  - A write with an id stays on the unknown-outcome path; fast jobs got their own queue.
  why:
  - Validation failed on a platform 503, and the edit sat as failed for a day.
  rejected: A second snapshot worker (would eat the quota at peak); a "lateness" threshold that hides waiting.
  badges:
  - reversed
  - fixed
- id: oneeval
  date: 2026-11
  title: One evaluation, stored; screens only display it
  decided:
  - 'One evaluation: data against rules and policy, then against the source of truth; per field it stores the target, "why it differs" and a proposal.'
  - A guard test keeps a "not migrated yet" list that can only shrink.
  why:
  - A check said "OK" while the fix dialog re-parsed the value and proposed what was already there. The same second logic lived in every dialog.
  ledTo:
  - The list was empty within a week, one stage per deploy.
  badges:
  - fixed
- date: 2026-11
  title: '"Unknown" is never red'
  decided:
  - 'Every external source has three states: known, known-empty, unknown.'
  - A suspicious response (empty list, a drop over 20%) never overwrites the last known value.
  why:
  - Unknown must not produce a red result, an edit or a notification.
  ledTo:
  - 'Later the API crash-looped in production on a list field that arrived as an empty string: an unreadable source is now "unknown" too.'
  see: sot
- date: 2026-11
  title: A statistics page from stored evaluations
  decided:
  - Success metrics are computed only from what is stored, without re-running checks.
  why:
  - The first cold request on a production copy took 19 s.
  ledTo:
  - A server cache with stale-while-revalidate and warm-up on start; in production the page answers in 0.18 s.
- date: 2026-11
  title: 'A day of production issues: the "write everything down" rule'
  decided:
  - A CI boot-check step imports the built modules without env or database; I checked that it fails on the old code.
  why:
  - The built server crashed on start from an ESM cycle while tests were green; the deploy rolled back without downtime.
  ledTo:
  - 'The overview was slow again; the fix is one request per source instead of hundreds, plus compression. Measured in production (2026-12): **0.54–1.09 s** on the server, 21–31 ms from the cache, 72 kB br instead of 1.46 MB.'
  rejected: A timer hack for approval timeouts — reissued the edits with a backup instead.
  badges:
  - fixed
- date: 2026-11
  title: Rules-catalogue generator stopped the same day
  decided:
  - 'Principle first, builder later: a rule is data (YAML), the executor is code.'
  - One shared state vocabulary for UI, MCP and messenger.
  ledTo:
  - 'The catalogue is postponed with no date: higher-priority goals first.'
  rejected: TOML (awkward nesting), JSON (no comments), CUE/Pkl (nobody knows the toolchain).
  badges:
  - open
- date: 2026-12
  title: Auto-applying safe edits — only behind a switch
  decided:
  - Approval per field; sensitive fields always go through a person.
  - The system applies low-risk fields itself only behind a flag (off by default), with a daily limit and a dry run.
  why:
  - 'The team did not approve automation "right now": the code is ready, switching it on is my call.'
  ledTo:
  - Records not linked to the source of truth are not checked at all — I declined the agent's proposal to keep basic checks.
  badges:
  - open
- date: 2026-12
  title: 'Process: push only after a green full check'
  decided:
  - Push to master (= production deploy) only after a green check.
  - Writes to the production database only with my explicit yes and a backup table.
  why:
  - One agent session pushed master without waiting for the full check.
  badges:
  - fixed
next:
- Introduce "one stored evaluation" and the guard test from the start — aligning the screens later took a week.
- 'Separate "not read", "empty" and "broken data" earlier: the cache rollback and the production crash were one class of error.'
- Not switch on auto-publishing of LLM replies before an audit on real data.
- boot-check and e2e with real auth in CI from day one.
order: 1
---
