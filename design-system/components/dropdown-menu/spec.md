# Dropdown Menu

A menu of actions that opens when the trigger is pressed.

## Caller decisions

Choose contextual actions, grouping and unavailable reasons. Use Select for a stored field value.

## Usage

- Collects secondary actions for a row or screen. Put irreversible actions below a separator as `danger` items.
- Use it for actions. To pick a value, use Select. For site navigation, use Navigation Menu.
- Give the trigger a visible label, or an `aria-label` when it is an icon-only button.

## Variants

- `default` · `danger` — `variant` on DropdownMenuItem; `danger` (`color.danger.fg`) marks an irreversible action and goes below a separator → `Default`

## Narrow screens

Open at the bottom corner. Reach the last choice by keyboard and touch. Check re-entry after closing a submenu.

## States

- `default` — closed; only the trigger shows → `Default`
- `open` — the trigger pressed, or `defaultOpen`; the menu opens below the trigger, aligned to its start → `Open`
- `disabled` — `disabled` on DropdownMenuItem: `color.fg.disabled`, can still be highlighted but does nothing → `Disabled`
- The highlighted item (arrow keys or hover) gets a `color.surface.muted` background. It follows the pointer or the keyboard, so it has no story.

## Motion

- DropdownMenuContent fades in over `transition-duration.fast` with `ease.out` and slides `motion.offset-enter` away from the trigger's side. It does not scale: menus open many times a day, so they move as little as possible. It fades out over `transition-duration.instant`. Opened from the keyboard or closed with `Escape` (Base UI's `data-instant`), it appears and disappears at once.
- Under reduced motion (the system setting, or `data-motion="reduce"` on an ancestor) it only fades.

## Accessibility

- Role: DropdownMenuTrigger is a `<button>` with `aria-haspopup="menu"` and `aria-expanded`. DropdownMenuContent is `role="menu"`, each DropdownMenuItem `role="menuitem"` and DropdownMenuSeparator `role="separator"`.
- Keyboard: `Enter`, `Space` or `ArrowDown` on the trigger opens the menu with the first item highlighted. `ArrowDown` and `ArrowUp` move between items and skip separators, `Home` and `End` jump to the first and last, and typing a letter jumps to a matching item. `Enter` or `Space` runs the highlighted item and closes the menu. `Escape` closes it. Either way focus returns to the trigger.
- Focus: the highlighted item holds focus and shows it with the `color.surface.muted` background, not a ring. The trigger keeps its own ring (Button).
- Name: the item text, which typeahead also uses. Pass `label` when the visible text differs.

## Spacing

- DropdownMenuContent is at least 10rem wide, 4px below the trigger, with `spacing.2xs` above and below the items, `component.dropdown-menu-content.radius` corners (`radius.md`), a `color.line.default` border and `shadow.menu`.
- DropdownMenuItem has `component.dropdown-menu-item.padding-x` side padding (`spacing.sm`, `spacing.xs` at compact density), `spacing.xs` top and bottom, and `spacing.xs` between an icon and the label.
- DropdownMenuSeparator is a 1px `color.line.default` line with `spacing.2xs` around it.

```pottery-rules
{
  "DropdownMenuContent": { "padding": "spacing.2xs", "border-radius": "radius.md" },
  "DropdownMenuItem": { "padding": "spacing.sm", "gap": "spacing.xs" },
  "DropdownMenuSeparator": { "margin": "spacing.2xs" }
}
```
