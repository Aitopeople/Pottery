# Scene: text scrub

A sentence on a pinned stage whose words turn from a muted token to the text token as the page scrolls, one
after another. Assistive technology reads the sentence as written.

```tsx
<TextScrub id="manifesto" text="We make tools for people who make things." />
```

## How it works

The sentence is split into words at whitespace (the spaces are kept as written). Each word is drawn in
`fg-subtle` with a copy in `fg` over it whose opacity goes 0 → 1 over the word's slice of 10–85 % of the
progress (`wordRange`): CSS scroll timelines move only opacity, so the color change is a crossfade. The words
are `aria-hidden`; a visually hidden copy of the sentence is the element's text, so its accessible name is
the sentence, not a list of words.

## Props

| Prop | Default | What it does |
| --- | --- | --- |
| `id` | | The scene's id |
| `text` | | The sentence, as plain text |
| `as` | `h2` | `h1`, `h2`, `h3` or `p` |
| `length` | `"250vh"` | How far the page scrolls through the scene |
| `textClassName` | | Size and width of the sentence |

## Behaviour

| Condition | What happens |
| --- | --- |
| Reduced motion, server HTML | Every word in the text token; the stage unpinned |
| Keyboard | Nothing to focus inside; Page Down, Space and End move the scene like any page |
| Copy and paste, find in page | Work on the sentence as written |

## Metadata

`surface: marketing`, `weight: heavy`, `loops: false`, `scroll: true`, `needs: []`.

## When not to use

- On app screens, and for body text: a muted word is harder to read until it turns.
- For more than one or two sentences: each needs its own scene length, and the reader waits for the words.
- For languages that do not separate words with spaces (Japanese, Chinese): the sentence turns as one word.
