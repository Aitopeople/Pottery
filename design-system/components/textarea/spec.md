# Textarea

Use unstyled to supply your own styles. autoGrow still controls sizing.

A multi-line text input for notes, messages and descriptions.

## Caller decisions

Choose the prompt, length limits and persistence of drafts. Use Input for a single line.

## Usage

- Use for input of three or more lines. For a single line, use Input.
- Set `rows` to the length you expect; the box is at least 80px tall and people can resize it.
- Label it like Input: put it in a Field with FieldLabel, FieldDescription and FieldError. Outside a Field, tie a visible label to it with `<label htmlFor>` and link help or error text with `aria-describedby`.
- If there is a length limit, show the remaining characters below it rather than cutting text off silently.

## Variants

The default height follows `rows` with a minimum of 5rem. In an already scrolling dialog, set `autoGrow` for notes, pasted lists or long hints. The field fills the available width. It uses the row count as a minimum and grows with wrapped text, including the placeholder. Browsers without CSS `field-sizing: content` keep native rows and scrolling. A capped editor needs a deliberate second scroll region and a check that its last line is reachable.

## Narrow screens

Check the last line after paste, composition and a validation error. Keep the caret reachable above the software keyboard.

## States

- `default` — empty, showing the placeholder in `color.fg.subtle` → `Default`
- `readOnly` — a subtle fill and dashed edge keep the value readable, selectable and copyable → `ReadOnly`
- `disabled` — `disabled` prop; `color.surface.muted` background, `color.fg.disabled` text, a not-allowed cursor, and it leaves the tab order → `Disabled`
- `invalid` — `aria-invalid` (or `data-invalid`); the border turns `color.danger.fg`. A Field that is `invalid` sets it and links its FieldError; elsewhere link the error text with `aria-describedby` → `Invalid`
- `focus-visible` — focus ring inset over the border → `FocusVisible`
- There is no hover style.

## Accessibility

- Role: native `<textarea>`, rendered through Base UI Field.Control: inside a Field it takes the label, help text, error, `name` and disabled state. An `id`, `aria-describedby` or `aria-label` passed to it still applies.
- Keyboard: `Tab` moves focus to it unless it is disabled. `Enter` inserts a line break and does not submit the form. A message box that sends on `Enter` passes its own `onKeyDown`; an `Enter` pressed while a Korean (or any IME) composition is open only commits the text and does not reach that handler, so a message is never sent with its last syllable cut off.
- Focus: `color.focus` ring, 2px wide and inset by 1px so it covers the border, on `:focus-visible`.
- Name: FieldLabel, a visible `<label htmlFor>`, or `aria-label` when the label is shown some other way.

## Spacing

- Horizontal padding `spacing.sm`, vertical padding `spacing.xs`, `radius.md` corners, `color.line.strong` border, minimum height 80px.

```pottery-rules
{
  "Textarea": { "padding": "spacing.sm", "border-radius": "radius.md" }
}
```
