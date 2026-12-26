# Center

Centres its content horizontally and vertically within its own box.

## Caller decisions

Choose the bounded region to center within. Use Container for a page width and Stack for ordered content.

## Usage

- Use to place a single element in the middle of an area, such as an empty state or loading indicator.
- Center has no size of its own: give it a height (or let a parent stretch it) for vertical centring to show.
- For a full empty state with icon, title and action, use Empty. For centring a page column, use Container.

## Variants

None.

## Narrow screens

When the content grows taller than the space, make its start reachable before centering it.

## States

- `default` — a label centred in a fixed-height box → `Default`
- Center has no interactive states.

## Accessibility

- Role: a plain `<div>` with no role.
- Keyboard: not focusable. Children keep their own keyboard behaviour.
- Focus: no focus style of its own.
- When the centred content is a loading indicator, the indicator carries the status (Spinner's label), not Center.

## Spacing

- Center adds no spacing, size or look of its own. Padding, height, border, background and text style come from the parent or `className`.

```pottery-rules
{}
```
