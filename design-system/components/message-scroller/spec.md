# Message Scroller

The scrolling conversation area: it follows new messages while the reader is at the bottom and keeps their place when they scroll up.

## Caller decisions

Choose message order, identity and when to request history. Keep reading position distinct from following the newest entry.

## Usage

Set `historyKey` to the first message ID. Keep existing children keyed when prepending. Change the key with the prepend, never for a streamed suffix. Use `aria-busy` while constructing a partial batch and clear it when ready.

- Use as the container for a chat's Message list. Give it a fixed height (or a flex parent that bounds it) and an `aria-label`.
- It follows new messages, and a last message that grows as it streams in, only while the reader is at the bottom. If they have scrolled up to read, it keeps their position and shows a jump button.
- Don't use it for a static transcript or a long page of content that is not a live conversation: use ScrollArea, or let the page scroll.

## Variants

None. Pass Message elements as children; the parent sets height, border and radius through `className`.

## Narrow screens

After the composer or keyboard changes height, keep the first visible message anchored. Test incoming content while scrolled away from the end.

## States

- `default` — at the bottom: a new or growing message scrolls into view → `Default`
- Scrolled up: once the reader scrolls up, new messages no longer move the view. More than 24px from the bottom, a `Jump to new messages` button appears at the bottom centre. It depends on scroll position, so it has no story.

## Motion

- The jump button scrolls smoothly. Under reduced motion (the system setting, or `data-motion="reduce"` on an ancestor) it goes there at once. Following is always immediate.

## Accessibility

- Role: the scroll region is `role="log"` with `aria-live="polite"`, so screen readers announce new messages without interrupting. Its name comes from `aria-label`.
- Keyboard: the region is in the tab order (`tabIndex={0}`), so `Tab` focuses it and the arrow keys, `Page Up`/`Page Down`, `Home` and `End` scroll it. After it, `Tab` moves to the controls inside the messages, then to the jump button when it shows. `Enter` or `Space` on the jump button scrolls to the newest message.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only. Focus stays where it is when a new message arrives.
- Name: always pass `aria-label` (e.g. "Conversation"); without it the log has no name.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Jump to new messages"). Pass `labels` with only the entries to change.

## Spacing

- `spacing.md` padding inside the region and `spacing.md` between messages.
- The jump button sits `spacing.sm` above the bottom edge.

```pottery-rules
{
  "MessageScroller": { "padding": "spacing.md", "gap": "spacing.md" }
}
```
