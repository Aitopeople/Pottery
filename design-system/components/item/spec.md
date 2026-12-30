# Item

Use fluid on ItemContent for content that can shrink below the default reading width.

Use direction and align to position media, text and actions. Column and reverse-column layouts size content by its natural height.

Gives a list row a consistent structure: media, title and description, actions.

## Caller decisions

Optional `ItemList` (`--with list`) · Group records with independent content, headers and optional windowing. Use `--with only:list` to install it on its own.

Choose the leading content, primary label, supporting detail and action. Use Table for aligned attributes across multiple records.

## Usage

- Use for rows in a short list of people, files or integrations, each with a title, an optional description and an action or two.
- Put an Avatar or icon in `ItemMedia`, the text in `ItemContent` (`ItemTitle`, `ItemDescription`), and Buttons in `ItemActions`.
- Use Table when rows are compared across columns. Use Card for a standalone block that is not part of a list.
- The title and description wrap in full. Actions move onto the next line when space runs out.

## Variants

- `plain` → `Plain`. Start here for repeated rows. Use `spacing.sm` above and below.
- `muted` → `Muted`. Distinguish one row with `color.surface.subtle`. Give selection a separate cue.
- `outlined` → `Outlined`. Enclose an independent row. This remains the default for existing screens.

## Narrow screens

Keep the identifying label readable when trailing actions wrap. Avoid nesting an action in a whole-row link.

## States

- `default` — media, title, description and an action → `Default`
- An item has no hover, selected or pressed state of its own: it is not interactive.

## Accessibility

- Role: `Item` is a plain `<div>`; `ItemTitle` and `ItemDescription` are `<p>`. For a list, render the items inside `<ul>`/`<li>` (or give them `role="listitem"` inside `role="list"`) so screen readers announce the count.
- Keyboard: none of its own; only the controls in `ItemActions` take focus, in the normal `Tab` order.
- Focus: none on the item; its controls show their own focus ring.
- Name: the action buttons are read without the row's title, so name them so they make sense alone, or include the title (`aria-label="김하늘 배정"`).

## Spacing

- For muted and outlined, padding is `spacing.md`; `spacing.md` between media, content and actions.
- `spacing.3xs` between the title and the description.
- `spacing.xs` between actions.
- For outlined, corner radius `radius.md`, border `color.line.default`, surface `color.surface.default`.

```pottery-rules
{
  "Item": { "padding": "spacing.md", "gap": "spacing.md" },
  "ItemContent": { "gap": "spacing.3xs" },
  "ItemActions": { "gap": "spacing.xs" }
}
```
