# Landing: one event

Is this worth a day of mine, and what do I need to know to come?

## Use when

- One event with a date, a place and a limited number of seats.
- The thing people make or see can carry the page as a picture.

## Not for

- a list of many events to browse → `card-grid`.
- choosing a slot on a calendar → `calendar-page`.
- the sign-up form itself → `form-page`.
- a product people use every week → `landing-output`.
- a service for one moment of every day → `landing-moment`.

## Frame

This layout illustrates the full example. A standalone section can use any frame or order. Even the full page can omit the footer and the first action link.

`LandingFrame` holds the header, the closing, the footer and the page's colors. The first screen is laid out as the event's poster. The title runs across the sheet in a heavy face, the print rises behind its last line, and the action and the details stand along the foot. From `lg` the action and the details share a row, and the three details stand in columns from `md`. Below that everything stacks in the same order. The title and the print shrink on a short window, so all of this fits a laptop's first screen; on a phone the action does and the details follow it. The page holds the light scheme, because the example is ink on paper. The scene pins while its three steps pass; under reduced motion it shows the finished print and a list. The header and the closing are drawn only when `content.ts` has them. Without a header, reduce the first section's `pt-3xl`, which leaves room for it.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `EventDetails` | Required | Date, place and price | People decide by these three, so they stand beside the action. |
| `PlateScene` | Example | How the picture on the first screen is made | Replace it with your event's own process, or drop it when there is none to show. |
| `DayPlan` | Optional | The day in order, with times | Knowing how the day goes removes the last doubt. |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| The product's name and where it links | `brand` | Twotone Press | No |
| The page's own colors and title font, and whether it holds one scheme | `theme` | Pink and blue ink on white, light only, a heavy poster title | No |
| The header's one link | `nav` | Find us | No |
| What people take from the day, and the action | `hero` | Two inks, three colors | Yes |
| Date, place and price | `details` | Saturday, January 9 | Yes |
| The making of the picture, in order | `steps` | First plate, second plate, overlap | No |
| The day's plan with times | `day` | 10:00 to 16:00 | No |
| The last words and the same action again | `closing` | Bring one picture on January 9 | No |
| What the law and visitors expect at the bottom | `footer` | Privacy, contact | No |

## Composition

- The action names the date. When the event is full or over, change the hero, the closing and the link together, so no button leads to a closed form.
- `Overprint` draws the example's picture. Use another effect or a photo when the event is not about print, and keep one lead picture on the first screen.
- Say the refund deadline and what the price includes before people ask.
- The page's colors are a page theme, `pottery/themes/landing-event.json`: they apply to this page, its effects and the popups it opens. Replace the example's values with the product's and run `pottery tokens build`, which stops when text contrast is too low. To use the product's theme instead, delete the file and `page` from `theme` in `content.ts`, then run the build again.
- The title is set in Black Han Sans, which suits printed ink. It covers Korean and Latin in one weight, so the theme sets `font-weight.title` to 400. For another event find a face of its own (`pottery-direction` D8). `page.tsx` imports the npm package that `pottery add` tells you to install. Keep the title to two short lines so the print stays in view.
- Every name, number and time here is made up for the example. Publish only what the product can show or prove, and point the links at real routes.

## States

| State | Story |
| --- | --- |
| As it opens; scroll for the plates | `Default` |
| Long details on a narrow screen | `LongText` |
| Reduced motion: the finished print and a list | `ReducedMotion` |
