# Editable

Edit and save one value in place, keeping a failed draft available for retry.

## Caller decisions

Supply a stable record `key`, label, initial value, validation and save policy. The server must check permission and the original version even if a client cancels.

## Usage

`onDraftChange` reports local edits and sends `null` on explicit save or cancellation. Persist by record ID when navigation can unmount the editor. Use a stable record key and honour the save signal.

Edit a single value in place. Choose a form for several related fields. Pass `value` with `onValueChange` or start with `defaultValue`. `validate` returns an error string or undefined. `onSave(next, previous, signal)` resolves before `onValueChange`. Reject to keep the text for retry. `onSave` may apply the new value to `value` itself, for example optimistically; only a value that differs from the draft counts as a conflict. Change the key when switching records, even if they have the same value.

## Variants

- `single` — one named edit at a time → `Default`

## Narrow screens

Allow the value and actions to wrap. Check long unbroken text, error, cancel and save at 320px and separately at 200% browser zoom.
In a short window, reject a save from the input, then from the Save button with keyboard and touch. Keep the active control and error in view when both fit. A late response must leave focus and scrolling alone after the user moves on.

## States

- `idle` — value or empty placeholder → `Default`
- `saved` — value committed once → `Saved`
- `pending` — cancellation aborts the request → `Pending`
- `failed` — edit again or retry → `Failed`
- `disabled` — discards the draft → `Disabled`
- When the source value changes during editing, the draft stays readable. Cancel to read the new value.

## Accessibility

The group and text input share a visible name. Enter saves after composition, Escape cancels. Errors are announced and linked to the field. Return focus to Edit if still inside. Localize `labels`.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language (the buttons, "No value" and the errors). Pass `labels` with only the entries to change.

## Spacing

Use `spacing.xs` between label, field, error and controls. Keep the control target size when buttons wrap.

```pottery-rules
{
  "Editable": { "gap": "spacing.xs" }
}
```
