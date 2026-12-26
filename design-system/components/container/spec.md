# Container

Sets the maximum width and horizontal padding of page content, centred in the page.

## Caller decisions

Set a readable width and outer gutters. Use PageShell when the page also needs navigation or a main landmark.

## Usage

- Use one Container where content needs a maximum width and gutters. Pages that should line up with each other use the same size. A page or section that runs the full width, or sets its own columns, does without it.
- The default is `container.2xl`. Limit forms, detail views and prose to `md` for readable line length, even in the business preset.
- Don't nest Containers, and don't use one inside a card or dialog: those set their own width and padding.
- For vertical spacing between page regions, use Section inside the Container.

## Variants

- `2xl` — the default, for page content (`container.2xl`, 1376px) → `Page`
- `md` — forms, detail views and prose (`container.md`, 768px) → `Form`
- `lg` · `xl` · `none` — `container.lg` (1024px), `container.xl` (1280px), or no maximum → `Sizes`

## Narrow screens

Use one owner for horizontal padding. Match the first text edge of neighboring sections and avoid adding gutters twice.

## States

- `default` — page content at `2xl` → `Page`
- Container has no interactive states.

## Accessibility

- Role: a plain `<div>` with no role. Put the page's landmarks (`<main>`, `<nav>`) inside it or around it.
- Keyboard: not focusable.
- Focus: no focus style of its own.
- The width limit keeps line length readable; don't remove it from long text with `size="none"`.

## Spacing

- Horizontal padding follows the page gutter tokens: `layout.gutter-narrow` below 1024px, `layout.gutter` at 1024px and above. To change the gutter, change these two tokens in the theme rather than adding padding classes to Container.
- Maximum width is `container.md` · `-lg` · `-xl` · `-2xl` by `size`. Container adds no vertical padding.

```pottery-rules
{
  "Container": { "padding": "layout.gutter-narrow" }
}
```
