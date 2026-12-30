# Popover

A panel that floats next to its trigger to show short content or a small input.

## Caller decisions

Decide the trigger, associated task and return focus. Prefer Dialog for a blocking task and Tooltip for a short hint.

## Usage

Use `portalContainer` to keep a panel in a chosen layer. Set `positionerProps` for side, collision boundaries or an anchor. `align`, `sideOffset` and `fit` remain independent. Inside a dialog, leave dismissal to the active layer.

- Use for short information or small inputs that open on click.
- For previews that open on hover, use Hover Card. For the name of an icon button, use Tooltip. For a list of actions, use Dropdown Menu.
- For a task that needs the user's full attention, use Dialog.

## Variants

None. On PopoverContent, `align` (`start`, `center` or `end`; `center` by default) and `sideOffset` (6px) only change placement.
- `fit` — `fit` on PopoverContent: sized to its content with `spacing.sm` padding instead of the 18rem panel with `spacing.md` (DatePicker's calendar uses it). Change size this way rather than with `w-…`/`p-…` in `className`, which would conflict with the panel's own classes.

## Narrow screens

Place the trigger at each corner. Keep the popup within the visual viewport and use one internal scroll owner if needed.

## States

- `default` — closed; only the trigger shows → `Default`
- `open` — `defaultOpen` or `open`; the popup scales in next to the trigger → `Open`

## Motion

- PopoverContent fades in and grows from `motion.scale-enter` out of the trigger (`--transform-origin`) over `transition-duration.fast` with `ease.out`, sliding `motion.offset-enter` away from the trigger's side. It leaves faster, over `transition-duration.instant`: a fade and the same scale, no slide. Opened or closed from the keyboard (Base UI's `data-instant`), it appears and disappears at once.
- Under reduced motion (the system setting, or `data-motion="reduce"` on an ancestor) it only fades.

## Accessibility

- Role: PopoverContent renders a non-modal `role="dialog"`, named by PopoverTitle (`aria-labelledby`) and described by PopoverDescription (`aria-describedby`). The trigger is a `<button>` with `aria-haspopup="dialog"` and `aria-expanded`.
- Keyboard: `Enter` or `Space` on the trigger opens and closes it. `Escape` closes it, and so does a click outside. The rest of the page stays usable while it is open.
- Focus: on open, focus moves to the first focusable element inside, or to the popup itself when there is none. Use the arrow keys to read the end of an overflowing text panel. On close, focus returns to the trigger.
- Name: render PopoverTitle, or give PopoverContent an `aria-label`.

## Spacing

- PopoverContent is up to 18rem wide and scrolls within the available space, with `spacing.md` padding, `radius.md` corners, a `color.line.default` border and `shadow.menu`, 6px from the trigger.
- PopoverDescription sits `spacing.2xs` below the title.

```pottery-rules
{
  "PopoverContent": { "padding": "spacing.md", "border-radius": "radius.md" },
  "PopoverDescription": { "margin": "spacing.2xs" }
}
```
