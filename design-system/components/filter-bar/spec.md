# Filter bar

Omit onApply for live filtering. Use as="div" inside an existing form. onReset is optional. Supply actions to replace the controls or null to hide them.

Set direction="column" for stacked actions. The fields and actions can be styled independently.

Live or submitted filters with optional actions and summary.

Use growFields={false} for intrinsic field widths. classNames controls the row, fields, actions and summary independently.

## Caller decisions

Optional `SearchField` (`--with search`) · Expand search on demand and clear the query independently. Use `--with only:search` to install it on its own.

Supply controls, stable applied IDs, clear policy, error copy and request cancellation. Decide whether Reset returns to defaults or removes all constraints.

## Usage

Use `editWhilePending` to keep draft controls editable while built-in submit and reset remain locked. Store the submitted snapshot separately. On navigation, choose explicitly whether restored URL state replaces a dirty draft and cancel stale requests.

Choose live or submitted filters. The product owns the query and URL. Use a named form for explicit submission. Set `dirty` while editing, `pending` until completion and `error` after a failure. Commit `applied` only after success. On Back, restore the query and fields together. Disable custom portalled controls separately when locked.

## Variants

- `summary` — omit `onRemove` or set `removable={false}` per fixed item → `Default`

## Narrow screens

Allow fields, actions and applied labels to reflow in reading order. Check an unbroken label and a two-line field description at 200% browser zoom.

## States

- `editing` — current form and applied summary → `Default`
- `failed` — applied labels survive retry → `Retry`
- `pending` — blocks repeated changes → `Pending`

## Accessibility

Label every field. Enter submits after composition. Removing an applied filter moves focus to Apply or the field group. Translate `labels` and announce the result count beside the results.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Apply", "Reset", "Applied filters"). Pass `labels` with only the entries to change.

## Spacing

Use `spacing.sm` between fields and groups and `spacing.xs` between actions.

```pottery-rules
{
  "FilterBar": { "gap": "spacing.sm" }
}
```
