# Progress

Shows how far a task with an end has progressed. For fixed measurements (capacity, score), use Meter.

Use `unstyled` to supply your own visual styles, including visible focus and state cues. Use `classNames` to style individual slots.

## Caller decisions

Choose the task name and whether completion is known. Use Meter for a value that does not represent work completed.

## Usage

Set max and formatValue for real units. Attach status and statusText to explain an active, successful or failed operation. Use null while the amount is unknown.

- Use for a task that runs for a while and reports how far it has got: uploading files, printing invoices in bulk, importing rows.
- Always pass `label`: it is the bar's visible and accessible name, and the percentage shows next to it.
- Pass `value={null}` while the amount is not known yet; switch to a number as soon as it is.
- Use Meter for a value within a range that isn't a task (storage used, a score). Use Spinner for a short wait with no measurable progress.

## Variants

None. The label and the percentage above the bar appear when `label` is set.

## Narrow screens

Keep the task label and completion text available when the track narrows. Test unknown, zero and complete separately.

## States

- `default` — determinate: the bar fills to `value` percent and the percentage shows → `Default`
- `indeterminate` — `value={null}`: a third of the track slides across it (`animate.progress`); with reduced motion the whole track fills at 50% opacity instead. No percentage, so it can't be mistaken for 0% → `Indeterminate`
- `complete` — `value` at the maximum (100): Base UI sets `data-complete` → `Complete`

## Accessibility

- Role: Base UI Progress renders `role="progressbar"` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and `aria-valuetext` (the formatted percentage). Indeterminate omits `aria-valuenow` and reads "indeterminate progress".
- Keyboard: none; Progress is not focusable.
- Focus: none.
- Name: `label` renders Base UI `Progress.Label`, which names the bar through `aria-labelledby`. Without a visible `label`, pass `aria-label` → `BarOnly`; one of the two is needed.
- Progress changes are not announced as they happen. When the task finishes, say so in a `role="status"` region or a Toast.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language (an indeterminate bar reads "Indeterminate progress" through `aria-valuetext`). Pass `labels` with only the entries to change.

## Spacing

- `spacing.2xs` between the label row and the track.
- The track is 0.5rem tall, `color.surface.muted`, with `radius.max`; the fill is `color.primary`.
- The label row is `text.body-sm`: the label in `color.fg`, the percentage in `color.fg.subtle`.

```pottery-rules
{
  "Progress": { "gap": "spacing.2xs" }
}
```
