# Sidebar

Navigation on either logical side of a page.

## Caller decisions

Choose a logical side and enable rail independently. SidebarItem keeps the label accessible when an icon replaces visible text.

Define routes, current location, permitted destinations and persistence. PageShell can move navigation into a Sheet.

## Usage

- Use for the product's main navigation between top-level pages, grouped by area.
- Choose where it fits. At narrower widths, you can put the same content in a panel that opens over the page (Sheet, as PageShell does, or Drawer); Sidebar itself does not collapse or switch. It fits the available width up to 15rem and wraps long labels.
- Don't use it for actions (use buttons where they apply, or a Toolbar), for the path to the current page (use Breadcrumb), or for views within one page (use Tabs).
- Mark exactly one item `active`: the page the user is on.

## Variants

None. Compose SidebarHeader, SidebarContent with SidebarGroup and SidebarItem, and SidebarFooter.

## Narrow screens

Check the last destination in a short viewport. On widening, keep one reachable copy and restore the correct current location. PageShell handles this for its own panel. For independent panels import useNavigationHandoff from the installed navigation-handoff module. Keep a ref on a persistent, focusable desktop wrapper or toggle hidden with display:none while narrow. Pass useNavigationHandoff(open, wideRef, close) to SheetContent finalFocus. The observer runs only while open. Keep the trigger for ordinary dismissal and keep selection state above both copies.

## States

- `default` — items at rest in `color.fg.subtle` → `Default`
- `active` — `active` on SidebarItem renders `aria-current="page"` with a `color.primary.subtle` background, `color.primary.default` text and medium weight → `Default`
- `focus-visible` — focus ring on an item after keyboard focus → `FocusVisible`
- Hover gives an item a `color.surface.muted` background and `color.fg.default` text; it is a pointer interaction, so it has no story.

## Accessibility

- Role: Sidebar is an `<aside>` (complementary landmark); SidebarContent is a `<nav>`. Give SidebarContent an `aria-label` when the page has more than one `<nav>`.
- SidebarItem is a native `<a>`; pass `href`. The active item carries `aria-current="page"`, so screen readers announce the current page.
- SidebarGroup accepts a label node, including a real heading. Style it independently with labelClassName. Put a group gap on SidebarContent and a local row gap on SidebarGroup. Retain one current location in a navigation set, even when shortcuts repeat a destination.
- Keyboard: `Tab` moves through the items in order; `Enter` follows one. There is no arrow-key navigation.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only.

## Spacing

- Sidebar is at most 15rem wide, on `color.surface.subtle` with a `color.line.default` right border.
- SidebarHeader: `spacing.md` padding, `spacing.xs` gap.
- SidebarContent: `spacing.sm` horizontal and `spacing.2xs` vertical padding and a minimum control-md height (touch on coarse pointers), `spacing.md` between groups.
- SidebarGroup: `spacing.3xs` between items; the label has `spacing.sm` horizontal padding and `spacing.2xs` below.
- SidebarItem: `spacing.sm` horizontal and `spacing.xs` vertical padding, `spacing.xs` between icon and label, `radius.md` corners.
- SidebarFooter: `spacing.md` horizontal and `spacing.sm` vertical padding, above a `color.line.default` border.

```pottery-rules
{
  "SidebarHeader": { "padding": "spacing.md", "gap": "spacing.xs" },
  "SidebarContent": { "padding": "spacing.sm", "gap": "spacing.md" },
  "SidebarGroup": { "gap": "spacing.3xs" },
  "SidebarItem": { "padding": "spacing.sm", "gap": "spacing.xs", "border-radius": "radius.md" },
  "SidebarFooter": { "padding": "spacing.md" }
}
```
