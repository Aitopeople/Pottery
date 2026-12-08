# Meter

Shows the magnitude of a value within a known range: usage against a limit, a score. For tasks in progress, use Progress.

## Usage

- Use for a measurement that stays put until something changes it: monthly sending limit used, storage used, a completeness score.
- Set `min` and `max` when the range isn't 0–100; the value shows as a percentage of that range.
- Always pass `label`: it is the meter's visible and accessible name.
- Use Progress for a task moving toward done. Don't use a meter for a plain count without a maximum: show the number as text.

## Variants

None. The label and the percentage above the bar appear when `label` is set.

## States

- `default` — the bar fills to the value's share of the range and the percentage shows → `Default`
- The meter has a single look: it doesn't turn a warning color near the maximum. If crossing a threshold matters, say so in text next to it.

## Accessibility

- Role: Base UI Meter renders `role="meter"` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and `aria-valuetext` (the formatted percentage).
- Keyboard: none; Meter is not focusable.
- Focus: none.
- Name: `label` renders Base UI `Meter.Label`, which names the meter through `aria-labelledby`. Without `label` the meter has no accessible name, and the component takes no `aria-label`, so don't leave it out.
- `aria-valuetext` is a percentage. When the raw amount matters ("7,200 / 10,000건"), write it in the label or next to the meter.

## Spacing

- `spacing.2xs` between the label row and the track.
- The track is 0.5rem tall, `color.surface.muted`, with `radius.max`; the fill is `color.primary`.
- The label row is `text.body-sm`: the label in `color.fg`, the percentage in `color.fg.subtle`.

```pottery-rules
{
  "Meter": { "gap": "spacing.2xs" }
}
```
