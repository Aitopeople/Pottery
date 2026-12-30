# Tree

A hierarchical list whose branches expand and collapse, navigated with the arrow keys. Added with MUI and Ant Design as references.

## Caller decisions

Use expansionTrigger="icon" to separate expansion from selection. Control expanded and selectedIds independently. Supply loaded nodes and fixed row heights only when needed.

Optional `branchSelection` (`--with propagation`) · Propagate selection through loaded branches. Use `--with only:propagation` to install it on its own.

Provide stable node IDs, hierarchy, selection and expansion behavior. Use Accordion for independent content regions.

## Usage

- Use to browse and pick from a hierarchy several levels deep, such as product categories or folders.
- A flat list, Table, Sidebar or Accordion can also fit depending on navigation and selection needs.
- Supply loaded nodes as `items`. Mark branches with `hasChildren` and `loading` for asynchronous children.
- Tree reports a choice through `onSelect` and highlights the item whose id you pass in `selected`; update `selected` yourself to move the highlight.
- In uncontrolled expansion, the branches above `selected` open on their own, at first and whenever `selected` changes, so the selection is visible. A branch closed by hand stays closed until then. `defaultExpanded` is for the other branches.

## Variants

Use renderNode for custom content. Depth follows the data. Set indent to a CSS length and disclosureSide to start or end independently of expansionTrigger. Use rowClassName for row styling and keep fixed windowing heights in sync. Match adjacent link and root icon start edges when it helps reading. → TrailingDisclosure

## Narrow screens

Check a deep branch and long label. Keep the active node visible and return focus to its parent when collapsing a branch.

## States

- `default` — branches listed in `defaultExpanded` start open, the rest closed → `Default`
- `expanded` — a branch with `aria-expanded="true"`; its chevron turns 90° and its children show → `Default`
- `collapsed` — every branch closed (`defaultExpanded` empty, nothing selected inside a branch) → `Collapsed`
- `selected` — the item whose id is `selected` gets `aria-selected="true"`, a `color.primary.subtle` background and `color.primary.default` text → `Default`
- `focus-visible` — an inset focus ring on the focused item after keyboard focus → `FocusVisible`
- `selected-in-closed-branch` — `selected` sits inside a branch that `defaultExpanded` leaves out: the branches above it open and it takes the `Tab` stop → `SelectedInClosedBranch`
- Hover gives an item a `color.surface.muted` background; it is a pointer interaction, so it has no story. The disclosure toggles a branch without selecting. By default, row activation also toggles expansion.

## Accessibility

- Role: `role="tree"` with `role="treeitem"` rows. Each row has `aria-level`, `aria-selected`, and `aria-expanded` when it has children. Rows are a flat list; nesting is expressed by `aria-level`.
- Name: pass `aria-label` to Tree. Each item is named by its `label`; the chevron is an inline SVG with `aria-hidden`.
- Keyboard: `Tab` enters the tree on the selected item (the first item when nothing is selected) and the next `Tab` leaves it. `↓` and `↑` move to the next and previous visible item. `→` expands a closed branch, or moves to the first child of an open one. `←` collapses an open branch, or moves to the parent. In right-to-left text `←` and `→` swap. `Enter` and `Space` update the selection via the configured callback. `Home` and `End` go to the first and last visible item. Typing a letter moves to the next visible item whose label starts with it; letters typed within half a second search together, and the same letter again moves to the next match.
- Focus: `color.focus` ring, 2px wide and inset by 2px, on `:focus-visible` only. Focus stays on the item when it expands or collapses.

## Spacing

- Each level indents by 1.25rem, after a base inset of 0.5rem (the value of `spacing.xs`).
- Ordinary rows reserve control-md height or touch height for a coarse pointer. With a separate disclosure, touch space is inside the row. Virtual rows keep the supplied row height. Choose a height that fits the controls or let the whole row expand.
- Rows normally have `spacing.2xs` vertical padding, `spacing.xs` at the end, `spacing.xs` between the chevron and the label, and `radius.sm` corners.

```pottery-rules
{
  "Tree": { "padding": "spacing.2xs", "gap": "spacing.xs", "border-radius": "radius.sm" }
}
```
