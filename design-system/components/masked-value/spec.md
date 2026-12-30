# Masked value

A personal value (a phone number, an email, a date of birth) hidden until a person asks to see it and the product allows it. A refused reveal says so, and the value stays hidden.

## Caller decisions

Provide the masked form and server authorization. Only supply a value the current client is allowed to receive.

## Usage

Change `disclosureKey` on record or permission changes even for identical display text. A late grant for the old scope cannot reveal the new one. Masking only controls presentation. Enforce permissions before delivering private data.

- Changing `value` ends the current reveal and invalidates any pending check. Use a stable `key` per record and field so equal values in different records each need permission. Keep React elements passed as `value` stable when their content is unchanged.
- Use it on back-office screens for personal data a person sees only when they need it: on a member's detail page, in a DescriptionList value.
- `masked` is what shows while hidden; mask on the server, so the full value reaches the page only when allowed if you can ("010-****-5079"). `maskedLabel` says the same for screen readers ("Hidden, ends in 5079").
- `onReveal` is where the product decides: check the person's permission, log the view if the law or policy asks for it, and resolve `true` or `false`. It runs on every reveal, so each view can be logged.
- Pass `name` ("Phone number") so the Show button is heard with what it shows.
- Don't use it for passwords or secrets a person types (an input with a show toggle), or to hide data a person may never see (leave it out of the page).

## Variants

- `in-description-list` — as a DescriptionList value, several on one page, each revealed on its own → `InDescriptionList`

## Narrow screens

Check both masked and revealed widths, denial text and the hide action. Keep sensitive values out of hidden descriptions.

## States

- `hidden` — the masked form and a Show button; screen readers hear `maskedLabel` → `Default`
- `checking` — `onReveal` has not answered: the button reads "Checking…", stays focused and cannot be pressed again → `Checking`
- `revealed` — allowed: the full value, and a Hide button in place of Show → `Revealed`
- `refused` — `onReveal` resolved `false`: the value stays hidden and a line in `color.danger.fg` says the person lacks permission → `Refused`
- `failed` — `onReveal` rejected: the value stays hidden, a line says the check failed, and Show tries again → `Failed`
- Hover tints the ghost button `color.surface.muted`.

## Accessibility

- Role: a `group`, named by `name`, around the value, a Button and a status line.
- While hidden the masked text is `aria-hidden` and screen readers hear `maskedLabel` (default "Hidden"), not a string of stars. The value sits in a polite live region, so it is read when revealed and "Hidden" is read when hidden again.
- A refusal or failure fills a `role="status"` line that is always in the document, so it is announced.
- Keyboard: Tab reaches the button; Enter or Space reveals and hides. Focus stays on the button through every state; while checking it is `aria-disabled` but still focusable.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Show", "Hide", "Checking…", "Hidden", the refusal and failure sentences). Pass `labels` with only the entries to change.

## Spacing

- `spacing.xs` between the value and the button, `spacing.3xs` above the status line. The button is a ghost Button `size="sm"`, pulled in by `spacing.2xs` so the row keeps the text's height.
- The value is `text.body-sm` in `color.fg.default` with tabular figures; the status line is `text.label-sm` in `color.danger.fg`.

```pottery-rules
{
  "MaskedValue": { "gap": "spacing.xs" }
}
```
