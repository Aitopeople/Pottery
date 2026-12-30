# Tags input

Free text entries with paste, individual removal and a recoverable limit.

## Caller decisions

Choose a label, distinct initial strings, optional limit and form name. Set business rules for forbidden terms and case sensitivity in the product.

## Usage

`tagKey={tag => tag.toLowerCase()}` treats case variants as equal while keeping the accepted spelling. The default trims and normalizes Unicode. The same rule applies to typing and paste.

Enter free text as removable entries. Choose Combobox for predefined options. Use `value` with `onValueChange` or `defaultValue`. Accept entries with Enter, comma or Add. A paste with commas, tabs or newlines replaces the selection and adds the resulting terms. Trim ends and compare case-sensitive NFC. A repeated `name` submits accepted terms only. Text still in the field when the form is submitted is added as a tag first. Use MultiValueInput for reviewing a pasted batch of identifiers.

## Variants

- `free` — open vocabulary → `Default`

## Narrow screens

Check long terms, individual remove actions and the input after line wrapping. The pending remainder must stay editable. In a short viewport, add multiple entries in sequence and check the focused input and limit message together as rows wrap.

## States

- `ready` — accepted list with a draft → `Default`
- `limit` — additional terms remain editable → `AtLimit`
- Submitting the form with text past the limit stops the submit, says the limit and focuses the field. Text that only repeats a tag is skipped and the form submits.
- `remove` — focus moves to a survivor → `RemoveLast`
- Duplicates are skipped and announced. Disabled entries cannot be removed or submitted.
- A form reset clears the draft and feedback and restores an uncontrolled list to `defaultValue`. The caller updates a controlled list. Cancelling reset preserves the draft and list.

## Accessibility

The labelled field describes delimiters and status. Backspace in an empty field first focuses the last remove action. Delete, Backspace or button activation removes it. Composition does not commit.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Add", the hint, "Remove <tag>", the limit and duplicate messages). Pass `labels` with only the entries to change.

## Spacing

Rows and entries use `spacing.xs`, text and remove control use `spacing.2xs`.

```pottery-rules
{
  "TagsInput": { "gap": "spacing.xs" }
}
```
