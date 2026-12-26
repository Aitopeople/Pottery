# Landing: one moment

When do I have to act, and what happens if I don't?

## Use when

- The service exists for one moment: a tide, a train, a market opening, a dose.
- Something rises and falls through the day, and its shape explains the moment.

## Not for

- a product that hands people a table or a number → `landing-output`.
- one date, one place and a sign-up → `landing-event`.
- trying a control on the page → `landing-demo`.
- reading values off a chart to work with them → `dashboard-overview`.
- bookings and deadlines on a calendar → `calendar-page`.

## Frame

This layout illustrates the full example. A standalone section can use any frame or order. Even the full page can omit the footer and the first action link.

`LandingFrame` holds the header, the closing, the footer and the page's colors. The hero is one screen: the curve fills it and the headline stands in the dip. On a narrow screen the curve keeps to the lower two fifths and the headline stays above it. On a tall screen the curve keeps its shape at the bottom. The scene after it pins while its steps pass; under reduced motion it is a list with the last picture. The header and the closing are drawn only when `content.ts` has them. Without a header, reduce the first section's `pt-3xl`, which leaves room for it.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `MomentChart` | Required | The curve as the picture, with the moment marked | The shape says why the moment is this one before anyone reads. |
| `Water` | Example | The material below the curve | Replace it with what rises in your product, and keep one material on the page. |
| `RisingScene` | Optional | What happens after the moment, step by step | It shows the cost of being late, which a sentence cannot. |
| `WeekList` | Optional | The same answer for the days ahead | People plan; one day's answer is not enough to decide. |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| The product's name and where it links | `brand` | Turn of Tide | No |
| The page's own colors and title font, and whether it holds one scheme | `theme` | Deep water and dry sand, light and dark, a calm serif title | No |
| The header's one link | `nav` | Find my flats | No |
| The moment as an instruction, and the action | `hero` | Turn back by 1:45 | Yes |
| The hours shown, the value at each hour and the two marks | `chart` | 10:20 to 18:20, low water at 2:20 | Yes |
| What happens after the moment, in order | `scene` | 1:45, 2:20, 3:05 | No |
| The answer for the next days | `week` | Six days at one place | No |
| The last words and the same action again | `closing` | Set the alert before you walk out | No |
| What the law and visitors expect at the bottom | `footer` | Example notice, privacy, contact | No |

## Composition

- `chart.level` is a function of the hour from 0 to 1, lowest near the middle of the range. The picture and the marks read the same function, so the mark always sits on the curve.
- `RisingScene` draws the example's ground and channel. For another product, redraw its picture and keep the steps, which say everything the picture shows.
- When a wrong time can hurt someone, say on the page where the data comes from and what to follow instead.
- The page's colors are a page theme, `pottery/themes/landing-moment.json`: they apply to this page, its effects and the popups it opens. Replace the example's values with the product's and run `pottery tokens build`, which stops when text contrast is too low. To use the product's theme instead, delete the file and `page` from `theme` in `content.ts`, then run the build again.
- The title is set in Hahmlet, a serif for Korean and Latin whose calm suits an instruction people must trust. For another product find a face of its own (`pottery-direction` D8). `page.tsx` imports the npm package that `pottery add` tells you to install.
- Every name, number and time here is made up for the example. Publish only what the product can show or prove, and point the links at real routes.

## States

| State | Story |
| --- | --- |
| As it opens; scroll for the scene | `Default` |
| Long day names and places on a narrow screen | `LongText` |
| Reduced motion: still water and a list of steps | `ReducedMotion` |
