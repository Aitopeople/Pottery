# Input

A single-line text input. Use it with a label.

## Caller decisions

Choose the field name, label, type, autocomplete purpose and validation rules. Keep guidance and error text connected to the input. A placeholder cannot carry the label.

## Usage

Use `controlSize` for scale and `className` for local adjustments. Use `unstyled` for caller-owned visuals and supply visible focus and state cues. For on-demand search, the optional SearchField can open, clear and restore focus. A persistent query can use Input directly.

- Use for short free text: names, order numbers, search terms, email addresses. Set `type`, `inputMode` and `autoComplete` to match the content.
- Put it in a Field with a FieldLabel (and FieldDescription or FieldError as needed). Label, input and help text are spaced `spacing.2xs` apart; adjacent inputs are spaced `spacing.sm`.
- For text of three or more lines, use Textarea. For an icon, unit or button attached to the input, use InputGroup. For small-range integers, use NumberField; for fixed-length codes, use InputOTP.
- Don't use the placeholder as the label: it disappears while typing and has low contrast.

## Variants

`controlSize` sets the visual height (sm, md or lg). Native `size` still sets a character count.

## Narrow screens

Let the field shrink inside groups while keeping the caret visible. Test a composed Korean value, paste and the full error with the keyboard open. For `type="date"`, side padding contracts to `spacing.2xs` to leave space for the native date and picker. At 200% browser zoom, check every digit in each target browser and move adjacent controls to another line if needed.

## States

- `default` — empty, showing the placeholder in `color.fg.subtle` → `Default`
- `filled` — a typed or `defaultValue` value in `color.fg.default` → `Filled`
- `readOnly` — a subtle fill and dashed edge keep the value readable, selectable and copyable → `ReadOnly`
- `disabled` — `disabled` prop; renders `data-disabled`, `color.surface.muted` background, `color.fg.disabled` text, a not-allowed cursor, and leaves the tab order → `Disabled`
- `invalid` — inside a Field marked `invalid` (or failing its validation), Base UI sets `data-invalid` and `aria-invalid`; the border turns `color.danger.fg` → `Invalid`
- `focus-visible` — focus ring inset over the border → `FocusVisible`
- There is no hover style.

## Accessibility

- Role: native `<input>` (Base UI Input, which is Field.Control). Inside a Field, FieldLabel labels it and FieldDescription and FieldError are linked through `aria-describedby`.
- Keyboard: `Tab` moves focus to it unless it is disabled; typing and text editing are native. `Enter` submits the enclosing form. An `Enter` pressed while a Korean (or any IME) composition is open only commits the text: an `onKeyDown` passed to Input is not called for it, so an Enter-to-search handler never runs on half-typed text (`isComposing` from `@/lib/utils`, which reads `isComposing` and Safari's `keyCode` 229).
- Focus: `color.focus` ring, 2px wide and inset by 1px so it covers the border, on `:focus-visible` (text inputs match it after a click too).
- Name: a FieldLabel or a `<label htmlFor>`. Use `aria-label` only when the label is shown some other way (a search field next to a search button).
- Write errors that say how to fix the value, and show them in FieldError so they are announced with the input.

## Spacing

- Default height `spacing.control-md`, horizontal padding `spacing.sm`, `component.input.radius` corners (`radius.md`), `color.line.strong` border.

```pottery-rules
{
  "Input": { "padding": "spacing.sm", "height": "spacing.control-md", "border-radius": "radius.md" }
}
```
