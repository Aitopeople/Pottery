# Landing: the result first

What would this product hand me, and why should I believe it?

## Use when

- The product's output is a table, a schedule, a plan or a number, and seeing it explains the product faster than a description.
- People will doubt the number, so the page has to show where it comes from.

## Not for

- a product people understand by moving a control → `landing-demo`.
- one date, one place and a sign-up → `landing-event`.
- a page about one moment in the day → `landing-moment`.
- comparing plans and prices → `page-shell`.
- a dashboard people work in → `dashboard-overview`.

## Frame

This layout illustrates the full example. A standalone section can use any frame or order. Even the full page can omit the footer and the first action link.

`LandingFrame` holds the header over the first screen, the closing, the footer and the page's colors. The first screen is two columns from `lg`: the headline on the left, the sheet on the right. Below that the sheet follows the headline. There is no canvas on this page; the sheet is the picture. The header and the closing are drawn only when `content.ts` has them. Without a header, reduce the first section's `pt-3xl` and `mt-2xl`, which leave room for it.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `WorkSheet` | Required | The output, with the lead row marked and one switch | Set it large enough to read from a few steps away; a small screenshot proves nothing. |
| `ReasonSum` | Optional | The sum behind the lead number, left to right | A number people can check is one they can trust. |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| The product's name and where it links | `brand` | Proofsheet | No |
| The page's own color tokens and whether it holds one scheme | `theme` | Butter and crust, light and dark | No |
| The header's one link | `nav` | Try it free | No |
| The headline around the live number, and the action | `hero` | Tomorrow: 84 salt rolls | Yes |
| The output: its rows, the lead row and what the switch changes | `sheet` | Five breads, rain forecast | Yes |
| The terms that add up to the lead number | `reasons` | 81 + 3 − 8 | No |
| The last words and the same action again | `closing` | Have the sheet ready before you mix | No |
| What the law and visitors expect at the bottom | `footer` | Privacy, contact | No |

## Composition

- The headline and the marked row read the same number from `sheet.rows`, and the switch changes both at once. Keep it that way: two copies of one number drift apart.
- `reasons.base`, `changes` and `adjustment` must add up to the lead row's `quantity` and `adjusted`. A test in the product's own suite should check it.
- Leave `ReasonSum` out when the product cannot explain its number. Do not fill the space with feature cards.
- The page's colors are a page theme, `pottery/themes/landing-output.json`: they apply to this page, its effects and the popups it opens. Replace the example's values with the product's and run `pottery tokens build`, which stops when text contrast is too low. To use the product's theme instead, delete the file and `page` from `theme` in `content.ts`, then run the build again.
- Every name, number and time here is made up for the example. Publish only what the product can show or prove, and point the links at real routes.

## States

| State | Story |
| --- | --- |
| As it opens | `Default` |
| The switch on: every number and the sum change | `AdjustmentOn` |
| Long names and large numbers on a narrow screen | `LongText` |
| Reduced motion: numbers change at once | `ReducedMotion` |
