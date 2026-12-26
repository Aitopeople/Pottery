---
name: pottery-build
description: Use when implementing a Pottery page or component from a request, design or approved brief.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Build

> Preserve the design and fit parts to it.

## Inputs

Request or approved brief, target page or component and relevant project constraints.

## Rules

- **B1** Keep intentional differences, even within 2px. Use `pottery` P4 for new values and disclose substitutions.
- **B2** Reuse P4 matches by value, regardless of token names.
- **B3** Semantic HTML, CSS grid, flex or layout components all work. Preserve unrelated layout.
- **B4** Derive related data from records. Label missing facts as examples, mask private data and keep it out of IDs and labels.
- **B5** Templates are optional examples per `pottery` P13. Only if useful after choosing the design, try `pottery find --kind template <purpose>`, inspect `template.md` and replace sample content.
- **B6** Reuse settled decisions. Ask once and wait for unresolved money, access, deletion, privacy, real integration, stored data, irreversible actions or shared component/theme changes. Proceed with local visuals and marked assumptions, keep demos simulated and never request credentials.
- **B7** Check installed exports and props against the spec. For differences see `pottery` P12.
- **B8** Align comparable values and actions. Allow independent items to differ in height.
- **B9** Keep one vertical scroll owner per task, contain wide tables and reserve scrollbar space when needed.
- **B10** Keep headings and actions in the DOM while media loads, outside moving layers.
- **B11** Choose [data forms](references/data-forms.md) for the first question people must answer.
- **B12** Let text grow without clipping or filler.
- **B13** For filters, paging, boards or edits see [tables](references/tables.md).

## Steps

1. For a new or reshaped page follow `pottery-direction` and run `pnpm exec node <this skill directory>/scripts/direction.mjs <task>`. Skip both gates for components and edits within settled layouts.
2. Build with `pottery` P1–P4. For step 1 pages judge the full draft per D10 and pass the same script with `--draft` before polish.
3. Cover changed states and recovery. Typecheck and follow `pottery` P9, inspecting desktop, 360px touch, dark mode and affected languages.

## Done when

Report decisions, assumptions, reviewer, additions and verification gaps.

## Before you finish

| Look for | Fix |
| --- | --- |
| Consequential action | Test permissions, limits, confirmation, duplicate prevention and recovery. |
