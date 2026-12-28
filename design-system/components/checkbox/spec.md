# Checkbox

`CustomMark` supplies focus and checked cues with `unstyled`. `renderIndicator` receives `indeterminate` and returns a decorative mark. The checkbox retains the accessible state.

Use unstyled and classNames for a custom look. Preserve focus and checked states.

Selects multiple items in a list, or turns a single setting on and off. Use `indeterminate` when only some children of a parent item are selected.

## Caller decisions

Define the option or set represented, its accessible label and the scope of any bulk action. Derive mixed state from that scope.

## Usage

- Use for independent yes/no choices that take effect when the form is saved, such as accepting terms or picking rows in a table.
- For several related options under one question, use CheckboxGroup.
- For a setting that applies the moment it changes, use Switch. When only one option of several may be chosen, use RadioGroup.
- Set `indeterminate` on a parent checkbox while only some of its children are selected; it is a display state, so clear it yourself when all or none are selected.

## Variants

`size` selects sm, md or lg. The md box follows `component.checkbox.size`. Put the label beside the box.

## Narrow screens

Wrap the associated label beside the control. Check that tapping its final line changes the intended option.

## States

- `default` — unchecked: an empty box with a `color.line.strong` border → `Unchecked`
- `checked` — `checked` or `defaultChecked`; the box fills with `color.primary` and shows a `color.on-primary` check mark → `Checked`
- `indeterminate` — `indeterminate`; the same fill with a dash instead of the check, `aria-checked="mixed"` → `Indeterminate`
- `disabled` — `disabled` prop; renders `data-disabled`, 50% opacity, a not-allowed cursor, and leaves the tab order → `Disabled`
- `focus-visible` — focus ring after keyboard focus → `FocusVisible`
- `invalid` — inside an invalid Field the box's border turns `color.danger.fg` (`data-invalid`) → `Invalid`
- There is no hover style.

## Accessibility

- Role: a `<span role="checkbox">` with `aria-checked` (`true`, `false` or `mixed`), plus a hidden `<input type="checkbox">` that carries `name` and `value` into form submission (Base UI Checkbox).
- Keyboard: `Tab` moves focus to it unless it is disabled. `Space` toggles it. `Enter` does not toggle; Base UI submits the enclosing form instead.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only.
- Name: wrap the checkbox and its text in a `<label>` (Base UI links them with `aria-labelledby`), or add an `aria-label` when there is no visible label.
- The check area is 18px, but wrap the label to enlarge the touch target; the whole label then toggles the checkbox (story `WithLabel`).

## Spacing

- The default box is 18px square with `component.checkbox.radius` corners (`radius.sm`); the check icon is 12px.
- `spacing.xs` between checkbox and label (on the wrapping `<label>`, as CheckboxGroupItem does).

```pottery-rules
{
  "Checkbox": { "border-radius": "radius.sm" }
}
```
