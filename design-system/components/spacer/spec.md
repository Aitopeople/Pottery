# Spacer

Fills the leftover space in a flex container, pushing the siblings after it to the far end.

## Caller decisions

Choose which actions should separate on a flex line. Use Stack gap for constant spacing.

## Usage

- Use to push just one element (or the elements after it) to the far end of a toolbar or header row, while the rest stay together.
- It only works inside a flex container (Flex, Stack, HStack or a `flex` row).
- To spread everything between both ends, use Flex `justify="between"`.
- Don't use it for fixed spacing between two elements: set `gap` on the parent.

## Variants

None. Spacer takes no props.

## Narrow screens

Let the spacer collapse before content is squeezed. Remove it when a wrapped line would contain only the spacer.

## States

- `default` — a count on the left and a button pushed to the right → `Default`
- Spacer has no interactive states.

## Accessibility

- Role: a `<div>` with `aria-hidden`, so assistive technology skips it.
- Keyboard: not focusable. It changes only the visual position; tab and reading order stay the DOM order.
- Focus: none.

## Spacing

- Spacer has no size of its own: it grows to fill the free space (`flex-1`). The parent's `gap` still applies on both sides of it.

```pottery-rules
{}
```
