# Wrap

Set rowGap and columnGap independently of gap. Use align for the cross axis and justify for distribution. Responsive values accept { base, md, lg }. The default uses the viewport. With an @container ancestor, respondTo="container" switches at 42rem and 56rem of local width.

A horizontal layout that wraps onto new lines when it runs out of width. Used for tags and button groups.

## Caller decisions

Choose the items, gap and distribution across lines. For aligned columns use Grid and for one direction use Stack.

## Usage

- Use for tag or chip lists whose count changes, and for groups of small buttons that may not fit on one line.
- By default, items are centred vertically on each line.
- A direct child is the unit that moves. Keep a name and its count in the same child when they belong together. Set rowGap and columnGap separately if useful. Let a long name break inside the child.
- For a single row that should not wrap, use HStack. For equal-width cells, use SimpleGrid.

## Variants

Choose direction, alignment, justification and separate row and column gaps.

## Narrow screens

Check one remaining item and a single item wider than the row. Preserve DOM order and avoid a horizontal document scrollbar.

## States

- `default` — a set of tags wrapping in a narrow box → `Tags`
- Wrap has no interactive states.

## Accessibility

- Role: a plain `<div>` with no role.
- Keyboard: not focusable. Tab and reading order follow the DOM order, line by line.
- Focus: no focus style of its own.
- When the items are a list (filter tags, selected values), add `role="list"` to Wrap and `role="listitem"` to each item so screen readers announce the count.

## Spacing

- `gap` takes `spacing.*` token names or `{ base, md, lg }`; the default is `spacing.xs`, between items and between lines.

```pottery-rules
{
  "Wrap": { "gap": "spacing.xs" }
}
```
