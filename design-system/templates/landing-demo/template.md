# Landing: try it here

What does it do when I try it, and where does it stop?

## Use when

- The product has one control whose effect can be seen at once.
- Audio, light, filters or anything a sentence describes badly.

## Not for

- a product whose value is a table or a report → `landing-output`.
- one date, one place and a sign-up → `landing-event`.
- a page about one moment in the day → `landing-moment`.
- saving real settings → `settings-page`.
- a walkthrough in several steps → `form-wizard`.

## Frame

This layout illustrates the full example. A standalone section can use any frame or order. Even the full page can omit the footer and the first action link.

`LandingFrame` holds the header, the closing, the footer and the page's colors. The first screen is a column: the headline, the picture that fills what is left, and the control beside the page's action. On a narrow screen the control sits above the action. The page holds the dark scheme, because the lines are light. The header and the closing are drawn only when `content.ts` has them. Without a header, reduce the first section's `pt-3xl` and `mt-2xl`, which leave room for it.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `LiveDemo` | Required | One control and the picture it changes | Trying it takes less time than reading about it. |
| `LimitTable` | Optional | What goes, what stays and what only gets quieter | Naming the limit makes the rest believable. |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| The product's name and where it links | `brand` | Only Voice | No |
| The page's own color tokens and whether it holds one scheme | `theme` | Orange light on a dark room, dark only | No |
| The header's one link | `nav` | Install | No |
| What changes for the person, and the action | `hero` | They won't hear the grinder | Yes |
| What the control changes, and where it starts | `demo` | Background sound, 20% | Yes |
| What the product does to each case, limits included | `limits` | Five sounds in a café | No |
| The last words and the same action again | `closing` | Take the next call where you are | No |
| What the law and visitors expect at the bottom | `footer` | Privacy, contact | No |

## Composition

- `LiveDemo` maps one value to the picture. The words beside the slider say the value too, so nobody has to see the picture to know what changed.
- The picture is an illustration, not a measurement. When the demo plays sound, start it only from a button and give it a stop.
- `demo.start` leaves something to take away. A demo that opens at its best has nothing to show.
- The page's colors are a page theme, `pottery/themes/landing-demo.json`: they apply to this page, its effects and the popups it opens. Replace the example's values with the product's and run `pottery tokens build`, which stops when text contrast is too low. To use the product's theme instead, delete the file and `page` from `theme` in `content.ts`, then run the build again.
- Every name, number and time here is made up for the example. Publish only what the product can show or prove, and point the links at real routes.

## States

| State | Story |
| --- | --- |
| As it opens, with the café still loud | `Default` |
| The slider at its end: one line left | `VoiceOnly` |
| Long labels and rows on a narrow screen | `LongText` |
| Reduced motion: still lines that follow the slider | `ReducedMotion` |
