# Alert

A message that stays on the page to communicate status or a warning.

## Caller decisions

Choose the consequence, urgency and next action. Use Toast for a transient update that does not require a response.

## Usage

- Use for a status or warning about the current page or task that stays until the situation changes: a service notice, failed payments to retry, a completed settlement.
- For notifications that appear briefly and disappear, use Toast. For an error on one form field, use the field's error message. To confirm a destructive action, use AlertDialog.
- Pair the icon with a title so color isn't the only signal, and say what to do next in the description.
- Pick the tone by meaning, not by color: `danger` and `warning` interrupt screen readers.

## Variants

- `info` — the default tone; neutral information → `Tones`
- `success` — a task finished as expected
- `warning` — something needs attention soon but nothing failed yet
- `danger` — something failed or needs action now → `Tones`

## Narrow screens

Keep recovery actions after the complete message. Avoid an icon taking the only readable column.

## States

- `default` — a static message with title and description → `Tones`
- Alert has no interactive states; links or buttons placed inside keep their own.

## Accessibility

- Role: `danger` and `warning` render `role="alert"` (assertive); `info` and `success` render `role="status"` (polite). Screen readers announce an Alert inserted after the page has loaded; one present on first render is read in place.
- The tone mark (i, a check, !) is an inline SVG and decorative (`aria-hidden`); AlertTitle carries the meaning, so always include one.
- Keyboard: Alert itself takes no focus. Actions inside it are reached with `Tab` as usual.
- Color: each tone uses its `*.subtle` background, `*.line` border and `*.fg` text; the description uses `color.fg.default`.

## Spacing

- `spacing.md` padding, `spacing.sm` between the icon and the text, `radius.md` corners.
- `spacing.3xs` between title and description.
- The icon is a `spacing.lg` circle (`radius.max`).

```pottery-rules
{
  "Alert": { "padding": "spacing.md", "gap": "spacing.sm", "border-radius": "radius.md" }
}
```
