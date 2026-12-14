# Card

Group information and actions about one subject.

## Usage

- Start with a heading and Stack. Choose Card when the content can move or be compared as a unit, such as an independent task or plan.
- Put the title and description in `CardHeader`, the body in `CardContent`, and actions in `CardFooter` (right-aligned).
- Don't nest cards inside cards: separate groups inside a card with Separator or headings.
- Don't use a card for each row of a list: use Item, or Table for records with columns. For "nothing here yet", use Empty.

## Variants

- `flat` → `Flat`. A heading and spacing connect content on one page. No padding or frame.
- `filled` → `Filled`. Set apart a summary on a different background with `color.surface.subtle`.
- `outlined` → `Outlined`. Give independent objects a single edge on `color.surface.raised`.
- `elevated` → `Elevated`. Lift a moving object with `color.surface.floating` and `shadow.drag`.
- Omitting `variant` preserves the original outline and `shadow.sm`. Choose explicitly in new screens.

## States

- `default` — header, content and footer → `Default`
- A card has no hover or pressed state: it is not interactive.

## Accessibility

- Role: `Card` is a plain `<div>`. `CardTitle` is an `<h3>` and `CardDescription` a `<p>`.
- Keyboard: none of its own; only the controls inside it (in `CardFooter`) take focus, in the normal `Tab` order.
- Focus: none on the card; its controls show their own focus ring.
- Name: `CardTitle` is a heading, so screen-reader users can jump between cards. It is `h3` by default; set `headingLevel` (2–6) to fit the page outline (page `h1`, section `h2`, card `h3`).
- Don't make the whole card clickable: put a Button or link in `CardFooter` so the action has a name.

## Spacing

- Except for flat, padding is `spacing.lg`; `spacing.md` between header, content and footer.
- `spacing.2xs` between the title and the description in `CardHeader`.
- `spacing.sm` between actions in `CardFooter`.
- Original default — corner radius `radius.lg`, border `color.line.default`, surface `color.surface.raised` with `shadow.sm`.

```pottery-rules
{
  "Card": { "padding": "spacing.lg", "gap": "spacing.md" },
  "CardHeader": { "gap": "spacing.2xs" },
  "CardFooter": { "gap": "spacing.sm" }
}
```
