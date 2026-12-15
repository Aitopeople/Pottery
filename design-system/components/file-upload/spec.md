# File Upload

A drop zone that also opens the file dialog, with a list of the chosen files.

## Caller decisions

Determine accepted file types, limits, upload service and retry semantics. ImportDialog handles a full bulk import.

## Usage

- Use to attach files to a form: order spreadsheets, invoices, images. Added with reference to MUI and Ant Design.
- It only collects files; `onFilesChange` receives the current list. Upload them yourself and use Progress alongside for upload progress.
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
- `focus-visible` — focus ring on the drop zone after keyboard focus → `FocusVisible`
- While files are dragged over it, the zone gets `data-dragging`: `color.primary.default` border and `color.primary.subtle` background. Hover tints it `color.surface.muted`. Both are pointer interactions, so they have no story.

## Accessibility

- Role: the drop zone is a `role="button"` element whose name is its text (instruction, types and limit); it opens a hidden native file input. Each listed file has a `<button>` named "Remove <file name>", drawn as an inline SVG ✕ hidden from screen readers. The rejection message is `role="alert"`, so it is announced when it appears.
- Keyboard: `Tab` focuses the drop zone; `Enter` or `Space` opens the file dialog (Space does not scroll the page). `Tab` then reaches each remove button; `Enter` or `Space` removes that file. Dragging and dropping has no keyboard equivalent and needs none: the dialog does the same job.
- Focus: `color.focus` ring, 2px with a 2px offset, on the drop zone and on each remove button on `:focus-visible`. After a file is removed, focus moves to the remove button of the file that took its place, or of the one before it when the last file went, or to the drop zone when the list is empty, so it never drops to the page.
- Name: the zone's visible text names it. Put the component in a Fieldset or under a heading that says what the files are for.
- Built-in text: English by default (`Drop files here or click to choose`, `Any file type`, `Up to 10 MB`, `Remove <file name>`, and the `tooBig`, `tooMany` and `wrongType` messages); pass `labels` with only the entries to change, for example `` labels={{ prompt: "파일을 끌어다 놓거나 눌러서 고른다", anyType: "모든 형식", maxSize: (mb) => `최대 ${mb}MB`, tooBig: (names, mb) => `${names}: ${mb}MB를 넘는다`, remove: (name) => `${name} 삭제` }} ``.

## Spacing

- `spacing.sm` between the zone, the error message and the list.
- Drop zone: `spacing.xl` vertical and `spacing.md` horizontal padding, `spacing.2xs` between its lines, `radius.lg`, dashed `color.line.strong` border.
- The remove button is a `spacing.control-sm` square.
- File list: `spacing.2xs` between rows; each row has `spacing.xs` vertical and `spacing.sm` horizontal padding, `spacing.sm` between name and size, `radius.md`.

```pottery-rules
{
  "FileUpload": { "gap": "spacing.sm" }
}
```
