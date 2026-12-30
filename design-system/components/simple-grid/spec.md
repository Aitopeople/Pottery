# SimpleGrid

minChildWidth accepts sm, md, lg or a CSS length such as 280px, 18rem or var(--tile). The minimum never exceeds the available width.

Set rowGap and columnGap independently of gap. Use align for the cross axis and justifyItems for inline cell alignment. Responsive values accept { base, md, lg }. The default uses the viewport. With an @container ancestor, respondTo="container" switches at 42rem and 56rem of local width.

Lays out equal-width cells, such as a list of cards. The number of columns changes with the available width.

The default `repeat="auto-fill"` reserves empty columns when the entire collection is sparse. `repeat="auto-fit"` collapses those columns and distributes free space across occupied tracks. An incomplete final row still follows the occupied columns above it. Both modes cap the minimum at 100%. See SparseTracks.

## Caller decisions

For top-to-bottom flow use columnWidth instead of grid tracks. CSS columns use columnGap and child margins for vertical rhythm. Preserve meaningful reading order.

Choose a minimum usable cell width and the gap. Use Grid for explicit spans and CardGroup for aligned card sections.

## Usage

- Use for repeated items of the same kind: cards, stat tiles, thumbnails. Cells fill each row and wrap; there are no breakpoints to manage.
- For page-level layout where regions span a set number of columns, use Grid.
- For tags or chips of different widths, use Wrap.

## Variants

- `sm` · `md` · `lg` — minimum cell width from `minChildWidth` (12rem, 16rem, 22rem), capped at the container width. `md` is the default → `MinChildWidths`

## Narrow screens

Test immediately above and below the column transition. A wide child or long word must fit the one-column case.

## States

- `default` — a row of cards at the `sm` minimum width → `Cards`
- SimpleGrid has no interactive states. With no items it renders an empty box; show Empty instead.

## Accessibility

- Role: a plain `<div>` with no role. When the cells form a list whose length matters to screen reader users, add `role="list"` to SimpleGrid and `role="listitem"` to each cell.
- Keyboard: not focusable. Tab and reading order follow the DOM order, left to right, then row by row.
- Focus: no focus style of its own.

## Spacing

- `gap` takes `spacing.*` token names or `{ base, md, lg }`; the default is `spacing.md`, used for both column and row gaps.
- Cell padding belongs to the cell (Card uses `spacing.lg`).

```pottery-rules
{
  "SimpleGrid": { "gap": "spacing.md" }
}
```
