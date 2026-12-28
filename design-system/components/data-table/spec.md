# Data Table

Set align to start or end for direction-aware values. Physical left and right remain available.

Style head, sort, row, cell, expand and detail with classNames. Column classes take precedence.

Renders a table from column definitions (`columns`) and rows (`rows`), with row selection, sorting, a loading state and an empty state. Cell spacing follows Table.

It has two modes. **Client mode** (the default) sorts the rows it is given. **Server mode** starts when the page passes `sort`: the table shows `rows` in the order given and reports the next sort through `onSortChange`, so the server sorts and pages. Keep a list page's sort, page, tab and filters with `useTableQuery` from `@/lib/table-query`, which also keeps them in the URL.

## Usage

Keep `getRowId` unique and stable across sorting, filtering and pages. Give each column a persistent `key`. Replace changed row objects and arrays instead of mutating them in place. Selection and disclosure are keyed by ID. Reuse unchanged column definitions and callbacks for large lists. Use paging when rendering a whole list would delay the next interaction.

- Use for a list of records that comes from data and shares the same columns, especially when users select rows for a bulk action.
- Mark a column `sortable` when people look for the largest, newest or a name in it. With a few hundred rows or fewer, client mode sorts them; when the server holds more rows than the page shows, use server mode, or the table sorts only the page it has.
- Paging is not built in: put Pagination under the table. In server mode, go back to page 1 when the sort changes (`useTableQuery` does).
- Use Table instead when cells need free-form markup, the header has more than one row, or a column spans several.
- Don't use it for a short list of people or things with actions: use Item.

## Caller decisions

The caller owns the schema, column names, order, alignment, visible fields, filters, actions, row IDs and detail content. No column key implies a business role. Choose stable, unique keys and preserve an accessible row name through `labels`.

- Set `layout="fixed"` for paging. Widths depend only on the container and the visible columns. With no layout or sizing options the default stays `auto`. Sizing, resizing or pinning opts into fixed layout.
- `width` fixes a track in CSS pixels, bounded by `minWidth` and `maxWidth`. The default minimum is 128px or a smaller explicit width, with a 32px floor. Flexible columns share leftover width by `flex` (default 1). All fixed tracks can leave space. When minima exceed the container, the table scrolls locally.
- Toggle `hidden` in the caller. Keep one meaningful column visible. Use `sticky: "start" | "end"` on contiguous edge columns. Release pins when the remaining space cannot fit the widest unpinned column. Scroll to the far edge, then use Tab and Shift+Tab to reach each resize handle, sort action and disclosure. Combine `stickyHeader` and `maxHeight` for vertical scrolling.
- Set `resizable` to drag or use arrows, Shift for larger steps, Home/End for bounds and Enter or double click to reset. Supply `columnWidths` with `onColumnWidthsChange` for controlled widths. Localize `labels.resize` and `labels.details`.
- Prefer a single scan line. Fixed layout defaults to `truncate` for strings. Set `overflowMode` per column to `wrap`, `truncate` or `fade`. Keep essential numbers and controls readable. For optional information, supply `renderExpandedRow` and optionally `canExpand`. Expansion is keyed separately from selection. Use `defaultExpanded` or `expanded` with `onExpandedChange`.
- For comparison preserve shared columns and expose optional fields with row details. For lookup, a compact list can reuse the same data and controls. Keep query, selection scope and pagination in the caller.

- Use `reserveRows` for a minimum page height in single-line lists. It adds space without inserting records.

## Variants

In auto layout check that short badges and identifiers stay readable. Set a minimum width in that column’s `className` as in the example. In fixed layout use `minWidth`.

For a dedicated button column use `control: true` and `align: "center"` to remove horizontal insets from header and cells. Budget for the complete touch target at 200% browser zoom.

Choose width and density independently. The default surface is `plain`. Use `surface="quiet"` for a subdued header, `outlined` for a standalone frame and `inset` to inherit a flush parent’s corners. Static rows have no hover. Opt into visual tracking with `highlightOnHover` on a body TableRow or DataTable. Provide any action separately.

Rows in either layout start at the rem equivalents of 36px, 44px and 52px for compact, regular and spacious. Large type and touch targets can increase height. → `Adjustable`

`density` and `overflowMode` follow Table. Use `defaultSelected` for the initial selection, or pass `selected` with `onSelectedChange` to control it.

- `selectable` — adds a first column of checkboxes: one per row plus select-all in the header. The header changes only rows on this page and preserves selections on other pages. Set `selectionDisabled` during a bulk action to disable both header and row checkboxes.
- `align-right` — a column with `align: "right"`: right-aligned, tabular numbers; use it for amounts and counts → `Default`
- `sortable` — a column with `sortable: true`: its header is a button that sorts by the column. The first press sorts in `sortFirst` (`"asc"` by default; `"desc"` for dates and amounts, newest and largest first), the second the other way, the third clears the sort. In client mode the table compares `sortValue(row)` (or `row[key]`): numbers and dates by size, text in natural order ("A-2" before "A-10"), missing values last (`null`, an empty string, `NaN` and an invalid date too) → `Sortable`
- `server` — `sort` passed (even `null`) with `onSortChange`: the sort is controlled and `rows` arrive sorted. The header shows the sort the page passed, not the one pressed, until the page passes the new one → `Server`

## Narrow screens

Use stable column widths for paging. Test the longest cell, numeric alignment, disclosure and the final action on both pages. Local horizontal scrolling must keep every column reachable.

## States

- `default` — rows, nothing selected → `Default`
- `indeterminate` — some rows selected: those rows are tinted and checked, the header checkbox shows a dash → `Selectable`
- `all-selected` — every row selected: the header checkbox is checked → `AllSelected`
- `empty` — no rows: the `empty` message fills one full-width row (default "No data") → `Empty`
- `sorted` — one column sorted: its header shows one arrow and has `aria-sort`; the other sortable headers show a faint pair of arrows → `Sorted`
- `loading` — `loading`: the header stays, and skeleton rows take the rows' place, as many as are shown now (or `loadingRows`, or 5 on the first load), so the table keeps its size. The table is `aria-busy` and the select-all checkbox is disabled. The empty message never shows while loading → `Loading`
- `loading-first-page` — loading with no rows yet: five skeleton rows → `LoadingFirstPage`
- `server-sort-pending` — server mode right after a header is pressed: the page passed the new sort and `loading` while the server answers → `ServerSortPending`
- Client mode keeps the sort itself; `defaultSort` sets where it starts.
- Selection is uncontrolled by default. Pass `selected` with `onSelectedChange` to control it.

## Accessibility

- Role: a native `<table>` (Table). With `selectable`, each checkbox is a Base UI Checkbox (`role="checkbox"`, `aria-checked` `true`, `false` or `mixed`).
- Keyboard: `Tab` moves through the select-all checkbox, the sortable headers, then each row's checkbox, in reading order. `Space` toggles the focused checkbox; `Enter` does not. Toggling select-all checks or clears every row. A sortable header is a native button: `Enter` or `Space` sorts, and focus stays on it.
- Sort: the sorted column's `<th>` has `aria-sort` `ascending` or `descending`; the others have none, as the ARIA pattern for sortable tables asks. The button's name is the header text; the arrows are hidden from screen readers.
- Loading: the table is `aria-busy`, the skeletons are hidden from screen readers, and the first skeleton cell holds the `loading` label as text for them ("Loading rows" by default).
- Focus: the checkbox shows the `color.focus` ring and keeps focus after toggling.
- Name: pass `aria-label`; it names the `<table>`. The checkboxes are named "Select all rows" and "Select `<row id>`" from `getRowId`, so make row ids readable (an order number, not a database key).
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Select all rows", "Select <row id>", "Loading rows", "No data"). Pass `labels` with only the entries to change. Text columns sort in the same language, so every person sees one order. `empty` replaces the empty-state text.
- A selected row is tinted and its checkbox is checked, so the state is not shown by color alone.
- A column with `align: "right"` passes `align="right"` to its TableHead and TableCells and uses tabular figures.

## Spacing

- Sort buttons have a minimum width and height of `spacing.lg` (24px by default).
- Cells follow Table: `component.table-cell.padding` (`spacing.md`, `spacing.sm` at compact density) and header height `spacing.control-lg`.
- Center the checkbox in its own control column with zero horizontal padding.
- The empty row is 8rem tall, centered, in `color.fg.subtle`.
- A sortable header's button reaches `spacing.2xs` past the text on each side (the negative margin keeps the text in line with the column), with `spacing.2xs` between the text and the arrow. The arrow is `color.fg.subtle`, and `color.fg.default` on the sorted column. In a right-aligned column the arrow comes first, so the text lines up with the numbers.
- A skeleton cell is one line tall (`1lh`), with a bar 0.75rem high and at most 8rem wide, so loading rows are as tall as data rows.

```pottery-rules
{
  "DataTable": { "padding": "spacing.md" }
}
```
