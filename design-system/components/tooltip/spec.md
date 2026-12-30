# Tooltip

Shows the name of an icon-only button.

## Caller decisions

Supply a short optional explanation. Provide a visible label or Popover for necessary information.

## Usage

closeDelay configures hover exit independently of the entry delay. Prefer a Popover for interactive guidance.

- Use to show the name of an icon-only button. The button still needs an `aria-label` with the same text.
- Information that exists only in a tooltip can't be seen on touch devices, so keep anything necessary on screen.
- For a longer explanation, use Popover (opens on click) or help text under the field. For a preview of a link target, use Hover Card.

## Variants

None. `side` (`top` by default, or `bottom`, `left`, `right`) sets placement, and `delay` (300ms by default) the hover delay.

## Narrow screens

Check focus and pointer at the screen edge. A touch user must be able to complete the same task without hovering.

## States

- `default` — hidden; only the trigger shows → `Default`
- `focus-visible` — keyboard focus on the trigger shows the tooltip at once, without the delay → `FocusVisible`
- Hover shows it after `delay` and hides it when the pointer leaves. While another tooltip is open, or for 400ms after it closed, the next one skips the delay. This covers every Tooltip on the page and needs no provider. It is a pointer interaction, so it has no story.

## Motion

- The tooltip fades in over `transition-duration.fast` and out over `transition-duration.instant`, with `ease.out`; it does not move or scale. Moving from one tooltip to the next, or showing one on keyboard focus (Base UI's `data-instant`), it appears at once.
- Nothing moves, so reduced motion changes nothing.

## Accessibility

- Role: the child element becomes the trigger (Base UI `render`) and keeps its own role. The popup is visual only: it has no role and is not linked with `aria-describedby`, so screen readers don't read it.
- Keyboard: `Tab` to the trigger shows the tooltip. `Escape` hides it and leaves focus on the trigger. `Enter` and `Space` still activate the trigger.
- Focus: focus stays on the trigger and never moves into the tooltip. The ring is the trigger's own (Button's `color.focus` ring).
- Name: give the trigger an `aria-label` that matches `content`. The tooltip does not name it.

## Spacing

- `spacing.xs` padding at the sides and `spacing.2xs` at the top and bottom, `radius.sm` corners, `shadow.hint`, `text.label-sm`, 6px from the trigger.
- Colors are inverted: `color.surface.inverse` with `color.fg.inverse`.

```pottery-rules
{
  "Tooltip": { "padding": "spacing.xs", "border-radius": "radius.sm" }
}
```
