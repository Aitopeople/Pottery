# Context Menu

A menu of actions that opens on right-click or long press.

## Caller decisions

Choose available actions for the target and provide the same actions from a visible trigger such as DropdownMenu.

## Usage

Choose any of `check`, `radio` and `submenu` with `pottery add context-menu --with check,radio,submenu`. Import ContextMenuCheckboxItem, RadioGroup and RadioItem or the Sub, SubTrigger and SubContent parts with the same prefix from their feature modules. They share DropdownMenu behavior. See the optional Choices example.

- Use only when the same actions are also available from a visible button. Right-click is hard to discover, and keyboard users cannot open it.
- Attach it to a region (a table row, a card, a canvas), not to a single button.
- For a menu that opens from a visible button, use Dropdown Menu.

## Variants

- `default` · `danger` — `variant` on ContextMenuItem; `danger` (`color.danger.fg`) marks an irreversible action and goes below a separator → `Default`

## Narrow screens

Test an edge target and the visible touch alternative. Restore focus to the same item after dismissal or the next one after deletion.

## States

- `default` — closed; only the trigger region shows → `Default`
- `open` — a right-click or long press, or `defaultOpen`; the menu opens at the pointer → `Open`
- `disabled` — `disabled` on ContextMenuItem: `color.fg.disabled`, can still be highlighted but does nothing → `Disabled`
- The highlighted item (arrow keys or hover) gets a `color.surface.muted` background. It follows the pointer or the keyboard, so it has no story.

## Motion

- ContextMenuContent opens at once, with no transition: it appears under the pointer many times a day, and any delay reads as lag. It fades out over `transition-duration.instant` with `ease.out` (at once when closed with `Escape`).
- Nothing moves, so reduced motion changes nothing.

## Accessibility

- Role: ContextMenuContent is `role="menu"`, each ContextMenuItem `role="menuitem"` and ContextMenuSeparator `role="separator"`. ContextMenuTrigger is a plain `<div>` region.
- Keyboard: there is no key that opens it. Base UI does not handle `Shift+F10` or the Menu key, which is why the actions must also exist elsewhere. Once open, `ArrowDown` and `ArrowUp` move between items, `Home` and `End` jump to the first and last, and typing a letter jumps to a matching item. `Enter` or `Space` runs the highlighted item and closes the menu; `Escape` closes it.
- Focus: the highlighted item holds focus and shows it with the `color.surface.muted` background, not a ring.
- Name: the item text, which typeahead also uses. Pass `label` when the visible text differs.

## Spacing

- ContextMenuContent is at least 10rem wide, with `spacing.2xs` above and below the items, `radius.md` corners, a `color.line.default` border and `shadow.menu`.
- ContextMenuItem has `spacing.sm` side padding, `spacing.xs` top and bottom, and `spacing.xs` between an icon and the label.
- ContextMenuSeparator is a 1px `color.line.default` line with `spacing.2xs` around it.

```pottery-rules
{
  "ContextMenuContent": { "padding": "spacing.2xs", "border-radius": "radius.md" },
  "ContextMenuItem": { "padding": "spacing.sm", "gap": "spacing.xs" },
  "ContextMenuSeparator": { "margin": "spacing.2xs" }
}
```
