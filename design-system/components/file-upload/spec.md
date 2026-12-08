# File Upload

A drop zone that also opens the file dialog, with a list of the chosen files.

## Usage

- Use to attach files to a form: order spreadsheets, invoices, images. Added with reference to MUI and Ant Design.
- It only collects files; `onFilesChange` receives the current list. Upload them yourself and use Progress alongside for upload progress.
- Set `accept` and `maxSizeMB`; both are shown in the zone so people know the limits before they pick. Files over the limit are rejected with a message, the rest are kept.
- For a single small file in a dense form, a plain `<input type="file">` in a Field is enough.

## Variants

- `multiple` — the default; each pick or drop adds to the list → `Default`
- `single` — `multiple={false}`; a new pick replaces the file → `Single`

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
- Built-in text: English by default (`Drop files here or click to choose`, `Any file type`, `Up to 10 MB`, `Remove <file name>`, and the over-limit message); pass `labels` with only the entries to change, for example `` labels={{ prompt: "파일을 끌어다 놓거나 눌러서 고른다", anyType: "모든 형식", maxSize: (mb) => `최대 ${mb}MB`, tooBig: (names, mb) => `${names}: ${mb}MB를 넘는다`, remove: (name) => `${name} 삭제` }} ``.

## Spacing

- `spacing.sm` between the zone, the error message and the list.
- Drop zone: `spacing.xl` vertical and `spacing.md` horizontal padding, `spacing.2xs` between its lines, `radius.lg`, dashed `color.line.strong` border.
- File list: `spacing.2xs` between rows; each row has `spacing.xs` vertical and `spacing.sm` horizontal padding, `spacing.sm` between name and size, `radius.md`.

```pottery-rules
{
  "FileUpload": { "gap": "spacing.sm" }
}
```
