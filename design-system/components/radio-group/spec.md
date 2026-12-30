# Radio Group

Picks exactly one option from a short list that stays visible.

## Caller decisions

Optional `Rating` (`--with rating`) · Choose a labeled rating with a caller-defined scale. Use `--with only:rating` to install it on its own.

Name the question and define exclusive options and the initial value. Use CheckboxGroup for independent choices.

## Usage

- Use when there are 2–4 options and all of them should be visible. For 5 or more, use Select.
- Preselect the most common or safest option when there is one. Once an option is chosen, the group cannot be emptied again.
- When several options may be chosen, use CheckboxGroup. For one on/off setting, use Switch or Checkbox.
- To switch views or modes outside a form, use ToggleGroup.

## Variants

None. Items stack vertically; each RadioGroupItem renders the radio followed by its label text.

## Narrow screens

Stack wrapping labels and preserve arrow-key order. A tap on the text must choose its own option.

## States

- `default` — the option in `defaultValue` (or `value`) is checked → `Default`
- `checked` — the radio's border turns `color.primary` and an 8px `color.primary` dot appears → `Default`
- `disabled` — `disabled` on RadioGroup disables every option, `disabled` on one RadioGroupItem only that option (as `Default` shows). Disabled radios fade to 50% and are skipped by the arrow keys → `Disabled`
- `focus-visible` — focus ring on the radio after keyboard focus → `FocusVisible`
- `invalid` — inside an invalid Field each radio's border turns `color.danger.fg` (`data-invalid`) → `Invalid`
- There is no hover style.

## Accessibility

- Role: RadioGroup renders `role="radiogroup"`; each radio is a `<span role="radio">` with `aria-checked`, plus a hidden `<input type="radio">` for form submission (Base UI Radio). RadioGroupItem wraps both in a `<label>`, so the item text names the radio.
- Name the group with `aria-label`, or `aria-labelledby` pointing at the visible question.
- Keyboard: the group is one `Tab` stop that lands on the checked radio (the first one when none is checked). The arrow keys move to the next or previous enabled radio and check it, wrapping at the ends. `Space` checks the focused radio; `Enter` does nothing.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only.

## Spacing

- `spacing.xs` between options (RadioGroup) and between a radio and its text (RadioGroupItem); option text is `text.body-sm`.
- The radio is 18px with `radius.max` (a circle); the dot is 8px.

```pottery-rules
{
  "RadioGroup": { "gap": "spacing.xs" },
  "RadioGroupItem": { "gap": "spacing.xs" }
}
```
