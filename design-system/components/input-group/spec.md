# Input Group

An input with icons, units or buttons attached before or after it, inside one bordered frame.

## Caller decisions

Choose which prefix, suffix or adjacent action belongs to one field. Use Fieldset for several separately named fields.

## Usage

- Use only for elements tied to the input, such as a search icon, unit or copy button.
- Keep addons short: one icon, a unit like `kg` or `원`, or one small button.
- For a plain text field, use Input. For a button that acts on a whole form, put a Button beside the field instead of inside it.
- Don't put the label in an addon: label the input itself.

## Variants

- `leading` — an InputGroupAddon before the input, such as a search icon → `Default`
- `trailing` — an InputGroupAddon after the input, such as a unit → `Default`
- `with-button` — a small ghost Button in a trailing addon, such as Copy → `WithButton`

## Narrow screens

Keep room for a readable value and caret. Move a verbose action below the field before the input collapses.

## States

- `default` — at rest, with a `color.line.strong` border around the whole group → `Default`
- `focus-visible` — the ring goes around the whole group while the input has focus → `FocusVisible`
- `disabled` — `disabled` on InputGroupInput: the frame turns `color.surface.muted` with a not-allowed cursor, the input uses `color.fg.disabled` and the unit stays readable in `color.fg.subtle` → `Disabled`
- `invalid` — the input is invalid (inside an invalid Field, or `aria-invalid`): the frame's border turns `color.danger.fg` → `Invalid`
- There is no hover style.

## Accessibility

- Role: InputGroup is a plain `<div>` and InputGroupAddon a `<span>`, with no roles. InputGroupInput is a native `<input>` (Base UI Input), so it works with FieldLabel inside a Field.
- Keyboard: `Tab` skips text and icon addons and lands on the input; a button in an addon is its own `Tab` stop after the input. An `Enter` that commits a Korean (or any IME) composition is not passed to `onKeyDown`.
- Focus: `color.focus` ring, 2px wide and inset by 1px over the frame border, on `:focus-within` (it also shows after a click into the input).
- Name: label InputGroupInput with FieldLabel, `<label htmlFor>` or `aria-label`. Addon text is not part of the name, so include a unit that matters in the label ("Weight (kg)"). Mark decorative icons `aria-hidden`, and name icon-only buttons with `aria-label`.

## Spacing

- The group has `radius.md` corners and a minimum height of `spacing.control-md`. Its frame grows with the input text and addon button.
- Addons and the input each have `spacing.sm` horizontal padding; addon content is `color.fg.subtle`.

```pottery-rules
{
  "InputGroup": { "height": "spacing.control-md", "border-radius": "radius.md" },
  "InputGroupAddon": { "padding": "spacing.sm" },
  "InputGroupInput": { "padding": "spacing.sm" }
}
```
