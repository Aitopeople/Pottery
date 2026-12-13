# Stat

A headline number written from a raw value and a format, with the change from the period before and which direction is good news. StatGroup lays out a strip of them.

## Usage

- Use for the few numbers a page leads with (revenue, orders, a refund rate), in a StatGroup at the top of a dashboard or above a list.
- Pass the raw number and a `format`, never a formatted string: Stat writes it in the reader's language through `@/lib/format`. `percent` takes percentage points (2.4 is 2.4%).
- Pass `previous` only when it is the same measure, in the same unit, for the period before. Say which period in the StatGroup's `label` or in `hint`.
- Set `goodWhen` on every Stat whose good direction is not up: `"down"` for refunds, late shipments, errors; `"neutral"` when neither direction is news on its own.
- Don't use it for progress toward a target (Meter or Progress), a trend over time (Chart), or a value in a table cell.
- Up to six in a StatGroup. More numbers than that belong in a table.

## Variants

- `number` — `format="number"`, the default: grouped digits, "1,204" → `Formats`
- `compact` — `format="compact"`: shortened, "128.34만" in Korean, "1.3M" in English → `Formats`
- `currency` — `format="currency"`: "48,200,000원" in Korean, "₩48,200,000" in English; `currency="USD"` changes the currency → `Formats`
- `percent` — `format="percent"`: percentage points with one decimal at most, "2.4%"; its change is written in points ("−0.5%p", "−0.5 pp") → `Formats`

## States

- `default` — label, value, the change in words with its sign, and an optional hint → `Default`
- `missing` — `value={null}`: a dash on screen, "No data" for screen readers, and no change → `Missing`
- `no-previous` — no `previous`: the number without a change line → `NoPrevious`
- `good-when-down` — `goodWhen="down"`: a fall is in `color.success.fg`, a rise in `color.danger.fg` → `GoodWhenDown`
- `good-when-neutral` — `goodWhen="neutral"`: the signed change is in `color.fg.subtle` whichever way it goes → `GoodWhenNeutral`
- `no-change` — the same value, or a difference the format rounds to zero: "No change" in `color.fg.subtle`, never "+0" → `NoChange`
- `large-number` — a long number in full wraps inside its column instead of overflowing, the change's sign staying with its amount; `compact` keeps it on one line → `LargeNumber`
- Stat has no interactive states.

## Accessibility

- Role: Stat is plain text in a `<div>`, read in order: label, value, change, hint. StatGroup is a `<section>` named by its `label` (`aria-label`), so it is a region landmark; name it for the period, such as "This month".
- The change is never colour alone: it is written as words and a signed amount, the same on screen and for screen readers, "vs previous +₩3,600,000" or, with Korean labels, "이전 대비 +3,600,000원". A fall uses the minus sign (−, U+2212), which most screen readers read as "minus". A word joiner keeps the sign on the same line as the amount.
- The tone says whether the change is good news; it adds to the sign and the label, which already say what moved and which way. Pick labels that make the good direction obvious ("Refund rate", "Late shipments").
- A missing value shows a dash hidden from screen readers (`aria-hidden`) and is read as "No data".
- Keyboard: none; Stat is not focusable. Focus: no focus style of its own.
- Built-in text: English by default (`No change`, `vs previous`, `No data`); pass `labels` with only the entries to change, e.g. `labels={{ noChange: "이전과 같음", vsPrevious: "이전 대비", missing: "값 없음" }}`.
- Numbers use tabular figures, so values line up when they update.

## Spacing

- Stat: `component.stat.gap` (`spacing.3xs`) between label, value, change and hint. The value is `text.heading-md` semibold in `color.fg.default`; the label, change and hint are `text.label-sm` in `color.fg.subtle`, with the signed amount in the tone colour.
- StatGroup: `spacing.lg` between Stats, in columns at least 11rem wide that share the row: one or two on a phone, up to six on a wide page. A page never sizes Stats itself.

```pottery-rules
{
  "Stat": { "gap": "component.stat.gap" },
  "StatGroup": { "gap": "spacing.lg" }
}
```
