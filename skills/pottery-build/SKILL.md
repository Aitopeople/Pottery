---
name: pottery-build
description: Use when building Pottery screens and components. Resolve missing requirements for new pages before editing. Keep existing demos simulated. Design from the content, assemble with registry parts and tokens, then check the working screen.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Build

> Understand it, give it a shape, then build that shape: parts serve the page, never the other way round.

## Inputs

- What to build: an approved brief at `.pottery/work/<task>/brief.md` (a draft goes back to the user), a Figma frame, an image or a description.
- In `pottery-flow`, the chosen variant or the recorded reason for skipping variants.
- Where it goes: a page in a `preview.pages` folder, or a component. Ask when it is not clear.
- A short task name for the notes in `.pottery/work/<task>/`.

## Rules

- **B1** Layout lengths (`pottery` P4) stay as drawn; another length within 2px of a token takes it, noted. For one further off, or a color with no exact token, ask once, together, and wait. On a marketing page set the value where `pottery` P4 says and report it.
- **B2** Map the source's values to tokens by value with `pottery find --value`, not by their names.
- **B3** Lay the page out for its content (`pottery-direction` D4). Semantic HTML with grid and flex classes is as good as Stack, Grid, Container or PageShell; use one of those when what it does fits. Keep an existing page's layout unless changing it is the task.
- **B4** Take data from the project's records first, and derive totals, dates and related rows from them. In demos mock only what is missing and say so; no lorem ipsum, "Item 1" or "test". Mask personal data until an allowed reveal, keep it out of IDs and labels, and format with `@/lib/format`.
- **B5** Templates are optional examples; most pages have none and need none. Look with `pottery find --kind template <purpose>` when the person asks, the target already uses one, or a familiar work screen would profit from seeing its states. Read `pottery info <name> --json` and its `template.md`, take what this page needs, change the layout to fit, and replace the sample words.
- **B6** Before editing, check the request, agreed decisions and project sources. Ask once, and wait, only for roles, fields, business rules or persistence that change the result; ask for field names, never credentials. Keep a demo simulated, and ask before a real integration or an irreversible action.
- **B7** Compare a part's exports and props with the installed code before using it; differences follow `pottery` P12.
- **B8** Align by what people compare. Independent cards keep their natural height; `CardGroup align="footer"` lines up actions and `align="compare"` peer values.
- **B9** One vertical scroll owner per task, and wide tables scroll inside themselves. A page whose length changes sets `scrollbarGutter="stable"` once.
- **B10** Keep the first heading and action in the DOM while media loads, and copy and controls out of a moving layer.
- **B11** On a screen people work in, the lead is what they must know or do first: write it as one sentence and make it win. Choose the form of each part from its data with [data forms](references/data-forms.md). Cards, charts and tables are there only when it needs them.
- **B12** Keep content whole in any layout: no fixed text heights, filler or clipping.
- **B13** Tables, boards, filters, paging and edited records follow [tables and moves](references/tables.md).

## Steps

1. **Understand.** Settle B6. Collect the real content, data and actions, the brand and the references.
2. **Direction.** For a new or reshaped page write the four lines of `pottery-direction` D1 in `.pottery/work/<task>/values.md` and show them. Where `pottery-variants` V10 applies, or the person wants options, go there.
3. **Layout.** Decide what stands where at desktop and at 360px, in words, before looking for parts.
4. **Parts and values.** Map each role to a component, plain HTML or a drawing (`pottery` P1), and each new value to a token (B1, B2). List them in `values.md`; add missing components.
5. **Build.** Write the page with real content (B4), words by `pottery-copy` and motion by `pottery-motion`, and its states with it (`pottery-states`). For a consequential action cover permission, limits, confirmation, duplicate prevention and recovery.
6. **Look.** Open the screenshots at desktop, `viewport:360 input:touch`, `colorScheme:dark` and each language, and judge them by `pottery-direction` D10. Fix the composition first, then the parts.
7. **Check.** Run `pottery check`, the typecheck and `pottery verify` as `pottery` P9 says.
8. **Report.** What was built, its direction, parts added, value differences and what was not verified.

## Done when

- The rendered page does what its four lines say, at desktop and 360px.
- Every control is a registry component or something the user decided; every value has a place in `pottery` P4.
- `pottery check`, the typecheck and `pottery verify` on the affected targets have no errors, and warnings are fixed or explained.

## Before you finish

| Look for | Fix |
| --- | --- |
| A page that came out as its template, or as the last page you built | Go back to Lead and Layout (step 2, 3) |
| A control with no match and no recorded decision | `pottery-extend` |
| A field, column order or sample word borrowed from an example | Restore the request's own (B5, `pottery` P13) |
