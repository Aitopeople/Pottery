# Collapsible

A trigger that expands and collapses a single region.

## Usage

- Use to tuck away one secondary region, such as advanced filters or extra details under a summary.
- For a list of collapsible items, use Accordion. For content that opens over the page, use Popover or Dialog.
- Don't hide information the user needs to finish the task on this screen.

## Variants

None. Compose the panel content and the trigger label for each use.

## States

- `default` — closed; the panel is unmounted unless `keepMounted` or `hiddenUntilFound` is set → `Default`
- `open` — `defaultOpen` or `open`; the panel shows and the chevron turns 90° (`data-panel-open` on the trigger)
- `disabled` — `disabled` on Collapsible; the trigger renders `data-disabled` at 50% opacity, ignores presses and leaves the tab order
- `focus-visible` — focus ring on the trigger after keyboard focus → `FocusVisible`
- Hover has no style of its own.

## Motion

- CollapsibleContent opens from height 0 to `--collapsible-panel-height` over `transition-duration.normal` with `ease.out` and closes faster, over `transition-duration.fast`; the icon turns over `transition-duration.normal`.
- The height change stays under reduced motion: it reveals content in place rather than moving anything across the screen.

## Accessibility

- Role: CollapsibleTrigger is a native `<button>` with `aria-expanded` (and `aria-controls` while open). The panel is a plain `<div>`.
- Keyboard: `Tab` moves focus to the trigger; `Enter` and `Space` toggle the panel.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only. Focus stays on the trigger when the panel opens or closes; the panel's content comes next in the tab order.
- Name: the trigger text. The chevron is decorative (`aria-hidden`).
- `hiddenUntilFound` keeps the closed panel in the DOM so the browser's find-in-page can open it.

## Spacing

- Triggers have a minimum width and height of `spacing.lg` (24px by default).
- `spacing.xs` between the chevron and the label.
- The trigger has `radius.sm` corners so the focus ring follows a rounded shape.
- The panel adds no padding; space its content in the product (the stories use `spacing.xs` above it).

```pottery-rules
{
  "CollapsibleTrigger": { "gap": "spacing.xs", "border-radius": "radius.sm" }
}
```
