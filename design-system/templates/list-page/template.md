# List page

Which records are there, and what can I do with them?

## Use when

- The page's job is to find records among many and act on one or a few: orders, customers, products, invoices, members.
- There are more records than fit on one screen, so people search, filter or page through them.
- Each record has a few fields people compare down a column (a status, a date, an amount).

## Not for

- One record's detail, its state and what happens next: `detail-page`.
- Creating or editing one record: `form-page`.
- Requests waiting to be moved on, stage by stage (returns to approve, tickets to answer): `queue-page`, the list's variant with a tab per stage.
- Headline numbers and trends: `dashboard-overview`, or `dashboard-comparison` to compare periods or segments.
- Settings saved with one button: `settings-page`.
- A handful of items that fit on one screen and are never searched (five team members, three plans): `PageShell` with a Card or an Item list; a toolbar and pagination would be furniture.
- Records people browse by picture (a gallery, a catalogue of products by photo): `PageShell` with a Grid of Cards; a table hides what they look for.

## Frame

`PageShell` with the default width. Not to be changed on a page.

- Header: the title (what the records are), a description with the total count, and the one primary action (create a record) at the header's end.
- Filters row: `ListToolbar`, search and one filter. It is not shown on first use, when there is nothing to search.
- Content, in this order: `BulkActions` (only while rows are selected), then exactly one of `ListLoading`, `ListError`, `ListEmpty` or `RecordTable`, then pagination (only when there is more than one page).
- Every state shows in the table's place, so the header and toolbar never move.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `ListToolbar` | Required | A search box and one filter, in the filters row | A list people cannot narrow is a scroll; search and filter change the whole list, so they belong to the page, not the table |
| `RecordTable` | Required | The records, one per row, in a table that scrolls sideways on its own | Rows line fields up in columns, so people compare them down the page |
| `FieldColumns` | Required | The content's fields as columns, each written by its kind (id, text, date, money, status) | The column rules (wrapping, alignment, formatting, a status in words) hold for any record without being rewritten |
| `ListEmpty` | Required | First use: what the list will hold and the first action. No results: the search repeated and a way to clear it | An empty table under headers says nothing; outside the table the message has room and the next step |
| `ListLoading` | Required | The real headers over a page of Skeleton rows | The layout holds while the rows load, so nothing jumps |
| `ListError` | Required | What failed and Try again, in place of the table | A blank or half-drawn table looks like "no records"; the person needs to know it failed and what to do |
| `RowActions` | Optional | A menu of what can be done to one row, at the row's end | Keeps rows calm when a record has several actions. Drop it when there is one action (a Button in the cell) or none (the row is read only) |
| `BulkActions` | Optional | How many rows are selected, and what can be done to all of them | Only when work is done to many records at once; without it the table has no checkboxes |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| What one row is, as a noun people count in both languages | `entity` | An order: "23 orders", "주문 23건" | Yes |
| The columns people scan and search by, and how each is written | `fields` | Order number, when it was ordered, customer with company, status, total | Yes |
| The states a row can be in, when people filter by them | `statuses` | Paid, shipping, delayed, canceled | No |
| What can be done to one row | `rowActions` | View, print invoice, change shipping status, cancel | No |
| What is done to many rows at once | `bulkActions` | Print invoices | No |
| The page's title, what the search looks through, and the first action on an empty list | `text` | "Orders"; order number, customer or company; enter a phone order | No |

## Composition

- **Adapt `content.ts`, not the parts.** The record, its fields, statuses and actions are all in `content.ts`; the page writes its own sentences ("Loading orders", "Search orders") from `entity`. A field the brief does not name is asked about or marked as an assumption, never kept from the example.

- **Columns follow how people scan a row: what it is, when, who, state, how much, then actions.** The identifying column comes first because every row action and checkbox names the row by it.
- **Five to seven columns.** More than that and the table scrolls sideways on a laptop; move the rest to the record's detail page, which the row opens.
- **Text wraps; it is not cut off.** A truncated name with the full text in `title` cannot be read by keyboard, touch or screen reader (`pottery-a11y` A13). Korean keeps words whole; a word longer than its column widens the table, which scrolls in its own container.
- **Numbers, money and dates go through `@/lib/format` and money is right-aligned.** So columns of amounts line up and read the same in both languages.
- **A status is a Badge with words,** never a coloured dot alone (`pottery-a11y` A8).
- **One search box and at most three filters in the toolbar.** Each filter is a decision people make often; rare ones go to a filter panel, not the row.
- **The empty message stands outside the table.** No results repeats the search (shortened when it is very long; the full text stays in the box) and offers to clear it; first use says what will appear and offers the first action.
- **Page, don't scroll forever,** when people come back to a place in the list (page 3 of today's orders). Infinite scroll fits a feed, not a list people work through.
- **Add a section only for the list's own job,** such as a summary strip of counts by status above the table. A chart or KPIs that answer a different question belong on a dashboard.

## States

| State | Story |
| --- | --- |
| Default: a first page of 23 orders, pagination below | `Default` |
| Empty, first use: no records yet, no toolbar, the first action | `EmptyFirstUse` |
| Empty, no results: the search repeated outside the table, Clear search | `NoResults` |
| Loading: real headers over Skeleton rows, announced once | `Loading` |
| Error: what failed and Try again, in the table's place | `ErrorRetry` |
| Long text and big numbers: names and companies of extreme length wrap; a nine-figure total | `LongText` |
| Row actions menu opened (flow) | `RowActions` |
| Rows selected: BulkActions with the count (flow) | `BulkSelection` |
