# Number Field

A number input with decrement and increment buttons on either side.

## Caller decisions

Set range, step, unit and rounding policy. Use Input for identifiers with meaningful leading zeros.

## Usage

Pass `locale` and `format` for numeric display. Observe `inputProps.onInput` for the draft text and use `onValueChange` for the parsed number. Use `onValueCommitted` to react when editing finishes. Preserve empty input separately from zero.

- Use for small-range integers such as quantities. For large numbers such as amounts, use Input with inputMode="numeric".
- Set `min` and `max` whenever the value has limits; the buttons and `Home`/`End` respect them.
- For an approximate value picked by feel, use Slider (optionally paired with a Number Field for the exact value).
- Don't use it for codes or identifiers that are only made of digits (postcodes, phone numbers): use Input.

## Variants

None. There is one size (`spacing.control-md` high); `className` goes on the frame around the buttons and the input.

## Narrow screens

Check negative and long localized values between both buttons. Keep the sign, unit and limits accessible.

## States

- `default` — the value from `defaultValue` (or `value`), centred in tabular figures → `Default`
- `disabled` — `disabled` prop: the frame turns `color.surface.muted` with a not-allowed cursor, the value `color.fg.disabled`, the stepper buttons fade to 50% (`data-disabled`), and the input is not focusable and ignores typing → `Disabled`
- `invalid` — inside an invalid Field the frame's border turns `color.danger.fg` (`data-invalid`) → `Invalid`
- `focus-visible` — a `color.focus` ring around the whole frame while the input has focus → `FocusVisible`
- At `min` or `max` the matching stepper button is disabled. Hovering an enabled stepper button shows `color.surface.muted`; it is a pointer interaction, so it has no story.

## Accessibility

- Role: a text `<input>` (`inputMode="numeric"`, `aria-roledescription="Number field"`) between two `<button>`s (Base UI NumberField). The `aria-label` you pass to NumberField goes on the input.
- Keyboard: `Tab` focuses the input; the stepper buttons are not in the tab order. `ArrowUp` and `ArrowDown` change the value by `step`, by `largeStep` (10) with `Shift` and by `smallStep` (0.1) with `Alt`. `Home` and `End` jump to `min` and `max` when they are set. Digits can be typed directly.
- Focus: `color.focus` ring, 2px wide and inset by 1px over the frame border, on `:focus-within` (it also shows after a click into the input).
- Name: give NumberField an `aria-label` that matches the visible label. The stepper buttons are named "Decrease" and "Increase" by default.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Decrease", "Increase", and "Number field", the role screen readers say). Pass `labels` with only the entries to change.
- The − and + signs are inline SVG hidden from screen readers; the buttons are named only by `labels`.

## Spacing

- The frame is `spacing.control-md` high with a `color.line.strong` border and `radius.md` corners.
- The frame fits both buttons and the input by default. Each button uses `component.number-field.button-width`, capped at one third of the available width. The input starts at `component.number-field.input-width` (4.5rem) with `color.line.default` dividers and fills the space between the buttons when the frame width changes.

```pottery-rules
{
  "NumberField": { "height": "spacing.control-md", "border-radius": "radius.md" }
}
```
