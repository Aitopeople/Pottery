# Flex

Set rowGap and columnGap independently of gap. Use align for the cross axis and justify for distribution. Responsive values accept { base, md, lg }. The default uses the viewport. With an @container ancestor, respondTo="container" switches at 42rem and 56rem of local width.

A flex layout with control over direction, alignment, justification and wrapping.

## Caller decisions

Choose axis, distribution, alignment and wrapping. Prefer Stack for a simple sequence and Grid for shared column lines.

## Usage

- Use when Stack is not enough: reversed direction (`row-reverse`, `column-reverse`), space-between or space-around justification.
- If you only need a single direction and spacing, use Stack first.
- To push one element to the far end while the rest stay together, put a Spacer in a Flex or HStack.
- For tags or chips that wrap onto new lines, use Wrap. For columns, use Grid or SimpleGrid.

## Variants

None. The layout comes from props: `direction` (`row` by default, `column`, `row-reverse`, `column-reverse`), `align` (`start`, `center`, `end`, `stretch`, `baseline`), `justify` (`start`, `center`, `end`, `between`, `around`), `wrap`, and `gap`.

## Narrow screens

Allow long content to shrink or wrap before actions collide. Compare the first and last baseline after wrapping.

## States

- `default` — a row justified between both ends → `Between`
- Flex has no interactive states.

## Accessibility

- Role: a plain `<div>` with no role.
- Keyboard: not focusable. Tab order follows the DOM order of the children.
- Focus: no focus style of its own.
- `row-reverse` and `column-reverse` change only the visual order, not the reading or tab order. Don't use them when the order carries meaning; reorder the children in the markup instead.

## Spacing

- `gap` takes `spacing.*` token names or `{ base, md, lg }`. There is no default gap.
- Use `spacing.sm` between controls in a row, as for adjacent buttons.

```pottery-rules
{
  "Flex": { "gap": "spacing.sm" }
}
```
