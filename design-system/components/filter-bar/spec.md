# Filter bar

Set direction="column" for stacked actions. The fields and actions can be styled independently.

A draft filter form with an applied summary and separate reset and removal actions.

Use growFields={false} for intrinsic field widths. classNames controls the row, fields, actions and summary independently.

## Caller decisions

Supply controls, stable applied IDs, clear policy, error copy and request cancellation. Decide whether Reset returns to defaults or removes all constraints.

## Usage

Separate draft controls from applied filters. The product owns the query and URL. Place controlled fields inside this named form. Keep it outside other forms. Set `dirty` while editing, `pending` until completion and `error` after a failure. Commit `applied` only after success. On Back, restore the query and fields together. Disable custom portalled controls separately when locked.

## Variants

- `summary` — omit `onRemove` or set `removable={false}` per fixed item → `Default`

## Narrow screens

Allow fields, actions and applied labels to reflow in reading order. Check an unbroken label and a two-line field description at 200% text.

## States

- `editing` — current form and applied summary → `Default`
- `failed` — applied labels survive retry → `Retry`
- `pending` — blocks repeated changes → `Pending`

## Accessibility

Label every field. Enter submits after composition. Removing an applied filter moves focus to Apply. Translate `labels` and announce the result count beside the results.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Apply", "Reset", "Applied filters"). Pass `labels` with only the entries to change.

## Spacing

Use `spacing.sm` between fields and groups and `spacing.xs` between actions.

```pottery-rules
{
  "FilterBar": { "gap": "spacing.sm" }
}
```
