# Dialog

Collects short input or a confirmation on top of the current screen.

## Usage

- Use for a short task that pauses the current one: a few fields, a choice, a confirmation.
- For long edits, use Sheet (Drawer on mobile) or a separate screen. For irreversible actions, use AlertDialog.
- It must always close with the close button and `Escape`: render a DialogClose inside DialogContent.

## Variants

None. Width and layout come from what you put in DialogContent.
- `flush` — `flush` on DialogContent: no padding, so the content runs to the edges (CommandDialog uses it). Use it instead of `p-0` in `className`, which would conflict with the dialog's own padding.

## States

- `default` — closed; only the trigger shows → `Default`
- `open` — `defaultOpen` or `open`; the backdrop dims the page and the popup scales in → `Open`

## Accessibility

- Role: DialogContent renders a modal `role="dialog"`, named by DialogTitle (`aria-labelledby`) and described by DialogDescription (`aria-describedby`). The trigger is a `<button>` with `aria-haspopup="dialog"` and `aria-expanded`.
- Keyboard: `Enter` or `Space` on the trigger opens it. While open, `Tab` and `Shift+Tab` cycle inside the dialog. `Escape` closes it, and so does a click on the backdrop.
- Focus: on open, focus moves to the first focusable element, usually the first field. On close, focus returns to the trigger. The page behind is inert and its scroll is locked.
- Name: always render DialogTitle. Label every field (Field, or `aria-label`).

## Spacing

- DialogContent has `spacing.lg` padding, `radius.lg` corners and `shadow.lg`, and is at most 32rem wide. `spacing.md` keeps it off the screen edges.
- DialogDescription sits `spacing.xs` below the title.
- DialogFooter sits `spacing.lg` below the content and spaces its buttons `spacing.sm` apart, aligned right.
- The backdrop is `color.overlay`.

```pottery-rules
{
  "DialogContent": { "padding": "spacing.lg", "border-radius": "radius.lg" },
  "DialogDescription": { "margin": "spacing.xs" },
  "DialogFooter": { "margin": "spacing.lg", "gap": "spacing.sm" }
}
```
