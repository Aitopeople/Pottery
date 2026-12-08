# Tree

A hierarchical list whose branches expand and collapse, navigated with the arrow keys. Added with MUI and Ant Design as references.

## Usage

- Use to browse and pick from a hierarchy several levels deep, such as product categories or folders.
- Don't use it for a flat list (use a list or Table) or for site navigation (use Sidebar). For a few collapsible sections of content, use Accordion.
- Pass the whole hierarchy as `items`; Tree renders only the expanded branches.
- Tree reports a choice through `onSelect` and highlights the item whose id you pass in `selected`; update `selected` yourself to move the highlight.
- List the selected item's ancestors in `defaultExpanded`: if it starts inside a closed branch, no item takes `Tab` focus.

## Variants

None. Depth comes from the data; each level is indented by 1.25rem.

## States

- `default` — branches listed in `defaultExpanded` start open, the rest closed → `Default`
- `expanded` — a branch with `aria-expanded="true"`; its chevron turns 90° and its children show → `Default`
- `collapsed` — every branch closed (`defaultExpanded` empty) → `Collapsed`
- `selected` — the item whose id is `selected` gets `aria-selected="true"`, a `color.primary.subtle` background and `color.primary.default` text → `Default`
- `focus-visible` — an inset focus ring on the focused item after keyboard focus → `FocusVisible`
- Hover gives an item a `color.surface.muted` background; it is a pointer interaction, so it has no story. A click focuses the item, toggles a branch and calls `onSelect`.

## Accessibility

- Role: `role="tree"` with `role="treeitem"` rows. Each row has `aria-level`, `aria-selected`, and `aria-expanded` when it has children. Rows are a flat list; nesting is expressed by `aria-level`.
- Name: pass `aria-label` to Tree. Each item is named by its `label`; the chevron is `aria-hidden`.
- Keyboard: `Tab` enters the tree on the selected item (or the first item) and the next `Tab` leaves it. `↓` and `↑` move to the next and previous visible item. `→` expands a closed branch, or moves to the first child of an open one. `←` collapses an open branch, or moves to the parent. `Enter` and `Space` call `onSelect`. `Home`, `End` and type-ahead are not supported.
- Focus: `color.focus` ring, 2px wide and inset by 2px, on `:focus-visible` only. Focus stays on the item when it expands or collapses.

## Spacing

- Each level indents by 1.25rem, after a base inset of 0.5rem (the value of `spacing.xs`).
- Rows have `spacing.2xs` vertical padding, `spacing.xs` on the right, `spacing.xs` between the chevron and the label, and `radius.sm` corners.

```pottery-rules
{
  "Tree": { "padding": "spacing.2xs", "gap": "spacing.xs", "border-radius": "radius.sm" }
}
```
