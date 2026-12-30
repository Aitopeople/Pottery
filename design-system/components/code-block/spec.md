# Code Block

A block of code or commands with its language and a copy button.

## Caller decisions

Supply the source, language and any copy behavior. Use Typography for inline code.

## Usage

Pass `collapsedLines` to fold logical lines and `wrap` to wrap long text. `copyText` is independent of the visible preview and defaults to the full code. `hideCopy` removes the control. Use CopyButton for standalone values.

- Use for code or commands suggested by the agent, or any snippet the user is expected to copy and run.
- Line breaks are preserved; by default long lines scroll horizontally instead of wrapping.
- Pass `language` to label the block (`bash`, `tsx`); without it the header reads `code`. There is no syntax highlighting.
- Don't use it for a short command or key name inside a sentence: use `Code` from Typography, or Kbd for keys.

## Variants

Pass `language` for the label in the header.

## Narrow screens

Keep long lines inside a local horizontal region with keyboard access. Copy the source without display-only breaks.

## States

- `default` — header with language and `Copy` button above the code → `Default`
- `focus-visible` — focus ring on the copy button after keyboard focus → `FocusVisible`
- `long-line` — a line wider than the block: the code area scrolls sideways and joins the tab order → `LongLine`
- After a copy, the button reads `Copied` for 1.5 seconds, then `Copy` again. If the clipboard refuses (an insecure origin, a denied permission), it reads `Couldn't copy` in `color.danger.fg` instead. Both depend on the clipboard, so they have no story.
- Hover on the copy button fills it with `color.surface.muted` and darkens its text to `color.fg.default`; it is a pointer interaction, so it has no story.

## Accessibility

- Role: a `<figure>` whose `<figcaption>` holds the language and the copy button; the code is `<pre><code>`. A visually hidden `role="status"` region announces `Copied` or `Couldn't copy`.
- Keyboard: `Tab` moves to the copy button; `Enter` and `Space` copy the code to the clipboard. When a line is wider than the block, the next `Tab` reaches the code area, which scrolls with the arrow keys.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only; the scrolling code area gets the same ring inset by 2px. Focus stays on the button after copying.
- Name: the button's visible label, `Copy`, then `Copied` after a copy. The result is also announced through the status region. A code area that scrolls is a `role="region"` named "<language> code" ("Code" without a language). The figure's name comes from its caption (the language and the button text).
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Copy", "Copied", "Couldn't copy" and the code area's name). Pass `labels` with only the entries to change.
- `autoFocus` focuses the copy button on mount. Without `language` the header reads `labels.noLanguage` ("code").

## Spacing

- Copy buttons have a minimum width and height of `spacing.lg` (24px by default).
- The header has `spacing.sm` horizontal and `spacing.2xs` vertical padding, with a `color.line.default` rule below it.
- The code area has `spacing.sm` padding, in `font.mono` at `text.body-sm`.
- The copy button has `spacing.xs` horizontal and `spacing.3xs` vertical padding, with `radius.sm`.
- The block has `radius.md`, a `color.line.default` border and `color.surface.subtle`.

```pottery-rules
{
  "CodeBlock": { "padding": "spacing.sm" }
}
```
