# Skeleton

Previews the shape of the content being loaded. With reduced motion turned on, it does not pulse.

## Caller decisions

Choose the known geometry of pending content and the loading announcement. Use Spinner for an action with no predictable shape.

## Usage

- Use while content whose layout you know is loading: list rows, cards, table cells. Match the size and shape of the real content so nothing jumps when it arrives.
- Size each block with `className` (`h-…`, `w-…`); pass `shape="circle"` for an avatar instead of a `rounded-…` class.
- Use Spinner when you don't know the shape, or for a short wait after an action (saving). Use Progress when you know how far along the task is.
- Don't leave skeletons up when loading fails: replace them with Alert or Empty.

## Variants

`shape` takes `rect` or `circle`. For text, set `line` to `label-sm`, `body-sm`, `body-md`, `section-title` or `numeric` and specify only a width. This reserves one line of the role even when text is enlarged. Stack two blocks for two lines.

## Narrow screens

Match loading and ready padding, typography, columns and outer gaps at the same width. Compare the first content point and next section.

## States

- `default` — a row of placeholder blocks, pulsing with `animate.pulse` → `Row`
- With `prefers-reduced-motion: reduce`, the pulse stops and the blocks stay still; this follows the system setting, so it has no story.

## Accessibility

- Role: a `<div>` with `aria-hidden`, so screen readers skip it.
- Keyboard: none; Skeleton is not focusable.
- Focus: none.
- Name: none. Tell assistive technology that the region is loading: set `aria-busy="true"` on the container being filled and clear it when the content arrives, or show a Spinner (which has `role="status"`) once for the whole region.

## Spacing

- Corner radius is `radius.md` by default; the color is `color.surface.muted`.
- Width and height come from the caller. Lay the blocks out with the same gaps as the real content (`spacing.xs` between text lines, `spacing.sm` between an avatar and text in the example).

```pottery-rules
{
  "Skeleton": { "border-radius": "radius.md" }
}
```
