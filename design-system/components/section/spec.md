# Section

Spacing defaults to "none". Opt into spacing="auto" for adjacent sections in plain document flow.

Group a heading and its content. CSS Grid, flex or a parent component can own spacing.

## Caller decisions

Choose the heading level, subject and actions. Let PageShell space top-level sections and Stack arrange elements within one.

## Usage

Optional `--with outline` provides HeadingScope and useHeadingLevel. A deliberate nested scope increments the level up to six unless level is explicit. Pass the result to Heading. Plain layout sections do not alter the document outline.

- Use for the top-level regions of a page (summary, recent orders, settings groups), as direct siblings inside a Container.
- Set gap on Section for a local column. Set rowGap and columnGap independently, including zero, with the same tokens, CSS lengths and respondTo basis as Stack. Override the display or direction locally for grids or wrapping rows. A local gap owns direct sibling spacing, even when a child opts into auto. Leave gaps unset for normal flow.
- Use as="header" or as="footer" independently of spacing. Native landmark semantics depend on the ancestor. Put page-wide regions outside main when they should be site landmarks. Choose the brand, destinations, actions and help that belong together. Split or wrap groups based on content. Preserve their reading order. → SiteRegions
- Nest a tighter group inside a looser section when it helps readers pair a label with its value. Keep intentional offsets. → LocalRhythm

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
