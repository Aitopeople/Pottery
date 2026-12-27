# Switch

Use unstyled and classNames for a custom look. Preserve focus and checked states.

Turns a single setting on or off, and the change applies immediately.

## Caller decisions

Choose the setting, immediate effect and failure behavior. Use Checkbox for a choice applied on form submission.

## Usage

- Use only for settings that apply as soon as they are toggled. For values that take effect after pressing a save button, use Checkbox.
- Label the setting, not the action: "Auto-print invoices", not "Turn on auto-print". The switch itself shows on or off.
- If applying the setting can fail or take time, show the result next to it (inline status or Toast) and revert the switch on failure.
- To choose between two named options (such as monthly and yearly), use RadioGroup or ToggleGroup.

## Variants

`size` selects sm, md or lg. At md the track fits two widths of `component.switch.thumb-size` plus padding.

## Narrow screens

Keep the switch close to its label, even with a long explanation. Test a failed update without changing the label or moving focus.

## States

- `default` — off: a `color.line.strong` track with the thumb on the start side → `Off`
- `checked` — on: the track turns `color.primary` and the thumb slides to the end side → `On`
- `disabled` — `disabled` prop; renders `data-disabled`, 50% opacity, and leaves the tab order → `Disabled`
- `focus-visible` — focus ring after keyboard focus → `FocusVisible`
- `invalid` — inside an invalid Field a 1px `color.danger.fg` ring surrounds the track (`data-invalid`); the track has no visible border → `Invalid`
- There is no hover style.

## Accessibility

- Role: a `<span role="switch">` with `aria-checked`, plus a hidden `<input type="checkbox">` for form submission (Base UI Switch).
- Keyboard: `Tab` moves focus to it unless it is disabled. `Space` and `Enter` both toggle it.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only.
- Name: give it an `aria-label`, or wrap it with its visible text in a `<label>`. Don't put "on"/"off" in the name; `aria-checked` already says it.

## Spacing

- The default track is 20px high and 36px wide, `radius.max`, with `spacing.3xs` of padding around the 16px thumb (`shadow.sm`). Transparent borders above and below the track extend the target to at least `spacing.lg` high. The thumb moves 16px to the right in LTR and to the left in RTL when checked.

```pottery-rules
{
  "Switch": { "padding": "spacing.3xs" }
}
```
