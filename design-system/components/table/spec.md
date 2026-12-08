# Table

Shows data compared across rows and columns. If you need sorting, selection or pagination, use Data Table.

## Spacing

- Cell padding is `spacing.md`. In business presets, the same token shrinks at compact density
- Header cell height is `spacing.control-md`, horizontal padding is `spacing.md`
- Space to the caption below the table is `spacing.sm`

```pottery-rules
{
  "TableCell": { "padding": "spacing.md" },
  "TableHead": { "padding": "spacing.md", "height": "spacing.control-md" }
}
```

## Accessibility

- Right-align numeric columns
- Mark selected rows with `selected`, and show the state with a checkbox as well as color
