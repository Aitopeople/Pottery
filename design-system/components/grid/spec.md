# Grid

Set rowGap and columnGap independently of gap. Use align for the cross axis and justifyItems for inline cell alignment. Responsive values accept { base, md, lg }.

In container mode, columns and object containerSpan accept base, md (42rem) and lg (56rem) at local widths. Numeric containerSpan keeps the preset behavior.

Grid container uses local width. Pair it with GridItem containerSpan (1–12). Below 42rem items fill one track, from 42rem spans up to six take half, and from 56rem each span uses the twelve-track grid. Use columns and span for viewport sizing.

A column grid for page-level layout: 4 columns by default, 8 from `md`, 12 from `lg`.

## Caller decisions

Choose columns and item spans together at each breakpoint. SimpleGrid fits equal cells by available width.

## Usage

- Use for column layout at the page-layout level, where regions span a set number of columns (`GridItem span`).
- For rows of equal-width cards whose column count should follow the available width, use SimpleGrid.
- For a single row or column of elements, use Stack or Flex.
- Don't use it for tabular data that people compare across rows: use Table or DataTable.

## Variants

None. `columns` sets the column count (1–12), as one number or `{ base, md, lg }`; the default is `{ base: 4, md: 8, lg: 12 }`. `GridItem span` sets how many columns an item covers, as a number (1–12) or `{ base, md, lg }`.

## Narrow screens

Use a responsive span such as `span={{ base: 1, md: 2 }}` with matching columns. An omitted breakpoint inherits the previous value. A span larger than the active column count creates implicit tracks.

## States

- `default` — a 4-column grid that becomes 12 columns from `lg` → `Default`
- Grid has no interactive states.

## Accessibility

- Role: plain `<div>` elements with no role, for both Grid and GridItem. CSS grid adds no table semantics.
- Keyboard: not focusable. Tab and reading order follow the DOM order, not the column placement.
- Focus: no focus style of its own.
- Keep the DOM order the same as the visual order at every breakpoint.

## Spacing

- `gap` takes `spacing.*` token names or `{ base, md, lg }`; the default is `spacing.md`, used for both column and row gaps.
- GridItem has no spacing of its own.

```pottery-rules
{
  "Grid": { "gap": "spacing.md" }
}
```
