# Card

Custom multi-column tracks can compare below 34rem. Project components returning a direct Card root with ordered slots participate after mounting. Extra DOM wrappers preserve natural flow.

Comparison uses direct, ordered header, content and footer slots. Custom regions, unstyled peers and paired gap utilities keep native flow. Use gap-y and gap-x separately to retain shared tracks.

Set textAlign and actions separately. A slot class wins over a card default. CardGroup uses gridClassName for the grid and autoColumns={false} for custom responsive tracks. In compare mode use base or responsive gap utilities or set --card-body-gap and --card-header-gap on their respective slots for custom responsive spacing. Mixed unstyled groups keep independent tracks. A missing header does not move the shared body line. Set gap, rowGap or the corresponding CSS variable on the slot for a custom rhythm.

In a grid use heightMode content for independent panels or stretch for aligned comparisons. Check both short and long neighbors.

Group information and actions about one subject.

## Caller decisions

Choose the related content, heading and actions. Use a surface only when grouping needs a boundary. A card does not require a title, icon, link or action.

## Usage

Use `unstyled` to clear frame and slot defaults. `classNames` styles the root and its header, title, description, content and footer children. A slot’s own className takes precedence. Slot styles also reach wrapped descendants. Nested cards start their own scope.

- Start with a heading and Stack. Choose Card when the content can move or be compared as a unit, such as an independent task or plan.
- Put the title and description in `CardHeader`, the body in `CardContent`, and actions in `CardFooter` (end by default).
- Headings or Separator can group related details. Nest a card when the inner content is independent.
- Don't use a card for each row of a list: use Item, or Table for records with columns. For "nothing here yet", use Empty.

Try Centered, Horizontal, Media, Split, Profile or Asymmetric to see different arrangements. Mix the parts that fit the content.

## CardGroup

For related cards choose how much to align. The default `align="independent"` preserves each natural height. `align="footer"` aligns the bottom edge of actions within each row. `align="compare"` shares title, description, content start and footer tracks within a row. These choices are shown in `Independent`, `FooterAligned` and `Comparison` with identical data. `Stress` checks two independent rows, long numbers, optional descriptions and actions of different lengths.

Pass `Card` as each direct child. For comparison use one `CardHeader` with a title followed by an optional `CardDescription`, one `CardContent` and an optional `CardFooter`. Keep the same padding for peers. Use `columns={1}`, `{2}`, `{3}` (default) or `{4}` to set a maximum. Group width, not window width, determines when two, three and four columns fit (34, 52 and 70rem). CSS subgrid shares space without copying text or changing reading order. Use StatGroup for a strip of metrics.

## Variants

- `flat` → `Flat`. A heading and spacing connect content on one page. No padding or frame.
- `filled` → `Filled`. Set apart a summary on a different background with `color.surface.subtle`.
- `outlined` → `Outlined`. Give independent objects a single edge on `color.surface.raised`.
- `elevated` → `Elevated`. Lift a moving object with `color.surface.floating` and `shadow.drag`.
- Omitting `variant` preserves the original outline and `shadow.sm`. Choose explicitly in new screens.

## Narrow screens

CardGroup follows its container. A single column returns to natural spacing. Test one long title, an omitted description and the last row with one child.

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

Use layout="flow" to keep the surface and typography while owning slot layout. Explicit actions enable a wrapping footer. Use unstyled on a slot to clear its defaults. Compare follows rendered tracks including local CSS.
