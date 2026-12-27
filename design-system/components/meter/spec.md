# Meter

Shows the magnitude of a value within a known range: usage against a limit, a score. For tasks in progress, use Progress.

Use `unstyled` to supply your own visual styles, including visible focus and state cues. Use `classNames` to style individual slots.

## Caller decisions

Set a bounded value, meaningful range and unit. Use Progress for completion of a task.

## Usage

- Use for a measurement that stays put until something changes it: monthly sending limit used, storage used, a completeness score.
- Set `min` and `max` when the range isn't 0–100; the value shows as a percentage of that range.
- When the amounts matter more than the share, pass `valueLabel`: `(value, max) => "8,200 / 10,000"`. Its text takes the percentage's place.
- For usage against a limit, pass `warnAt`, a share of the range from 0 to 1 (`0.8` is 80%). The meter then says when the value is close to the limit or past it. Meter only says how close: what happens at the limit (billed per message, blocked) is a sentence the page writes next to it.
- Always pass `label`: it is the meter's visible and accessible name.
- Use Progress for a task moving toward done. Don't use a meter for a plain count without a maximum: show the number as text.

## Variants

None. The label and the percentage above the bar appear when `label` is set. With a status (see States), the value and the status words show even without `label`.

## Narrow screens

Let the label wrap while keeping the value and unit readable. Include an equivalent text value at high contrast.

## States

- `default` — the bar fills to the value's share of the range and the percentage shows → `Default`
- `value-label` — `valueLabel` text in place of the percentage → `ValueLabel`
- `near` — with `warnAt`, the value's share of the range, `(value - min) / (max - min)`, is at least `warnAt`: `labels.near` ("Close to the limit") follows the value in `color.warning.fg`, the fill is `color.warning.default`, and the root has `data-status="near"` → `NearLimit`
- `over` — with `warnAt`, `value` is above `max`: `labels.over` ("Over the limit") follows the value in `color.danger.fg`, the fill is `color.danger.default`, and the root has `data-status="over"`. The bar stays full → `OverLimit`
- Without `warnAt` the meter has a single look and no status: it doesn't turn a warning color near the maximum, and the root has no `data-status`. If crossing a threshold matters there, say so in text next to it.

## Accessibility

- Role: Base UI Meter renders `role="meter"` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and `aria-valuetext` (the formatted percentage).
- Keyboard: none; Meter is not focusable.
- Focus: none.
- Name: `label` renders Base UI `Meter.Label`, which names the meter through `aria-labelledby`. Without a visible `label`, pass `aria-label` → `BarOnly`; one of the two is needed.
- `aria-valuetext` is the percentage, or the `valueLabel` text when there is one ("8,200 / 10,000"). Past `max`, `aria-valuenow` stays at `max`, and without `valueLabel` the percentage reads 100%: pass `valueLabel` where the amount over matters.
- A status is never color alone: its words are always shown after the value, and they are added to `aria-valuetext` ("8,200 / 10,000, Close to the limit"), because assistive tech reads a meter's value, not the text inside it. Both fills keep 3:1 against the track.
- The words come from `labels`, e.g. `labels={{ near: "한도에 가까워요", over: "한도를 넘었어요" }}`.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Close to the limit", "Over the limit"). Pass `labels` with only the entries to change.

## Spacing

- `spacing.2xs` between the label row and the track.
- The track is 0.5rem tall, `color.surface.muted`, with `radius.max`; the fill is `color.primary`, or `color.warning.default` when `near` and `color.danger.default` when `over`.
- The label row is `text.body-sm`: the label in `color.fg`, the percentage in `color.fg.subtle`.
- With a status, `spacing.xs` between the value and the status words, and at least `spacing.sm` between the label and the value; where they don't fit on one line, the value and the words move below the label, at the end of the row.

```pottery-rules
{
  "Meter": { "gap": "spacing.2xs" }
}
```
