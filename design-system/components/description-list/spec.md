# Description list

Use gridClassName on the inner grid and className on the surrounding container. Setting a grid-cols utility in gridClassName replaces automatic column switching.

Terms and their values: the fields of one record, read rather than edited, such as a member's email, plan and joined date. One column, or two once the list itself is wide enough.

## Caller decisions

Define terms, values, their order and missing-value wording. Use Table to compare repeated records across columns.

## Usage

`DescriptionItem` keeps `actions` in its value area. Use `empty` for a local fallback, `span="full"` for length and a Wrap of links when values have distinct destinations.

- One term can describe a group. For several contributors, a DescriptionItem can contain a list or a Wrap of links, each keeping a name with its count. Pass null for an absent group so the empty label remains available.
- Write terms as short nouns ("Email", "Joined"); write values as people read them, through `@/lib/format` for numbers, money and dates.
- Pass nothing for a value that was never entered: it shows a dash, read as "Not provided". Don't write "N/A" or "-" yourself.
- `span="full"` for a long value (an address, a note) that reads badly in half a row.
- Put a MaskedValue in a value for personal data that is hidden until revealed.
- Don't use it for values people edit (a form), for rows people compare or sort (a table), or for a headline number (Stat).

## Variants

- `auto` — `columns="auto"`, the default: one column, two once the list's own width reaches `container.md` (48rem). It follows the space the list gets, not the viewport → `Default`
- `one-column` — `columns={1}`: always stacked, for a narrow card or values that read best one under another → `OneColumn`
- `full-span` — `span="full"` on an item: it takes the whole row in two columns → `FullSpan`

## Narrow screens

Place a wide value below its term when needed. Keep each pair together across wrapped text and optional rows.

## States

- `default` — each term above its value, in one or two columns → `Default`
- `empty-value` — a value of `null`, `undefined` or `""`: a dash in `color.fg.subtle`, read as "Not provided"; `0` is a value and shows → `EmptyValue`
- `long-values` — a long email, a long Korean name with no spaces and a ten-digit amount wrap inside their column → `LongValues`
- DescriptionList has no interactive states.

## Accessibility

- Role: a `<dl>`; each item is a `<div>` holding a `<dt>` (term) and a `<dd>` (value), so screen readers announce a term and its definition. The order on screen is the order read, across the row then down.
- The empty dash is `aria-hidden` and the value is read as `labels.empty` ("Not provided").
- Keyboard: none of its own; controls inside a value (a MaskedValue's button) keep their own.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Not provided"). Pass `labels` with only the entries to change.

## Spacing

- `component.description-list.column-gap` (`spacing.xl`) between columns, `component.description-list.row-gap` (`spacing.md`) between rows, `spacing.3xs` between a term and its value.
- Terms are `text.label-sm` in `color.fg.subtle`; values are `text.body-sm` in `color.fg.default`.

```pottery-rules
{
  "DescriptionList": { "gap": "component.description-list.row-gap", "column-gap": "component.description-list.column-gap" },
  "DescriptionItem": { "gap": "spacing.3xs" }
}
```
