# Slider

Picks a value in a range by dragging a thumb along a track.

## Caller decisions

Set bounds, step, unit and the accessible value. Use NumberField when precise entry matters.

## Usage

Use `labels.thumb` for endpoint names, `getAriaValueText` for spoken units and `marks` for non-interactive annotations. A NumberField can share one controlled value per endpoint. Keep typing drafts local until they produce a valid value.

- Use when an approximate range matters more than an exact value, such as a discount rate or volume. If an exact value is needed, pair it with a Number Field.
- Show the current value next to the slider (or in the label) when people need to read it.
- Set `min`, `max` and `step` to the values that make sense; the default range is 0–100 in steps of 1.
- For entering an exact number, use Number Field or Input alone. For a range, pass two values (`defaultValue={[20, 60]}`): Slider draws one thumb per value.

## Variants

The slider is horizontal and fills its container's width; constrain it with `className` (for example `max-w-…`).
- `vertical` — `orientation="vertical"`: an upright track with the lowest value at the bottom. It is at least 8rem tall; set a larger height with `className` (for example `h-…`) → `Vertical`
- `range` — two values, two thumbs; the fill runs between them → `Range`

## Narrow screens

Preserve room for both extremes and thumb targets. Confirm that scrolling beside the track still works and keys can reach both ends.

## States

- `default` — the thumb sits at `defaultValue` (or `value`), with the filled part of the track in `color.primary` → `Default`
- `disabled` — `disabled` prop; renders `data-disabled` at 50% opacity, ignores pointer and keyboard input, and leaves the tab order → `Disabled`
- `focus-visible` — focus ring around the thumb after keyboard focus → `FocusVisible`
- Dragging sets `data-dragging` on the thumb; there is no hover or dragging style.

## Accessibility

- Role: the thumb holds a visually hidden `<input type="range">` (role `slider`) with `aria-valuenow`, `min` and `max` (Base UI Slider). The `aria-label` you pass to Slider goes on that input.
- Keyboard: `Tab` moves focus to the thumb. `ArrowRight`/`ArrowUp` raise and `ArrowLeft`/`ArrowDown` lower the value by `step`; with `Shift`, and with `PageUp`/`PageDown`, by `largeStep` (10 by default). `Home` and `End` jump to `min` and `max`.
- Focus: `color.focus` ring, 2px wide with a 2px offset, around the thumb while its input has `:focus-visible`.
- Name: give Slider an `aria-label` that matches the visible label; the wrapper forwards only `aria-label` to the thumb's input. In a range each thumb is named from it by `labels.thumb` ("Price, minimum", "Price, maximum"). When the number alone is unclear (a percentage, a currency), pass `format` (`Intl.NumberFormat` options) to Slider; Base UI then announces the formatted value as `aria-valuetext`.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language (the thumb names of a range, "Price, minimum"). Pass `labels` with only the entries to change.

## Spacing

- The control row is `spacing.control-sm` high, so the thumb has room for pointer and touch.
- When vertical, the control is `spacing.control-sm` wide instead.
- The track is 6px high with `radius.max` ends in `color.surface.muted`; the thumb is 18px, `radius.max`, with a 2px `color.primary` border and `shadow.sm`.

```pottery-rules
{
  "Slider": { "height": "spacing.control-sm" }
}
```
