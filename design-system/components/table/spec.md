# Table

The default header follows start. Choose start or end for logical alignment, left or right for a physical side.

Shows data compared across rows and columns, built from plain table parts.

## Usage

- Use to compare records across the same columns: projects, files, members.
- Write the markup yourself when cells need free-form content or the header has more than one row.
- To show a short, read-only breakdown of a project budget, put a detail row immediately after its project. Set the detail cell's `colSpan` to the number of visible columns, including the selection column. This example uses the existing Table parts.
- If you need row selection or an empty state from column definitions, use Data Table. Put Pagination under either one when the rows span pages.
- Don't use a table for layout or for a single record's fields: use Grid, or a list of Items.

## Caller decisions

Choose the headers, order, values, alignment, and disclosure content. Use `layout="fixed"` and a `colgroup` to keep boundaries stable across pages. The default is native `auto`. For constrained height, combine `stickyHeader` with `maxHeight`. `TableCell.overflowMode` overrides the table setting. Use `wrap` for essential text. `truncate` and `fade` expose clipped strings through a button that opens and closes the full text. Keep interactive children visible. Recheck text after width and font changes. When the full value fits again, a focused disclosure remains until focus moves.

Budget enough width to read each field, including insets. The three equal columns in `Faded` use a 24rem minimum as an example. Choose your own widths for different content. Keep the full value of essential numbers visible. Expand a clipped label and verify that its lines fit the cell without covering a neighbour.

A height limit reserves a scrollbar gutter on the table container. The header scrolls with the data when pinning leaves too little room to operate controls. The sticky header and pinned columns stack only within the table, so dialogs, menus and popovers always cover them. They take the color of the Card, Dialog, Sheet, Drawer or Popover around the table; on a surface of your own set `--surface-here` to its color. If expanding a cell makes the document scroll, opt into `PageShell scrollbarGutter="stable"` at the page level. For a separate scrolling parent, test `scrollbar-gutter: stable` on that element. Table itself leaves document gutters unchanged.

## Variants

Choose width and density independently. The default surface is `plain`. Use `surface="quiet"` for a subdued header, `outlined` for a standalone frame and `inset` to inherit a flush parent’s corners. Static rows have no hover. Opt into visual tracking with `highlightOnHover` on a body TableRow or DataTable. Provide any action separately.

Rows in either layout start at the rem equivalents of 36px, 44px and 52px for compact, regular and spacious. Large type and touch targets can increase height. → `Faded`

`density` adjusts vertical padding (compact, regular or spacious). `component.table-cell.padding-y` defaults to spacing.xs and may be linked to horizontal padding. With `overflowMode="truncate"`, press a shortened text cell to expand it. Custom content stays visible.

Set `align` on TableHead and TableCell. Use `align="right"` for numeric columns and `className` for widths.

## Narrow screens

Keep comparison columns reachable within a local horizontal scroll region. For paging, set stable widths and compare header boundaries with short and long rows. Preserve full values behind any truncation.

## States

- `default` — rows at rest, with a caption → `Default`
- `selected` — `TableRow selected` renders `data-selected` and a `color.primary.subtle` background → `Default`
- `scrollable` — the table is wider than its container: the container scrolls sideways, takes focus and renders `data-scrollable` → `Scrollable`
- `expandable` — each project has its own “Show items” button and a separate selection checkbox → `Expandable`
- `expanded` — the items and amounts are visible below the project. Key each pair of rows by project ID so sorting preserves both states. Filtering a project out clears its selection and closes its details → `Expanded`
- Hover tints the row with `color.surface.subtle`; it is a pointer interaction, so it has no story.

## Accessibility

- Role: native `<table>` inside a scroll container. `TableHeader` is `<thead>`, `TableRow` is `<tr>`, `TableHead` is `<th>`, `TableCell` is `<td>`, `TableCaption` is `<caption>`. Header cells in `<thead>` label their columns; give a row header `scope="row"`.
- Keyboard: controls inside cells (Checkbox, Button) follow the normal `Tab` order. When the table is wider than its container, the container takes focus too (`tabIndex=0`), so keyboard users can scroll it with the arrow keys; a table that fits adds no Tab stop.
- Focus: the scrolling container shows the `color.focus` ring, 2px with a 2px offset, on `:focus-visible`; controls in cells show their own focus ring.
- Name: a `TableCaption`, or `aria-label` on `Table` (it is passed to the `<table>`). A scrolling container is a `region` named the same way (the caption through `aria-labelledby`).
- Right-align numeric columns.
- Include the project name in the disclosure button's accessible name. Connect it to the detail row with `aria-controls`, set `aria-expanded` on the button and hide the collapsed row with `hidden`. Use `Enter` or `Space` to toggle. From the detail row, “Hide items” or `Escape` returns focus to the project's button before the row disappears.
- Put the sort button in the column header and expose the direction with `aria-sort` on that header.
- A selected row has a tinted background and a line at the start of its first cell. Include a labelled checkbox for selection.

## Spacing

- Cell padding is `component.table-cell.padding` (`spacing.md`, `spacing.sm` at compact density).
- Header cell height is `spacing.control-lg`; horizontal padding is `component.table-head.padding-x` (`spacing.md`, `spacing.sm` at compact density).
- `spacing.sm` between the table and the caption below it.
- A head or cell that holds a checkbox has no end padding, so a selection column stays narrow.
- Text uses `text.body-sm`. The header ends with `color.line.default`. Repeated rows use `color.line.subtle`, with `color.line.interactive` at the start of a selected row.

```pottery-rules
{
  "TableCell": { "padding": "spacing.md" },
  "TableHead": { "padding": "spacing.md", "height": "spacing.control-lg" },
  "TableCaption": { "margin": "spacing.sm" }
}
```
