# Data Table

Renders a table from column definitions (`columns`) and rows (`rows`), with row selection and an empty state. Cell spacing follows Table.

## Usage

- Use for a list of records that comes from data and shares the same columns, especially when users select rows for a bulk action.
- Sorting and paging are not built in: sort `rows` before passing them, and put Pagination under the table.
- Use Table instead when cells need free-form markup, the header has more than one row, or a column spans several.
- Don't use it for a short list of people or things with actions: use Item.

## Variants

- `selectable` — adds a first column of checkboxes: one per row plus select-all in the header
- `align-right` — a column with `align: "right"`: right-aligned, tabular numbers; use it for amounts and counts → `Default`

## States

- `default` — rows, nothing selected → `Default`
- `indeterminate` — some rows selected: those rows are tinted and checked, the header checkbox shows a dash → `Selectable`
- `all-selected` — every row selected: the header checkbox is checked → `AllSelected`
- `empty` — no rows: the `empty` message fills one full-width row (default "No data") → `Empty`
- Loading is not built in yet (planned for a later release): show Skeleton rows or a Spinner in the table's place meanwhile.
- Selection is uncontrolled by default. Pass `selected` with `onSelectedChange` to control it.

## Accessibility

- Role: a native `<table>` (Table). With `selectable`, each checkbox is a Base UI Checkbox (`role="checkbox"`, `aria-checked` `true`, `false` or `mixed`).
- Keyboard: `Tab` moves through the select-all checkbox, then each row's checkbox, in reading order. `Space` toggles the focused checkbox; `Enter` does not. Toggling select-all checks or clears every row.
- Focus: the checkbox shows the `color.focus` ring and keeps focus after toggling.
- Name: pass `aria-label`; it names the `<table>`. The checkboxes are named "Select all rows" and "Select `<row id>`" from `getRowId`, so make row ids readable (an order number, not a database key).
- Built-in text: English by default (`Select all rows`, `Select <row id>`); pass `labels` with only the entries to change, for example `` labels={{ selectAll: "전체 선택", selectRow: (id) => `${id} 선택` }} ``. The empty-state text is `empty` ("No data" by default).
- A selected row is tinted and its checkbox is checked, so the state is not shown by color alone.
- A column with `align: "right"` passes `align="right"` to its TableHead and TableCells and uses tabular figures.

## Spacing

- Cells follow Table: `component.table-cell.padding` (`spacing.md`, `spacing.sm` at compact density) and header height `spacing.control-md`.
- The checkbox column is 2.75rem wide with no right padding, so the first data column sits close to it.
- The empty row is 8rem tall, centered, in `color.fg.subtle`.

```pottery-rules
{
  "DataTable": { "padding": "spacing.md" }
}
```
