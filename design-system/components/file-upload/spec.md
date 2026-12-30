# File Upload

A drop zone that also opens the file dialog, with a list of the chosen files.

## Caller decisions

Set count and aggregate limits independently. Own the file array when coordinating transfers and supply fileKey to identify duplicates.

Determine accepted file types, limits, upload service and retry semantics. Compose bulk import steps locally with Dialog and a progress indicator.

## Usage

onFilesDelta reports proposed files, added and removed objects by identity and reason (add, remove or reset). Replacing a single file can add and remove in one event. Keep remote progress and retry keyed by file in renderFile. External prop changes emit no synthetic user events.

- Use to attach files to a form: order spreadsheets, invoices, images. Added with reference to MUI and Ant Design.
- With `name` the listed files submit with the form around them, and `required` stops the submit while the list is empty. Base UI Form's `onFormSubmit` values are text, so read the files from `FormData` in `onSubmit`.
- Otherwise it only collects files; `onFilesChange` receives the current list. Upload them yourself and use Progress alongside for upload progress.
- Picking and dropping apply the same `accept` and `maxSizeMB` limits. Use comma-separated extensions, MIME types or wildcards such as `.csv,application/pdf,image/*`. Check the content on the server too. `validateFiles(files, options)` returns `{ accepted, error }` for the same checks before opening a dialog.
- With multiple files, valid files are added and rejected names are announced. If no file passes, the previous selection stays and `onFilesChange` does not fire. `defaultFiles` represents existing attachments and skips new-file checks. Long names wrap in full.
- For a single small file in a dense form, a plain `<input type="file">` in a Field is enough.

## Variants

- `multiple` — the default; each pick or drop adds to the list → `Default`
- `single` — `multiple={false}` accepts one valid replacement and rejects a batch → `Single`

## Narrow screens

Offer the file chooser without requiring drag. Keep a rejected filename, the reason and a replacement action accessible.

## States

- `default` — empty drop zone with the accepted types and size limit → `Default`
- `with-files` — chosen files listed below with size and a remove button; `defaultFiles` sets files already attached → `WithFiles`
- `error` — a file over `maxSizeMB` was rejected; its name and the limit show in `color.danger.fg` → `TooLarge`
- `disabled` — `disabled`, or a disabled fieldset around it: the zone turns `color.surface.muted` with `color.fg.disabled` text and leaves the tab order, dropped files are ignored, and listed files stay but cannot be removed → `Disabled`
- `focus-visible` — focus ring on the drop zone after keyboard focus → `FocusVisible`
- While files are dragged over it, the zone gets `data-dragging`: `color.primary.default` border and `color.primary.subtle` background. Hover tints it `color.surface.muted`. Both are pointer interactions, so they have no story.

## Accessibility

- Role: the drop zone is a native `<button>` whose name is its text (instruction, types and limit); it opens a hidden native file input. `autoFocus` focuses the zone on mount. Each listed file has a `<button>` named "Remove <file name>", drawn as an inline SVG ✕ hidden from screen readers. The rejection message is `role="alert"`, so it is announced when it appears.
- Keyboard: `Tab` focuses the drop zone; `Enter` or `Space` opens the file dialog (Space does not scroll the page). `Tab` then reaches each remove button; `Enter` or `Space` removes that file. Dragging and dropping has no keyboard equivalent and needs none: the dialog does the same job.
- Focus: `color.focus` ring, 2px with a 2px offset, on the drop zone and on each remove button on `:focus-visible`. After a file is removed, focus moves to the remove button of the file that took its place, or of the one before it when the last file went, or to the drop zone when the list is empty, so it never drops to the page.
- Name: the zone's visible text names it. Put the component in a Fieldset or under a heading that says what the files are for.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language (the prompt, the limits, the errors and "Remove <file name>"). Pass `labels` with only the entries to change.

## Spacing

- `spacing.sm` between the zone, the error message and the list.
- Drop zone: `spacing.xl` vertical and `spacing.md` horizontal padding, `spacing.2xs` between its lines, `radius.lg`, dashed `color.line.strong` border.
- The remove button is a `spacing.control-sm` square.
- File list: sizes read in B, KB or MB; `spacing.2xs` between rows; each row has `spacing.xs` vertical and `spacing.sm` horizontal padding, `spacing.sm` between name and size, `radius.md`.

```pottery-rules
{
  "FileUpload": { "gap": "spacing.sm" }
}
```
