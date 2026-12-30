# Timeline

What happened to one record, newest first: who did what, and when. A marker and a line tie the events together.

## Caller decisions

Decide event order, timestamps, actor names and detail access. Use Stepper for stages of one unfinished task.

## Usage

Use `order="newest"` (default), `"oldest"` or `"given"`. Null or missing `time` can show `unknownTime` without inventing an instant. Undated events follow sorted dates. Use `timeZone` per event if needed.

- Use it on a detail page for a record's history: an account's changes, an order's steps, a request's replies.
- Pass a valid `Date` or millisecond timestamp to `time`. Events are written in the PotteryProvider's language and time zone (`timeZone` on an item overrides it), newest first. Ties keep their input order. An invalid timestamp leaves the event at the end without a time.
- Write each event as a sentence about what happened ("Changed the plan from Free to Pro"), and `actor` as who did it: a person, a team, or "System".
- Give the list a `label` that says whose history it is ("Account history").
- Pass `empty` (or `labels.empty`) to say what the page means by no history yet.
- Don't use it for steps still to come (Stepper), live progress (Trace), or a long log people filter and search (a table).
- The time leaves out the year; for history older than a year, say the year in the event or keep the list to this year.

## Variants

- `no-actor` — an item without `actor`: the time alone, for automatic events → `NoActor`

## Narrow screens

Anchor a marker to the first line of each event. Wrap the timestamp and actor without crossing the connecting line.

## States

- `default` — events newest first, each with who, when and what → `Default`
- `sorted-by-time` — items given oldest first still show newest first → `SortedByTime`
- `long-content` — a long event and a long Korean name with no spaces wrap beside the marker → `LongContent`
- `empty` — no items: a line that says so in `color.fg.subtle`, instead of an empty list → `Empty`
- Timeline has no interactive states.

## Accessibility

- Role: an `<ol>` named by `label` (`aria-label`); each event is an `<li>`. The chosen order is the sequence, newest first by default, so the marker and the line are decorative (`aria-hidden`).
- The time is a `<time>` with an ISO `datetime` attribute, read as written on screen.
- Keyboard: none of its own; a link or button inside an event keeps its own.
- Built-in text: "No activity yet", or "아직 기록이 없어요" in Korean. Change it with `labels={{ empty }}`.

## Spacing

- `spacing.sm` between the marker column and the content; `component.timeline.event-gap` (`spacing.lg`) between events; `spacing.3xs` between the who-and-when line and the event.
- The marker is a `spacing.xs` dot in `color.primary.default`, `spacing.2xs` from the top; the line is `color.line.default`.
- Who is `text.label-sm` medium in `color.fg.default`, the time `text.label-sm` in `color.fg.subtle`, the event `text.body-sm` in `color.fg.default`.

```pottery-rules
{
  "TimelineItem": { "column-gap": "spacing.sm", "padding-bottom": "component.timeline.event-gap" }
}
```
