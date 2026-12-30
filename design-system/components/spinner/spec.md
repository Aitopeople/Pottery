# Spinner

A rotating indicator for short waits whose length and shape you don't know.

## Caller decisions

Supply the busy context, accessible status and stopping condition. Use Progress when the fraction is known.

## Usage

- Use for waits of a second or more after an action (saving, sending) or while a small region loads.
- Change `label` to say what is loading ("Loading orders"); the default is "Loading".
- If you know the shape of the content, Skeleton is better. If you know how far along the task is, use Progress.
- Inside a Button, keep the button's label and use its `loading` state rather than replacing the label with a spinner.

## Variants

- `sm` · `md` · `lg` — sizes from `size`; `md` is the default → `Sizes`

## Narrow screens

Keep the busy control in place and its label readable. Check the same state with animation removed.

## States

- `default` — spinning, with the label for screen readers → `Default`
- With `prefers-reduced-motion: reduce`, the spinner stops rotating and shows a still arc; this follows the system setting, so it has no story.

## Accessibility

- Role: a `<span role="status">`, a polite live region. The SVG is `aria-hidden`; the `label` is rendered as visually hidden text inside the status.
- Keyboard: none; Spinner is not focusable.
- Focus: none. Don't move focus to a spinner; keep it on the control that started the wait.
- Name: `label`. Screen readers announce it politely when it appears; some don't announce a live region that is mounted with its text, so for long waits also update a status message elsewhere when the content arrives.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Loading"). Pass `label` to change it.
- Show one spinner per region: several at once produce several announcements.

## Spacing

- The default is Lucide LoaderCircle. Override the `loading` key in `PotteryIcons` and forward the class name to preserve motion and sizing.
- Size is `spacing.md` (`sm`), `spacing.lg` (`md`) or `spacing.xl` (`lg`).
- The color is `color.primary` (current color), rotating with `animate.spin`.

```pottery-rules
{
  "Spinner": { "size": "spacing.lg" }
}
```
