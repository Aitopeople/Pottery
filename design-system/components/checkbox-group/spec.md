# Checkbox Group

A labelled list of checkboxes for selecting several values together, such as filters.

## Caller decisions

Name the group and define available values and selection limits. Use RadioGroup for one exclusive value.

## Usage

- Use when people pick any number of options under one question: statuses to show, channels to notify.
- Items stack vertically. Keep labels short and parallel, and keep the list to what fits without scrolling.
- When exactly one option may be chosen, use RadioGroup. For a single on/off choice, use one Checkbox; for a setting that applies at once, use Switch.
- For several toggles in a toolbar, use ToggleGroup with `multiple`.

## Variants

None. CheckboxGroupItem always renders a Checkbox followed by its text; for other layouts compose Checkbox inside CheckboxGroup yourself.
CheckboxGroupItem takes `className` for its label row and passes other Checkbox props (`disabled`, `autoFocus`) on.

## Narrow screens

Use a column when labels wrap unevenly. Associate any limit error with the group and keep it reachable.

## States

- `default` — the values in `defaultValue` (or `value`) are checked → `Default`
- `disabled` — `disabled` on CheckboxGroup disables every item; `disabled` on one CheckboxGroupItem disables only that item. Disabled checkboxes fade to 50% and leave the tab order → `Disabled`
- `focus-visible` — focus ring on a checkbox after keyboard focus → `FocusVisible`
- Each item also has the Checkbox states (checked, unchecked); hover has no style.

## Accessibility

- Role: CheckboxGroup renders `<div role="group">`; each CheckboxGroupItem is a `<label>` wrapping a Checkbox (`role="checkbox"`), so the item text names its checkbox.
- Name the group: `aria-label`, or `aria-labelledby` pointing at the visible question. Inside a form, a Fieldset with a legend also works.
- Keyboard: every checkbox is its own `Tab` stop, in order; disabled ones are skipped. `Space` toggles the focused checkbox. There is no arrow-key navigation.
- Focus: the Checkbox focus ring, `color.focus`, 2px wide with a 2px offset, on `:focus-visible` only.
- The group value is the array of checked item `value`s, reported by `onValueChange`. Give CheckboxGroup a `name` to submit it with a form: every checked item sends its `value` under that name.

## Spacing

- `spacing.xs` between items (CheckboxGroup).
- `spacing.xs` between a checkbox and its text (CheckboxGroupItem); item text is `text.body-sm`.

```pottery-rules
{
  "CheckboxGroup": { "gap": "spacing.xs" },
  "CheckboxGroupItem": { "gap": "spacing.xs" }
}
```
