# Label

Names an input control with visible text.

## Caller decisions

Choose the visible name and its control. Use Field to also associate help and errors.

## Usage

- Use for a control that is not inside a Field: a NativeSelect, a Switch row, a custom control. Link it with `htmlFor` pointing at the control's `id`, or wrap the control in the Label.
- Inside a Field, use FieldLabel instead: it links itself to the control and to the Field's state.
- Place it above the input control, or to the right of a checkbox or switch. Keep it a short noun ("주문번호"), not a sentence or an instruction.
- Don't use it as a heading for a group of controls: use FieldsetLegend.

## Variants

None. One style: `text.field-label`, medium weight, `color.fg.default`.

## Narrow screens

Keep the full label and target associated after wrapping. Tap the last line and check the resulting focus or selection.

## States

- `default` — the label text → `Default`
- Label has no disabled or invalid style of its own; the control shows its state.

## Accessibility

- Role: native `<label>`. With `htmlFor` (or a wrapped control) it gives the control its accessible name, and clicking it focuses or toggles the control.
- Keyboard: Label takes no focus and adds no keys.
- Focus: none; the labelled control shows its own focus ring.
- Name: the text is the name of the control. If the control already has an `aria-label`, the visible label text must appear in it (WCAG 2.5.3). The text is not selectable (`select-none`), so clicking it twice doesn't select it.

## Spacing

- Label adds no padding or margin. Above a control, leave `spacing.2xs` between them, the same gap Field uses. Label has no spacing of its own, so it has no rule; Field's `gap` rule covers the space above a control.

```pottery-rules
{}
```
