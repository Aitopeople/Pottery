# Slider

Picks a value in a range by dragging a thumb along a track.

## Usage

- Use when an approximate range matters more than an exact value, such as a discount rate or volume. If an exact value is needed, pair it with a Number Field.
- Show the current value next to the slider (or in the label) when people need to read it.
- Set `min`, `max` and `step` to the values that make sense; the default range is 0–100 in steps of 1.
- For entering an exact number, use Number Field or Input alone. Slider shows a single thumb; it does not pick a range between two values.

## Variants

None. The slider is horizontal and fills its container's width; constrain it with `className` (for example `max-w-…`).

## States

- `default` — the thumb sits at `defaultValue` (or `value`), with the filled part of the track in `color.primary` → `Default`
- `disabled` — `disabled` prop; renders `data-disabled` at 50% opacity, ignores pointer and keyboard input, and leaves the tab order → `Disabled`
- `focus-visible` — focus ring around the thumb after keyboard focus → `FocusVisible`
- Dragging sets `data-dragging` on the thumb; there is no hover or dragging style.

## Accessibility

- Role: the thumb holds a visually hidden `<input type="range">` (role `slider`) with `aria-valuenow`, `min` and `max` (Base UI Slider). The `aria-label` you pass to Slider goes on that input.
- Keyboard: `Tab` moves focus to the thumb. `ArrowRight`/`ArrowUp` raise and `ArrowLeft`/`ArrowDown` lower the value by `step`; with `Shift`, and with `PageUp`/`PageDown`, by `largeStep` (10 by default). `Home` and `End` jump to `min` and `max`.
- Focus: `color.focus` ring, 2px wide with a 2px offset, around the thumb while its input has `:focus-visible`.
- Name: give Slider an `aria-label` that matches the visible label; the wrapper forwards only `aria-label` to the thumb's input. When the number alone is unclear (a percentage, a currency), pass `format` (`Intl.NumberFormat` options) to Slider; Base UI then announces the formatted value as `aria-valuetext`.

## Spacing

- The control row is `spacing.control-sm` high, so the thumb has room for pointer and touch.
- The track is 6px high with `radius.max` ends in `color.surface.muted`; the thumb is 18px, `radius.max`, with a 2px `color.primary` border and `shadow.sm`.

```pottery-rules
{
  "Slider": { "height": "spacing.control-sm" }
}
```
