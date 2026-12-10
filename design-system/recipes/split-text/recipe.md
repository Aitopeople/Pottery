# Split text

A heading below the first screen rises into place one word at a time (in Korean, one 어절 at a time) the
first time it scrolls into view, then stays. A screen reader reads the sentence as written.

## How it works

`segmentText` cuts the text with `Intl.Segmenter`. Word boundaries are joined back up to the whitespace, so a
Korean 어절 keeps its particles and punctuation (`시스템을,` is one piece) and an English word keeps its comma.
With `by="grapheme"` each word is cut again into graphemes: a Hangul syllable, an emoji with its joiners, a
letter with its accent. Nothing is ever split inside a grapheme. Without `Intl.Segmenter`, words are cut at
whitespace and graphemes are not split.

- **One sentence for assistive technology.** The original text is one `sr-only` copy; the pieces sit in an
  `aria-hidden` span. A heading's accessible name is the sentence, not a list of words.
- **Never hidden once seen.** The server HTML and the hydration render are the whole text (`data-phase="static"`).
  After hydration one `IntersectionObserver` gives a first answer: in view, and the text stays as it is;
  out of view, and the pieces are hidden (`data-phase="hidden"`) until it enters, then rise with
  `spring.gentle`, each `stagger` seconds after the last (`data-phase="shown"`). The observer is removed after
  that.
- **Lines break between words.** The element has `break-keep` (`word-break: keep-all`), so Korean wraps between
  어절, as it does without the recipe. By grapheme, a word's graphemes sit in a `nowrap` span.
- Only `opacity` and a `0.4em` `y` move, under `PotteryMotionConfig`.

## Props

| Prop | Values | Default | What it does |
| --- | --- | --- | --- |
| `text` | string | | The text, as it should be read |
| `as` | `p`, `h1`–`h4`, `span`, `div` | `p` | The element to render |
| `by` | `word`, `grapheme` | `word` | Pieces: words (어절) or graphemes |
| `locale` | `ko`, `en`, … | the browser's | The text's language for the segmenter |
| `stagger` | seconds | `0.04` by word, `0.02` by grapheme | Time between one piece and the next |
| `className`, … | | | Everything an HTML element takes |

## Behaviour

| Condition | What happens |
| --- | --- |
| In view when the page becomes interactive | No animation: the text was already read |
| Below or above the viewport at first | Hidden once, then rises the first time it enters; never hides again |
| Reduced motion (system or `data-motion="reduce"`) | No observer; the text is whole. If it turns on while text waits hidden, the text is shown at once |
| No `IntersectionObserver` | The text is whole |
| Server render, print, no JavaScript | The text is whole |

## Use it

- On section headings and short statements below the first screen of a marketing page.
- On one line of up to about 12 words; by grapheme on a few words.

## When not to use

- On the first screen's heading, lead or main action: they are what the page says before anyone scrolls.
- On body copy, lists, labels, buttons or links: the reader waits for text they came to read, and a link's
  pieces would not be its name.
- On app screens (dashboards, forms, tables, settings) (M1).
- On text that changes while it is shown (a counter, a live status): use `number-roll`, or plain text.
- By grapheme on long text: dozens of pieces stagger past a second.

## Metadata

`surface: marketing`, `weight: light`, `loops: false`, `scroll: true`, `needs: ["motion"]`. Depends on
`motion-config`.
