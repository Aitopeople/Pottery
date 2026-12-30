# Form

A `<form>` that validates its Fields on submit and shows server errors on the matching Field.

## Caller decisions

Define fields, validation rules, submit effects and server error mapping. Use Field for an isolated control.

## Usage

Set `pending` while saving to mark the form busy and suppress repeat submits. Clear it after success or failure. The caller owns cancellation, error messages and when to reset values.

- Use for any set of Fields that is submitted together: settings, a new order, an invite.
- Give each Field a `name`. Pass errors returned by the server as `errors={{ [name]: message }}` and they appear in that Field's FieldError.
- Place the submit button at the left, below the last field. Don't disable it while the form is incomplete: let submit show the errors.
- For a single search box or a filter that applies as you type, a Form is not needed.

## Variants

None. One vertical layout; put Fieldsets inside for groups.

## Narrow screens

Submit with the keyboard open. Move to the first invalid field and verify draft preservation and access to retry.

## States

- `default` — Fields and the submit button → `Default`
- `invalid` — a Field failed validation or has a server error: its control turns `color.danger.fg` and its FieldError shows the message → `Invalid`
- Validation runs on submit by default and again on each change after that (`validationMode="onSubmit"`); set `validationMode="onBlur"` or `"onChange"` to validate earlier. An empty FieldError shows the browser's own validation message.

## Accessibility

- Role: a native `<form>` with `novalidate`; Base UI runs the validation and shows messages in FieldError instead of browser bubbles. Give the form an `aria-label` only when the page has more than one.
- Keyboard: `Enter` in a text control submits, as in any form. When submit finds invalid Fields, focus moves to the first invalid control.
- Focus: Form draws no focus of its own; controls show theirs.
- Name: each control's error is linked to it through `aria-describedby` and `aria-invalid`, so moving focus to it reads the message.

## Spacing

- `spacing.lg` between Fields, Fieldsets and the button row.

```pottery-rules
{
  "Form": { "gap": "spacing.lg" }
}
```
