# Card

Groups information and actions on one topic on a raised surface.

## Usage

- Use for a self-contained block on a dashboard or settings page: a metric, a summary, a short form.
- Put the title and description in `CardHeader`, the body in `CardContent`, and actions in `CardFooter` (right-aligned).
- Don't nest cards inside cards: separate groups inside a card with Separator or headings.
- Don't use a card for each row of a list: use Item, or Table for records with columns. For "nothing here yet", use Empty.

## Variants

None. Compose `CardHeader`, `CardTitle`, `CardDescription`, `CardContent` and `CardFooter` as needed; leave out the parts you don't use.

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

- Padding is `spacing.lg`; `spacing.md` between header, content and footer.
- `spacing.2xs` between the title and the description in `CardHeader`.
- `spacing.sm` between actions in `CardFooter`.
- Corner radius `radius.lg`, border `color.line.default`, surface `color.surface.default` with `shadow.sm`.

```pottery-rules
{
  "Card": { "padding": "spacing.lg", "gap": "spacing.md" },
  "CardHeader": { "gap": "spacing.2xs" },
  "CardFooter": { "gap": "spacing.sm" }
}
```
