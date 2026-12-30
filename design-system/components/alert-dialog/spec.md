# Alert Dialog

Asks for confirmation before an irreversible action, such as deleting or canceling.

## Caller decisions

Describe the actual consequence and supply reversible and confirming actions. Use Dialog for a general task.

## Usage

`portalContainer` chooses the host. Set `initialFocus` to an appropriate safe action. Choose `finalFocus` for a surviving target when confirmation removes the trigger.

- Use only for irreversible actions such as delete or cancel. Say what will happen in the title and the description.
- Make the destructive button `danger` (Button), and place the cancel button first.
- It does not close when you click outside, so the user has to pick one of the buttons.
- For input, or a choice that can be undone, use Dialog. To report the result afterwards, use Toast.

## Variants

None. Put a Button in each AlertDialogClose; the destructive one takes `variant="danger"`.

## Narrow screens

Test both actions with enlarged text. A wrapped confirmation must remain reachable before and after failure.

## States

- `default` — closed; only the trigger shows → `Default`
- `open` — `defaultOpen` or `open`; the backdrop dims the page and the popup scales in → `Open`

## Motion

- The backdrop fades in over `transition-duration.slow`. AlertDialogContent fades in and grows from `motion.scale-enter` over the same duration with `ease.out`. Both leave faster, over `transition-duration.normal`.
- Under reduced motion (the system setting, or `data-motion="reduce"` on an ancestor) both only fade.

## Accessibility

- Role: AlertDialogContent renders `role="alertdialog"`, named by AlertDialogTitle (`aria-labelledby`) and described by AlertDialogDescription (`aria-describedby`). The trigger is a `<button>` with `aria-haspopup="dialog"` and `aria-expanded`.
- Keyboard: `Enter` or `Space` on the trigger opens it. While open, `Tab` and `Shift+Tab` cycle through the buttons inside and never leave the dialog. `Escape` closes it; a click on the backdrop does not.
- Focus: on open, focus moves to the first focusable element, which is the cancel button when it comes first. On close, focus returns to the trigger. The page behind is inert and its scroll is locked.
- Name: always render AlertDialogTitle, and state the consequence in AlertDialogDescription.
- Required part: AlertDialogTitle inside AlertDialogContent. Drift's `complete-composition` reports a AlertDialogContent without one; only where no visible title fits, name it with `aria-label` or `aria-labelledby` instead.

## Spacing

- The content scrolls inside the popup padding. Narrow screens use `spacing.sm` padding to leave more room for the body. Its title and actions stay in view as the body scrolls. Very short viewports scroll the whole popup. The actions wrap in their document order as space runs out.
- AlertDialogContent has `spacing.lg` padding, `radius.lg` corners and `shadow.modal`, and is at most 32rem wide. `spacing.md` keeps it off the screen edges.
- AlertDialogDescription sits `spacing.xs` below the title.
- AlertDialogFooter sits `spacing.lg` below the content and spaces its buttons `spacing.sm` apart, aligned right.
- The backdrop is `color.overlay`.

```pottery-rules
{
  "AlertDialogContent": { "padding": "spacing.lg", "border-radius": "radius.lg" },
  "AlertDialogDescription": { "margin": "spacing.xs" },
  "AlertDialogFooter": { "margin": "spacing.lg", "gap": "spacing.sm" }
}
```

Override individual layers with classNames (backdrop, viewport, popup, scroll).
