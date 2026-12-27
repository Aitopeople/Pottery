# Section

Spacing defaults to "none". Opt into spacing="auto" for adjacent sections in plain document flow.

Group a heading and its content. CSS Grid, flex or a parent component can own spacing.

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

Only spacing="auto" adds layout.section-gap between adjacent sections in plain flow.

```pottery-rules
{
  "Section": { "margin-top": "layout.section-gap" }
}
```
