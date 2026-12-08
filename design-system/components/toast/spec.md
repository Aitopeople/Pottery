# Toast

A notification that briefly reports the result of an action, then disappears.

## Usage

- Place one ToastProvider at the top of the app, then call `useToast().add({ title, description })` after an action.
- Use only for the result of an action the user just took; show content they need to read and act on in an Alert or Dialog.
- Keep it to a short title and an optional one-line description. A toast closes itself after 5 seconds, so don't make it the only place to undo something.

## Variants

None. Every toast uses the inverted surface. A `type` passed to `add()` shows up as `data-type` but has no style of its own.

## States

- `default` — no toast; the provider renders only an empty viewport → `Default`
- `open` — a toast shows in the bottom-right viewport → `Open`
- Hovering the toasts pauses their timers. It is a pointer interaction, so it has no story.

## Accessibility

- Role: the viewport is a `role="region"` landmark named "Notifications" with `aria-live="polite"`, so new toasts are announced. Each toast is a non-modal `role="dialog"`, named by its title and described by its description.
- Keyboard: `F6` moves focus to the viewport and pauses the timers. `Tab` then moves to the toast and its close button. `Escape` dismisses the focused toast, and `Enter` or `Space` on the close button does too. `Shift+Tab` from the viewport returns focus to where it was.
- Focus: a toast never takes focus on its own. The toast and its close button have no `color.focus` ring yet; they rely on the browser outline.
- Name: the close button's `aria-label` is "Close" by default. The viewport name "Notifications" comes from Base UI and is not part of `labels`, so it does not follow the product language yet.
- Built-in text: English by default (`Close`); pass `labels` with only the entries to change, e.g. `<ToastProvider labels={{ close: "닫기" }}>`.

## Spacing

- The viewport sits `spacing.md` from the bottom and right edges, 22rem wide, with `spacing.xs` between toasts.
- Each toast has `spacing.md` padding, `radius.md` corners and `shadow.lg`, in `color.surface.inverse` with `color.fg.inverse`.
- `spacing.sm` separates the text from the close button; the description sits `spacing.3xs` below the title.

```pottery-rules
{
  "ToastProvider": { "gap": "spacing.xs", "inset": "spacing.md" }
}
```
