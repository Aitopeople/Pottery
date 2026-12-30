# Composition

> Design freely. Build consistently.

Pottery keeps a product consistent in what people rely on, and leaves what a page looks like to the page. It serves any product with an interface: a shop, a magazine, a chat, a player or a work tool. Nothing in it assumes an admin screen.

[한국어](composition.ko.md)

## Start with behavior

See the [contract guide](components.md#reading-a-component-contract) for capabilities, verification cases and optional examples. Compose from the request. Match behavior before reusing a shared part. A missing capability can be composed, styled or implemented locally. A design difference can remain visible to review after the team decides to keep it.

## Find a part by purpose

Search for a smaller behavior with `pottery find --kind component "wrap repeated items"`. Read `roles[].when` in `pottery info wrap --api --json` or the capabilities panel. These are optional suggestions. A credit line may work as prose. For individually linked names, try a Wrap of links inside a DescriptionItem. Keep each count with its name.

If people compare several fields across records, a Table can share a selected range with a chart. For a short list of named values, ChartValueList from chart-values may suffice. Use local markup freely. Observe whether relationships remain clear in the existing preview.

## Foundations, Components and Patterns

The [catalog](../design-system/discovery.json) links shared guidance to individual capabilities. Search with `pottery find --kind component "chart legend" --json`. The `capability` ID identifies the matching behavior. Use the returned import for code and read `guidance` in `pottery info chart --json --brief --spec` for relevant decisions. Patterns add no dependencies.

## Who decides what

| Layer | What it holds | How firm | Who decides |
| --- | --- | --- | --- |
| Foundations | Tokens, themes, motion and accessibility | Keep accessible behavior and choose local values freely | System and page |
| Components | Buttons, fields, dialogs, tables: what they mean, the keyboard, focus, states | Open at the points they name: variants, sizes, slots, tokens, a copy of your own | The design system for behavior, the caller for content, order and use |
| Patterns | How actions work together, such as search, selection and recovery | Optional guidance | The product team |

The page sets the visual hierarchy, density, rhythm and character. Keep text readable and keyboard behavior predictable throughout.

## What a page may do without asking

- Use semantic HTML with grid and flex classes. Stack, Grid, Container, Section and PageShell are there when what they do fits; none is a starting point a page must have.
- Take one column or several, stand off center, fill the window, let a picture or a map own the screen.
- Leave out the header, the description, the filters, the cards or the footer.
- Set columns, widths, heights, ratios and position freely, and space as a share of the window or the parent (`py-[12vh]`). Choose fixed spacing locally too.
- Give layout parts a background, a border, corners and type from tokens.
- Use display type for its lead, whatever kind of page it is.

Use local values and new parts freely. Preserve keyboard behavior, focus and contrast. Review repeated styles and unused or similar implementations in the dashboard. Share when intent and behavior align.

## PageShell

`PageShell` is one layout: a title row, filters and sections in a column, with an optional sidebar. Use it for screens that are that. For a screen that needs its sidebar and landmarks but not its spacing, such as a map, a chat or a player, `spacing="none"` hands the whole area to the content.

```tsx
<PageShell spacing="none" width="full" className="h-dvh" sidebar={<Nav />}>
  <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(18rem,1fr)_2.4fr]">…</div>
</PageShell>
```

## The order of work

1. Establish what users need to see and do. Compare alternatives if a decision is open.
2. Choose the layout at relevant widths. Consider effects after the direction is clear.
3. Compose reusable behavior, tokens, semantic HTML and local styles.
4. Check the changed interactions and reuse existing evidence. For a failure, widen the investigation to the affected callers.

## Moving from an earlier version

Copied files remain in the project after a package upgrade. Compare the files in a dry run before merging changes.

- For automation, read `idea`, `approach` and `components` from `pottery build "<idea>" --json`. Choose the page composition in the product.
- For existing DataTable code, compare the [Table API](../design-system/components/table/spec.md) and preview the features needed by the caller. A package update leaves existing imports unchanged.
- For `PageShell`, use `spacing="none"` when the page owns the outer and inner spacing.
- Preview agent changes with `pottery skills update --dry-run --json`. Skill sources are maintained in English. Check localized output separately.

## How it is checked

See [development checks](../CONTRIBUTING.md#choosing-checks-during-development) for targeted verification. The [diversity benchmark](../skills/evals/diversity/README.md) is available for a separate comparison of generated layouts.
