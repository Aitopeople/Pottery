# Inbox page

Which messages still need my attention, and where can I follow up?

## Use when

- Readers search by sender, subject or body and keep unread messages as reminders.
- A message leads to a document or a task.

## Not for

- Start approval workflows with `queue-page`.
- Live conversations or outgoing mail: no template, just compose the conversation and its composer as one screen.

## Frame

Divide adjacent messages with quiet rules and keep the reading pane flat.

`PageShell width="lg"` keeps a bounded reading width and a single heading. The filter row wraps above the results. Loading, retry and empty states take the list's place. Opening a message replaces the list with a reading column at every width.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `MessageList` | required | Sender, date, unread badge, subject and preview | The whole row opens the full text in one step. |
| `MessageDetail` | required | Return action, read status control, full message and optional resource | Readers decide when to mark a message as read. |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| Inbox name | `title` | Inbox | yes |
| Authorized messages in display order | `messages` | Gallery staff sharing the revised floor plan | yes |

## Composition

- Supply stable IDs and ISO timestamps with offsets. They show in the app's time zone. `contentIn(f)` returns the example in the reader's language; a product with one language can write plain strings. Show only messages the reader can access. Counts follow both filters.
- Keep the selected message open when it leaves the unread set. Returning restores focus to the same row, the nearest match or search.
- Without callbacks, changes last until unmount and a resource opens its description inline. No messages are sent. Pass `onOpenResource` to open an authorized destination.
- With `onReadChange(id, read)`, update `content.messages` on success and reject on failure so the reader can retry. Pass `status` and `onRetry` from the loader.

## States

| State | Story |
| --- | --- |
| Inbox | `Default` |
| Loading | `Loading` |
| No messages yet | `EmptyFirstUse` |
| Failed load and retry | `ErrorRetry` |
| Long sender and subject | `LongText` |
| Unread messages | `UnreadOnly` |
| No search results | `NoResults` |
| Reading | `OpenMessage` |
| Related document | `OpenResource` |
| Read status changed | `MarkRead` |
| Last unread message cleared | `CaughtUp` |
| Pending change | `Saving` |
| Failed change | `SaveFailed` |
| Reopen a message after a failed change | `SaveFailedInList` |
