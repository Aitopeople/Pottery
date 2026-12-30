# Attachment

A file attached to a message: its type, name and size, upload progress, and an optional remove button.

## Caller decisions

Supply only relevant actions for each file and update progress or status from the actual transport.

Supply the file description, progress source and permitted actions. FileUpload owns choosing new files.

## Usage

- Use for a file the user has attached to a message or prompt, before or after sending.
- Show progress while uploading and the file size once done: pass `progress` (0–100) during the upload and drop it, or pass 100, when it finishes.
- Pass `onRemove` while the user can still take the file back; removing it during an upload should cancel the upload.
- Don't use it to pick files: use FileUpload. Don't use it for a download link in a list of documents: use a link or Item.

## Variants

- `removable` — `onRemove` adds a remove button at the end, an inline SVG ✕

## Narrow screens

Check a long filename, its extension and remove action together. Preserve access to the full name.

## States

- `default` — uploaded: the size shows under the name → `Default`
- `uploading` — `progress` below 100: the line reads `Uploading 42%` and a `color.primary` bar fills along the bottom edge
- `no-extension` — a name without an extension, such as `README`: the badge shows a file icon → `NoExtension`
- `focus-visible` — focus ring on the remove button after keyboard focus → `FocusVisible`
- Hover on the remove button darkens its icon from `color.fg.subtle` to `color.fg.default`; it is a pointer interaction, so it has no story.

## Accessibility

- Role: a plain `<div>`; the remove control is a native `<button type="button">`. The progress bar is decorative: the progress is read from the text line.
- Keyboard: `Tab` moves to the remove button; `Enter` and `Space` call `onRemove`. Without `onRemove` the attachment has no tab stop.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only. After a removal, move focus to a sensible place (the next attachment or the message field), since the button is gone.
- Name: the remove button's `aria-label` includes the file name (`Remove orders_1207.xlsx`), so several attachments stay distinguishable.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Uploading 42%", "Remove <name>"). Pass `labels` with only the entries to change.
- `autoFocus` focuses the remove button on mount.

## Spacing

- `spacing.sm` padding and `spacing.sm` between the type badge, the text and the remove button.
- The type badge starts at `spacing.control-md` square with `radius.sm` and grows to fit the extension. In narrow cards the filename and size wrap below the controls. The card has `radius.md` and a `color.line.default` border.
- The remove button is a `spacing.control-sm` square.

```pottery-rules
{
  "Attachment": { "padding": "spacing.sm", "gap": "spacing.sm" }
}
```
