# Table

Compare related values with native rows and cells. Add a TanStack row model when you need shared interactions, including in a custom layout.

## Usage

For inline edits, resolve `edit.save` after applying the authoritative value, and reject to keep the draft open. Use `edit.onCancel` for explicit cancellation by Escape or the cancel button. Hiding a row does not cancel the edit. Check permission and version again when saving.

Read `pottery info table --api --json` for module files, API names, prerequisites, direct dependencies and installed features. Start with `pottery add table` for markup. Use `pottery add table --with sorting,selection` for the example below. Each addition keeps previous modules. Use `--dry-run` to inspect costs. Only request `--examples` when copying the demonstrations.

- **Markup** — pass TableHeader, TableBody, TableRow and cells as children. This path skips the row engine. Use native spans and custom controls freely.
- **Records** — pass `model={tableModel({ rows, columns, getRowId })}`. Use `TableColumn<T>[]` from `table-model` for columns. The model is a pure configuration factory. The mounted Table owns the engine and interaction state.
- **Custom record layout** — pass the model and a function child as `<Table model={model}>{view => …}</Table>`. Return native parts using `model.rows`, `model.columns`, `model.sorts`, `model.toggleSort(key)`, `model.selectPage(checked)` and each record's `row`, `id`, `selected`, `toggleSelected()`, `expanded` and `toggleExpanded()`. Respect `canSelect` and `canExpand`. The caller owns header semantics, controls, loading, empty and detail markup. Resizing handles, editors and virtualization belong to the automatic renderer. See GroupedRecords.

```tsx
import { Table } from "@/components/ui/table"
import { tableModel } from "@/components/ui/table-model"
import { sorting } from "@/components/ui/table-sorting"
import { selection } from "@/components/ui/table-selection"

const model = tableModel({
  rows: people, getRowId: person => person.id,
  columns: [{ key: "name", header: "Name", cell: person => person.name, sortable: true }],
  sorting: sorting(), selection: selection(),
})
return <Table model={model} aria-label="People" />
```

For an existing flat record call, move the three data fields, `labels`, `highlightOnHover` and `classNames` into `tableModel`. Keep presentation and native attributes on Table. Import helpers from the feature modules below. For state, use `value` with `onChange`, or `defaultValue` for local state. Where a callback needs the row shape, provide its type, for instance `selection<Person>({canSelect: row => row.active})` or `details<Person>(render)`. Changing sorting, selection, expansion or ordering rebuilds the TanStack core instance. React keeps the local state of each feature and mounted editor by row and column ID. A feature takes its initial value on first use. Set a different React key on Table for a deliberate reset when changing datasets. Use controlled state for changes that outlive a mounted table.

- Use to compare records across the same columns: projects, files, members.
- To show a short, read-only breakdown of a project budget, put a detail row immediately after its project. Set the detail cell's `colSpan` to the number of visible columns, including the selection column. This example uses the existing Table parts.
- TableRow selected and highlightOnHover style a row. The caller owns selection, sorting and expansion in Expandable. For managed state pass records and a function child.
- For layout, consider Grid or a list of Items. Use native table semantics when the relationship between cells matters.

Keep `getRowId` unique and stable across sorting, filtering and pages. Give each column a persistent `key`. Replace changed row objects and arrays instead of mutating them in place. Selection and disclosure are keyed by ID. Reuse unchanged column definitions and callbacks for large lists. Use paging when rendering a whole list would delay the next interaction.

- Use for a list of records that comes from data and shares the same columns, especially when users select rows for a bulk action.
- Enable `sorting()` and mark a column `sortable`. Use `feedback({loading, loadingRows, empty})` for loading placeholders and custom empty content.
- With `tableModel` the caller supplies the page. With `tanStackModel` install `pagination` for page state and local slicing. Compose Pagination with either path. In server mode, go back to page 1 when the sort changes (`useTableQuery` does).

### Optional interactions

- **Multiple keys.** Use `sorting({multiple: true, defaultValue: keys})` for ordered `{ key, direction }` entries. Pressing another header adds a key. Repeat to reverse and then remove it. Only the primary header has `aria-sort`. For remote order use `sorting({mode: "server", multiple: true, value: keys, onChange})`. Send the ordered array, including `[]` for no sort. Controlled client sorting is also supported.
- **Column order.** Set `ordering()` and give headers room for a handle. Drag to a header, press two grips, or use Left, Right, Home and End. Escape cancels a pending choice. Hidden columns and pinned groups retain their places during moves.
- **Settings.** With `const prefs = useTablePreferences(key)` from `table-preferences`, pass `ordering(prefs.order)` and/or `sizing(prefs.widths)` and expose the returned `reset`. Scope the key to a user, table and schema. Only order and widths persist in browser storage. Missing or blocked storage leaves in-memory settings available. Visibility stays with the caller.
- **Drafts.** With `editing()`, column `edit` accepts `value(row)`, optional `validate(value, row)` returning a message or undefined and `save(row, value)`. Apply the accepted value in caller data. Reject the promise to keep the draft. Enter saves, Escape cancels. Both bindings retain drafts, validation errors and pending saves by row ID and column ID while Table stays mounted, including across filtering, paging and hidden columns. Restore the value without moving focus from a search field or pager. Save success and cancellation clear the draft. Use stable IDs across pages. Change the Table key for a new account, dataset or permission boundary. Keep the table mounted for empty and loading states. Use application storage for persistence beyond unmount. Custom editors and actions remain available.
- **Hierarchy.** Return children via `tree(row => row.children)`. Every ID is unique across levels. Sorting is per sibling group. The same disclosure opens child rows and any supplied detail. Selection is independent per row. The header acts on eligible, expanded-in-view records across the entire loaded page, including offscreen virtual rows.
- **Windowing.** Set `virtualRows()` from `table-virtual` and a bounded `maxHeight` for a large local list. It defaults to fixed columns and measures row heights. The table keeps focused rows and active text drafts mounted. Each visible detail panel gets its own measured row and accessible index. The range includes the associated record and panel together. Selection and actions remain keyed by record ID. Browser find and copying across rows are limited to mounted content.
- **All results.** Keep the header scoped to the page. Offer a separate choice for all matching results via `selection({matching: matching({queryKey, value, onChange})})`. The controlled value contains `queryKey` and `excluded` IDs. Scope it to filters and tenant, excluding page number. Recheck permissions on the server.

ProjectHours, WindowedDetails and MatchingResults demonstrate independent combinations. Their fields, styling and sample data are optional.

## TanStack v9 binding

For full engine access install just the modules in use, for example `pottery add table --with globalFiltering,pagination`. Each preset brings the `tanstack` binding. For an existing React Table v9 instance install only `--with tanstack`. Both bindings accept shared presentation options. Use one engine per Table for data operations. Markup, theme, density, overflow and height remain Table options.

```tsx
import { Table } from "@/components/ui/table"
import { tableFeatures, useTable, tanStackModel } from "@/components/ui/table-tanstack"
import { globalSearch } from "@/components/ui/table-globalFiltering"
import { rowPages } from "@/components/ui/table-pagination"

const features = tableFeatures({ ...globalSearch(), ...rowPages() })
const columns = [{ accessorKey: "name", header: "Name" }]
function Directory({ people }: { people: { id: string; name: string }[] }) {
  const engine = useTable({ features, columns, data: people, getRowId: row => row.id })
  return <Table model={tanStackModel(engine)} aria-label="People" />
}
```

Bind an Input to `engine.state.globalFilter` and `engine.setGlobalFilter`. For a Pagination control use `engine.state.pagination.pageIndex + 1`, `engine.getPageCount()` and `engine.setPageIndex(page - 1)`. Reset the page when the query changes. Keep data, columns and features stable. Update records immutably. Enable or disable interactions through options. The React adapter reads registered features on mount. When the registration itself changes, remount the engine owner with controlled slices for state that must survive. A new data set may warrant a new key.

| Install ID | Import from the matching table-<ID> file | Use |
| --- | --- | --- |
| `filtering` | `columnFilters()` | Filter rows by column with built-in or custom predicates. |
| `globalFiltering` | `globalSearch()` | Search across eligible columns. |
| `pagination` | `rowPages()` | Navigate local pages or control server pagination. |
| `faceting` | `facets()` | Read unique values, counts and ranges for filter controls. |
| `grouping` | `groups()` | Group records by one or more columns. |
| `aggregation` | `aggregates()` | Compute summaries for a set of rows or each group. |
| `visibility` | `visibleColumns()` | Control visible columns by ID. |
| `columnOrdering` | `columnOrder()` | Change column order with the native engine state. |
| `columnSizing` | `columnSizes()` | Read and update constrained column widths. |
| `resizing` | `columnResize()` | Resize columns during a drag or on release. |
| `columnPinning` | `pinnedColumns()` | Pin columns at the start or end of the visible columns. |
| `rowPinning` | `pinnedRows()` | Keep selected records in the top or bottom row region. |
| `cellSelection` | `cellRanges()` | Select individual cells or ranges and read their values. |
| `cellSpanning` | `cellSpans()` | Merge cells across rows and columns using data rules. |
| `rowSorting` | `rowSort()` | Configure comparisons, sort direction, removal and multi-sort limits. |
| `rowSelection` | `rowSelect()` | Choose single, range or descendant selection policies. |
| `rowExpanding` | `rowExpand()` | Expand all groups or control expansion with remote data. |

- Spread presets in `tableFeatures`. Global search includes the column filter model. Pinning uses column sizes for sticky offsets, and resizing also includes sizing. Any other v9 feature, function registry, row-model factory, state, atom, callback or custom feature can be passed directly through the official API. Merge custom function registries after the presets. For manual server processing register only the required native features, set the matching manual options, and pass server rows and counts. The adapter does not request data.
- The default renderer uses the engine's header groups, visible leaf order, cell and aggregated cell definitions, selection state and pinned regions. It sorts string headers, measures pinned rows, releases sticky placement in narrow viewports, skips covered cells and supports keyboard resizing. Use a header or cell function for custom commands, checkboxes or disclosure. Give controls explicit names. For sort or selection events with modifier keys forward the original event to TanStack's toggle handlers.
- Select cells with the pointer, Space or Enter. Shift and arrows extend from the anchor. Arrows alone move focus. Keep interactive descendants operable. If using spanning with pinning, keep merged regions within one pin group. In a bounded virtual body, all merged columns share 20-record boundaries. A vertical merge crossing a boundary resumes with the local cell in the next section. This also bounds overlapping spans. Use repeatable group labels and keep per-record controls outside merged columns. The engine's logical spans and unbounded native markup remain intact. See WindowedMerges. A detail panel splits a run, which resumes after the panel.
- For full control use `<Table model={tanStackModel(engine)}>{table => …}</Table>`. The function receives the original typed React table. Return native parts and own their interactions and layout. The default renderer assumes the default full subscription from useTable. With a narrower selector subscribe explicitly to every slice the custom view reads.
- EmployeeDirectory combines filtering, counts, pagination, selection, sorting and pinning. TeamTotals, ColumnControls, CellRanges, MergedCells and PinnedRecords are independent examples. Their fields and controls are optional.

### Share presentation with an existing instance

Install `pottery add table --with globalFiltering,rowSorting,virtualRows,editing,details,feedback` for the ComposedRecords example. An isolated shared option such as `--with editing` defaults to the records model. An installed or explicitly requested TanStack binding satisfies the same requirement. No second row model is installed for a fresh mixed request.

```tsx
import { editing } from "@/components/ui/table-editing"
import { details } from "@/components/ui/table-details"
import { virtualRows } from "@/components/ui/table-virtual"
import { feedback } from "@/components/ui/table-feedback"

// engine already has getRowId, column definitions, data and any native features.
<Table maxHeight={360} model={tanStackModel(engine, {
  virtualRows: virtualRows(),
  editing: editing(),
  columns: { hours: { align: "end", edit: { value: row => String(row.hours), save } } },
  details: details<Entry>(row => row.email, "viewport"),
  feedback: feedback({ loading, empty: "No entries" }),
})} />
```

- The second argument uses the automatic body. It renders the final rows of the existing instance, including its current order, filter, grouping, pins and page. Pass `labels`, `classNames` and `highlightOnHover` as for records. Match `columns` by resolved ID. It accepts `edit`, `align`, `control`, `label`, `overflowMode` and `className`. Keep accessors, original cell renderers and widths on the engine.
- Use `expansion<Entry>({ value, onChange, canExpand })` to control record panels separately from native tree or group expansion. Use stable unique row IDs. Synthetic groups have no record editor or panel. Drafts survive windowing, sorting, filtering and paging while the same Table is mounted. The application handles persistence and authorization.
- Keep sorting, row selection, order, resizing and hierarchical data on one owner. For a live table use `rowSort`, `rowSelect`, `columnOrder`, `columnResize` and `rowExpand` with `getSubRows` respectively. Pass preferences to controlled `columnOrder` and `columnSizing` state, resolving updater functions against the corresponding saved values.
- For server pages with all matching results selected, `matchingPage(eligibleIds, { queryKey, value, onChange })` from `table-rowSelection` returns `rowSelection` for the engine state and `onRowSelectionChange` for the engine options. Merge both into existing settings. An absent or different query returns undefined and the caller resumes ordinary selection. Only supply eligible IDs on the loaded page and enforce the same policy with `enableRowSelection`.

## Search and filter controls

EmployeeDirectory uses a magnifier for search and a funnel for filtering. The active summary and reset stay available when collapsed. Escape closes the panel and returns focus to its button. Sort from column headers. Use persistent fields instead when frequent searching or comparing filters matters. These controls are optional example composition.

## Caller decisions

A row may expose its next action beside the current state. Name the affected record and distinguish row, selection and full-result scope. The same visual weight can suit peer commands. Use emphasis to help readers locate an exception when useful. See Button's RepeatedActions and Table's JobControls.

### Interaction choices

- Prefer a tree for children with the same fields, hierarchy and independent row actions. Keep the disclosure with the identifying column when columns move. For supporting facts about one record use a detail panel aligned with the first data value. Keep controls clear and let content reflow on narrow screens.
- The base table and plain rows do not import Lucide. Sorting and expansion load their named glyphs with the feature. Override keys such as `sortAsc`, `down` and `edit` with `PotteryIcons` from `@/lib/pottery-icons`. Custom cells can render any icon directly.
- Give peer actions the same square target, icon weight and border treatment. A filled play, pause or stop glyph works well in a quiet ghost button. Outlined icons work too. Convey command names and availability independently of the icon. Keep bulk actions separate from row actions.
- For one reversible value use an inline editor with validation, Enter to save and Escape to cancel. Set `edit.canEdit(row)` for read-only summaries and `edit.inputMode` for the appropriate keyboard. To restore a saved draft on cell mount, return text from `edit.defaultDraft(row)`. Return `undefined` when there is no draft. A restored draft goes through the same validation as a newly submitted value. ProjectHours computes totals from editable children. For a few related fields consider a panel. For multi-step decisions, permissions, uploads or extensive validation use a dedicated form where context and recovery are clear.

### Native parts

- In auto layout, `overflowMode="nowrap"` keeps plain string and numeric data cells on one line using the local scroller. Use `wrap` for exceptions. Fixed tracks allow wrapping to prevent text crossing into adjacent cells. Custom children retain their own layout and behavior.
- Set `sticky="start"` or `sticky="end"` on matching TableHead and TableCell elements. For adjacent pins, set `stickyOffset` to the combined width of nearer pinned tracks. Keep enough room for the other columns. The automatic renderer computes offsets and releases pins automatically on narrow screens.
- Cells accept arbitrary children including names with avatars, charts with text equivalents and individually labelled actions. The caller owns command state.

Choose the headers, order, values, alignment, and disclosure content. Use `layout="fixed"` and a `colgroup` to keep boundaries stable across pages. The default is native `auto`. For constrained height, combine `stickyHeader` with `maxHeight`. `TableCell.overflowMode` overrides the table setting. Use `wrap` for essential text. `truncate` and `fade` expose clipped strings through a button that opens and closes the full text. Keep interactive children visible. Recheck text after width and font changes. When the full value fits again, a focused disclosure remains until focus moves.

Budget enough width to read each field, including insets. The three equal columns in `Faded` use a 24rem minimum as an example. Choose your own widths for different content. Keep the full value of essential numbers visible. Expand a clipped label and verify that its lines fit the cell without covering a neighbour.

A height limit reserves a scrollbar gutter on the table container. The header scrolls with the data when pinning leaves too little room to operate controls. The sticky header and pinned columns stack only within the table, so dialogs, menus and popovers always cover them. They take the color of the Card, Dialog, Sheet, Drawer or Popover around the table. on a surface of your own set `--surface-here` to its color. If expanding a cell makes the document scroll, opt into `PageShell scrollbarGutter="stable"` at the page level. For a separate scrolling parent, test `scrollbar-gutter: stable` on that element. Table itself leaves document gutters unchanged.

### Records

- **Value and presentation.** `cell(row)` can render any React content. For a sortable chart, compare a meaningful number via `sortValue` and provide a visible summary or equivalent text. An avatar can sort by a person's name. An action column can use `control: true` without `sortable`. Give buttons names that identify the record and command. See JobControls for one optional composition.
- **Selection scope.** Combine `selection()` with `canSelect(row)` to restrict individual and page selection. Select-all ignores ineligible IDs in its checked and mixed state and preserves previously selected locked or off-page IDs. Filter the selection against current eligibility before executing a command. The caller owns permissions, transitions and bulk operations.
- **Detail width.** Use `details(render, "viewport")` for details that should stay readable while horizontally scrolling. The default `row` follows the full table width. A detail panel is a sibling row, independent of the checkbox. For cascading parent-child selection, control the selected IDs in the caller.
- **Overflow.** Auto layout accepts `overflowMode="nowrap"` for plain values. In fixed tracks this permits wrapping. Choose `truncate` or `fade` for a disclosure on clipped strings. Components and actions keep their own layout.

The caller owns the schema, column names, order, alignment, visible fields, filters, actions, row IDs and detail content. No column key implies a business role. Choose stable, unique keys and preserve an accessible row name through `labels`.

- Set `layout="fixed"` for paging. Widths depend only on the container and the visible columns. With no layout or sizing options the default stays `auto`. Sizing, resizing or pinning opts into fixed layout.
- `width` fixes a track in CSS pixels, bounded by `minWidth` and `maxWidth`. The default minimum is 128px or a smaller explicit width, with a 32px floor. Flexible columns share leftover width by `flex` (default 1). All fixed tracks can leave space. When minima exceed the container, the table scrolls locally.
- Toggle `hidden` in the caller. Keep one meaningful column visible. Use `sticky: "start" | "end"` on contiguous edge columns. Release pins when the remaining space cannot fit the widest unpinned column. Scroll to the far edge, then use Tab and Shift+Tab to reach each resize handle, sort action and disclosure. Combine `stickyHeader` and `maxHeight` for vertical scrolling.
- Enable `sizing()` and set `resizable` to drag or use arrows, Shift for larger steps, Home/End for bounds and Enter or double click to reset. Supply `sizing({value, onChange})` for controlled widths. Localize `labels.resize` and `labels.details`.
- Prefer a single scan line. Fixed layout defaults to `truncate` for strings. Set `overflowMode` per column to `wrap`, `truncate` or `fade`. Keep essential numbers and controls readable. For optional information, use `details(row => …)` with `expansion({canExpand, defaultValue})`. Expansion is keyed separately from selection.
- For comparison preserve shared columns and expose optional fields with row details. For lookup, a compact list can reuse the same data and controls. Keep query, selection scope and pagination in the caller.

- Use `reserveRows` for a minimum page height in single-line lists. It adds space without inserting records.

## Variants

### Native parts

Choose width and density independently. The default surface is `plain`. Use `surface="quiet"` for a subdued header, `outlined` for a standalone frame and `inset` to inherit a flush parent’s corners. Static rows have no hover. Opt into visual tracking with `highlightOnHover` on a body TableRow or a record-based Table. Provide any action separately.

Rows in either layout start at the rem equivalents of 36px, 44px and 52px for compact, regular and spacious. Large type and touch targets can increase height. → `Faded`

`density` adjusts vertical padding (compact, regular or spacious). `component.table-cell.padding-y` defaults to spacing.xs and may be linked to horizontal padding. With `overflowMode="truncate"`, press a shortened text cell to expand it. Custom content stays visible.

Set `align` on TableHead and TableCell. Use `align="right"` for numeric columns and `className` for widths.

### Records

In auto layout check that short badges and identifiers stay readable. Set a minimum width in that column’s `className` as in the example. In fixed layout use `minWidth`.

For a dedicated button column use `control: true` and `align: "center"` to remove horizontal insets from header and cells. Budget for the complete touch target at 200% browser zoom.

Choose width and density independently. The default surface is `plain`. Use `surface="quiet"` for a subdued header, `outlined` for a standalone frame and `inset` to inherit a flush parent’s corners. Static rows have no hover. Opt into visual tracking with `highlightOnHover` on a body TableRow or Table. Provide any action separately.

Rows in either layout start at the rem equivalents of 36px, 44px and 52px for compact, regular and spacious. Large type and touch targets can increase height. → `Adjustable`

`density` and `overflowMode` stay on Table. Use `selection({defaultValue: ids})` for initial selection or `selection({value: ids, onChange})` to control it.

- `selection()` — adds a first column of checkboxes: one per row plus select-all in the header. The header changes only rows on this page and preserves selections on other pages. Set `disabled: true` in `selection` during a bulk action to disable both header and row checkboxes. → `Selectable`
- `align-right` — a column with `align: "right"`: right-aligned, tabular numbers. use it for amounts and counts → `Records`
- `sortable` — a column with `sortable: true`: its header is a button that sorts by the column. The first press sorts in `sortFirst` (`"asc"` by default, `"desc"` for dates and amounts, newest and largest first), the second the other way, the third clears the sort. In client mode the table compares `sortValue(row)` (or `row[key]`): numbers and dates by size, text in natural order ("A-2" before "A-10"), missing values last (`null`, an empty string, `NaN` and an invalid date too) → `Sortable`
- `server` — `sorting({mode: "server", value, onChange})` preserves row order and shows the acknowledged sort → `Server`

## Narrow screens

### Native parts

Keep comparison columns reachable within a local horizontal scroll region. For paging, set stable widths and compare header boundaries with short and long rows. Preserve full values behind any truncation.

### Records

Use stable column widths for paging. Test the longest cell, numeric alignment, disclosure and the final action on both pages. Local horizontal scrolling must keep every column reachable.

## States

### Native parts

- `default` — rows at rest, with a caption → `Default`
- `selected` — `TableRow selected` renders `data-selected` and a `color.primary.subtle` background → `Default`
- `scrollable` — the table is wider than its container: the container scrolls sideways, takes focus and renders `data-scrollable` → `Scrollable`
- `expandable` — each project has its own “Show items” button and a separate selection checkbox → `Expandable`
- `expanded` — the items and amounts are visible below the project. Key each pair of rows by project ID so sorting preserves both states. Filtering a project out clears its selection and closes its details → `Expanded`
- Hover tints the row with `color.surface.subtle`. it is a pointer interaction, so it has no story.

### Records

- `default` — rows, nothing selected → `Records`
- `indeterminate` — some rows selected: those rows are tinted and checked, the header checkbox shows a dash → `Selectable`
- `all-selected` — every row selected: the header checkbox is checked → `AllSelected`
- `empty` — no rows: the `empty` message fills one full-width row (default "No data") → `Empty`
- `sorted` — one column sorted: its header shows one arrow and has `aria-sort`. the other sortable headers show a faint pair of arrows → `Sorted`
- `loading` — `loading`: the header stays, and skeleton rows take the rows' place, as many as are shown now (or `loadingRows`, or 5 on the first load), so the table keeps its size. The table is `aria-busy` and the select-all checkbox is disabled. The empty message never shows while loading → `Loading`
- `editing` — change one child's hours with a compact input and adjacent actions → `InlineHours`
- `invalid` — keep the draft with a nearby correction message → `InvalidHours`
- `windowed-detail` — open a panel within 10,000 records while rendering a small range → `WindowedDetails`
- `loading-first-page` — loading with no rows yet: five skeleton rows → `LoadingFirstPage`
- `server-sort-pending` — server mode right after a header is pressed: the page passed the new sort and `loading` while the server answers → `ServerSortPending`
- Local sorting starts with `sorting({defaultValue: keys})`.
- Selection is local by default. Pass `selection({value, onChange})` to control it.

## Accessibility

### Native parts

- Role: native `<table>` inside a scroll container. `TableHeader` is `<thead>`, `TableRow` is `<tr>`, `TableHead` is `<th>`, `TableCell` is `<td>`, `TableCaption` is `<caption>`. Header cells in `<thead>` label their columns. give a row header `scope="row"`.
- Keyboard: controls inside cells (Checkbox, Button) follow the normal `Tab` order. When the table is wider than its container, the container takes focus too (`tabIndex=0`), so keyboard users can scroll it with the arrow keys. a table that fits adds no Tab stop.
- Focus: the scrolling container shows the `color.focus` ring, 2px with a 2px offset, on `:focus-visible`. controls in cells show their own focus ring.
- Name: a `TableCaption`, or `aria-label` on `Table` (it is passed to the `<table>`). A scrolling container is a `region` named the same way (the caption through `aria-labelledby`).
- Right-align numeric columns.
- Include the project name in the disclosure button's accessible name. Connect it to the detail row with `aria-controls`, set `aria-expanded` on the button and hide the collapsed row with `hidden`. Use `Enter` or `Space` to toggle. From the detail row, “Hide items” or `Escape` returns focus to the project's button before the row disappears.
- Put the sort button in the column header and expose the direction with `aria-sort` on that header.
- A selected row has a tinted background and a line at the start of its first cell. Include a labelled checkbox for selection.

### Records

- Role: a native `<table>` (Table). With `selection()`, each checkbox is a Base UI Checkbox (`role="checkbox"`, `aria-checked` `true`, `false` or `mixed`).
- Keyboard: `Tab` moves through the select-all checkbox, the sortable headers, then each row's checkbox, in reading order. `Space` toggles the focused checkbox. `Enter` does not. Toggling select-all checks or clears every row. A sortable header is a native button: `Enter` or `Space` sorts, and focus stays on it.
- Sort: the sorted column's `<th>` has `aria-sort` `ascending` or `descending`. the others have none, as the ARIA pattern for sortable tables asks. The button's name is the header text. the arrows are hidden from screen readers.
- Loading: the table is `aria-busy`, the skeletons are hidden from screen readers, and the first skeleton cell holds the `loading` label as text for them ("Loading rows" by default).
- Focus: the checkbox shows the `color.focus` ring and keeps focus after toggling.
- Name: pass `aria-label`. it names the `<table>`. The checkboxes are named "Select all rows" and "Select `<row id>`" from `getRowId`, so make row ids readable (an order number, not a database key).
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Select all rows", "Select <row id>", "Loading rows", "No data"). Pass `labels` with only the entries to change. Text columns sort in the same language, so every person sees one order. `empty` replaces the empty-state text.
- A selected row is tinted and its checkbox is checked, so the state is not shown by color alone.
- A column with `align: "right"` passes `align="right"` to its TableHead and TableCells and uses tabular figures.

## Spacing

- Cell padding is `component.table-cell.padding` (`spacing.md`, `spacing.sm` at compact density).
- Header cell height is `spacing.control-lg`. horizontal padding is `component.table-head.padding-x` (`spacing.md`, `spacing.sm` at compact density).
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
