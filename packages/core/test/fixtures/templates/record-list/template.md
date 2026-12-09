# Record list

Which records are there, and what can I do with them?

## Use when

- A table of orders, users or invoices with search and filters

## Not for

- One record's detail: start from `record-detail`
- A dashboard of headline numbers: start from `metric-overview`

## Frame

`PageShell` with the toolbar in `filters`, width `wide`. Empty and error states show in place of the table.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| ListToolbar | required | Search and filters | Finding a record is the page's first job |
| BulkActions | optional | Actions on selected rows | Only when several rows change at once |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| Entity | `entity` | order | yes |
| Fields | `fields` | order number, customer, total | yes |
| Row actions | `rowActions` | refund | no |

## Composition

- Keep the toolbar above the table: filters change what the table shows.

## States

| State | Story |
| --- | --- |
| Default | `Default` |
| No records | `Empty` |
