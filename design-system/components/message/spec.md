# Message

One conversation entry: the sender's name and time, the message bubble, and optional actions under it.

## Caller decisions

Choose align independently of the speaker. Set avatar, header and actions separately. Use bubble={false} for plain content.

## Usage

Use `attachments`, `sources` and `actions` independently, including with `bubble={false}`. Preserve content identity when an answer streams in parts.

Existing from values are optional shortcuts. Provide a name or header when the speaker changes.

## Variants

- `align` — start, center or end → `TeamThread`
- `actions` — optional controls → `WithActions`

## Narrow screens

Let sender and time wrap before squeezing the message. Check attachments and actions in both writing directions.

## States

- `default` — a user and an assistant message in a conversation → `Conversation`
- Message has no interactive state of its own; focus and hover belong to the controls in `actions`.

## Accessibility

- Role: a plain `<div>` with no ARIA role. Place messages inside MessageScroller, whose `role="log"` announces new entries.
- Keyboard: nothing of its own. `Tab` reaches the controls in `actions`, in reading order.
- Focus: the controls in `actions` show their own focus ring.
- Name: the sender is the visible `name` text (with `time` after a ` · `), read before the bubble. Give icon-only actions an `aria-label`.

## Spacing

- `spacing.sm` between the avatar and the content column (the `Message` root).
- `spacing.2xs` inside the column, between name, bubble and actions, and between the actions themselves.
- `spacing.md` between messages, set by the parent (MessageScroller), not by Message.
- The name line uses `text.label-sm` in `color.fg.subtle`.

```pottery-rules
{
  "Message": { "gap": "spacing.sm" }
}
```
