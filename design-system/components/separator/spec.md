# Separator

A horizontal or vertical line that divides content.

## Caller decisions

Decide whether the separation conveys structure or is decorative. Prefer spacing within a single group.

## Usage

- Use only when spacing alone can't separate content: between groups in a dense panel, or between inline items such as "Shipping | Payment".
- In most cases the gap of a Stack is enough.
- Don't use it to divide menu items: use the menu's own separator part. For a draggable boundary between panels, use Resizable.

## Variants

- `horizontal` · `vertical` — `orientation`; `horizontal` (full width, 1px tall) is the default, `vertical` stretches to the height of its row → `Both`

## Narrow screens

Adapt orientation to the actual layout. Avoid a stranded vertical line when a row wraps into a column.

## States

- `default` — a horizontal line and a vertical line in a row → `Both`
- Separator has no interactive states.

## Accessibility

- Role: `separator` (Base UI Separator renders a `<div role="separator">` with `aria-orientation`).
- Keyboard: not focusable; it is a static divider.
- Focus: none.
- Name: none needed. Don't rely on the line alone to group content; give each group a heading or label as well.

## Spacing

- Separator adds no margin. Space on either side comes from the parent's `gap` (a Stack or flex row).
- The line is `color.line.default`, 1px thick.

```pottery-rules
{}
```
