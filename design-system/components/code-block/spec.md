# Code Block

A block of code or commands with its language and a copy button.

## Usage

- Use for code or commands suggested by the agent, or any snippet the user is expected to copy and run.
- Line breaks are preserved; long lines scroll horizontally instead of wrapping.
- Pass `language` to label the block (`bash`, `tsx`); without it the header reads `code`. There is no syntax highlighting.
- Don't use it for a short command or key name inside a sentence: use `Code` from Typography, or Kbd for keys.

## Variants

None. Pass `language` for the label in the header.

## States

- `default` — header with language and `Copy` button above the code → `Default`
- `focus-visible` — focus ring on the copy button after keyboard focus → `FocusVisible`
- After a copy, the button reads `Copied` for 1.5 seconds, then `Copy` again. It depends on the clipboard, so it has no story.
- Hover on the copy button fills it with `color.surface.muted` and darkens its text to `color.fg.default`; it is a pointer interaction, so it has no story.

## Accessibility

- Role: a `<figure>` whose `<figcaption>` holds the language and the copy button; the code is `<pre><code>`.
- Keyboard: `Tab` moves to the copy button; `Enter` and `Space` copy the code to the clipboard.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only. Focus stays on the button after copying.
- Name: the button's visible label, `Copy`, then `Copied` after a copy. The label change is not announced through a live region. The figure's name comes from its caption (the language and the button text).
- Built-in text: English by default (`Copy`, `Copied`). To show it in another language, pass `labels` with only the entries to change, for example `labels={{ copy: "복사", copied: "복사됨" }}`.
- The `<pre>` scrolls horizontally but is not in the tab order, so a keyboard user can't scroll a long line without a pointer, except in browsers that make scroll containers focusable on their own.

## Spacing

- The header has `spacing.sm` horizontal and `spacing.2xs` vertical padding, with a `color.line.default` rule below it.
- The code area has `spacing.sm` padding, in `font.mono` at `text.body-sm`.
- The copy button has `spacing.xs` horizontal and `spacing.3xs` vertical padding, with `radius.sm`.
- The block has `radius.md`, a `color.line.default` border and `color.surface.subtle`.

```pottery-rules
{
  "CodeBlock": { "padding": "spacing.sm" }
}
```
