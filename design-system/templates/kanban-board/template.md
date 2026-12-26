# Kanban board

Which tasks are in each stage and where should they move next?

## Use when

- People move tasks between stages and need to see parallel work.
- They switch to a compact list while keeping a search and selected tasks.

## Not for

- For bulk decisions on incoming requests, start from `queue-page`.
- To compare the same fields across records, start from `list-page`.
- To browse by cover image, start from `card-grid`.

## Frame

Use secondary fills for wide lanes. Outline tasks at rest and elevate only during dragging. In list view keep separators between rows.

`PageShell` keeps the project title, matching count, view switch and filters above the content. The columns stack on phones, fit up to two across at medium widths and up to four at large widths. The list keeps the stage beside each task. Both views share a single set of records.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `TaskCard` | required | Selection, task ID, title, team, deadline and move menu | A task keeps the same actions when columns collapse or the view changes. |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| Project | `title` | Open studio preparations | yes |
| Ordered workflow | `stages` | To do, In progress, Done | yes |
| Work in display order | `tasks` | Six tasks across three teams | yes |

## Composition

- Use stable, unique, nonempty IDs. Each task names one stage by ID. Duplicate IDs or a missing stage show a load error so a task cannot disappear from a column unnoticed.
- Set `defaultView="list"` for a compact start. Search matches ID, title and team. The selected-only filter intersects the search. The count and every column use the same matches. Clear filters to find selections outside the current results.
- Drag a card or grip with a mouse. On touch, use the grip. Only that card moves at the insertion line, regardless of selection. Escape or release outside to cancel. In both views, use Move or Shift with left or right to append to another stage. On the board, use Move or Shift with up or down to reorder within a stage.
- Moves are local by default. Pass `onMove({ id, from, to, beforeId })` to save. Equal stages mean a reorder. Insert before the specified ID or append if omitted. The page waits for success before moving a task and blocks duplicate moves while saving. A rejected promise keeps the original order and offers a retry. Pass `readOnly` on a task to prevent moves and check permissions again on the server.
- Supply the complete board in `content`. `contentIn(f)` returns the example in the reader's language; a product with one language can write plain strings. Pass `due` as a calendar date (local midnight). Pass the same `content` object until the data changes, so selecting a task or typing a search renders only the cards that change. Keep local moves and selections for this board's lifetime. Change the page's React key when replacing the board or reloading an authoritative snapshot. Use `status` and `onRetry` for loading and recovery.

## States

| State | Story |
| --- | --- |
| Grouped tasks | `Default` |
| First load | `Loading` |
| No tasks yet | `EmptyFirstUse` |
| Load failed | `ErrorRetry` |
| Load retried | `Recovered` |
| No matches | `NoResults` |
| Selected tasks in the list | `FilteredList` |
| Choose a destination | `MoveMenu` |
| Moved to the next stage | `Moved` |
| Saving | `Moving` |
| Move rejected | `MoveFailed` |
| Retry succeeds, including keyboard movement and focus on the relocated task | `MoveRetried` |
| Restricted task | `ReadOnly` |
| Long task title | `LongText` |
