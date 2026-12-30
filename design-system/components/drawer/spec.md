# Drawer

A panel that slides up from the bottom of the screen, for secondary tasks on mobile.

## Caller decisions

Choose the task, entry point and dismissal policy. Use Sheet for an anchored side panel or Dialog for a centered prompt.

## Usage

Use `portalContainer` for a custom host. Preserve a visible close action beside gestures. Keep scrollable content independent of the drag handle and use `finalFocus` for a surviving control.

- Use for secondary tasks shown from the bottom of the screen on mobile: filters, sorting, a short form.
- It can be dragged down to close. Keep a visible DrawerClose as well, because not everyone can swipe.
- For secondary tasks on desktop, use Sheet. For a short confirmation on any screen size, use Dialog.

## Variants

None. It always slides up from the bottom; the styles assume the Base UI default `swipeDirection` of `down`.

## Narrow screens

Test a short landscape window and a software keyboard. Scroll from the title to the last action and back without dragging the whole surface off screen.

## States

- `default` — closed; only the trigger shows → `Default`
- `open` — `defaultOpen` or `open`; the panel slides up over the dimmed page → `Open`
- Dragging the panel down moves it with the pointer and closes it past the threshold. It is a pointer gesture, so it has no story.

## Motion

- The backdrop fades in over `transition-duration.slow` and out over `transition-duration.normal`. DrawerContent slides in from the bottom by its full size over `transition-duration.slow` with `ease.out`, and back out over `transition-duration.normal`. While swiped down it follows the finger (Base UI's `--drawer-swipe-movement-y`); let go past the threshold, it leaves from where it was released.
- Under reduced motion (the system setting, or `data-motion="reduce"` on an ancestor) `motion.slide` is 0: the panel fades in place instead of sliding.

## Accessibility

- Role: DrawerContent renders a modal `role="dialog"`, named by DrawerTitle (`aria-labelledby`) and described by DrawerDescription (`aria-describedby`). The drag handle is decorative (`aria-hidden`). The trigger is a `<button>` with `aria-haspopup="dialog"` and `aria-expanded`.
- Keyboard: `Enter` or `Space` on the trigger opens it. While open, `Tab` and `Shift+Tab` stay inside the drawer. `Escape` closes it, and so does a click on the backdrop.
- Focus: on open, focus moves into the drawer; on close, it returns to the trigger. The page behind is inert and its scroll is locked.
- Name: always render DrawerTitle. Swiping must not be the only way out: keep a DrawerClose button.
- Required part: DrawerTitle inside DrawerContent. Drift's `complete-composition` reports a DrawerContent without one; only where no visible title fits, name it with `aria-label` or `aria-labelledby` instead.

## Spacing

- DrawerContent has `spacing.lg` side padding, `spacing.sm` at the top and `spacing.xl` at the bottom, `radius.xl` top corners and `shadow.modal`, and is at most 40rem wide.
- The handle is a `radius.max` pill in `color.line.strong`, `spacing.md` above the title.
- DrawerDescription sits `spacing.xs` below the title.
- The backdrop is `color.overlay`.

```pottery-rules
{
  "DrawerContent": { "padding": "spacing.lg", "border-radius": "radius.xl" },
  "DrawerDescription": { "margin": "spacing.xs" }
}
```

Override individual layers with classNames (backdrop, viewport, popup, handle).
