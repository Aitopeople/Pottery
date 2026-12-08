# Item

Gives a list row a consistent structure: media, title and description, actions.

## Usage

- Use for rows in a short list of people, files or integrations, each with a title, an optional description and an action or two.
- Put an Avatar or icon in `ItemMedia`, the text in `ItemContent` (`ItemTitle`, `ItemDescription`), and Buttons in `ItemActions`.
- Use Table or Data Table when rows are compared across columns. Use Card for a standalone block that is not part of a list.
- Title and description truncate to one line: don't put text there that must be read in full.

## Variants

None. Leave out `ItemMedia`, `ItemDescription` or `ItemActions` when a row doesn't need them.

## States

- `default` — media, title, description and an action → `Default`
- An item has no hover, selected or pressed state of its own: it is not interactive.

## Accessibility

- Role: `Item` is a plain `<div>`; `ItemTitle` and `ItemDescription` are `<p>`. For a list, render the items inside `<ul>`/`<li>` (or give them `role="listitem"` inside `role="list"`) so screen readers announce the count.
- Keyboard: none of its own; only the controls in `ItemActions` take focus, in the normal `Tab` order.
- Focus: none on the item; its controls show their own focus ring.
- Name: the action buttons are read without the row's title, so name them so they make sense alone, or include the title (`aria-label="김하늘 배정"`).
- Truncated text stays in full in the DOM, so screen readers read all of it; sighted users see only one line.

## Spacing

- Padding is `spacing.md`; `spacing.md` between media, content and actions.
- `spacing.3xs` between the title and the description.
- `spacing.xs` between actions.
- Corner radius `radius.md`, border `color.line.default`, surface `color.surface.default`.

```pottery-rules
{
  "Item": { "padding": "spacing.md", "gap": "spacing.md" },
  "ItemContent": { "gap": "spacing.3xs" },
  "ItemActions": { "gap": "spacing.xs" }
}
```
