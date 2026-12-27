# Export Dialog

Use `useExportFlow(options)` outside the dialog for custom layouts. Bind submit, stop, busy and phase. Provide focus targets and announce status in the custom view.

A dialog that exports a list's rows to a file: which rows, which columns, and, for personal data, why and with what password. The dialog runs the flow; the product makes the file.

## Caller decisions

Define the export scope, permission, actual file creation and retry policy. Use a direct Button for a simple download.

## Usage

- Use on a list or queue page whose rows people take elsewhere: a courier's pickup list, a spreadsheet for accounting. In Korean back offices this is often called 엑셀 다운로드; the built-in text says Export, because the product decides the format (xlsx, csv) and names it if it wants to.
- `scopes` lists the row sets with their counts: `page` (this page), `filtered` (every row the search found) and `selected` (the checked rows) have built-in names; any other `value` needs `label`. A scope with `count: 0` shows but can't be chosen. Without `defaultScope`, `selected` is picked when it has rows, else the first scope with rows.
- `columns` lists what can go into the file; all are checked unless `defaultSelected: false`. At least one must stay checked.
- `sensitive` is off by default. Turn it on where the law or your policy asks for it (Korea's ISMS-P asks for an access reason when personal data is downloaded): `reason` asks why, `password` asks for a file password with its rule and a confirmation. Mark the columns that hold personal data with `personal: true` and the dialog asks only while one of them is checked; when no column is marked, it always asks.
- `onExport({ scope, columns, reason, password, signal })` makes the file, encrypts it with `password` when one is given, records `reason`, and starts the download. Resolve to finish; reject to show the failure. `signal` aborts when the person presses Stop or closes the dialog. Resolve with `{ download }` to offer Download again, for a browser that blocked the first download.
- The default rule requires at least 8 characters with letters and numbers. For a different rule, pass `sensitive={{ password: { check, hint, invalid } }}` so the instructions and error match the check.
- It can sit inside another form, such as FilterBar: exporting does not submit the form around it.
- Not for a single record's printout, or for an export that runs for minutes: queue it on the server and tell people where the file will be, instead of keeping a dialog open.

## Variants

- `plain` — rows and columns only → `Open`
- `sensitive` — with the reason and the file password → `Sensitive`
- `custom-trigger` — `trigger` replaces the default secondary button; its own children name it, or `labels.trigger` does → `CustomTrigger`

## Narrow screens

Show scope and count before confirmation. On failure keep the reason and retry action reachable with enlarged text.

## States

- `default` — closed; only the trigger shows → `Default`
- `open` — rows with their counts, then columns under an All columns parent checkbox → `Open`
- `empty-scope` — a scope with no rows is disabled and another is picked → `EmptyScope`
- `invalid` — pressed Export with a blank reason or password, or no column: each field says what to fix in `color.danger.fg`, and focus moves to the first. A field's error goes away as soon as its value is right → `Invalid`
- `exporting` — the fields lock, the button reads Exporting… and keeps focus, a spinner says how many rows go into the file, and Stop replaces Cancel → `Exporting`
- `stopped` — Stop aborted `signal`; a notice says so and the button exports again → `Stopped`
- `failed` — `onExport` rejected: a danger alert says what to do, every choice is kept, and the button reads Try again → `Failed`
- `done` — the form gives way to a success notice with the row count, where the file is, and, with a password, that it opens with it; focus moves to Close → `Done`

## Accessibility

- Role: the dialog is a modal `role="dialog"` named by its title. Rows are a radio group and columns a checkbox group, each in a `role="group"` named by its visible heading; the personal-data part is a group described by its note. Failure is `role="alert"`; done and stopped are `role="status"`, each named by its title.
- Keyboard: `Enter` or `Space` on the trigger opens it. `Tab` moves between the row group, the checkboxes, the fields and the buttons; arrow keys move between rows; `Space` checks a column. `Enter` in a password field exports; the reason is a textarea, so `Enter` there adds a line and never exports in the middle of an IME composition. `Escape` closes the dialog, and closing while exporting aborts `signal`.
- Focus: on open, focus goes to the picked row. On an invalid export it moves to the first field to fix, which names its error with `aria-describedby` and `aria-invalid`. While exporting it stays on the Export button (`focusableWhenDisabled`), and comes back there after Stop. When done, it moves to Close. On close, focus returns to the trigger.
- Name: every field has a visible label; the password rule is read with its field.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language (every label, status and error). Pass `labels` with only the entries to change. Counts arrive formatted ("1,284"), so functions only place them. `locale` sets the language of this dialog alone; `exportDialogLabels` is the English set.

## Spacing

- DialogContent's padding and footer, as in Dialog. The body sits `spacing.md` below the description, with `spacing.lg` between the rows, columns and personal-data groups.
- Inside a group, `spacing.xs` between its heading and options; columns run in one column, two from `md`, `spacing.md` apart. Each field has `spacing.2xs` between label, control, rule and error.
- The personal-data group sits under a `color.line.default` rule with `spacing.lg` above it and `spacing.md` between its fields.
- The dialog scrolls inside the screen when its content is taller than the viewport.

```pottery-rules
{
  "ExportDialog": { "gap": "spacing.lg" }
}
```
