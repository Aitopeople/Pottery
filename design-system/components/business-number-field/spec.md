# Business number field

A Korean business registration number (사업자등록번호): ten digits shown as 000-00-00000, the check digit tested when the field loses focus. Looking up whether the business is open is the product's job, through the optional `onVerify`.

**Korea only.** The format and the check digit are the National Tax Service's. Don't use it for another country's tax or company number (a VAT number, an EIN, a company registration number); write a field for that number instead. On a form that serves several countries, show it only when the business is in Korea.

## Caller decisions

Choose when the identifier is required and how to validate the business. Use Input for other identifier formats.

## Usage

- Replacing or clearing the number from the form discards the previous status and ignores any pending response for that number.
- The status button moves below the input when their row cannot fit the formatted number and the button together.
- Use it where a Korean business signs up, registers as a seller or asks for a tax invoice.
- The value is the digits only (`"1234567891"`); `onChange` gets digits only, ten at most. The field adds the hyphens as the person types or pastes, and keeps the caret after the same digit when they edit the middle.
- The check digit is tested on blur, not while typing: too few digits, or ten that fail the check, show an error then. Fixing the number clears it at once. `isValidBusinessNumber(text)` runs the same check for the form's submit. 000-00-00000 fails it.
- Passing the check digit says the number is well formed, not that the business exists or is open. For that, pass `onVerify(digits)`: call the National Tax Service's business status API (via data.go.kr) through your server and resolve to `{ status: "active" | "suspended" | "closed" | "unregistered", message? }`. A Check status button appears, usable once the number passes the check.
- What a closed business means for the form (block, warn, allow) is the product's decision; the field only says what the lookup found.
- Pass `invalid` and `error` for a form error such as a required field left empty; the field's own check comes first.

## Variants

- `with-verify` — `onVerify` given: a Check status button beside the box, usable once the number passes the check digit → `WithVerify`
- `invalid` — `invalid` and `error` from the form → `Invalid`

## Narrow screens

Keep leading zeros, grouping and the entire error visible after pasting. Check the caret at both ends.

## States

- `default` — empty, the format as a placeholder and a hint on where to find the number → `Default`
- `filled` — ten digits written 123-45-67891 → `Filled`
- `incomplete` — left with fewer than ten digits: says ten are needed, on blur → `Incomplete`
- `checksum-error` — ten digits that fail the check digit: says to check the certificate, on blur → `ChecksumError`
- `verifying` — the lookup has not answered: "Checking the business status…" → `Verifying`
- `active` — the lookup found an open business, in `color.success.fg` with words → `Active`
- `closed` — the lookup found a closed business, in `color.danger.fg` with words; `suspended` is written the same way in `color.warning.fg` → `Closed`
- `verify-failed` — the lookup failed: says so; Check status tries again → `VerifyFailed`
- `disabled` — `disabled`: shown but not editable → `Disabled`

## Accessibility

- Role: a Field: a labelled text box (`inputMode="numeric"`, so phones show a number pad), its hint and its error tied by `aria-describedby`; `aria-invalid` while an error shows.
- The status from `onVerify` is a `role="status"` line, always in the document, so the result is announced; it is written in words, never colour alone.
- Keyboard: type or paste digits; anything else is dropped. Backspace or Delete at a hyphen steps over it, and the next press removes the digit there. Tab leaves the box and runs the check. Tab then reaches Check status; Enter or Space looks it up. While a number fails the check, the button is `aria-disabled` but stays in the tab order, so it can be found.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language (the label, hint, errors and business status). Pass `labels` with only the entries to change.

## Spacing

- Field: `spacing.2xs` between the label, the box, the hint, the error and the status. `spacing.xs` between the box and Check status.
- Hint and status are `text.label-sm`; the status takes `color.success.fg`, `color.warning.fg` or `color.danger.fg` by what the lookup found, `color.fg.subtle` while checking.

```pottery-rules
{
  "BusinessNumberField": { "gap": "spacing.2xs" }
}
```
