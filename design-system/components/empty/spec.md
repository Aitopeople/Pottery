# Empty

Align the content with align or style icon, title, description and action via classNames. Use textAlign to align the copy separately from the items.

Explains why there is nothing to show and what to do next.

## Caller decisions

Distinguish first use, no matches and cleared data. Supply an appropriate next action. Use Alert for failure.

## Usage

Optional `--with boundary` exposes ErrorBoundary. Render a fallback with a retry control. Use a new key for the next record. Prefer the existing route boundary when it already isolates this region. Event errors and transport failures remain the caller's responsibility.

- Use where a list, table or search result has no data: a new account, a filter with no matches, a cleared inbox.
- Write both why it is empty (`title`) and what to do next (`description`, and an `action` when there is one).
- For a Table model, use `feedback({ empty: <Empty title="No matches" /> })` with the feedback module to keep the message inside the table.
- Don't use it for errors: when loading failed, use Alert with a retry. While data loads, use Skeleton or Spinner.

## Variants

- `with-action` — adds an `icon` in a circle above the title and an `action` (usually a Button) below the description

## Narrow screens

Keep the explanation and next action visible as a group. Shorten decorative space first in a short panel.

## States

- `default` — title and description → `Default`
- Empty has no interactive states; the `action` brings its own.

## Accessibility

- Role: a plain `<div>`. The title is a heading, `<h3>` by default; set `headingLevel` (2–6) to fit the page outline. The description is a `<p>`.
- Keyboard: none of its own; the `action` takes focus in the normal `Tab` order.
- Focus: none on Empty; the action shows its own focus ring. When Empty replaces results after a filter, leave focus on the filter control.
- Name: the text is read in order: title, description, action. The icon is decorative and hidden from screen readers (`aria-hidden`), so an emoji is not read aloud.
- Empty does not announce itself. If it appears after a search, announce the result count in a `role="status"` region.

## Spacing

- Vertical padding is `spacing.xl`, horizontal `spacing.md`; `spacing.sm` between icon, title, description and action.
- The action gets `spacing.xs` more above it.
- The icon circle is `spacing.2xl` wide on `color.surface.muted`, radius `radius.max`.
- The description is at most 24rem wide.

```pottery-rules
{
  "Empty": { "padding": "spacing.xl", "gap": "spacing.sm" }
}
```
