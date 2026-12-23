# Toggle Group

A set of toggles in one frame. Select one item or allow several with `multiple`.

## Caller decisions

Choose exclusive or multiple selection and whether clearing is allowed. Use Tabs to change the displayed panel.

## Usage

- Use for 2–4 short options, such as view modes. For choices inside a form, use Radio Group.
- Use `multiple` for independent formatting toggles that sit together (bold, italic, underline).
- Keep item labels to a word or an icon. For navigation between panels of content, use Tabs.
- In single mode, pressing the pressed item unpresses it and leaves the value empty. If a value must always be set (a view switcher), pass `required`: pressing the pressed item again does nothing.

## Variants

- `single` — the default: pressing an item unpresses the others → `Default`
- `multiple` — `multiple` on ToggleGroup; any number of items can be pressed → `Multiple`
- `vertical` — `orientation="vertical"`: items stack in one column of equal width → `Vertical`

## Narrow screens

Options share the remaining width of each line. Check wrapped options with arrow keys. Preserve selection and visible focus when a label grows or an option disappears.

## States

- `default` — the items in `defaultValue` (or `value`) are pressed → `Default`
- `pressed` — a 2px line below the label or icon, `color.primary.subtle` background and `color.primary.fg` text, `aria-pressed="true"` → `Default`
- `disabled` — `disabled` on ToggleGroup disables every item, `disabled` on a ToggleGroupItem only that item; 50% opacity, and the group leaves the tab order → `Disabled`
- `focus-visible` — focus ring on an item after keyboard focus → `FocusVisible`
- Hover on an enabled, unpressed button uses `color.surface.muted` and `color.fg.default`. The line appears only while selected.
- `required` — one item always stays pressed in single mode → `Required`

## Motion

- While pressed, an item shrinks to `motion.scale-press` over `transition-duration.instant` with `ease.out` and returns on release; hover colours change over the same duration. A disabled one does not shrink.
- Under reduced motion (the system setting, or `data-motion="reduce"` on an ancestor) `motion.scale-press` is 1, so it does not shrink.

## Accessibility

- Role: ToggleGroup renders `<div role="group">`; each ToggleGroupItem is a native `<button>` with `aria-pressed` (Base UI Toggle). Name the group with `aria-label` or `aria-labelledby`.
- Keyboard: the group is one `Tab` stop. `ArrowLeft` and `ArrowRight` move between items (`ArrowUp` and `ArrowDown` when vertical) and wrap at the ends; `Home` and `End` go to the first and last item. `Enter` and `Space` press the focused item.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only.
- Name: each item's text, or an `aria-label` on icon-only items. Give every ToggleGroupItem a `value`.

## Spacing

- The frame has `spacing.3xs` padding and `spacing.3xs` between items, a `color.line.default` border and `radius.md` corners.
- Items wrap in document order and are at least `spacing.control-sm` high with `spacing.sm` horizontal padding, `spacing.xs` between icon and text, and `radius.md` corners.

```pottery-rules
{
  "ToggleGroup": { "padding": "spacing.3xs", "gap": "spacing.3xs" },
  "ToggleGroupItem": { "padding": "spacing.sm", "gap": "spacing.xs", "height": "spacing.control-sm" }
}
```
