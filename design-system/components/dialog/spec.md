# Dialog

Footer children can shrink to available space. Allow long custom labels to wrap and verify the last action at 200% browser zoom.

Collects short input or a confirmation on top of the current screen.

## Caller decisions

Supply the purpose, title, content, initial focus and completion or cancellation behavior. Decide what happens to an unfinished draft on close.

## Usage

`DialogContent` accepts `portalContainer` for a local layer host. Use `initialFocus` and `finalFocus` to choose another reachable target. When stacking dialogs, close the innermost layer first. Keep the host mounted and outside hidden content.

DialogContent accepts `classNames` for backdrop, viewport, popup and scroll. Keep focus and scrolling usable.

- Use for a short task that pauses the current one: a few fields, a choice, a confirmation.
- For long edits, use Sheet (Drawer on mobile) or a separate screen. For irreversible actions, use AlertDialog.
- It must always close with the close button and `Escape`: render a DialogClose inside DialogContent.

## Variants

DialogContent accepts `size` (sm, md or lg) with maximum widths of 24, 32 and 44rem. The Dismissible control in Default toggles outside clicks. Escape and Cancel stay available.

- `flush` — `flush` on DialogContent: no padding, so the content runs to the edges (CommandDialog uses it). Use it instead of `p-0` in `className`, which would conflict with the dialog's own padding.
- `still` — `still` on DialogContent: the popup fades without scaling, for a dialog opened many times a day from the keyboard (CommandDialog uses it).

## Narrow screens

Use `<DialogContent size="sm">` for a smaller prompt. Leave width classes off: `max-w-sm` is Tailwind's 24rem, not the dialog's own size, and `w-sm` is a spacing token that clips the entire panel. Check both title and last action after changing size.

In a short window reach the title, last field and final action in both directions. Reuse the dialog scrollport before adding a ScrollArea. Check sticky bars and focus return. Reduce the height while an input has focus. Its full control should stay visible when it fits, without scrolling the document.

## States

- `default` — closed; only the trigger shows → `Default`
- `open` — `defaultOpen` or `open`; the backdrop dims the page and the popup scales in → `Open`

## Motion

- The backdrop fades in over `transition-duration.slow`. DialogContent fades in and grows from `motion.scale-enter` over the same duration with `ease.out`. Both leave faster, over `transition-duration.normal`. With `still` the popup fades without scaling.
- Under reduced motion (the system setting, or `data-motion="reduce"` on an ancestor) both only fade.

## Accessibility

- Role: DialogContent renders a modal `role="dialog"`, named by DialogTitle (`aria-labelledby`) and described by DialogDescription (`aria-describedby`). The trigger is a `<button>` with `aria-haspopup="dialog"` and `aria-expanded`.
- Keyboard: `Enter` or `Space` on the trigger opens it. While open, `Tab` and `Shift+Tab` cycle inside the dialog. `Escape` closes it, and so does a click on the backdrop.
- Focus: on open, focus moves to the first focusable element, usually the first field. On close, focus returns to the trigger. The page behind is inert and its scroll is locked.
- Name: always render DialogTitle. Label every field (Field, or `aria-label`).
- Required part: DialogTitle inside DialogContent. Drift's `complete-composition` reports a DialogContent without one; only where no visible title fits, name it with `aria-label` or `aria-labelledby` instead.

## Spacing

- The content scrolls inside the popup padding. Narrow screens use `spacing.sm` padding to leave more room for the body. Its title and actions stay in view as the body scrolls. When the available height is below 28rem at the current text size, the title and actions scroll with the content. Keyboard focus stays visible between any sticky bars. The actions wrap in their document order as space runs out.
- DialogContent has `spacing.lg` padding, `radius.lg` corners and `shadow.modal`, and is at most 32rem wide. `spacing.md` keeps it off the screen edges.
- DialogTitle includes `spacing.xs` of bottom padding to keep scrolled content clear of the text.
- DialogFooter separates the buttons from the body with `spacing.md` of margin and `spacing.xs` of padding. It aligns buttons right, `spacing.sm` apart.
- The backdrop is `color.overlay`.

```pottery-rules
{
  "DialogContent": { "padding": "spacing.lg", "border-radius": "radius.lg" },
  "DialogTitle": { "padding-bottom": "spacing.xs" },
  "DialogFooter": { "margin": "spacing.md", "padding-top": "spacing.xs", "gap": "spacing.sm" }
}
```
