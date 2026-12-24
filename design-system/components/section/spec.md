# Section

A page section with the product's page-level vertical spacing, for pages that should share one rhythm.

## Caller decisions

Choose the heading level, subject and actions. Let PageShell space top-level sections and Stack arrange elements within one.

## Usage

- Use for the top-level regions of a page (summary, recent orders, settings groups), as direct siblings inside a Container.
- For spacing between elements inside a section, use Stack.
- To change the rhythm of every page, change the `layout.*` tokens in the theme. Where sections of one page should differ in size, use a plain `<section>` with spacing utilities such as `py-section` or `py-3xl`; a padding class on Section may lose to its own.
- Don't use it for a bordered surface: use Card inside the Section.

## Variants

None. Spacing depends only on position: the first and last sections get the page-top and content-bottom spacing.

## Narrow screens

Align the heading and first content edge across siblings. Wrap trailing actions below the heading without doubling the section gap.

## States

- `default` — two sections with headings → `Default`
- Section has no interactive states.

## Accessibility

- Role: a native `<section>`. It becomes a `region` landmark only when it has an accessible name, so give a section that people should find by landmark `aria-labelledby` pointing at its heading.
- Start each section with a heading (`<h2>` under the page `<h1>`) so heading navigation reaches it.
- Keyboard: not focusable.
- Focus: no focus style of its own.

## Spacing

- Top and bottom padding is `layout.section-gap` (`spacing.2xl`).
- The first section's top padding is `layout.page-top` (`spacing.xl`); the last section's bottom padding is `layout.content-bottom` (`spacing.3xl`).
- Section adds no horizontal padding: Container sets the page gutter.

```pottery-rules
{
  "Section": { "padding": "layout.section-gap" }
}
```
