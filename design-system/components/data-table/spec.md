# Data Table

Renders a table from column definitions (`columns`) and rows (`rows`). Cell spacing follows Table.

## States

Default · row selection (all, some, none) · empty state · loading (in a later release)

Built-in text is English. To show it in another language, pass `labels` with only the entries to change, for example `` labels={{ selectAll: "전체 선택", selectRow: (id) => `${id} 선택` }} ``. The empty-state text is `empty` ("No data" by default).

```pottery-rules
{
  "DataTable": { "padding": "spacing.md" }
}
```
