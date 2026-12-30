# Menubar

A bar that lists menus across the top, like a desktop app.

## Caller decisions

Choose command groups, keyboard order and enabled actions. Use NavigationMenu to move between site sections.

## Usage

Choose any of `check`, `radio` and `submenu` with `pottery add menubar --with check,radio,submenu`. Import MenubarCheckboxItem, RadioGroup and RadioItem or the Sub, SubTrigger and SubContent parts with the same prefix from their feature modules. They share DropdownMenu behavior. See the optional Choices example.

- Use for feature-rich editing tools, where each menu holds commands for the current document or view.
- For navigation on regular screens, use Navigation Menu or Sidebar. For one set of actions, use Dropdown Menu.

## Variants

None.

## Narrow screens

Keep the active menu trigger in view. Offer the same commands in an accessible compact menu when space runs out.

## States

- `default` — every menu closed → `Default`
- `open` — `defaultOpen` on a MenubarMenu, or its trigger pressed; the trigger keeps a `color.surface.muted` background while its menu is open → `Open`
- `disabled` — `disabled` on MenubarItem: `color.fg.disabled`, can still be highlighted but does nothing → `Disabled`
- `focus-visible` — focus ring on a trigger after keyboard focus → `FocusVisible`
- Hovering a trigger gives it a `color.surface.muted` background; it is a pointer interaction, so it has no story.

## Motion

- MenubarContent fades in over `transition-duration.fast` with `ease.out` and slides `motion.offset-enter` away from the trigger's side. It does not scale: menus open many times a day, so they move as little as possible. It fades out over `transition-duration.instant`. Opened from the keyboard, switched to a neighbouring menu while one is open, or closed with `Escape` (Base UI's `data-instant`), it appears and disappears at once.
- Under reduced motion (the system setting, or `data-motion="reduce"` on an ancestor) it only fades.

## Accessibility

- Role: Menubar is `role="menubar"`. Each MenubarTrigger is `role="menuitem"` with `aria-haspopup="menu"` and `aria-expanded`. MenubarContent is `role="menu"`, each MenubarItem `role="menuitem"` and MenubarSeparator `role="separator"`.
- Keyboard: the menubar is one tab stop. `ArrowLeft` and `ArrowRight` move between triggers and wrap around. `Enter`, `Space` or `ArrowDown` opens a menu with its first item highlighted. Inside a menu, `ArrowDown` and `ArrowUp` move between items, `Home` and `End` jump, typing a letter jumps to a matching item, and `Enter` runs the item. With a menu open, `ArrowRight` and `ArrowLeft` open the next or previous menu. `Escape` closes the menu and returns focus to its trigger.
- While the menu is open, Tab and Shift+Tab close it and leave the bar in the corresponding direction. Escape returns to the trigger.
- Focus: triggers show a `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible`. The highlighted item holds focus and shows it with `color.surface.muted`.
- Name: the trigger and item text. Pass `label` to an item when the visible text differs.

## Spacing

- Menubar has `spacing.3xs` padding and `spacing.3xs` between triggers, `radius.md` corners and a `color.line.default` border on `color.surface.default`.
- MenubarTrigger has `spacing.sm` side padding, `spacing.2xs` top and bottom, and `radius.sm` corners.
- MenubarContent opens 4px below its trigger, aligned to its start: at least 10rem wide when space allows, bounded by the available width and height with vertical scrolling, `spacing.2xs` above and below the items, `radius.md`, `color.line.default` border, `shadow.menu`.
- MenubarItem has `spacing.sm` side padding, `spacing.xs` top and bottom, and `spacing.xs` between an icon and the label.
- MenubarSeparator is a 1px `color.line.default` line with `spacing.2xs` around it.

```pottery-rules
{
  "Menubar": { "padding": "spacing.3xs", "gap": "spacing.3xs", "border-radius": "radius.md" },
  "MenubarTrigger": { "padding": "spacing.sm", "border-radius": "radius.sm" },
  "MenubarContent": { "padding": "spacing.2xs", "border-radius": "radius.md" },
  "MenubarItem": { "padding": "spacing.sm", "gap": "spacing.xs" },
  "MenubarSeparator": { "margin": "spacing.2xs" }
}
```
