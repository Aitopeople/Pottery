# Tags input

Free text entries with paste, individual removal and a recoverable limit.

## Caller decisions

Choose a label, distinct initial strings, optional limit and form name. Set business rules for forbidden terms and case sensitivity in the product.

## Usage

Enter free text as removable entries. Choose Combobox for predefined options. Use `value` with `onValueChange` or `defaultValue`. Accept entries with Enter, comma or Add. A paste with commas, tabs or newlines replaces the selection and adds the resulting terms. Trim ends and compare case-sensitive NFC. A repeated `name` submits accepted terms only. Use MultiValueInput for reviewing a pasted batch of identifiers.

## Variants

- `free` — open vocabulary → `Default`

## Narrow screens

Check long terms, individual remove actions and the input after line wrapping. The pending remainder must stay editable. In a short viewport, add multiple entries in sequence and check the focused input and limit message together as rows wrap.

## States

- `ready` — accepted list with a draft → `Default`
- `limit` — additional terms remain editable → `AtLimit`
- `remove` — focus moves to a survivor → `RemoveLast`
- Duplicates are skipped and announced. Disabled entries cannot be removed or submitted.
- A form reset clears the draft and feedback and restores an uncontrolled list to `defaultValue`. The caller updates a controlled list. Cancelling reset preserves the draft and list.

## Accessibility

The labelled field describes delimiters and status. Backspace in an empty field first focuses the last remove action. Delete, Backspace or button activation removes it. Composition does not commit. Translate `labels` including the removal function.

## Spacing

Rows and entries use `spacing.xs`, text and remove control use `spacing.2xs`.

```pottery-rules
{
  "TagsInput": { "gap": "spacing.xs" }
}
```
