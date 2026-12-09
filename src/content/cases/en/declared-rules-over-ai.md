---
title: Dropping AI extraction in favour of declared rules
short: An honest "no data" instead of a plausible error
project: data-platform
type: ai
period: 2026-09
role: Diagnosis, design, implementation
stack:
- NestJS
- TypeScript
- cheerio
- YAML configuration
- Jest
- MongoDB
metrics: []
facts:
- measured before changing
- AI removed from the runtime
- tests for every page template
- reversible in two days
featured: true
order: 6
chosen: 3
flow:
  caption: A rule is declared up front and tested on a slice of pages.
  steps:
  - label: Page slice
    note: by shape
  - label: Template rule
    note: site × field
  - label: Startup check
  - label: Extraction
    note: no model
  - label: Value or none
timeline:
- id: learned
  date: 2026-06
  title: AI finds selectors once, then no model
  decided:
  - On the first visit the model reads cleaned HTML and proposes a CSS selector per field.
  - The selector is cached for the site only if it reproduces the model's value.
  why:
  - AI cost is paid once per site, not per page; the result is reproducible.
  ledTo:
  - Zero model calls on repeat runs.
  - But the rule dictionary was shared by every page of a site — the root of later problems.
  rejected: Hand-written rules — they seemed not to scale.
  badges:
  - new problem
- date: 2026-06
  title: The cache did not work at all
  decided:
  - Writes nested the value while reads looked for a flat key — every run went to the AI. Fixed.
  - Selector validation by string similarity; rules got a version stamp.
  why:
  - Without this, the "once" idea did not work.
  ledTo:
  - The cache worked, but the version stamp lived in an environment variable — that hurt later.
  rejected: 'Exact equality: a correct selector got frozen as "no field" over formatting.'
  badges:
  - fixed
  - new problem
- date: 2026-07 → 09
  title: The learning loop kept growing guards
  decided:
  - 'One guard per new model mistake: mangled names, unsupported selector syntax, selectors with a record id, "no field" learned from one empty page.'
  why:
  - Every rule mistake became a mistake for every page of the site.
  ledTo:
  - More and more guards, all reacting to what had already happened.
  rejected: '"Never cache a missing field" — it sent every run back to the AI.'
  badges:
  - new problem
- date: 2026-09
  title: Measured where the errors come from
  decided:
  - 'Ran every live reconciliation verdict: all wrong values came from the extraction layer; the comparison worked correctly.'
  why:
  - I needed to know what exactly to rebuild.
  ledTo:
  - 'A clear defect: a learned-rule mistake is indistinguishable from a real audit finding.'
  rejected: AI on every run (costly, non-deterministic); rewriting the whole pipeline.
- date: 2026-09
  title: 'Rule version: from environment to code, then deleted'
  decided:
  - A deploy did not carry the environment variable, and a run used the old rules. Moved the version into code.
  why:
  - The value depends only on extraction code, so it lives with it.
  ledTo:
  - Bumping the version wiped the dictionary, including a rule I had fixed by hand.
  - Five days later the stamp disappeared with the whole learning path.
  badges:
  - fixed
  - new problem
  - reversed
  see: adapter
- date: 2026-09
  title: The first site on declared rules
  decided:
  - For a site with two page templates, rules written by hand and tested on both; selectors anchored to page sections.
  why:
  - The learned rule read one template and silently returned "empty" on the other — the report asked to fill fields already filled.
  ledTo:
  - The hybrid lasted five days.
  rejected: 'At that point, dropping AI entirely: at first the declaration just got the last word.'
  badges:
  - fixed
  - reversed
  see: switch
- date: 2026-09
  title: A slice of pages instead of one, a shared test bench
  decided:
  - 'Each site''s rules are tested on pages picked by shape: the fullest, emptiest, average, unusual.'
  - One bench runs every rule on every fixture; "no value" is an expected result.
  why:
  - A rule that is right on one page is exactly the original mistake.
  ledTo:
  - Whole pages exposed defects on almost every site at once.
  rejected: Testing on one page and hand-trimmed fragments.
- id: switch
  date: 2026-09
  title: 'The switch: extraction uses declarations only'
  decided:
  - 'The extractor applies only declared rules: no model, no cache, no fallback.'
  - Template root not found — no values instead of wrong ones; sites without declarations are not fetched.
  why:
  - Every question the extractor used to ask at runtime is now answered up front — in a diff, on a slice of pages.
  ledTo:
  - 'Briefly lost coverage until rules were declared. A deliberate trade: no data is better than wrong data.'
  rejected: AI as a fallback for undeclared fields.
  badges:
  - reversed
  - new problem
  see: coverage
- id: adapter
  date: 2026-09
  title: Deleted the AI adapter
  decided:
  - Deleted the adapter, prompt, learned-rule store and rule version; kept the data collection — that is a separate decision.
  why:
  - About two thirds of the adapter was not extraction but checking whether the model could be trusted.
  ledTo:
  - A simpler runtime; re-learning on version bumps is gone.
  - The field-description catalogue was left with almost no consumers.
  rejected: AI on a page fragment; vision at discovery.
  badges:
  - open
- date: 2026-09
  title: Rules per page template, checked at startup
  decided:
  - Rules are addressed by data-model fields, not string keys; two kinds of page — two rule sets.
  - At startup a rule for a field that page kind lacks is rejected.
  why:
  - One selector for both templates reads the wrong thing and still looks right.
  ledTo:
  - Renaming a field breaks a test, not the container.
  rejected: Different field names per template.
- id: coverage
  date: 2026-09
  title: Coverage back in two days
  decided:
  - Declared rules for all remaining sites on whole pages, relying on aria attributes and tags rather than hashed classes.
  why:
  - A site is enabled only once its declaration is written and pinned.
  ledTo:
  - All target sites are parsed again — by testable rules.
  badges:
  - fixed
- date: 2026-10
  title: '"Behind a click" fields were in the page'
  decided:
  - 'After review I checked live: no page needed a click — the text was hidden by styles or sat in embedded page state. Declared the missing fields.'
  why:
  - Look at the real page first, then build mechanisms.
  ledTo:
  - Coverage grew with no new runtime behaviour.
  rejected: A "click before reading" step for a case that had not happened yet.
  badges:
  - fixed
  - open
---

## Context
- The service compares data from third-party pages with a reference; people decide what to fix based on the report.
- I had built the scheme: a model finds CSS selectors for a site once, and after that extraction runs on stored rules without AI calls.
- A rule learned on one page template silently misread others: the report suggested filling in fields that were already filled.

## Constraint
- A rule error was shared by all pages of a site and indistinguishable from a real audit finding.
- AI on every run is expensive and non-deterministic: the system would create the very "drift" it is supposed to catch.

## Options
- **AI plus more checks** — plus: coverage stays; minus: about two thirds of the adapter was already code distrusting the model.
- **AI on every page** — plus: no stale cache; minus: cost and non-reproducibility.
- **Declared rules per site, field and template** — plus: every decision is visible in the diff and pinned by a test; minus: manual work and a temporary loss of coverage.

## Decision and cost
- Before changing anything I ran all live verdicts: every wrong value came from the extraction layer; the comparison worked correctly.
- Rules are declared in the site's file, per page template; a shared harness runs every rule on a slice of real pages, and "no value" is an allowed expected result.
- An unrecognised template gives an empty read, not wrong values; a site without declarations is not fetched.
- I removed the AI adapter, the store of learned rules and the versioning.
- Cost: most sites stopped being parsed for two days, until they were described.

## What happened next
- Fixtures made of page fragments gave false confidence; I switched to whole pages, which immediately exposed new defects.
- After operator review, the fields "behind a click" turned out to be in the page itself — the click mechanism was not needed.

## Result
- False recommendations are gone; there is no AI and no rule cache in the runtime; coverage came back within two days.
- There is no "after" measurement of the share of false rows.

## What I'd do differently
- Admit earlier that the unit of a rule is the page template, not the site.
- Keep the rules version in code, not in an environment variable: a deploy without it ran on the old rules.
- Plan a layout drift detector together with the switch.
