# Scroll Area

A scroll area that looks the same on every operating system.

## Caller decisions

Decide what scrolls independently and which parent constrains its height. Prefer document scrolling for ordinary page content.

## Usage

- Use only inside fixed-size regions such as panels, popovers and side lists. Give it a height (or a max height) so its content can overflow.
- For full-page scrolling, use the browser default.
- It shows a scrollbar for each direction that overflows. Prefer to wrap text; scroll sideways only for content that must keep its width, such as code or a wide diagram.
- For long lists of messages that stick to the bottom, use Message Scroller.

## Variants

None. ScrollArea draws no frame: give it a border, radius or background with `className`.

## Narrow screens

Use height or max-height on the root and allow its flex or grid parent to shrink. At 200% browser zoom move to the last item and back. A hidden root without a moving viewport loses content.

## States

- `default` — a fixed-height list that overflows → `Default`
- `wide` — content wider and taller than the area: a scrollbar on each axis → `Wide`
- The scrollbar is hidden at rest and fades in while the pointer is over the area or while it scrolls (`data-hovering`, `data-scrolling`). These are pointer and scroll interactions, so they have no story.
- `max-height` — Tab shows the `color.focus` ring on the viewport. End reaches the bottom and Home returns to the top → `MaxHeight`

## Accessibility

- Role: The viewport gains the `region` role only when named. The scrollbar is `aria-hidden` because the viewport handles scrolling.
- Keyboard: when the content overflows, the viewport joins the tab order (`tabIndex=0`) and the arrow keys, `Page Up`, `Page Down`, `Home`, `End` and `Space` scroll it natively. When nothing overflows, it stays out of the tab order.
- Focus: `color.focus` outline, 2px wide inset by 2px to stay visible inside the clipped root, on `:focus-visible` only.
- Name: Name independent scroll regions only when people need to find them separately. Reference the visible heading with `aria-labelledby` or supply `aria-label` when there is no heading. The heading takes precedence.

## Spacing

- ScrollArea adds no padding to its content; pad the content itself (the story uses `spacing.sm`).
- The scrollbar track has 1px of padding, and the thumb uses `radius.max` and `color.line.strong`.

```pottery-rules
{}
```
