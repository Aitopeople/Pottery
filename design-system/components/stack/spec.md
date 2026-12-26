# Stack

Use shrinkChildren for flexible children with long text. Keep a minimum target for actions and check the actual panel width.

Sets the spacing between sibling elements in one place, in one direction. Don't put margins on the children.

## Caller decisions

Choose direction, gap and whether the sequence can wrap. Use Grid when separate rows need the same column boundaries.

## Usage

- Use for elements in a single column or row with even spacing: form fields, a card's contents, a row of filters.
- `Stack` is a column by default; `HStack` is a row with items centred; `VStack` is a column.
- Between page sections use Section when pages share one rhythm, or the page's own spacing utilities when it sets its own.
- For reversed direction or space-around justification, use Flex. For tags or chips that wrap, use Wrap.

## Variants

- `column` — Stack and VStack: children top to bottom
- `row` — HStack, or `direction="row"`: children left to right, centred on the cross axis

Alignment (`align`, `justify`) and `wrap` adjust a stack without changing its look enough to need their own story.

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

- `gap` accepts only `spacing` token names. Responsive values use `{ base, md, lg }`.
- The default gap is `spacing.md` for Stack, HStack and VStack.

```pottery-rules
{
  "Stack": { "gap": "spacing.md" },
  "HStack": { "gap": "spacing.md" },
  "VStack": { "gap": "spacing.md" }
}
```
