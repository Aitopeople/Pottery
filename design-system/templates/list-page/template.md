# List page

Which records are there, and what can I do with them?

On narrow layouts, expand the current sort to change columns. Clear filter keeps the search term. When comparison columns overflow, scroll within the table.

## Use when

- The page's job is to find records among many and act on one or a few: orders, customers, products, invoices, members.
- There are more records than fit on one screen, so people search, filter or page through them.
- Each record has a few fields people compare down a column (a status, a date, an amount).

## Not for

- A workspace roster with roles and pending invitations: `members-page`.
- One record's detail, its state and what happens next: `detail-page`.
- Creating or editing one record: `form-page`.
- Requests waiting to be moved on, stage by stage (returns to approve, tickets to answer): `queue-page`, the list's variant with a tab per stage.
- Headline numbers and trends: `dashboard-overview`, or `dashboard-comparison` to compare periods or segments.
- Settings saved with one button: `settings-page`.
- A handful of items that fit on one screen and are never searched (five team members, three plans): no template, just a Card or an Item list; a toolbar and pagination would be furniture.
- For a photo catalogue, start with `card-grid`. Keep a product name and a working link when a photo is missing. For a stock comparison, keep the list and its aligned quantities.
- For unified search across customers, orders and documents, start with `unified-results`. Show the type and destination of each result, preserve filters in the URL and distinguish a category with no matches from an empty search. A search over orders alone stays here.

## Frame

Use quiet row rules in tables. Distinguish separate records with fills in the narrow layout.

Use the default `PageShell` width for the standalone list. Use `width="wide"` for the split list and detail view.

- Header: the title (what the records are), a description with how many records match, and the one primary action (create a record) at the header's end.
- Filters row: `ListToolbar`, search and one filter. It is not shown on first use, when there is nothing to search.
- Content, in this order: `BulkActions` (only while rows are selected), then exactly one of `ListError`, `ListEmpty` or `RecordTable`, then pagination (only when there is more than one page). `RecordTable` shows its own skeleton rows while rows load, the first time and after each new page, sort or search.
- Every state shows in the table's place, so the header and toolbar never move.
- The page, sort, search and filter live in the URL (`useTableQuery` from `@/lib/table-query`, `sync: "url"`): a reload, a shared link and Back bring the same list back. In an app with a client-side router pass it as `router`, or a link to `?q=kim` changes the address and not the list.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `ListToolbar` | Required | A search box and one filter, in the filters row | A list people cannot narrow is a scroll; search and filter change the whole list, so they belong to the page, not the table |
| `RecordTable` | Required | The records, one per row, in DataTable's server mode: sortable headers, skeleton rows while loading, sideways scroll on its own | Rows line fields up in columns, so people compare them down the page; the rows arrive sorted and paged, so the table works the same on a thousand records as on twenty |
| `ResponsiveRecords` | Optional | Table, lookup rows or full cards based on container width and task | One query and one selection serve both layouts |
| `MemberExample` | Example | Members by grade and purchase totals | Only registered members with masked names enter the list |
| `ListDetail` | Optional | A detail pane beside or in place of the list | People can open successive records and return to the last one |
| `DetailExample` | Example | Invoices and purchase history | Compare amounts before opening the source record |
| `GroupedRecords` | Example | Collapsible groups and subtotals | Distinguish all matches from the current page |
| `InvoiceGroups` | Example | Invoices by status | Count unpaid bills across pages |
| `TimeSheet` | Example | Edit minutes and assignee | Keep drafts separate from saved values |
| `FieldColumns` | Required | The content's fields as columns, each written by its kind (id, text, date, money, status) | The column rules (wrapping, alignment, formatting, a status in words) hold for any record without being rewritten |
| `ListEmpty` | Required | First use: what the list will hold and the first action. No results: the search repeated and a way to clear it | An empty table under headers says nothing; outside the table the message has room and the next step |
| `ListError` | Required | What failed and Try again, in place of the table | A blank or half-drawn table looks like "no records"; the person needs to know it failed and what to do |
| `RowActions` | Optional | A menu of what can be done to one row, at the row's end | Keeps rows calm when a record has several actions. Drop it when there is one action (a Button in the cell) or none (the row is read only) |
| `BulkActions` | Optional | How many rows are selected, and what can be done to all of them | Only when work is done to many records at once; without it the table has no checkboxes |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| What one row is, as a noun people count in both languages | `entity` | An order: "23 orders", "주문 23건" | Yes |
| The columns people scan and search by, and how each is written | `fields` | Order number, when it was ordered, customer with company, status, total | Yes |
| The order the list opens in, and which columns people sort by | `defaultSort` | Newest order first; sortable by when it was ordered, customer and total | No |
| The states a row can be in, when people filter by them | `statuses` | Paid, shipping, delayed, canceled | No |
| What can be done to one row | `rowActions` | View, print invoice, change shipping status, cancel | No |
| What is done to many rows at once | `bulkActions` | Print invoices | No |
| The page's title, what the search looks through, and the first action on an empty list | `text` | "Orders"; order number, customer or company; enter a phone order | No |

## Composition

- The sample order page uses `responsive="lookup"`. Below 40rem a single divider separates adjacent rows. Each row keeps the order number, status, amount and actions together. Set `secondaryOnCard` on dates and customer fields to place them under More fields. The first column stays visible beside its checkbox. Resizing preserves sorting, masking, selection and focus.
- Use `responsive={false}` for side-by-side comparisons. Passing custom `content` also keeps the table unless you specify a mode. Lookup and table modes retain individual selections across pages. Use `<ListPage responsive />` for full cards with page-scoped selection. Search, filter, page and sort changes clear that selection.
- Compute group totals across all matches. Show page subtotals after sorting and paging. Include collapsed rows. Never send restricted amounts to the client.
- The `TimeSheet` example keeps changes in memory by default. Pass the app’s save function as `save`. Return `saved` with the confirmed values for the same row or `conflict` with the latest row for comparison. If the function throws, the editor keeps the draft and offers a retry.
- Return `forbidden` only when the user can still read the row but can no longer edit it. The editor keeps the draft available to copy. If read access ends, the app must remove the data from view. The app’s storage layer checks authorization and revisions and prevents retries from applying the same change twice.
- For consecutive lookups, use `ListDetail` with a stable loader that checks access on each request and changes with the account. Opening adds one history entry. The next record replaces it. Back restores the last row or the heading. A direct link must also offer Back to list. Keep only a safe record ID in `detail`. Drop unused examples and their stories when adapting the list.

- **Adapt `content.ts`, not the parts.** The record, its fields, statuses and actions are all in `content.ts`; the page writes its own sentences ("Loading orders", "Search orders") from `entity`. A field the brief does not name is asked about or marked as an assumption, never kept from the example. `contentIn(f)` writes it in the reader's language; a product with one language can write plain strings.

- **The page never fetches.** It keeps the list's state in `useTableQuery` and passes `q.state` to the loader (React Query, SWR, a route loader); the loader's pending, error and fetching flags are the page's `status` and `fetching`. `sampleQuery` stands in for the server in the template and goes when your loader comes in. Sorting, searching and paging on the server is what lets the page hold real data; a page that sorts its rows in the browser breaks the first time the list has more than one page.
- **The list's state is in the URL.** People share a filtered list, reload it and come back to it with Back; a list that forgets its page and search on reload sends them to the top. Only what differs from the defaults is written, so a plain link stays plain.
- **Make a column sortable when people look for its top or bottom:** the newest, the largest, a name in order. Dates and amounts sort newest or largest first (`sortFirst: "desc"`). The order the list opens in is `defaultSort`.
- Preserve the caller’s fields and order. The sample puts customer and company in separate columns. Choose the count for the task and available space.
- Start with one line and stable track widths. Press a clipped string to read it. Cards show the full text.
- Below 640px the comparison example keeps the first field and fields marked `compare`. Expand a row for other values or switch to all columns.
- **Numbers, money and dates go through `useFormat()` and money is right-aligned.** So columns of amounts line up and read the same in both languages. `datetime` and `date` fields are moments in the PotteryProvider's time zone. A `day` field is a calendar date that no time zone moves.
- **A status is a Badge with words,** never a coloured dot alone (`pottery-a11y` A8).
- **One search box and at most three filters in the toolbar.** Each filter is a decision people make often; rare ones go to a filter panel, not the row.
- **The empty message stands outside the table.** No results repeats the search (shortened when it is very long; the full text stays in the box) and offers to clear it; first use says what will appear and offers the first action.
- **Page, don't scroll forever,** when people come back to a place in the list (page 3 of today's orders). Infinite scroll fits a feed, not a list people work through.
- **Use one filtered set.** Apply search, date range and status together in `matched`. Derive amounts and counts from that set before paging, or request them from the same server query. For a group of statuses offer the whole group too. Check zero matches, reset and page two. Keep `Loading` and `ErrorRetry` even for sample records. Keep unrelated charts and KPIs on a dashboard.
- **Protect personal fields.** Use a non-sensitive `rowId` for action labels and a custom `cell` with `MaskedValue` for names and contacts. Reveal only on authorization. Check the narrow layout and accessible names too.

## States

| State | Story |
| --- | --- |
| Members with masked names and totals | `ResponsiveMembers` |
| Selected record at either width (flow) | `ResponsiveSelection` |
| Long values in a narrow container | `ResponsiveLongText` |
| Loading in either layout | `ResponsiveLoading` |
| Invoices filtered by payment and due date | `InvoiceList` |
| Grouped totals | `GroupedInvoices` |
| Minutes per project | `WorkLog` |
| Search tasks and assignees and filter by status | `Tasks` |
| Invalid minutes | `InvalidTime` |
| Pending save | `SavingTime` |
| Failed save | `SaveFailed` |
| Successful retry | `TimeSaved` |
| Concurrent edit | `TimeConflict` |
| Permission change | `TimePermissionChanged` |
| Open invoice (flow) | `InvoiceDetail` |
| Customer purchases (flow) | `PurchaseHistory` |
| Default: a first page of 23 orders, pagination below | `Default` |
| Compare aligned columns at any width | `ComparisonTable` |
| All fields per card on narrow screens | `FullCards` |
| Open an order by ID | `OrderDetail` |
| Return to the same order in the list | `ReturnToOrder` |
| Empty, first use: no records yet, no toolbar, the first action | `EmptyFirstUse` |
| Empty, no results: the search repeated outside the table, Clear search | `NoResults` |
| Loading: real headers over a page of skeleton rows, announced once | `Loading` |
| Refetching: a new page, sort or search on its way; skeleton rows of the same size, toolbar and headers stay | `Refetching` |
| Error: what failed and Try again, in the table's place | `ErrorRetry` |
| Long text and big numbers: names and companies of extreme length wrap; a nine-figure total | `LongText` |
| Sorted by a column: the header says how, the rows come back in that order (flow) | `Sorted` |
| Row actions menu opened (flow) | `RowActions` |
| Rows selected: BulkActions with the count (flow) | `BulkSelection` |
