# Queue page

Which requests are waiting, and how do I move them on?

## Use when

- Requests arrive and wait to be worked through, stage by stage: returns to approve, refunds to pay, applications to review, appointments to accept, tickets to assign.
- People act on many at once (approve 20, reject 3) and need to know which ones did not go through.
- People find requests by a period and by numbers pasted from a spreadsheet or a message, and take lists out and back in as files.

## Not for

- A plain list with no stages to move through (notices, a directory, a catalogue): `list-page`. Tabs and moves on a list that does not move are furniture.
- One request's detail, its history and what happens to it next: `detail-page`, which the row's actions open.
- Creating or editing one request: `form-page`.
- Headline numbers of how much waits and how fast it moves: `dashboard-overview`.
- A board people drag cards across, column to column (a sprint board): `kanban-board`; a queue moves many rows at once by a button, not one card by hand.
- A handful of requests that fit on one screen without search: no template, just a Card or Item list.

## Frame

Group filters with a single fill. Retain field edges and selection cues.

On wide screens, Date and IDs start open when either has an initial value. Below 40rem keep the keyword, applied filter count, Search and Reset visible. Date and IDs start collapsed unless `defaultSearchExpanded` overrides it. Each of keyword, period and ID list counts once. Keep drafts and the user's expansion choice through searches and resizes. An excessive ID list reopens the field and focuses it.

Cards keep the request number, decision details, stage and actions together. Set `secondaryOnCard` for less urgent fields. Retry only the failed IDs with the original reason. Changing the selection dismisses that retry. A late response cannot reselect requests after a search or stage change.

`PageShell` with the default width. Change it when the page's content asks for another layout.

- Header: the title (what waits here) and, at its end, `ImportAction` and `ExportAction`. No description: the tabs' counts are the numbers.
- No filters row: `QueueSearch` is the first section, because a condition panel has several rows and collapses, and a filters row is one line.
- Then `QueueTabs`, a tab per stage with its count. Inside the open tab, in this order: `BulkResult` (after a move, until dismissed), `BulkActions` (while rows are selected and this stage has moves), then exactly one of `ListError`, `ListEmpty` or `RecordTable`, then pagination (only when there is more than one page).
- `RecordTable` shows its own skeleton rows while rows load, the first time (the tabs without counts) and after each new tab, page, sort or search.
- With no requests at all, `ListEmpty` stands alone: no search and no tabs, since there is nothing to narrow.
- The tab, page, sort and search conditions live in the URL (`useTableQuery` from `@/lib/table-query`, `sync: "url"`). In an app with a client-side router pass it as `router`, or a link to `?q=kim` changes the address and not the list.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `QueueSearch` | Required | `SearchPanel` with a period on a chosen date (`DateRangePicker` with `basis`), numbers pasted in bulk (`MultiValueInput`) and a keyword; applies on Search | Back-office work starts from a condition: yesterday's requests, these 40 order numbers. A search box alone cannot say which date or take a pasted column |
| `QueueTabs` | Required | A tab per stage, in workflow order, each with how many match the search | People see where work piles up before they open it, and each stage is a place they come back to |
| `RecordTable` (shared) | Required | The open stage's rows in DataTable's server mode, with checkboxes when the stage has moves | The same table as `list-page`, imported by path, so both pages keep one copy |
| `ResponsiveRecords` | Required | Cards below 40rem, a table above | Keep the same search, sorting, selection and actions at both widths |
| `FieldColumns` (shared) | Required | The content's fields as columns, each written by its kind | The column rules (wrapping, alignment, formatting, a stage in words) hold without being rewritten |
| `BulkActions` (shared) | Required | How many are selected and the moves this stage allows, each saying what it does to how many | A queue is worked in batches; a move that names its count is never a surprise |
| `BulkResult` | Required | After a move: how many moved and where; which did not, each by number with the server's reason; Try again | Some rows of a batch fail in real systems (a pickup that cannot be booked, an order already refunded). Without names and reasons people cannot fix them, and a success toast hides them |
| `ListEmpty` (shared) | Required | No requests at all; nothing in this stage; no match for the search | Each empty says something different: wait for the first request, this stage is clear, or change the search |
| `ListError` (shared) | Required | What failed and Try again, in the tab's place | A blank stage looks like "nothing waits"; people must know it failed |
| `MoveReason` | Optional | A dialog asking why before a move that needs it (rejecting), the reason required | The person on the other side gets an answer. Drop it when no move needs a reason |
| `RowActions` (shared) | Optional | One request's other actions: view it, view its order, message the customer | Moving is done in bulk; what is done to one request goes behind one button at the row's end |
| `ExportAction` | Optional | `ExportDialog`: this page, the whole search or the selection, the columns, and for personal data a reason and a password | Queues are handed to other people (a courier, accounting) as files; personal data leaves only with a reason where the rules ask for one |
| `ImportAction` | Optional | `ImportDialog`: the template, the file, how many rows went in and the failed rows to download | Bulk changes come back as spreadsheets (tracking numbers for 300 pickups); some rows failing must not fail the file |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| What one request is, as a noun people count in both languages | `entity` | A request: "12 requests", "요청 12건" | Yes |
| The stages a request waits in, in the order it moves through them | `statuses` | Requested, collecting, inspecting, completed, rejected | Yes |
| How requests move from stage to stage, and which moves need a reason | `moves` | Approve, mark picked up, complete; reject with a reason the customer sees | Yes |
| The columns people scan to decide, and how each is written | `fields` | Request number, when it was requested, type and order, product and option, customer, reason, stage | Yes |
| The stage the page opens on: where work waits | `defaultStatus` | Requested | No |
| The dates people search a period by | `dateBases` | Request date, order date | No |
| The numbers people paste in to find requests | `idKeys` | Request number, order number | No |
| What can be done to one request besides moving it | `rowActions` | View request, view order, message customer | No |
| What an export includes, and which of it is personal data | `exportColumns` | Numbers, dates, product, reason, stage; customer, phone and address as personal data | No |
| The page's title, what the search looks through, and what the import adds | `text` | "Returns and exchanges"; product or customer; pickup tracking numbers | No |

## Composition

- **Adapt `content.ts`, not the parts.** The request, its fields, stages, moves, search dates and export columns are all there; the page writes its own sentences ("Loading requests", "Moved 3 requests to Collecting") from `entity` and the stages' labels. A stage or move the brief does not name is asked about or marked as an assumption, never kept from the example. `contentIn(f)` writes it in the reader's language; a product with one language can write plain strings.
- **A tab is a stage, in the order requests move through them, with its count.** Counts tell people where work piles up; the order tells them what comes next. Five to six stages fit a laptop; more means some are not stages people work in (archive them under one "Closed" tab).
- **Open on the stage where work waits, oldest first.** A queue is worked from the front: the request that waited longest is the first one people see (`defaultStatus`, `defaultSort`).
- **The counts follow the search, not the tab.** With the search applied, every tab says how many of its rows match, so switching tabs never surprises.
- **Conditions apply on Search, not on every keystroke.** A queue's searches are deliberate and each one is a request to the server; Enter in the keyword searches, and Reset puts every condition back at once. A period always says which date it counts on (`basis`).
- **A move is a button that says what it does to how many** ("Approve 3 requests"), and a stage shows only the moves it allows. A move that ends a request (reject, cancel) is the danger style and asks for a reason first.
- **Partial failure is reported row by row and kept selected.** The page says how many moved and where, names each one that did not by its number with the server's reason, and keeps those selected so Try again moves exactly them. A failed request (the connection dropped) says nothing changed. Never report a batch with a toast: it disappears before people can read which rows failed.
- **Selection belongs to one stage and one search.** Switching tabs or searching clears it, so a move never acts on rows the person cannot see.
- **The page never fetches.** It keeps the tab, page, sort and search in `useTableQuery` and passes `q.state` to the loader, which answers one page of the tab, its total and every stage's count; after a move the loader fetches again. `sampleQueue` and `sampleFailuresIn` stand in for the server in the template and go when yours comes in.
- **Export follows the search; personal data leaves with a reason.** The export's counts are this page, everything the search found and the selection. Asking why and setting a file password are a Korean back-office rule (`exportSensitive`): they show in the Korean stories and are set by your own rules elsewhere.
- **Import reports, it does not fail the file.** The rows that could be saved are saved; the rest download with their reasons to fix and import again.
- **Parts shared with `list-page` are imported by path, not copied.** `RecordTable`, `FieldColumns`, `BulkActions`, `ListEmpty`, `ListError` and `RowActions` come from `../shared/parts`, so a fix there reaches both pages.
- **Five to seven columns,** as on `list-page`: what it is, when it came in, what it is about, who, why, its stage. The rest belongs to the request's detail page.

## States

| State | Story |
| --- | --- |
| Default: the stage where work waits, oldest first, counts on every tab | `Default` |
| Empty, first use: no requests at all; no search, no tabs | `EmptyFirstUse` |
| Empty stage: nothing waits in this tab; the others keep their counts | `EmptyStage` |
| Empty, no results: the search matches nothing; clear the conditions | `NoResults` |
| Loading: tabs without counts, real headers over skeleton rows | `Loading` |
| Refetching: a new tab, page or search on its way | `Refetching` |
| Error: what failed and Try again, inside the tab | `ErrorRetry` |
| Long text: names, products and reasons of extreme length | `LongText` |
| Another stage opened (flow) | `SwitchStage` |
| Paste and search by ID, or collapse and reopen the fields by keyboard | `SearchByNumbers` |
| Bulk move done: where the rows went (flow) | `BulkMoved` |
| Bulk move, partial failure: each failed row with its reason, kept selected, Try again (flow) | `BulkPartialFailure` |
| Select across pages and retry failed requests | `TwoPageRetry` |
| Bulk move request failed: nothing changed, Try again (flow) | `BulkRequestFailed` |
| A move that asks for a reason first (flow) | `MoveWithReason` |
| Export dialog open: rows, columns, and personal data in Korean (flow) | `ExportFile` |
| Import with failed rows: how many went in, the failed rows to download (flow) | `ImportReport` |
