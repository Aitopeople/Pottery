# Textarea

A multi-line text input for notes, messages and descriptions.

## Usage

- Use for input of three or more lines. For a single line, use Input.
- Set `rows` to the length you expect; the box is at least 80px tall and people can resize it.
- Label it like Input: a visible label tied to it with `<label htmlFor>`, and help or error text linked with `aria-describedby`.
- If there is a length limit, show the remaining characters below it rather than cutting text off silently.

## Variants

None. There is one style; height follows `rows` (minimum 80px) and it fills its container's width.

## States

- `default` — empty, showing the placeholder in `color.fg.subtle` → `Default`
- `readOnly` — a subtle fill and dashed edge keep the value readable, selectable and copyable → `ReadOnly`
- `disabled` — `disabled` prop; `color.surface.muted` background, `color.fg.disabled` text, a not-allowed cursor, and it leaves the tab order → `Disabled`
- `invalid` — `aria-invalid` (or `data-invalid`); the border turns `color.danger.fg`. Link the error text with `aria-describedby` → `Invalid`
- `focus-visible` — focus ring inset over the border → `FocusVisible`
- There is no hover style.

## Accessibility

- Role: native `<textarea>` (no Base UI part). It is a plain element, so FieldLabel and FieldError do not wire up to it on their own: give it an `id` and connect the label and messages yourself.
- Keyboard: `Tab` moves focus to it unless it is disabled. `Enter` inserts a line break and does not submit the form. A message box that sends on `Enter` passes its own `onKeyDown`; an `Enter` pressed while a Korean (or any IME) composition is open only commits the text and does not reach that handler, so a message is never sent with its last syllable cut off.
- Focus: `color.focus` ring, 2px wide and inset by 1px so it covers the border, on `:focus-visible`.
- Name: a visible `<label htmlFor>`, or `aria-label` when the label is shown some other way.

## Spacing

- Horizontal padding `spacing.sm`, vertical padding `spacing.xs`, `radius.md` corners, `color.line.strong` border, minimum height 80px.

```pottery-rules
{
  "Textarea": { "padding": "spacing.sm", "border-radius": "radius.md" }
}
```
