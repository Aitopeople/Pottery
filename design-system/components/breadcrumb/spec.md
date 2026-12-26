# Breadcrumb

Shows the path from the top of the product to the current page.

## Caller decisions

Choose the hierarchy, current location and destinations. Use Tabs for peer views.

## Usage

- Use on pages three or more levels deep, so people can go back up one or more levels.
- The last item is the current page, so it is a BreadcrumbPage, not a link.
- Don't use it as the main navigation (use Sidebar) or to show progress through a task (use Stepper).
- Keep every level a real page someone can open; skip levels that have no page of their own.

## Variants

None. Pass BreadcrumbItem children; Breadcrumb draws the separators between them.

## Narrow screens

Preserve the current location and access to ancestors when collapsing intermediate levels.

## States

- `default` — ancestor pages as links, the current page last → `Default`
- `current` — BreadcrumbPage renders `aria-current="page"` in `color.fg.default` and medium weight → `Default`
- `focus-visible` — focus ring on a link after keyboard focus → `FocusVisible`
- Hover turns a link from `color.fg.subtle` to `color.fg.default` and underlines it; it is a pointer interaction, so it has no story.

## Accessibility

- Role: a `<nav>` landmark around an `<ol>`. The `/` separators are `aria-hidden` list items, so screen readers count only the pages.
- Name: the `<nav>` is labelled "Breadcrumb" by default, "현재 위치" in Korean.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language (the landmark's name, "Breadcrumb"). Pass `aria-label` to change it.
- Keyboard: `Tab` moves through the links; `Enter` follows one. BreadcrumbPage is plain text and takes no focus.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only, with `radius.sm` corners.
- Breadcrumb puts a separator between every child, so pass only BreadcrumbItem elements (conditionals that render `null` are dropped).

## Spacing

- Breadcrumb links have a minimum width and height of `spacing.lg` (24px by default).
- `spacing.xs` between items and separators.
- Links have `radius.sm` corners for the focus ring.
- Text is `text.body-sm`; separators use `color.fg.disabled`.

```pottery-rules
{
  "Breadcrumb": { "gap": "spacing.xs" },
  "BreadcrumbLink": { "border-radius": "radius.sm" }
}
```
