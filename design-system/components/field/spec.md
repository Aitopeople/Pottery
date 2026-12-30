# Field

Ties a label, a control, help text and an error message into one input unit.

## Caller decisions

Choose a persistent name, supporting text and validation timing. Use Fieldset for one question spanning several controls.

## Usage

Add `--with warning,count` in any combination. Associate FieldWarning and FieldCount by ID through aria-describedby on the input or group. Warning does not set aria-invalid. Pass a value and optional limit, mode (character, word or function), locale and format. Grapheme and word segmentation use Intl.Segmenter where available, with code point and whitespace fallbacks. Counting does not block submission or truncate IME input.

Use `useFieldParts({ id, description: true, error: !!problem })` for a custom control. Spread `parts.label`, `parts.control`, `parts.description` and `parts.error` onto their matching elements. Mount the label and enable only present descriptions. Use `describedBy` to retain extra IDs. For a group give each target a distinct name.

- Wrap every form control that needs a visible label: FieldControl for text, or Textarea, NativeSelect, Select, Combobox, Autocomplete and other Base UI controls placed inside.
- Use Fieldset to group several Fields under one title, and Form to validate and submit them together.
- Don't use a bare Label next to a FieldControl: FieldLabel links itself to the control, Label does not.
- Error messages say what to do to fix the problem ("연락처를 입력한다"), not only what is wrong.

## Variants

None. Compose FieldLabel, FieldControl, FieldDescription and FieldError as needed.

## Narrow screens

Stack a long label above the input. Keep the control and error aligned after a message wraps or disappears.

## States

- `default` — label, control and description; the error stays hidden until validation fails → `Default`
- `focus-visible` — focus ring on the control after keyboard focus → `FocusVisible`
- `disabled` — `disabled` on Field; the control gets `color.surface.muted` and `color.fg.disabled` and is not focusable → `Disabled`
- `invalid` — `invalid` on Field or failed validation; the control's border turns `color.danger.fg`, `aria-invalid` is set and FieldError shows → `Invalid`
- Validation runs on form submit by default and again on each change after that (Base UI `validationMode="onSubmit"`); `validationMode` on Field or Form changes it.

## Accessibility

- Role: Field and its parts render plain elements: `<div>`, `<label>`, `<input>`, `<p>` for the description and `<div>` for the error. The control keeps its own role.
- Keyboard: Field adds no keys. `Tab` reaches the control; clicking the label focuses it.
- Focus: `color.focus` outline, 2px, inset by 1px, on the control on `:focus-visible` only.
- Name: FieldLabel is linked with `for`/`id` and `aria-labelledby`. FieldDescription and the visible FieldError are linked with `aria-describedby`, so screen readers read the help text and error with the control. An invalid control has `aria-invalid="true"`.

## Spacing

- `spacing.2xs` between label, control, description and error.
- FieldControl: height `spacing.control-md`, horizontal padding `spacing.sm`, radius `radius.md`.
- FieldLabel uses `text.body-sm` medium; FieldDescription and FieldError use `text.caption`.

```pottery-rules
{
  "Field": { "gap": "spacing.2xs" },
  "FieldControl": { "padding": "spacing.sm", "height": "spacing.control-md", "border-radius": "radius.md" }
}
```
