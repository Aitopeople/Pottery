# Grid

Both grid modes resolve containerSpan against the nearest Grid. Place self-alignment and visibility on the frame. Use containerClassName for custom selectors.

Columns can mix counts and CSS tracks across breakpoints. Local grid-cols utilities override matching scopes. Set rowGap and columnGap independently of gap. Use align for the cross axis and justifyItems for inline cell alignment. Responsive values accept { base, md, lg }.

span sets a literal track count on the nearest Grid’s breakpoints. In container mode md and lg are 42rem and 56rem.

Numeric containerSpan uses twelfths rounded up to whole tracks. For example, 6 takes 1, 1 and 2 tracks in a 1/2/3-column grid. Object containerSpan specifies literal counts from 1 to 12. For literal counts through 16 use span. When both are present containerSpan wins.

A column grid for page-level layout: 4 columns by default, 8 from `md`, 12 from `lg`.

Numeric grid-cols utilities use the active column count, even across viewport and container breakpoints. Unknown templates use auto placement for fractions and full width for 12. In container mode, width and flex sizing target the query boundary. Use containerClassName or containerStyle for explicit outer placement.

## Placement and shared lines

Use `columns={{ base: 4, md: 8, lg: 16 }}` to opt into sixteen tracks. The viewport basis follows the theme breakpoints. `container` defaults to 1, 2 and 12 local columns. CSS templates allow other counts and unequal ratios.

`GridItem start` is a one-based logical column line. It follows writing direction. Use `"auto"` to resume normal placement. `span="full"` runs to the last explicit line from the first line or the supplied start. `rowSpan` sets a separate height in rows. All three accept sparse responsive values. Keep start + span − 1 within the active count when implicit tracks are unintended.

`GridItem subgrid` shares the occupied column lines and gap with its children via CSS subgrid. Set a local row gap independently. Numeric shares inside a known subgrid resolve against its own width in tracks. For a CSS-owned unknown width use explicit child spans or full. Use a nested Grid for a different rhythm. See SharedLines.

## Caller decisions

Choose columns and item spans together at each breakpoint. SimpleGrid fits equal cells by available width.

## Usage

- Use for column layout at the page-layout level, where regions span a set number of columns (`GridItem span`).
- For rows of equal-width cards whose column count should follow the available width, use SimpleGrid.
- For a single row or column of elements, use Stack or Flex.
- Use Table for tabular comparisons across rows and columns.

## Variants

`columns` and literal `span` accept 1–16 as a number or `{ base, md, lg }`.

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

- `gap` takes CSS lengths, two-axis CSS shorthand, `spacing.*` token names or `{ base, md, lg }`; the default is `spacing.md`, used for both column and row gaps.
- `section` reads layout.section-gap. `fluid-section` reads spacing.section, which follows viewport width. For local fluid rhythm use a length such as `clamp(8px, 2cqi, 32px)` inside a query container.

```pottery-rules
{
  "Grid": { "gap": "spacing.md" }
}
```

Gap accepts a CSS length or variable alongside responsive presets. Use Grid columns="2fr 3fr" for custom tracks.
