# Grid

A column grid for page-level layout: 4 columns by default, 8 from `md`, 12 from `lg`.

## Usage

- Use for column layout at the page-layout level, where regions span a set number of columns (`GridItem span`).
- For rows of equal-width cards whose column count should follow the available width, use SimpleGrid.
- For a single row or column of elements, use Stack or Flex.
- Don't use it for tabular data that people compare across rows: use Table or DataTable.

## Variants

None. `columns` sets the column count (1–12), as one number or `{ base, md, lg }`; the default is `{ base: 4, md: 8, lg: 12 }`. `GridItem span` (1–12) sets how many columns an item covers.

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
