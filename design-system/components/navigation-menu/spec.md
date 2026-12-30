# Navigation Menu

Top site navigation with expandable submenus.

## Caller decisions

Choose site destinations, current location and grouping. Menubar is for commands.

## Usage

Use `classNames` for the list, positioner, popup and viewport. Choose `portalContainer` and `positionerProps` independently. Share destination IDs and current-page state with compact navigation.

- Use for primary navigation at the top of a site. Keep submenus to one level.
- Put links in it, not actions. For commands, use Menubar or Dropdown Menu. For an app's side navigation, use Sidebar.

## Variants

None.

## Narrow screens

Retain every destination and the active indication in a collapsed menu. Check dismissal and focus after navigation.

## States

- `default` — every submenu closed → `Default`
- `open` — `defaultValue` on NavigationMenu matching the `value` of a NavigationMenuItem, or a trigger hovered or pressed; the trigger keeps a `color.surface.muted` background while open → `Open`
- `focus-visible` — focus ring on a trigger or link after keyboard focus → `FocusVisible`
- Hovering a trigger opens its submenu after 50ms, and hovered triggers and links get a `color.surface.muted` background. These are pointer interactions, so they have no story.

## Motion

- The popup fades in and grows from `motion.scale-enter` out of the trigger (`--transform-origin`) over `transition-duration.fast` with `ease.out`, sliding `motion.offset-enter` away from the trigger's side. It leaves faster, over `transition-duration.instant`: a fade and the same scale, no slide.
- Under reduced motion (the system setting, or `data-motion="reduce"` on an ancestor) it only fades.

## Accessibility

- Role: NavigationMenu renders a `<nav>` around a list of items. NavigationMenuTrigger is a `<button>` with `aria-expanded`, and its chevron is an inline SVG with `aria-hidden`. NavigationMenuLink is an `<a>`; pass `active` to mark the current page with `aria-current="page"`.
- Keyboard: `Tab` reaches the first item. `ArrowLeft` and `ArrowRight` move between top-level items. `Enter`, `Space` or `ArrowDown` on a trigger opens its submenu, and `Tab` then moves into its links. `Escape` closes the submenu and returns focus to the trigger.
- Focus: triggers and links show a `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible`.
- Name: the trigger and link text. Give the `<nav>` an `aria-label` when the page has more than one.

## Spacing

- Top-level items sit `spacing.3xs` apart.
- NavigationMenuTrigger has `spacing.sm` side padding, `spacing.xs` top and bottom, `radius.md` corners and `spacing.2xs` between the label and the ▾ icon.
- The popup opens 6px below, with `radius.md` corners, a `color.line.default` border and `shadow.menu`, and resizes to the active content.
- NavigationMenuContent is a grid up to 24rem wide that collapses to one column when space is limited, with `spacing.md` padding and `spacing.xs` gaps.
- NavigationMenuLink has `spacing.sm` side padding, `spacing.xs` top and bottom and `radius.md` corners.

```pottery-rules
{
  "NavigationMenuTrigger": { "padding": "spacing.sm", "gap": "spacing.2xs", "border-radius": "radius.md" },
  "NavigationMenuContent": { "padding": "spacing.md", "gap": "spacing.xs" },
  "NavigationMenuLink": { "padding": "spacing.sm", "border-radius": "radius.md" }
}
```
