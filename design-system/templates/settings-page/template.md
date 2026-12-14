# Settings page

How do I change these settings and save them?

## Use when

- People change a set of saved values and keep them with one button: workspace details, a profile, notification preferences, billing contacts.
- The values are related enough to review together before saving.
- A wrong value has to be caught and explained before it is saved.

## Not for

- A setup task with several steps and a final review: `form-wizard`.
- The workspace's plan, usage and invoices: `billing-page`.
- Who belongs to the workspace and what each role permits: `members-page`.
- A setting that applies the moment it is flipped, with nothing to save: `PageShell` with a Section of Switches, each with its own result (`switch` spec).
- Onboarding or checkout: `PageShell` alone with a Stepper; one save at the end of many screens hides where it failed.
- Creating a new record, or editing one record's fields: `form-page`; its success leads to the record, not back to the same values.
- A list of records to search and act on: `list-page`.
- Settings so many that people navigate them (dozens of groups): `PageShell` with a `sidebar` of groups, one settings page per group.

## Frame

Use a plain Fieldset and its legend for related controls. Keep input boundaries visible.

`PageShell` with the default width; the form inside is no wider than `container.md`, so lines of labels and help stay readable. Not to be changed on a page.

- Header: the title (whose settings), and a description of what can be changed. No header actions: the page has one action, and it is at the form's end.
- No filters row.
- Content: one Form. Its sections in order, then `SaveError` (only after a failed save), then `SaveBar` at the left under the last section.
- While loading, `SettingsLoading` stands where the form will be; if loading fails, `ListError` does.
- Validation errors show under their field; a failed save shows above the button; the saved notice is a toast at the viewport's corner.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `SettingsSection` | Required | One group of related settings: a Fieldset with a legend and an optional one-line description | Groups give a long form a structure people can scan, and screen readers name the group when focus enters it |
| `SettingsFields` | Required | One section's Fields, from the content's field definitions: label, control, help and an error for each rule | Every Field follows the same rules (a name, a visible label, an error per rule tied to its control, a Checkbox for options) without being rewritten |
| `SaveBar` | Required | The page's one primary button, and its saving state | One save for the whole page: people know what is kept and when. It is never disabled for an incomplete form; pressing it shows what is missing |
| `SaveError` | Required | That saving failed, that the input is still there, and to save again | A failed save must not look like success or lose what was typed |
| `SettingsLoading` | Required | The real legends with Skeleton fields | The form keeps its shape while the saved values arrive, and nothing can be edited or saved before they do |
| `ListError` (from `list-page`) | Required | What failed to load and Try again | Without the saved values the form would show blanks that overwrite real settings on save |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| Whose settings these are, and what can be changed | `title` | "Workspace settings": workspace details and email preferences | Yes |
| The groups of settings, and in each the fields with their rules, error messages and help | `sections` | Workspace details (name, contact email, contact number); email notifications (two options and a reminder lead time) | Yes |
| The saved values, and the longest real ones | `values` | A design team's workspace | No |

## Composition

- **Adapt `content.ts`, not the parts.** The sections, every field with its rules and messages, and the saved values are in `content.ts`; the page and `SettingsFields` only render them. A rule or message the brief does not give is asked about or marked as an assumption, never kept from the example.

- **One Form, one primary button.** Two save buttons make people wonder which part each one keeps. A section that saves on its own is a different page or a Switch.
- **A section is two to six related Fields under a legend of two or three words.** One Field joins a neighbour; seven or more split by what people think of together, not by the data model.
- **Order sections by how often they change,** the common first; dangerous settings (delete the workspace, transfer ownership) go last, in their own section, with their own confirm, never in the shared save.
- **Validate on blur, explain on the field.** Each rule has a message that says how to fix it, tied to its control (`pottery-a11y` A9). Do not disable the button until the form is valid: people cannot tell why it is grey.
- **While saving, lock the inputs and keep the button focused** (`focusableWhenDisabled`), so nothing changes under a save in flight and focus is not lost.
- **A failed save keeps every value.** The inputs stay as typed, and the same button tries again. A value the server refused shows on its field, and focus moves to it.
- **Say it was saved, briefly,** in a toast that screen readers announce. The form stays as it is.
- **An option kept with the save is a Checkbox; a Switch applies at once** and does not belong in a form with a save button.
- **Labels are the setting, not the action:** "Contact email", not "Change your email". Help text says what the value changes or where it shows, only when the label does not.

## States

| State | Story |
| --- | --- |
| Default: two sections with saved values, one save button | `Default` |
| Loading: real legends over Skeleton fields, no button | `Loading` |
| Load failed: what failed and Try again | `LoadError` |
| Long values: a 40-character workspace name, a long email address | `LongText` |
| Invalid on blur: the error under the field, tied to it (flow) | `Invalid` |
| Pending: the button says Saving and keeps focus, inputs locked (flow, a service that never answers) | `Pending` |
| Save failed: the Alert above the button, the typed value kept (flow, a service that fails) | `SaveFailed` |
| Server refused a value: its message on the field, focus there (flow) | `ServerFieldError` |
| Saved: a toast (flow) | `Saved` |
