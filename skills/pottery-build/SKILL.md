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
- **B2** Reuse a token when its purpose fits. Equal values alone do not establish shared intent.
- **B3** Keep requested visual relationships (e.g. text over images) at every width. Semantic HTML, CSS and layout components all work. Preserve unrelated layout.
- **B4** Derive related data from records. Label missing facts as examples, mask private data and keep it out of IDs and labels.
- **B5** `pottery` P13 · Compose local sections freely. Use `pottery find --kind component <purpose>` when a shared behavior helps. Use capabilities first and examples only for inspiration.
- **B6** Reuse settled decisions. Ask once and wait for unresolved money, access, deletion, privacy, real integration, stored data, irreversible actions or shared component/theme changes. Proceed with local visuals and marked assumptions, keep demos simulated and never request credentials.
- **B7** Verify exports and props against installed types, including framework APIs. For differences see `pottery` P12.
- **B8** Choose width, alignment and action placement separately. Account for gaps and insets, then decide what grows, wraps, shrinks or scrolls when space runs out. Check positioned labels for collisions.
- **B9** Prefer one scroll owner. Independent panes may scroll when focus, touch and keyboard navigation remain usable.
- **B10** Keep meaning and controls accessible during motion and media failure, including within scenes.
- **B11** Choose [data forms](references/data-forms.md) for the first question people must answer.
- **B12** Let text grow without clipping or filler.
- **B13** For filters, paging, boards or edits see [tables](references/tables.md).

## Steps

1. For new layouts use `pottery-direction` and start building. Only formal evaluations require `pnpm exec node <this skill directory>/scripts/direction.mjs <task>`.
2. Build with `pottery` P1–P4 and inspect the draft per D10. Only formal evaluations repeat the script with `--draft`.
3. Cover changed states and recovery. Target isolated edits by preview ID. Include consumers for shared changes. At completion typecheck and follow `pottery` P9, inspecting desktop, 360px touch, dark mode and affected languages. Pass results to review.

## Done when

Report decisions, assumptions, reviewer, additions and verification gaps.

## Before you finish

| Look for | Fix |
| --- | --- |
| Consequential action | Test permissions, limits, confirmation, duplicate prevention and recovery. |
