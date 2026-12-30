# Hover Card

A preview card that appears when you hover over or focus a link.

## Caller decisions

Choose supplemental details and where the full destination lives. Use Popover for deliberate interaction.

## Usage

Keep the trigger link usable by touch and keyboard. `portalContainer` and `positionerProps` choose a host and placement. For interactive content consider a separate Popover with an explicit trigger.

- Previews a summary of the link target: a person, an order, a product.
- Don't put essential information in it, because it doesn't open on touch devices. Everything in it must also be on the linked page.
- Don't put buttons or links in it: keyboard focus never moves into the card. For interactive content that opens on click, use Popover.

## Variants

None.

## Narrow screens

Keep essential facts and actions available without hovering. Test touch and keyboard access to the same destination.

## States

- `default` — closed; the trigger is an underlined `color.primary.fg` link. The underline is always there: the link usually sits inside a sentence, and in dark mode its colour alone is below 3:1 against the text around it → `Default`
- `open` — after 600ms of hover or focus on the link, or `defaultOpen` → `Open`
- `focus-visible` — focus ring on the link after keyboard focus; the card follows after the delay → `FocusVisible`
- Hover opens the card after the delay; the card closes 300ms after the pointer leaves. These are pointer interactions, so they have no story.

## Motion

- HoverCardContent fades in and grows from `motion.scale-enter` out of the trigger (`--transform-origin`) over `transition-duration.fast` with `ease.out`, sliding `motion.offset-enter` away from the trigger's side. It leaves faster, over `transition-duration.instant`: a fade and the same scale, no slide.
- Under reduced motion (the system setting, or `data-motion="reduce"` on an ancestor) it only fades.

## Accessibility

- Role: HoverCardTrigger is an `<a>`; give it a real `href`. The card has no role and is not linked to the trigger, so screen readers read only the link: the link text must make sense on its own.
- Keyboard: `Tab` to the link opens the card after the delay, and focus stays on the link. `Escape` closes the card. `Enter` follows the link.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only. Focus never moves into the card.
- Name: the link text.

## Spacing

- HoverCardContent is up to 18rem wide and scrolls within the available space, with `spacing.md` padding, `radius.md` corners, a `color.line.default` border and `shadow.menu`, 6px from the link (`sideOffset`).
- Space the content inside yourself; the stories put `spacing.2xs` between the name and the details.

```pottery-rules
{
  "HoverCardContent": { "padding": "spacing.md", "border-radius": "radius.md" }
}
```
