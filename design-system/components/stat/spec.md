# Stat

For shared rows use individual gap-x and gap-y utilities. Mixed children and two-value gap utilities keep independent flow.

Choose textAlign or style label, value, change and hint via classNames. StatGroup defaults to independent heights. Use align="compare" to share tracks and gridClassName for layout. For comparisons, gridClassName spaces rows of metrics. Each Stat owns its internal gap.

Stat displays a numeric measure with an optional comparison and hint. StatGroup arranges related measures in the order supplied.

## Usage

Use `labels.vsPrevious` for the comparison period, `missingValue` for absent data and `visual` for optional content such as a Sparkline. Supply a meaningful accessible name for a chart. No chart dependency is required.

- Use Stat alone or in a named group when a numeric value needs a label. Use Meter or Progress for progress toward a target, and a chart for a series.
- Pass a raw number or `null`. Built-in formats use the PotteryProvider's language, or `locale`. `percent` takes percentage points (2.4 displays as 2.4%).

## Caller decisions

- Choose the measure, label, placement and precision. A custom `format(value, locale)` returns text with the unit. It also receives the absolute difference and zero for rounding. Let Stat add the change sign.
- Compare like units. Supply `previous` only when a baseline exists. Name it in `labels.vsPrevious` or `hint`. Choose `goodWhen` for the meaning of the change. The default is `"neutral"`. Use `"neutral"` when neither direction is better.
- Choose the number and order of measures. If users need to compare many values by row and column, consider a table.

## Variants

- `number` — `format="number"`, the default: grouped digits, "1,204" → `Formats`
- `compact` — `format="compact"`: shortened, "128.34만" in Korean, "1.3M" in English → `Formats`
- `currency` — `format="currency"`: "48,200,000원" in Korean, "₩48,200,000" in English; `currency="USD"` changes the currency → `Formats`
- `percent` — `format="percent"`: percentage points with one decimal at most, "2.4%"; its change is written in points ("−0.5%p", "−0.5 pp") → `Formats`
- `custom-unit` — supply a formatter for a measure such as response time in milliseconds → `CustomUnit`

## Narrow screens

In compare mode StatGroup shares label, value, change and hint positions per visual row. Test unequal labels, negative amounts and absent comparisons. A single column uses only the slots present.

## States

- `default` — label, value, the change in words with its sign, and an optional hint → `Default`
- `missing` — `value={null}` or a non-finite number shows a dash on screen, "No data" for screen readers, and no change → `Missing`
- `no-previous` — no `previous`: the number without a change line → `NoPrevious`
- `good-when-down` — `goodWhen="down"`: a fall is in `color.success.fg`, a rise in `color.danger.fg` → `GoodWhenDown`
- `good-when-neutral` — `goodWhen="neutral"`: the signed change is in `color.fg.subtle` whichever way it goes → `GoodWhenNeutral`
- `no-change` — the same value, or a difference the format rounds to zero: "No change" in `color.fg.subtle`, never "+0" → `NoChange`
- `large-number` — a long number in full wraps inside its column instead of overflowing, the change's sign staying with its amount; `compact` keeps it on one line → `LargeNumber`
- Stat has no interactive states.

## Accessibility

- Role: Stat is plain text in a `<div>`, read in order: label, value, change, hint. StatGroup is a `<section>` named by its `label` (`aria-label`), so it is a region landmark; name it for the shared context.
- The change is never colour alone: it is written as words and a signed amount, the same on screen and for screen readers, "vs previous +₩3,600,000" or, in Korean, "이전 대비 +3,600,000원". A fall uses the minus sign (−, U+2212), which most screen readers read as "minus". A word joiner keeps the sign on the same line as the amount.
- The tone says whether the change is good news; it adds to the sign and the label, which already say what moved and which way. Pick labels that make the good direction obvious ("Refund rate", "Late shipments").
- A missing value shows a dash hidden from screen readers (`aria-hidden`) and is read as "No data".
- Keyboard: none; Stat is not focusable. Focus: no focus style of its own.
- Built-in text: "No change", "vs previous" and "No data", or "변화 없음", "이전 대비" and "값 없음" in Korean. Pass `labels` with only the entries to change, e.g. `labels={{ vsPrevious: "vs last week" }}`.
- Numbers use tabular figures, so values line up when they update.

## Spacing

- Stat: `component.stat.gap` (`spacing.3xs`) between label, value, change and hint. The value is `text.numeric` semibold in `color.fg.default`; the label, change and hint are `text.label-sm` in `color.fg.subtle`, with the signed amount in the tone colour.
- StatGroup uses `spacing.lg` between measures. Columns share the row with a minimum of 11rem or the available width, whichever is smaller.

```pottery-rules
{
  "Stat": { "gap": "component.stat.gap" },
  "StatGroup": { "gap": "spacing.lg" }
}
```
