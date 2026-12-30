# Toast

A notification that briefly reports the result of an action, then disappears.

## Caller decisions

Configure the outer ToastProvider for placement, lifetime, queue limit or manager. Nested providers share the existing viewport.

Choose a short event, urgency and optional recovery. Keep a persistent Alert for information that must be acted on.

## Usage

- Place one ToastProvider at the top of the app, then call `useToast().add({ title, description })` after an action.
- Use only for the result of an action the user just took; show content they need to read and act on in an Alert or Dialog.
- Keep it to a short title and an optional one-line description. A toast closes itself after 5 seconds, so don't make it the only place to undo something.
- For one recovery action, pass `actionProps: { children: "Undo", onClick }` to `add()`. The button does not close the toast: call `close(id)` in `onClick` with the id `add()` returned.

## Variants

- `with-action` — `actionProps` in `add()`: a button under the text → `WithAction`

Every toast uses the inverted surface. A `type` passed to `add()` shows up as `data-type` but has no style of its own.

## Narrow screens

Check stacked messages, safe-area space and access to close. A toast must not obscure the focused control or the only recovery action.

## States

- `default` — no toast; the provider renders only an empty viewport → `Default`
- `open` — a toast shows in the bottom-right viewport → `Open`
- The newest three toasts show. Older ones are hidden while their timers run on, and return when a newer one closes first.
- Hovering the toasts pauses their timers. It is a pointer interaction, so it has no story.

## Motion

- A toast fades in and slides up its own height over `transition-duration.normal` with `ease.out`, and fades out over `transition-duration.fast`. When the stack exceeds the available height, touch scrolls the list and the close button remains available. When the stack fits, a rightward or downward swipe moves the toast with the finger using Base UI’s `--toast-swipe-movement-x` and `--toast-swipe-movement-y`. Releasing past the threshold dismisses it in that direction.
- Under reduced motion (the system setting, or `data-motion="reduce"` on an ancestor) `motion.slide` is 0: it fades in place, and a swiped toast fades where it was let go.

## Accessibility

- Role: the viewport is a `role="region"` landmark named "Notifications" by default with `aria-live="polite"`, so new toasts are announced. Each toast is a non-modal `role="dialog"`, named by its title and described by its description.
- Keyboard: `F6` moves focus to the viewport and pauses the timers. `Tab` then moves to the toast, its action and its close button. `Escape` dismisses the focused toast, and `Enter` or `Space` on the close button does too. `Shift+Tab` from the viewport returns focus to where it was.
- Focus: a toast never takes focus on its own. On `:focus-visible` the toast shows a `color.focus` ring, 2px with a 2px offset. The action and the close button sit on the inverted surface, where that color is too faint, so their ring is `color.fg.inverse`; the close button also turns fully opaque. The close icon is an inline SVG hidden from screen readers.
- Name: the close button's `aria-label` is "Close" and the viewport's is "Notifications" by default; both come from `labels`.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Close", "Notifications"). Pass `labels` with only the entries to change to ToastProvider.

## Spacing

- The viewport sits `spacing.md` from the bottom and inline end, up to 22rem wide. On narrow screens both sides keep that margin, and text wraps beside the close button. Toasts are `spacing.xs` apart.
- Each toast has `spacing.md` padding, `radius.md` corners and `shadow.notice`, in `color.surface.inverse` with `color.fg.inverse`.
- The close button is a `spacing.control-sm` square.
- `spacing.sm` separates the text from the close button; the description sits `spacing.3xs` below the title and the action `spacing.xs` below the text.

```pottery-rules
{
  "ToastProvider": { "gap": "spacing.xs", "inset": "spacing.md" }
}
```
