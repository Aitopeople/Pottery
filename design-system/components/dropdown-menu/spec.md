# Dropdown Menu

A menu of actions that opens when the trigger is pressed.

## Caller decisions

Choose contextual actions, grouping and unavailable reasons. Use Select for a stored field value.

## Usage

- Collects secondary actions for a row or screen. Put irreversible actions below a separator as `danger` items.
- Use it for actions, and for view settings that apply at once (DropdownMenuCheckboxItem, DropdownMenuRadioItem). To pick a value in a form, use Select. For site navigation, use Navigation Menu.
- Group related actions one level down with DropdownMenuSub, holding a DropdownMenuSubTrigger and a DropdownMenuSubContent. Don't nest a submenu in a submenu, and keep frequent or irreversible actions at the top level.
- Checkbox and radio items keep the menu open. Pass `closeOnClick` to close it after a pick.
- Give the trigger a visible label, or an `aria-label` when it is an icon-only button.

## Variants

- `default` · `danger` — `variant` on DropdownMenuItem; `danger` (`color.danger.fg`) marks an irreversible action and goes below a separator → `Default`
- `choices` — DropdownMenuCheckboxItem (`checked`, `defaultChecked`, `onCheckedChange`) and DropdownMenuRadioItem in a DropdownMenuRadioGroup (`value`, `defaultValue`, `onValueChange`) → `Choices`
- `submenu` — DropdownMenuSub → `Submenu`

## Narrow screens

Open at the bottom corner. Reach the last choice by keyboard and touch. Check re-entry after closing a submenu.

## States

- `default` — closed; only the trigger shows → `Default`
- `open` — the trigger pressed, or `defaultOpen`; the menu opens below the trigger, aligned to its start → `Open`
- `disabled` — `disabled` on DropdownMenuItem: `color.fg.disabled`, can still be highlighted but does nothing → `Disabled`
- The highlighted item (arrow keys or hover) gets a `color.primary.subtle` background with `color.primary.fg` text; a `danger` item gets `color.danger.subtle` and stays red. A submenu's trigger keeps the highlight while the submenu is open. It follows the pointer or the keyboard, so it has no story.

## Motion

- DropdownMenuContent fades in over `transition-duration.fast` with `ease.out` and slides `motion.offset-enter` away from the trigger's side. It does not scale: menus open many times a day, so they move as little as possible. It fades out over `transition-duration.instant`. Opened from the keyboard or closed with `Escape` (Base UI's `data-instant`), it appears and disappears at once.
- Under reduced motion (the system setting, or `data-motion="reduce"` on an ancestor) it only fades.

## Accessibility

- Role: DropdownMenuTrigger is a `<button>` with `aria-haspopup="menu"` and `aria-expanded`. DropdownMenuContent is `role="menu"`, each DropdownMenuItem `role="menuitem"` and DropdownMenuSeparator `role="separator"`. DropdownMenuCheckboxItem is a `menuitemcheckbox` and DropdownMenuRadioItem a `menuitemradio`, both with `aria-checked`. DropdownMenuSubTrigger is a `menuitem` with `aria-haspopup="menu"` and `aria-expanded`.
- Keyboard: `Enter`, `Space` or `ArrowDown` on the trigger opens the menu with the first item highlighted. `ArrowDown` and `ArrowUp` move between items and skip separators, `Home` and `End` jump to the first and last, and typing a letter jumps to a matching item. `Enter` or `Space` runs the highlighted item and closes the menu. `Escape` closes it. Either way focus returns to the trigger. `Enter` or `Space` on a checkbox or radio item changes it and leaves the menu open. On a submenu's trigger, `ArrowRight`, `Enter` or `Space` opens the submenu on its first item; `ArrowLeft` or `Escape` closes only the submenu and returns to its trigger. Inside Direction with `dir="rtl"`, `ArrowLeft` opens and `ArrowRight` closes.
- Focus: the highlighted item holds focus and shows it with its highlight background, not a ring. The trigger keeps its own ring (Button).
- Name: the item text, which typeahead also uses. Pass `label` when the visible text differs. Name a DropdownMenuRadioGroup with `aria-label`.

## Spacing

- DropdownMenuContent is at least 10rem wide, 4px below the trigger, with `spacing.2xs` above and below the items, `component.dropdown-menu-content.radius` corners (`radius.md`), a `color.line.default` border and `shadow.menu`.
- DropdownMenuItem has `component.dropdown-menu-item.padding-x` side padding (`spacing.sm`, `spacing.xs` at compact density), `spacing.xs` top and bottom, and `spacing.xs` between an icon and the label.
- The check or dot takes a `spacing.icon-sm` column before the label, empty while the item is off. The submenu arrow is `spacing.icon-sm` at the end of the row.
- DropdownMenuSubContent opens beside its trigger, or where there is room on a narrow screen, with the same surface as DropdownMenuContent.
- DropdownMenuSeparator is a 1px `color.line.default` line with `spacing.2xs` around it.

```pottery-rules
{
  "DropdownMenuContent": { "padding": "spacing.2xs", "border-radius": "radius.md" },
  "DropdownMenuItem": { "padding": "spacing.sm", "gap": "spacing.xs" },
  "DropdownMenuSeparator": { "margin": "spacing.2xs" }
}
```
