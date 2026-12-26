# Calendar page

What's on the schedule, and when is there room for another booking?

## Use when

- People book a shared resource or check deadlines in one time zone.
- Switching between one day and the full list should keep the same event selected.

## Not for

- Start a record with a date field from `form-page`.
- Start a queue of requests grouped by stage from `queue-page`.

## Frame

Align the calendar and agenda. Use quiet rules only between entries and keep the selected date underline.

`PageShell` names the schedule and its time zone above the view controls. The month sits beside the day's agenda on wide screens and above it on narrow ones. The list uses the full column. A narrow editing page replaces both views until save or cancel.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `ScheduleMonth` | required | Month grid with marked days and spoken counts | Keyboard users can explore without changing the selected date. |
| `Agenda` | required | Bookings and deadlines in time order | One selection follows the event across views. |
| `EventEditor` | optional | Title, date and time controls for one event | Read-only schedules omit the editor. |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| Schedule | `title` | Recording studio | yes |
| IANA time zone | `timeZone` | Asia/Seoul | yes |
| Opening date in that zone | `initialDate` | 2026-12-14 | yes |
| Events for one resource | `entries` | Sound check, overnight broadcast and final mix deadline | yes |

## Composition

- Use stable IDs, titles and ISO instants with an offset or Z. Start with a valid local date in YYYY-MM-DD form. Remount the page with a new React key when switching resources. `contentIn(f)` returns the example in the reader's language; a product with one language can write plain strings.
- A booking occupies the time from `start` up to but excluding `end`. It appears on every day it occupies. A deadline only has `start` and never blocks a booking.
- Select an event to reveal Edit. Set `defaultView="list"` to open in list view. Use `readOnly` to hide writes. Local edits last until unmount. New events get a client UUID.
- Pass `status` and `onRetry` from the loader. With `onSave(entry)`, authorize and check overlaps on the server, update `content.entries` on success and reject on failure. A failed save retains the draft for retry.
- Keep the loaded schedule ready during a save. Changing the resource key, zone or opening date resets the page. A removed event, read-only access or leaving ready state closes the editor. A changed record with the same ID keeps the draft visible for copying and blocks a stale save.
- The editor uses 24-hour local time. Avoid skipped and repeated times during daylight saving changes. An unchanged time keeps its exact original instant.

## States

| State | Story |
| --- | --- |
| Month and day | `Default` |
| Loading | `Loading` |
| Empty schedule | `EmptyFirstUse` |
| Free day | `EmptyDay` |
| Failed load and retry | `ErrorRetry` |
| Long title | `LongText` |
| Selected event in the list | `ListView` |
| Booking that began yesterday | `Overnight` |
| Read-only schedule | `ReadOnly` |
| Booking editor | `EditBooking` |
| Deadline editor | `EditDeadline` |
| New event, including keyboard selection of Deadline and focus back on the title | `NewEvent` |
| Overlap, keyboard focus on the time field and return to Add event after cancellation | `Conflict` |
| Save in progress | `Saving` |
| Save failed with draft intact | `SaveFailed` |
| Resubmit the preserved draft | `SaveRetried` |
| Saved event selected | `Saved` |
