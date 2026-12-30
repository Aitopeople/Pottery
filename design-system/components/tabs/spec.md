# Tabs

TabsList layout defaults to scroll. Use fit for a few short labels or wrap for multiple rows. Check the selected tab after resizing and keyboard movement.

Divides content about the same subject into views on the same screen.

Use `unstyled` to supply your own visual styles, including visible focus and state cues. Each part accepts `className` and `unstyled` independently. The list also accepts `indicatorClassName`.

## Caller decisions

Optional `TabsScroll` (`--with scroll`) · Scroll overflowing tabs independently of selection. Use `--with only:scroll` to install it on its own.

Provide panel labels, stable values and the initial selection. Decide whether the URL owns that selection. Use links for navigation to separate destinations.

## Usage

Use `--with dismiss` for useTabDismiss. Pass stable IDs, the active ID, a request callback and an optional surviving focus ref. Spread tabProps(id) for Delete and attach request(id) to a separate button. Pin protected tabs. Confirm unsaved edits before committing the removal and next active ID together. Return focus only after removal.

- Use to show different aspects of the same subject separately, such as an order's details, shipping and history.
- Entered values must not be lost when switching between tabs.
- Don't use tabs for steps the user goes through in order: use Stepper. To move between pages, use links or Sidebar. To expand sections in place, use Accordion.
- Keep tab labels short, and don't wrap the tab list onto a second line.

## Variants

`variant` selects line or pill. Combine `size` (sm, md or lg) with horizontal or vertical orientation.

- `horizontal` — the default: tabs in a row, the indicator under the selected one → `Default`
- `vertical` — `orientation="vertical"` on Tabs: the list stands left of the panels with the indicator on its right edge, and `↑`/`↓` move between tabs → `Vertical`

## Narrow screens

Keep each tab readable. Let a long horizontal tab list scroll inside its own region. Check Home, End and arrow keys bring the active tab and focus ring into view.

## States

- `default` — the tab named in `defaultValue` (or `value`) is selected; the indicator sits under it and its label uses `color.fg.default` → `Default`
- `disabled` — `disabled` on a TabsTab; it renders `data-disabled` and `aria-disabled` at 50% opacity, stays reachable with the arrow keys and can't be selected
- `focus-visible` — focus ring on the tab after keyboard focus → `FocusVisible`
- Hover turns an unselected label from `color.fg.subtle` to `color.fg.default`; it is a pointer interaction, so it has no story.

## Motion

- The indicator moves and resizes to the selected tab over `transition-duration.normal` with `ease.in-out`: it is already on screen, moving to a new place.
- It still moves under reduced motion: it travels only along the tab list, which keeps the change of tab easy to follow.

## Accessibility

- Role: TabsList is `role="tablist"`, each TabsTab a `<button role="tab">` with `aria-selected` and `aria-controls`, each TabsPanel `role="tabpanel"` labelled by its tab.
- Keyboard: `Tab` enters the list on the selected tab (one tab stop for the whole list). `←` and `→` (`↑` and `↓` in a vertical list) move focus and wrap at the ends; `Home` and `End` jump to the first and last tab. `Enter` or `Space` selects the focused tab; pass `activateOnFocus` to TabsList to select on focus instead. `Tab` from the list moves to the open panel.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only, on the tab and on the panel.
- Name: the tab label. Panels take their name from their tab, so don't give them another.
- Only the selected panel is mounted unless `keepMounted` is set on TabsPanel; keep form state outside the panel (or use `keepMounted`) so values survive switching.

## Spacing

- The vertical list takes at most half the available width. Long labels and panel text can wrap within their columns.
- `spacing.md` between tabs.
- `spacing.sm` above and below each tab label.
- `spacing.md` between the tab list and the panel content.
- The list sits on a `color.line.default` bottom border; the 2px indicator uses `color.fg.default`.
- Vertical: `spacing.2xs` between tabs, `spacing.xs` above and below each label, `spacing.lg` between the list and the panels; the list's right border carries the indicator.

```pottery-rules
{
  "TabsList": { "gap": "spacing.md" },
  "TabsTab": { "padding": "spacing.sm" },
  "TabsPanel": { "padding": "spacing.md" }
}
```
