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

`LandingFrame` holds the header, the closing, the footer and the page's colors. From `lg` the first screen puts the words and the details on the left and lets the print run off the page on the right. Below that they stack: words, print, details. The page holds the light scheme, because the example is ink on paper. The scene pins while its three steps pass; under reduced motion it shows the finished print and a list.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `EventDetails` | Required | Date, place and price | People decide by these three, so they are on the first screen. |
| `PlateScene` | Example | How the picture on the first screen is made | Replace it with your event's own process, or drop it when there is none to show. |
| `DayPlan` | Optional | The day in order, with times | Knowing how the day goes removes the last doubt. |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| The product's name and where it links | `brand` | Twotone Press | Yes |
| The page's own color tokens and whether it holds one scheme | `theme` | Pink and blue ink on white, light only | No |
| The header's one link | `nav` | Find us | Yes |
| What people take from the day, and the action | `hero` | Two inks, three colors | Yes |
| Date, place and price | `details` | Saturday, January 9 | Yes |
| The making of the picture, in order | `steps` | First plate, second plate, overlap | No |
| The day's plan with times | `day` | 10:00 to 16:00 | No |
| The last words and the same action again | `closing` | Bring one picture on January 9 | Yes |
| What the law and visitors expect at the bottom | `footer` | Privacy, contact | Yes |

## Composition

- The action names the date. When the event is full or over, change the hero, the closing and the link together, so no button leads to a closed form.
- `Overprint` draws the example's picture. Use another effect or a photo when the event is not about print, and keep one lead picture on the first screen.
- Say the refund deadline and what the price includes before people ask.
- `theme.colors` in `content.ts` sets color tokens on this page only, effects included. Replace the example's values with the product's, or delete `theme.colors` to use the product's theme. Check text contrast after changing them: `pottery verify` measures it.
- Every name, number and time here is made up for the example. Publish only what the product can show or prove, and point the links at real routes.

## States

| State | Story |
| --- | --- |
| As it opens; scroll for the plates | `Default` |
| Long details on a narrow screen | `LongText` |
| Reduced motion: the finished print and a list | `ReducedMotion` |
