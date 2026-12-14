# Form page

What do I enter to create or change a record?

## Use when

- People make one new record, or change the fields of one existing record, and then move on to it: a product, a customer, a coupon, a job posting.
- The record has enough fields (roughly four to thirty) that people need them grouped, explained and checked before it is sent.
- A wrong value has to be caught and explained before it is sent, and a value only the server can check (a code already used) has to come back to its field.

## Not for

- A setup task with several steps and a final review: `form-wizard`.
- Settings kept in place, where saving leaves people on the same values: `settings-page`.
- Onboarding or checkout: `PageShell` alone with a Stepper; each step is its own small form with its own send.
- Reading one record's state and what happens next: `detail-page`; it links to this page for "Edit".
- Changing many records at once (a price change for a whole category): `list-page` with bulk actions.
- One or two fields, such as a rename: `PageShell` with a Dialog, or an inline edit on the record's page.

## Frame

Use plain fieldsets with visible legends and keep the individual input edges.

`PageShell` with the default width; the form inside is no wider than `container.md`, so labels, help and errors stay readable in one column. Not to be changed on a page.

- Header: the title says the action and the record ("New product", "Edit product"); on edit the description names the record. No header actions: the page's actions are at the form's end.
- No filters row, no sidebar.
- Content: one form. `ErrorSummary` first (only after a submit that found errors), then the sections in order, then `SaveError` (only after a failed send), then `SaveBar` at the left under the last section, with Cancel after the primary button.
- While an existing record loads, `SettingsLoading` stands where the form will be; if loading fails, `ListError` does. A new record has nothing to load.
- A field's error shows under it; the summary of every error shows above the form and takes focus; a failed send shows above the button; the saved notice is a toast at the viewport's corner, and the product then moves to the record.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `FormSection` | Required | One group of related fields: a Fieldset with a legend and an optional one-line description | Groups give a long form a structure people can scan, and screen readers name the group when focus enters it |
| `FormFields` | Required | One section's Fields from the content's definitions: label, control, help, and the error under each | Every Field follows the same rules (a visible label, optional ones marked, the error tied to its control, a link target for the summary) without being rewritten |
| `SaveBar` (from `settings-page`) | Required | The page's one primary button, its sending state, and Cancel after it | One send for the whole record. It is never disabled for an incomplete form; pressing it shows what is missing |
| `SaveError` (from `settings-page`) | Required | That sending failed, that the input is still there, and to try again | A failed send must not look like success or lose what was typed |
| `DiscardChanges` | Required | A confirm when Cancel would throw away typed changes, with Keep editing first | A long form is expensive to type again; leaving with nothing changed asks nothing |
| `SettingsLoading` (from `settings-page`) | Optional | The real legends with Skeleton fields while the record loads | Editing keeps the form's shape until the record arrives; a create-only page drops it |
| `ListError` (from `list-page`) | Optional | What failed to load and Try again | Without the record the form would show blanks that overwrite it on save; a create-only page drops it |
| `PostalAddress` | Example | A postal address found through the product's search (`AddressField`), here the return address a Korean store gives per product | Shows how a regional field plugs in with the product's provider; it renders only in the Korean example, and a page with no address deletes it |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| What one record is | `entity` | A product an online store lists for sale | Yes |
| The groups of fields, and in each the fields with their rules, error messages and help | `sections` | Product details (name, category, seller code, description); pricing and inventory (price, stock, tax-free); sale start (date and time); in Korean, the return address | Yes |
| What a new record starts with | `newValues` | Every field empty, tax-free off | Yes |
| What the button says when making and when changing a record | `submit` | "Register product" and "Save changes" | No |
| A real record to edit, and the longest real values | `record` | An organic cotton T-shirt at 29,000 won, 140 in stock | No |

## Composition

- **Adapt `content.ts`, not the parts.** The sections, every field with its rules and messages, the new record's values and the page's words are in `content.ts`; the page and `FormFields` only render them. A rule or message the brief does not give is asked about or marked as an assumption, never kept from the example.
- **One form for both making and changing a record.** The page is in edit mode when it gets a `record`; the title, the button and the toast change with it, the fields do not. Two pages drift apart.
- **One primary button, at the end, named for what it does** ("Register product", "Save changes"), and Cancel after it as a secondary button. Never a second send.
- **A section is two to six related Fields under a legend of two or three words.** Order sections the way people think of the record: what it is first, then its numbers, then when and where. A field the record cannot exist without comes before its options.
- **Mark the optional fields, not the required ones.** Most fields of a record are required; "(optional)" after the few that are not is shorter and clearer than an asterisk on all the others.
- **Check a typed field when focus leaves it, and every field on submit.** An empty field is not flagged on blur before the first submit, so tabbing through stays quiet. Do not disable the button until the form is valid: people cannot tell why it is grey.
- **On submit, the error summary comes first.** It lists every error in field order, in the same words as under each field, takes focus, and links to each field (`ErrorSummary`, `pottery-a11y` A9). It changes only on the next submit; the field's own error clears as soon as the value is fixed.
- **A value only the server can check goes back to its field** (`save` resolves to `{ errors }` by field name) and into the summary, exactly like a rule the page checks.
- **While sending, lock the inputs and keep the button focused** (`focusableWhenDisabled`), so nothing changes under a send in flight and focus is not lost.
- **A failed send keeps every value.** The inputs stay as typed, and the same button tries again.
- **Say it was kept, then move on to the record.** A toast says so, and `onSaved` takes people to the record or its list; staying on a filled form invites a second, duplicate record.
- **Cancel asks before throwing away typed changes,** and only then; with nothing changed it leaves at once.
- **Regional fields are parts with a provider slot.** An address or business number field ships the flow; the search or lookup is the product's (`searchAddress`). They render only where the region needs them.

## States

| State | Story |
| --- | --- |
| Create: every field empty, optional ones marked, the primary button and Cancel | `Create` |
| Edit: the form starts from the record, the description names it | `Edit` |
| Loading: real legends over Skeleton fields, no button | `Loading` |
| Load failed: what failed and Try again | `LoadError` |
| Long values: a 60-character name, a long description in one word, the largest numbers | `LongText` |
| Invalid on blur: the error under the field, tied to it (flow) | `Invalid` |
| Errors after submit: the summary above the form, focused, linking to each field (flow) | `ErrorsAfterSubmit` |
| A summary link followed: focus in its field (flow) | `ErrorFieldFocused` |
| Submitting: the button says so and keeps focus, inputs locked (flow, a service that never answers) | `Submitting` |
| Send failed: the Alert above the button, the typed value kept (flow, a service that fails) | `SaveFailed` |
| Server refused a value: in the summary and under its field (flow) | `ServerFieldError` |
| Saved: a toast, then the product moves on (flow) | `Saved` |
| Cancel with changes: asked before discarding (flow) | `DiscardChanges` |
