# Bubble

`MarginNote` replaces the frame, wrapping and tone with `unstyled`. Alignment margins remain. Choose `align="start"` to opt out of automatic margins.

A speech bubble that holds the text of one chat message.

## Caller decisions

Supply the message and speaker context. Use Message to add identity, time or actions.

## Usage

- Use for the body of one turn in a conversation. In a chat, use Message, which adds the sender's name, avatar and actions around a Bubble.
- Use Bubble on its own only where the sender is already clear, such as a compact preview of the last message.
- Line breaks in the text are kept (`whitespace-pre-wrap`).
- Don't use it for a notice, tooltip or card content: use Alert, Tooltip or Card.

## Variants

- `align` — start, center or end in the current writing direction.
- `tone` — muted, primary or plain. Choose corner independently or use unstyled to clear surface defaults.

## Narrow screens

Wrap unbroken links without forcing an outer horizontal scroller. Keep the message readable at 200% browser zoom.

## States

- `default` — start alignment, muted tone → `Assistant`
- Bubble has no interactive state: it is static text.

## Accessibility

- Role: a plain `<div>` with no ARIA role; screen readers read its text in place.
- Keyboard: none. A Bubble is not focusable; links or buttons inside it keep their own keyboard behaviour.
- Focus: none of its own.
- Name: Bubble does not say who is speaking, and colour and alignment alone are not enough. Pair it with a visible sender name (Message does this).

## Spacing

- Padding is `spacing.md` horizontally and `spacing.sm` vertically.
- Corners are `radius.xl`, with the corner nearest the sender at `radius.sm`.
- Width fits the text, up to 80% of the conversation area. Long links wrap inside the bubble even without spaces.
- Text is `text.body-sm`.

```pottery-rules
{
  "Bubble": { "padding": "spacing.md" }
}
```
