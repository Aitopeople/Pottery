# Import Dialog

Use `useImportFlow(options)` outside the dialog for custom layouts. Bind submit, stop, busy and phase. Provide focus targets and announce status in the custom view.

A dialog that adds rows in bulk from a file: download the template, choose the filled-in file, upload it, and see what was imported and what wasn't. The dialog runs the flow; the product reads the file and saves the rows.

## Caller decisions

Supply format, template, parsing, commit and partial failure policy. Use FileUpload for choosing files alone.

## Usage

- Use on a list or queue page where people add or update many records at once: tracking numbers for a day's returns, a product price list. In Korean back offices this is often called 엑셀 일괄 등록; the built-in text says Import, because the product decides the format and sets `accept` (`.xlsx,.csv`).
- `onDownloadTemplate` starts the template download; without it the template step is left out. `accept` and `maxSizeMB` go to FileUpload, which shows both limits and accepts a single file of the allowed type and size. Rejected replacements leave the current file in place.
- `onImport(file, { signal })` reads the file, saves what it can, and resolves to `{ succeeded, failed, downloadFailures? }`. `downloadFailures` downloads the rows that failed, each with its reason, so people fix them in that file and import it again. Resolve to `{ unreadable: true, detail? }` when the file itself can't be read (the wrong format, a broken file, not the template); `detail` says what is wrong in the product's words. Reject only when the upload itself fails. `signal` aborts when the person presses Stop or closes the dialog; whether rows saved before that stay is the product's call, so the stopped notice asks people to check the list.
- A file with no rows (`succeeded` and `failed` both 0) is shown as nothing to import, not as a success.
- `defaultFile` goes through the same type and size checks. Choose a valid file to recover from a rejection. The full filename wraps during import.
- Not for a file that is part of a record (an invoice on an order): that is FileUpload in a form. Not for imports that run for minutes: queue them on the server and report the result where people will see it later.

## Variants

- `with-template` — the template step, then the file → `Open`
- `no-template` — without `onDownloadTemplate`, only the file → `NoTemplate`

## Narrow screens

Reach failed rows and recovery from the last step with the keyboard. Preserve file identity when replacing a rejected upload.

## States

- `default` — closed; only the trigger shows → `Default`
- `open` — nothing chosen yet → `Open`
- `with-file` — a file is chosen and listed under the drop zone → `WithFile`
- `required` — pressed Import file with no file: a message under the drop zone in `color.danger.fg`, and focus on the drop zone → `Required`
- `importing` — the file's row shows a spinner, the button reads Importing… and keeps focus, and Stop replaces Close → `Importing`
- `stopped` — Stop aborted `signal`; an info notice says some rows may be saved, and the file is still chosen → `Stopped`
- `failed` — `onImport` rejected: a danger alert says what to do, the file is still chosen, and the button reads Try again → `Failed`
- `unreadable` — the file couldn't be read: a danger alert points to the template (or shows `detail`), and the drop zone is empty again with focus → `Unreadable`
- `empty-file` — the file had no rows: a danger alert, and the drop zone is empty again → `EmptyFile`
- `succeeded` — every row imported: a success notice with the count, and focus on Close → `Succeeded`
- `partial` — a warning shows both counts. The download instructions and button appear only when `downloadFailures` is provided. People can import another file or close the dialog → `Partial`
- `all-failed` — no row imported: the same actions with a danger notice → `AllFailed`

## Accessibility

- Role: the dialog is a modal `role="dialog"` named by its title. Each step is a `section` named by its `h3`. The drop zone is FileUpload's `role="button"`. Failures and partial results are `role="alert"`; success and stopped are `role="status"`, each named by its title.
- Keyboard: `Enter` or `Space` on the trigger opens it. `Tab` moves from the template button to the drop zone, the chosen file's remove button and the footer; `Enter` or `Space` on the drop zone opens the file dialog. `Escape` closes the dialog, and closing while uploading aborts `signal`.
- Focus: on open, focus goes to the first button (the template, or the drop zone). With no file, Import file moves it to the drop zone. While uploading it stays on the Import button (`focusableWhenDisabled`), and comes back there after Stop or a failed upload. When the file is cleared (unreadable, empty, Import another file), focus goes to the empty drop zone. On a result it moves to Download failed rows, or to Import another file when there is no failure file, or to Close after a full success. On close, focus returns to the trigger.
- Name: step headings say what each part is for, so the drop zone's own text needs no context.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language (every step, status and error). Pass `labels` with only the entries to change, and `labels.fileUpload` for the drop zone. Counts arrive formatted for the language ("1,284"), so functions only place them.

## Spacing

- DialogContent's padding and footer, as in Dialog; the footer wraps when the result's three buttons don't fit. The body sits `spacing.md` below the description, with `spacing.lg` between the steps and the notice.
- Inside a step, `spacing.xs` between the heading, the hint, and the button or drop zone.
- The uploading row has `spacing.xs` vertical and `spacing.sm` horizontal padding, `radius.md` and a `color.line.default` border, the same box as FileUpload's file row.

```pottery-rules
{
  "ImportDialog": { "gap": "spacing.lg" }
}
```
