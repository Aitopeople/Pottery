# Section

Use spacing="none" to remove the automatic sibling margin. Explicit padding is independent.

A page section with the product's page-level vertical spacing, for pages that should share one rhythm.

## Caller decisions

Choose the heading level, subject and actions. Let PageShell space top-level sections and Stack arrange elements within one.

## Usage

- Use for the top-level regions of a page (summary, recent orders, settings groups), as direct siblings inside a Container.
- For spacing between elements inside a section, use Stack.
- Don't use it for a bordered surface: use Card inside the Section.

## Variants

Auto spaces adjacent sections in plain flow. Stack, Flex, Wrap, Grid, SimpleGrid and PageShell own the gap between direct children, including zero.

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

Only adjacent section siblings use layout.section-gap. Set outer padding on the parent. Use spacing="none" if a custom parent supplies a gap.

```pottery-rules
{
  "Section": { "margin-top": "layout.section-gap" }
}
```
