# Table

Shows data compared across rows and columns, built from plain table parts.

## Usage

- Use to compare records across the same columns: orders, members, invoices.
- Write the markup yourself when cells need free-form content or the header has more than one row.
- If you need row selection or an empty state from column definitions, use Data Table. Put Pagination under either one when the rows span pages.
- Don't use a table for layout or for a single record's fields: use Grid, or a list of Items.

## Variants

None. Alignment comes from `align` on TableHead and TableCell (`align="right"` for numeric columns; headers are left-aligned by default), widths from `className`.

## States

- `default` — rows at rest, with a caption → `Default`
- `selected` — `TableRow selected` renders `data-selected` and a `color.primary.subtle` background → `Default`
- Hover tints the row with `color.surface.subtle`; it is a pointer interaction, so it has no story.

## Accessibility

- Role: native `<table>` inside a scroll container. `TableHeader` is `<thead>`, `TableRow` is `<tr>`, `TableHead` is `<th>`, `TableCell` is `<td>`, `TableCaption` is `<caption>`. Header cells in `<thead>` label their columns; give a row header `scope="row"`.
- Keyboard: the table itself takes no focus. Controls inside cells (Checkbox, Button) follow the normal `Tab` order.
- Focus: no focus style of its own; controls in cells show their own focus ring.
- Name: a `TableCaption`, or `aria-label` on `Table` (it is passed to the `<table>`).
- Right-align numeric columns.
- `selected` is shown by color alone: pair it with a checkbox in the row so the state is visible without color (Data Table does this).

## Spacing

- Cell padding is `component.table-cell.padding` (`spacing.md`, `spacing.sm` at compact density).
- Header cell height is `spacing.control-md`; horizontal padding is `component.table-head.padding-x` (`spacing.md`, `spacing.sm` at compact density).
- `spacing.sm` between the table and the caption below it.
- A head or cell that holds a checkbox has no end padding, so a selection column stays narrow.
- Text is `text.body-sm`; rows are divided by `color.line.default`.

```pottery-rules
{
  "TableCell": { "padding": "spacing.md" },
  "TableHead": { "padding": "spacing.md", "height": "spacing.control-md" },
  "TableCaption": { "margin": "spacing.sm" }
}
```
