---
name: pottery-build
description: Use when building Pottery screens and components. A new page starts with pottery-direction, and a script here checks its chosen direction before anything is built and the judged draft before it is polished. Fill gaps with marked assumptions; ask first only about money, access, deletion, personal data or a real integration. Keep existing demos simulated. Check the working screen.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Build

> Understand it, give it a shape, then build that shape: parts serve the page, never the other way round.

## Inputs

- What to build: `.pottery/work/<task>/design.md`, an approved brief beside it (a draft goes back to the user), a Figma frame, an image or a description.
- Where it goes: a page in a `preview.pages` folder, or a component.
- A short task name for the notes in `.pottery/work/<task>/`.

## Rules

- **B1** Layout lengths (`pottery` P4) stay as drawn; another length within 2px of a token takes it, noted. Set one further off, or a color with no exact token, where `pottery` P4 says and report it.
- **B2** Map the source's values to tokens by value with `pottery find --value`, not by their names.
- **B3** Lay the page out for its content (`pottery-direction` D4). Semantic HTML with grid and flex classes is as good as Stack, Grid, Container or PageShell. Keep an existing page's layout unless changing it is the task.
- **B4** Take data from the project's records first, and derive totals, dates and related rows from them. Mock only what is missing and say so: a price, date or result that only the person knows reads as an example on the page and goes in the report; no lorem ipsum, "Item 1" or "test". Mask personal data until an allowed reveal, keep it out of IDs and labels, and format with `@/lib/format`.
- **B5** Templates are optional examples; most pages have none and need none. Look with `pottery find --kind template <purpose>` only after the direction is chosen, for how something is made, or when the person asks or the target already uses one. Read `pottery info <name> --json` and its `template.md`, take what this page needs and replace the sample fields, order and words (`pottery` P13).
- **B6** Check the request, agreed decisions and project sources, then go on with marked assumptions. Ask once, together, and wait only for payment, access, deletion, personal data, a real integration or anything irreversible; a role, business rule or storage that changes access, money or stored data; and a change to a shared component or the whole product's theme. A simulated demo stays one and needs no such question; never ask for credentials.
- **B7** Compare a part's exports and props with the installed code before using it; differences follow `pottery` P12.
- **B8** Align by what people compare. Independent cards keep their natural height; `CardGroup align="footer"` lines up actions and `align="compare"` peer values.
- **B9** One vertical scroll owner per task, and wide tables scroll inside themselves. A page whose length changes sets `scrollbarGutter="stable"` once.
- **B10** Keep the first heading and action in the DOM while media loads, and copy and controls out of a moving layer.
- **B11** On a screen people work in, the lead is what they must know or do first: write it as one sentence and make it win. Choose the form of each part from its data with [data forms](references/data-forms.md). Cards, charts and tables are there only when it needs them.
- **B12** Keep content whole in any layout: no fixed text heights, filler or clipping.
- **B13** Tables, boards, filters, paging and edited records follow [tables and moves](references/tables.md).

## Steps

1. **Check the direction.** Settle B6. For a new or reshaped page then run `pnpm exec node <this skill directory>/scripts/direction.mjs <task>`. Until it passes, follow `pottery-direction`; then it lists the examples you may open. A component, or a change inside a settled layout, skips this.
2. **Understand.** Collect the content, data and actions for the rest of the page.
3. **Layout.** From the chosen direction, decide in words what stands where, at desktop and 360px.
4. **Parts and values.** Map each role to a component, plain HTML or a drawing (`pottery` P1), and each new value to a token (B1, B2). List them in `values.md`; add missing components.
5. **Draft.** Write the whole page at once with real content (B4). For a page from step 1, have it judged as `pottery-direction` D10 says, until the same script passes with `--draft`.
6. **Finish.** Words by `pottery-copy`, motion by `pottery-motion`, and its states with it (`pottery-states`). For a consequential action cover permission, limits, confirmation, duplicate prevention and recovery. Open the screenshots at desktop, `viewport:360 input:touch`, `colorScheme:dark` and each language, and fix the composition first, then the parts.
7. **Check.** Run `pottery check`, the typecheck and `pottery verify` as `pottery` P9 says.
8. **Report.** What was built, the assumptions, why its direction won, what the critique said and who judged, parts added, value differences and what was not verified.

## Done when

- For a new or reshaped page the draft check passed, and the critique is done or answered.
- Every control is a registry component or something the user decided; every value has a place in `pottery` P4.
- The checks of `pottery` P9 pass, and warnings are fixed or explained.

## Before you finish

| Look for | Fix |
| --- | --- |
| A page that came out as its template, or as the last page you built | Go back to the directions (step 1) |
| A control with no match and no recorded decision | `pottery-extend` |
