---
title: 'Value normalisation: identifiers exact, text by meaning'
short: Most "reds" came from the rules themselves
project: consistency-platform
type: architecture
period: 2026-10
stack:
- TypeScript
- shared rules package (server + web)
metrics: []
facts:
- snapshot audit
- comparison principle
- agent's objection accepted
featured: false
order: 40
chosen: 3
related:
- single-stored-evaluation
---

## Context
- The system compares record data on an external platform with the source of truth: address, phones, links, categories, names.
- The comparison rules live in one package for the server and the front end.

## Constraint
- The platform reformats values itself: case, order, suffixes, abbreviations.
- An audit of real snapshots showed that most "red" results came from the rules, not from the data.

## Options
- **Fuzzy comparison everywhere (as in a neighbouring system, with a similarity score even for the postal code)** — plus: fewer false alarms; minus: misses real errors in identifiers.
- **Strict comparison everywhere** — plus: misses nothing; minus: noise, people stop trusting the checks.
- **A principle by value type** — plus: explainable; minus: every field has to be classified.

## Decision and cost
- Identifiers (URL, UTM, phone digits, postal code, house number, category id) are compared exactly. Text is compared ignoring case, punctuation, legal suffixes and plurals.
- Normalisation is for comparison only: the edit carries the source value as written.
- I took the neighbouring system's normalisers together with their tests, but replaced the fuzzy parts with exact ones.
- Cost: classifying every field and maintaining a list of text exceptions.

## What happened next
- At first I allowed "extra list items added by the platform". An agent objected: then removing an item that the platform kept counts as done — the same bug we already had with phones. I accepted it: "the same items, no more and no fewer".
- Later the comparison rules moved into a single stored evaluation ([One evaluation, stored; screens only display it](/cases/single-stored-evaluation/)).

## Result
- The principle became the basis of every consistency check; false "reds" from formatting are gone (the before/after share was not measured).

## What I'd do differently
- Run the rules on real snapshots first, and only then build screens.
- Set up a false-positive metric to show the effect as a number.
