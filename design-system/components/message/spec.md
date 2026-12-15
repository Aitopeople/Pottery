# Message

One conversation entry: the sender's name and time, the message bubble, and optional actions under it.

## Caller decisions

Define speaker, time, body and available actions. Use Bubble for text alone, MessageScroller for the feed.

## Usage

- Use for each turn in a chat with an agent, inside a MessageScroller.
- `from="user"` aligns the entry to the right with no avatar; `from="assistant"` aligns it left with an Avatar.
- Put follow-up actions for one message (copy, retry) in `actions`, as small `ghost` Buttons.
- Don't use it for a notification or a comment thread outside a conversation: use Alert or a list. For the bubble alone, without name or avatar, use Bubble.

## Variants

- `user` — the person's message: right-aligned, primary bubble, no avatar
- `assistant` — the agent's message: left-aligned, a decorative Avatar from `name` (hidden from screen readers, since the name is shown), surface-muted bubble
- `actions` — a row of controls under the bubble → `WithActions`

## Narrow screens

Let sender and time wrap before squeezing the message. Check attachments and actions in both writing directions.

## States

- `default` — a user and an assistant message in a conversation → `Conversation`
- Message has no interactive state of its own; focus and hover belong to the controls in `actions`.

## Accessibility

- Role: a plain `<div>` with no ARIA role. Place messages inside MessageScroller, whose `role="log"` announces new entries.
- Keyboard: nothing of its own. `Tab` reaches the controls in `actions`, in reading order.
- Focus: the controls in `actions` show their own focus ring.
- Name: the sender is the visible `name` text (with `time` after a ` · `), read before the bubble. The user's message has no avatar, so always pass `name`. Give icon-only actions an `aria-label`.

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
