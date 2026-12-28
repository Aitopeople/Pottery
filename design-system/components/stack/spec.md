# Stack

Set rowGap and columnGap independently of gap. Each axis takes precedence from its first explicit value. Partial maps keep the default below their first breakpoint. Use align for the cross axis and justify for distribution. Responsive values accept { base, md, lg }. The default uses the viewport. With an @container ancestor, respondTo="container" switches at 42rem and 56rem of local width.

Use shrinkChildren for flexible children with long text. Keep a minimum target for actions and check the actual panel width.

Sets the spacing between sibling elements in one place, in one direction. Use child margins for intentional exceptions.

## Caller decisions

Choose direction, gap and whether the sequence can wrap. Use Grid when separate rows need the same column boundaries.

## Usage

- Use for elements in a single column or row with even spacing: form fields, a card's contents, a row of filters.
- `Stack` is a column by default; `HStack` is a row with items centred; `VStack` is a column.
- Between page sections use Section when pages share one rhythm, or the page's own spacing utilities when it sets its own.
- Stack supports reverse directions and space-around. Flex and Wrap are alternatives for rows and wrapping groups.

## Variants

- `column` — Stack and VStack: children top to bottom
- `row` — HStack, or `direction="row"`: children left to right, centred on the cross axis


## Narrow screens

Switch a crowded action row to a wrapped or vertical sequence while preserving the reading and keyboard order.

## States

- `default` — a column at rest → `Column`
- Stack has no interactive states.

## Accessibility

- Role: a plain `<div>` with no role.
- Keyboard: not focusable. Tab and reading order follow the DOM order of the children.
- Focus: no focus style of its own.
- For a group of related controls that needs a name, use Fieldset or ButtonGroup, or add `role="group"` and an `aria-label` to the Stack.

## Spacing

- `gap` accepts spacing steps, layout roles and CSS lengths at each breakpoint. Responsive values use `{ base, md, lg }`.
- The default gap is `spacing.md` for Stack, HStack and VStack.

```pottery-rules
{
  "Stack": { "gap": "spacing.md" },
  "HStack": { "gap": "spacing.md" },
  "VStack": { "gap": "spacing.md" }
}
```

Gap accepts a CSS length or variable alongside responsive presets. Use Grid columns="2fr 3fr" for custom tracks.
