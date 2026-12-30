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
- **B2** Choose tokens by purpose, starting with 4px steps for controls and 8px for groups. Use named Lucide imports with 12/16/20/24px icons by role. Keep intentional sizes and artwork.
- **B3** Keep requested visual relationships (e.g. text over images) at every width. Semantic HTML, CSS and layout components all work. Preserve unrelated layout.
- **B4** Derive related data from records. Label missing facts as examples, mask private data and keep it out of IDs and labels.
- **B5** `pottery` P13 · Compose local sections freely with your own markup. Use `pottery find --kind component <purpose>` for unfamiliar behavior and choose only relevant capabilities. Consider repetition and state when choosing [emphasis, inputs and local styling](references/interaction.md).
- **B6** Reuse settled decisions. Ask once and wait for unresolved money, access, deletion, privacy, real integration, stored data, irreversible actions or shared component/theme changes. Proceed with local visuals and marked assumptions, keep demos simulated and never request credentials.
- **B7** Verify exports and props against installed types, including framework APIs. For differences see `pottery` P12.
- **B8** Choose group boundaries, inner spacing and alignment separately (see [layout](references/layout.md)). Decide what grows, wraps, shrinks or moves. Keep navigation and controls distinguishable from nearby branding.
- **B9** Prefer one scroll owner. Independent panes may scroll when focus, touch and keyboard navigation remain usable.
- **B10** Keep meaning and controls accessible during motion and media failure, including within scenes.
- **B11** Choose [data forms](references/data-forms.md) for the reader's task. Keep each repeated item identifiable with its own values and actions when lines wrap. For linked views see [charts](references/charts.md).
- **B12** Let text grow without clipping or filler.
- **B13** For [composed controls](references/interaction.md#combining-controls), choose state and focus owners. For AI output, separate attribution, review and execution as in [AI revisions](references/interaction.md#ai-revisions). For filters, paging, boards or edits see [tables](references/tables.md).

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
