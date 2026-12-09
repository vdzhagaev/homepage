---
title: 'Undo/redo across several domains: from the API contract to the UI'
short: A shared command engine, restore by id and 409
project: internal-frontend
type: frontend
period: 2026-05
role: Frontend and backend
stack:
- Angular
- ag-Grid (server-side row model)
- TypeScript
- NestJS
- MongoDB
- OpenAPI
metrics: []
facts:
- command pattern
- generic CRUD adapter
- soft delete
- optimistic concurrency (409)
- QA checklist
- post-release bugs fixed the next day
featured: false
order: 24
chosen: 2
flow:
  caption: Undo goes through the same domain rules as an edit.
  steps:
  - label: Ctrl+Z
    note: table stack
  - label: Command
    note: shared engine
  - label: CRUD adapter
  - label: Version check
    note: conflict → 409
  - label: Domain events
timeline:
- date: 2025-01
  title: First undo in a table
  decided:
  - 'Undo/redo for an editable Angular table: commands with `execute`/`undo`, two stacks, redo cleared on a new action.'
  why:
  - Staff edit rows in bulk, and an accidental edit cost a manual restore.
  ledTo:
  - Undo works, but deletes were undone by recreating rows — with new ids.
  badges:
  - new problem
- date: 2025-08
  title: 'Command pattern: manager, factory, commands'
  decided:
  - Split the engine into a stack manager, a factory and separate commands.
  why:
  - Command logic was growing inside one service.
  ledTo:
  - The engine was later moved into a new app; colleagues added stack persistence and per-row queues.
- date: 2026-05
  title: Moved the engine into a shared module
  decided:
  - The command became generic over context; the command itself renders its history card.
  - Each table has its own command manager.
  why:
  - Two more tables from other domains had to plug in without forking the engine.
  ledTo:
  - A contract any table can plug into.
  rejected: One stack per app — Ctrl+Z in one table would undo an action in another.
- date: 2026-05
  title: One generic CRUD adapter instead of commands per domain
  decided:
  - One command set for both domains; each table provides a thin adapter.
  - At first a fallback through plain update/create while the backend was not ready.
  why:
  - Avoid command hierarchies and do not block the frontend on the backend.
  ledTo:
  - 'Once the backend was ready, I removed the fallback: restore is a required part of the contract.'
  rejected: Command classes per entity.
  badges:
  - reversed
- id: trash
  date: 2026-05
  title: 'Backend: soft delete (trash) and restore by id'
  decided:
  - Delete sets a mark instead of erasing the document; regular reads filter such documents out.
  - Batch restore by id honestly reports what could not be restored.
  why:
  - Undoing a delete must bring back the same record, not create a new one.
  ledTo:
  - Client stacks shrank to ids; redo brings the row back with the same id.
  rejected: Clients recreating rows from snapshots.
  badges:
  - fixed
- date: 2026-05
  title: 'Optimistic concurrency: 409 with a field list'
  decided:
  - Undoing an edit sends the target and the expected current value.
  - If the field has already changed, the server answers **409** with the conflicting fields.
  why:
  - Undo must not overwrite a colleague's newer edit or bypass domain rules.
  ledTo:
  - The user sees "skipped, field changed in another session" instead of losing someone's data.
  rejected: Writing the snapshot directly, bypassing domain logic.
- date: 2026-05
  title: Stacks per section, not per app
  decided:
  - Each table keeps its stack in sessionStorage; moving within a group of tables keeps stacks, leaving clears them.
  why:
  - Stacks must survive a reload but not leak onto unrelated pages.
  ledTo:
  - A predictable history lifetime.
  rejected: One storage key for several tables.
- date: 2026-05
  title: 'Fields with a separate endpoint: limitation lifted the same day'
  decided:
  - Some fields were updated through a separate endpoint and could not be undone; added a backend restore for them, and the adapter picks the endpoint.
  why:
  - Domain events (history, recalculation, notifications) must fire on undo too.
  ledTo:
  - Every edit in both tables goes through one command pipeline.
  rejected: Client-only undo without domain events.
- date: 2026-05
  title: Partial restore
  decided:
  - 'Batch restore answers 200 even when nothing was restored; the command reads the body: all, some (redo keeps only the restored rows) or none.'
  why:
  - You cannot rely on the HTTP code when the result is partial.
  ledTo:
  - Clear behaviour instead of a silent failure.
  rejected: Treating any 200 as success.
- date: 2026-05
  title: Bugs in my edit command after release
  decided:
  - The grid writes the new value before firing the event — my command stored it as "previous", so undo did nothing. Now I take the value from the event.
  - Nested fields were read as flat keys — added path helpers.
  why:
  - Undo "seemed to work" while redo went the wrong way.
  ledTo:
  - Fixed the day after release.
  badges:
  - new problem
  - fixed
- date: 2026-09
  title: Trash without auto-cleanup
  decided:
  - Deleted records stay in the trash with no auto-cleanup; the delete mark and read filtering are unchanged.
  why:
  - Deleted records are the only trace of past operations that need explaining months later.
  ledTo:
  - A delete can be undone at any time.
  - Some UI branches became almost unreachable and need their copy reviewed.
  badges:
  - open
---

## Context
- Staff edit large server-side tables together. Undo existed in only one of them.
- A delete was undone by re-creating rows from client-side copies: the rows got new ids.

## Constraint
- A delete must be undoable, even though the rows are deleted on the server.
- Undo must not overwrite a colleague's newer edit or bypass domain rules.
- History survives a reload but does not leak between unrelated pages.

## Options
- **Command classes per domain** — plus: explicit logic; minus: duplication for every entity.
- **One set of commands and a thin `CrudOps<TRow>` adapter** — plus: a new table is plugged in with an adapter; minus: casting to DTOs at the HTTP boundary.
- **One stack per application** — plus: simple; minus: Ctrl+Z in one table would undo an action in another.

## Decision and cost
- I moved the engine into a shared module; each table has its own command manager; stacks are grouped by section.
- On the backend: soft delete and restore by id; the client keeps only ids and the data needed for display.
- Undoing an edit sends the expected current value; on a mismatch the server answers 409 with the list of conflicting fields. The edit goes through the same use case as a normal update.
- A batch restore answers 200 and honestly lists what was not found; the command handles "all / some / none".
- Cost: a temporary fallback path without restore, which I removed four days later, once the backend was ready.

## What happened next
- The day after release: the grid writes the new value before the change event, so undo was a no-op; plus fields with nested paths. I fixed both.
- Fields with a separate endpoint were left without undo at first; I added restore for them the same day.
- Three and a half months later the automatic trash cleanup was cancelled: the deleted records turned out to be the history of operations. The UI texts about "expired" rows were not updated.

## Result
- Undo/redo in two new tables within a few days, with a QA checklist; there are no usage metrics.

## What I'd do differently
- Check the grid's event order first and write tests for state capture.
- Discuss the retention of deleted records with the people who need the history.
