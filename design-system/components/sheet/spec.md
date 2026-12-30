# Sheet

A panel that slides in from the side of the screen, for detail views and long edits.

## Caller decisions

Choose the anchored edge, task, trigger and dismissal rules. For a centered interruption use Dialog.

## Usage

`SheetContent` accepts `portalContainer` independently of `side`. Keep parent layers mounted until child dismissal completes. Use `finalFocus` when returning to a replacement trigger.

- Use to view or edit one item's details while the list stays in view.
- For a short input or confirmation, use Dialog. On mobile, use Drawer.
- Put the close action in SheetFooter so there is always a visible way out.

## Variants

- `right` — slides in from the right edge; the default `side` → `Right`
- `left` — `side="left"`, for navigation panels → `Left`

## Narrow screens

In a short viewport check title, first field, last action and dismissal. Scroll inside the sheet, then verify background scroll and trigger focus are restored. Resize the open panel while a control has focus. When it fits, the whole control should remain visible without moving focus.

## States

- `default` — closed; only the trigger shows → `Right`
- `open` — `defaultOpen` or `open`; the full-height panel slides in over the dimmed page → `Open`

## Motion

- The backdrop fades in over `transition-duration.slow` and out over `transition-duration.normal`. SheetContent slides in from its `side` by its full size over `transition-duration.slow` with `ease.out`, and back out over `transition-duration.normal`.
- Under reduced motion (the system setting, or `data-motion="reduce"` on an ancestor) `motion.slide` is 0: the panel fades in place instead of sliding.

## Accessibility

- Role: Sheet is a Base UI Dialog. SheetContent renders a modal `role="dialog"`, named by SheetTitle (`aria-labelledby`) and described by SheetDescription (`aria-describedby`). The trigger is a `<button>` with `aria-haspopup="dialog"` and `aria-expanded`.
- Keyboard: `Enter` or `Space` on the trigger opens it. While open, `Tab` and `Shift+Tab` cycle inside the sheet. `Escape` closes it, and so does a click on the backdrop.
- Focus: on open, focus moves to the first focusable element; on close, it returns to the trigger. The page behind is inert and its scroll is locked.
- Name: always render SheetTitle.
- Required part: SheetTitle inside SheetContent. Drift's `complete-composition` reports a SheetContent without one; only where no visible title fits, name it with `aria-label` or `aria-labelledby` instead.

## Spacing

- SheetContent is full height and at most 26rem wide, with `spacing.lg` padding and `shadow.modal`. It has no corner radius.
- SheetDescription sits `spacing.xs` below the title.
- SheetFooter sticks to the bottom, with `spacing.lg` above it and `spacing.sm` between its buttons, aligned right.
- The backdrop is `color.overlay`.

```pottery-rules
{
  "SheetContent": { "padding": "spacing.lg" },
  "SheetDescription": { "margin": "spacing.xs" },
  "SheetFooter": { "padding": "spacing.lg", "gap": "spacing.sm" }
}
```

Override individual layers with classNames (backdrop, popup).
