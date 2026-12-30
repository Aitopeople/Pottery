# Tables, boards and moves

For small trends in cells use [Sparkline or MiniBar](charts.md) independently of Recharts. Link detailed charts by stable row keys.

For `pottery-build` B13.

## Tables

- Keep the caller's fields, column order, alignment and sort direction. Pair each header's alignment with its values.
- Check the requested behavior and `pottery info table --api --json`. Read `features` and `installedFeatures`. Add only missing capabilities with `pottery add table --with sorting,selection` or the relevant IDs. Prerequisites are automatic. Examples are optional.
- Use `pottery add table` and native children from `@/components/ui/table` for hand-written rows, spans and any cell content. This path has no TanStack dependency.
- For managed rows use `<Table model={tableModel({rows, columns, getRowId, sorting: sorting()})} />`. Import `tableModel` and `TableColumn` from `table-model`, `sorting` from `table-sorting`. Set `sortable` on participating columns. Use stable unique IDs. Choose `cell(row)` independently of `sortValue(row)`. Allow charts, avatars, custom controls and other content with meaningful accessible names.
- Use `sorting({multiple: true})` for priority order. Server mode takes `{mode: "server", value: keys, onChange}`. Controlled and local sorting use arrays of keys with direction. Use `selection<Row>({canSelect})` for eligible IDs and nest `matching({queryKey, value, onChange})` only for explicit all-results selection. The caller owns actions, query scope, authorization and remote requests.
- For native TanStack v9 features or an existing React table, use `<Table model={tanStackModel(engine)} />`. The function child receives the exact engine for a custom view. Install `tanstack` or individual presets, e.g. `pottery add table --with globalFiltering,pagination`. Import `useTable`, `tableFeatures`, `tanStackModel` from `table-tanstack` and preset functions from the files listed in `pottery info`. Declare `tableFeatures({ ...globalSearch(), ...rowPages() })` outside render. Use stable data and columns. Use a single engine per table. The v9 instance accepts native options and plugins directly. Keep registered features stable and control state across intentional remounts.
- Choose only the behavior needed. Presets cover filtering, facets, pages, grouping, aggregation, column visibility, order, sizing, resizing, pinning on both axes, cell ranges, spans and row policies. Use the spec for names and prerequisites. Keep controls, fields and styling local. Tree children, value-based groups and merged cells solve different needs. For a new interaction check its effect on the current filter, page, focus or selection where relevant.
- Share `editing()`, `details<Row>(render)`, panel `expansion<Row>()`, `feedback()`, `virtualRows()`, labels and cell presentation between both bindings. Use `tanStackModel(engine, options)` for the automatic body. Key `options.columns` by resolved column ID, for example `{ hours: { edit: { value: r => String(r.hours), save } } }`. Keep native cell renderers and stable `getRowId`. Give custom function children the one-argument binding.
- For a mixed setup try `pottery add table --with globalFiltering,rowSorting,editing,details,virtualRows,feedback`. Standalone shared helpers default to the records path. Existing engine owners can request `tanstack,editing` etc. See ComposedRecords for one possible combination.
- Keep ordering, selection, sorting, sizing and tree state with the chosen engine. Use the native presets in the spec with an existing instance. For selection across server pages use `matchingPage` from `table-rowSelection` with eligible IDs and a query scope, or `matching` with managed records. Keep group totals read-only. A record detail panel is separate from child rows. Both bindings keep editable drafts and pending saves across filtering and paging while Table stays mounted. Supply stable row and column IDs across pages. Keep the table mounted through empty results. Reset its key when the account, data scope or permissions change. For persistence across navigation or reloads use caller storage.
- Compose `tree`, `ordering` and `sizing` on the records path. Windowing needs bounded maxHeight. Detail panels stay windowed and are measured separately. Import `virtualRows` from `table-virtual`. Scope optional `useTablePreferences` from `table-preferences` by user, table and schema. Feed its order and widths to the respective modules.
- For a custom layout use `<Table model={model}>{view => …}</Table>` with view.rows, view.columns, view.toggleSort and record actions. Render your own controls, details and feedback. Automatic-only options (sizing, editing, virtualRows, feedback and details) require the automatic renderer. Use expansion for custom disclosures. Switching registered engine features preserves local state and mounted editors. Reset intentionally with a new table key for unrelated data.
- Use tree rows for children with the same fields and independent actions. Use an aligned detail panel for extra context about one row. Keep the first value and its details visually connected.
- For space-constrained toolbars consider a labeled magnifier for search and funnel for filtering. Keep applied conditions and a clear action discoverable when collapsed. Escape returns focus to the trigger. Keep frequent search fields visible when useful. Reserve sort arrows for changing order.
- In a virtual table, long merged cells repeat at shared 20-row boundaries. Use repeatable labels, keep per-record actions in separate cells and check a boundary with a detail panel. Native unbounded tables retain continuous spans.
- Choose [emphasis](interaction.md) across visible rows. Distinguish status, next action and scope. Peer commands may share square icon controls with or without borders. Use local Lucide imports with `PotteryIcon` for defaults. Leave plain tables free of icon dependencies. Custom marks and filled media icons on ghost buttons are options. Give each control a row-specific name. Keep bulk actions separate. For a controlled query, SearchField can manage expansion and clearing. Input or a native search input also works.
- Edit a small reversible field inline. Use `edit.canEdit` for read-only totals and `edit.inputMode` for numeric entry. Keep the draft on failure, restore focus on save or cancel. A panel can hold related fields, a dedicated form can hold longer workflows.
- Check only the changed behavior and its relevant interactions. Missing optional features are available choices. They do not imply a failed check.
- Looking something up: the key fact and its action stay together at 360px. Comparing: the values stay aligned and within reach. Keep a sign and a unit with their number, and the full value available.
- Row hover is for rows that lead somewhere, not for headings or rows whose only link is a cell.

## Filters, totals and paging

- PaginationLinks for pages with a URL, Pagination for local state. Reload and Back keep a linked list's place; a transient search resets its page when the query changes.
- Reconcile totals with the filtered set before paging, and tell a page subtotal from a total. Check a change, no results and a reset.
- Clearing a search gives focus back to its field.

## Moving items

- Pair DragDrop with Droppable or Sortable: a still preview of one item, a grip for touch, and the same move in a menu or by keyboard.
- Check cancelling, two moves in a row and a failed save.

## Editing

- Keep the active record when others change, keep the draft when a save fails, and update the right record when it succeeds. Resume at the saved step without storing secrets.
- For an open-ended reason, require text when the custom entry is chosen, and carry that text through confirmation and submission.
