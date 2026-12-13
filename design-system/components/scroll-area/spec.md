# Scroll Area

A vertical scroll area that looks the same on every operating system.

## Usage

- Use only inside fixed-size regions such as panels, popovers and side lists. Give it a height (or a max height) so its content can overflow.
- For full-page scrolling, use the browser default.
- It shows a vertical scrollbar only. Don't put content that is wider than the area in it; wrap or truncate it instead.
- For long lists of messages that stick to the bottom, use Message Scroller.

## Variants

None. ScrollArea draws no frame: give it a border, radius or background with `className`.

## States

- `default` — a fixed-height list that overflows → `Default`
- The scrollbar is hidden at rest and fades in while the pointer is over the area or while it scrolls (`data-hovering`, `data-scrolling`). These are pointer and scroll interactions, so they have no story.
- When the area is focused from the keyboard, the viewport shows the `color.focus` ring. ScrollArea does not forward `autoFocus`, so this has no story.

## Accessibility

- Role: Base UI ScrollArea. The viewport is a plain `<div>` with no role; the scrollbar is `aria-hidden`, since the viewport itself scrolls.
- Keyboard: when the content overflows, the viewport joins the tab order (`tabIndex=0`) and the arrow keys, `Page Up`, `Page Down`, `Home`, `End` and `Space` scroll it natively. When nothing overflows, it stays out of the tab order.
- Focus: `color.focus` outline, 2px wide inset by 2px to stay visible inside the clipped root, on `:focus-visible` only.
- Name: ScrollArea accepts only `className` and `children`, so the viewport cannot be named. Put a heading right before it, or a labelled list inside it.

## Spacing

- ScrollArea adds no padding to its content; pad the content itself (the story uses `spacing.sm`).
- The scrollbar track has 1px of padding, and the thumb uses `radius.max` and `color.line.strong`.

```pottery-rules
{}
```
