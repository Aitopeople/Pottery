# Error summary

The errors of a submitted form, shown above the form. It takes focus when it appears, and each message is a link to its field. It follows the GOV.UK error summary pattern and NN/g's guidance on form errors.

## Caller decisions

Collect current issues in reading order and supply the affected field targets. Use Field for each inline error.

## Usage

`revealField(id)` can expand a section or select a step. Resolve after any asynchronous mount. The latest link owns the focus request. Use `onRevealError` for a rejected operation and `focusKey` to revisit a submitted set of errors.

- Use it on a form with more than a couple of fields, after a submit that fails validation. Put it at the top of the form, above the first field, and render it only after a submit: `errors` empty renders nothing.
- Pass one entry per invalid field, in the order the fields appear. Prefer the control's own `id`. For a group (`fieldset`), focus moves to its first available control, skipping hidden and disabled controls.
- Write each `message` exactly as the error shown next to the field (`FieldError`), saying what to do: "Enter a price of 100 or more", not "Invalid price".
- Keep the inline errors as well. The summary says what to fix; the error next to the field says it again where the person is typing.
- Pass `description` to explain why the user has returned to an earlier step. It appears between the heading and the field links.
- Pass `focusKey` (a submit count) so a second submit that still fails takes focus again.
- Don't use it for one field (the inline error is enough), for errors that come while typing, or for a failure that is not about a field (a server error: Alert).

## Variants

- `single` — one error: the same heading and a list of one, so the summary always reads the same way → `SingleError`

## Narrow screens

Activate each summary link, including a field under a sticky header. Verify focus is visible at the destination.

## States

- `default` — after a failed submit: heading and links, focused, with a focus ring → `Default`
- `long-message` — long messages, a Korean one with no spaces included, wrap inside the summary → `LongMessages`
- `after-submit` — appears above the form when Save fails, and takes focus → `AfterSubmit`
- `field-focused` — following a link puts focus in the field it names, with the field's label scrolled into view → `FieldFocused`
- With no errors the summary renders nothing. Links underline in the danger colour; hover changes nothing more.

## Accessibility

- Role: an outer `div` with `tabIndex={-1}` that takes focus, around a `role="alert"` region, as GOV.UK does. Focus moving to it is what makes a screen reader read it after a submit; the alert role announces it to screen readers that do not follow focus.
- The heading is an `h2` by default (`headingLevel={3}` inside a section that already has an `h2`). Messages are a list of links, `href="#id"`.
- Keyboard: Tab moves from the summary through its links; Enter on a link moves focus to the field, or to the first control inside a group, and scrolls the field's label (or the group's legend) into view. With no matching element the browser follows the hash.
- Focus moves to the summary when it appears and when `focusKey` changes. A 2px inset `color.danger.fg` outline covers the border without shifting the content. Links retain their `color.focus` ring on keyboard focus.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("There is a problem"). Pass `labels` with only the entries to change, or pass `title`.
- Colour is not the only signal: the heading, the list and the links say it is an error summary.

## Spacing

- Error links have a minimum width and height of `spacing.lg` (24px by default).
- `spacing.md` padding inside a `radius.md` box with a `color.danger.line` border on `color.danger.subtle`; text in `color.danger.fg`.
- `spacing.xs` between the heading (`text.body-md` semibold) and the list; `spacing.2xs` between links (`text.body-sm` medium, underlined).

```pottery-rules
{
  "ErrorSummary": { "padding": "spacing.md", "gap": "spacing.xs" }
}
```
