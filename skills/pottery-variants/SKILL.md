---
name: pottery-variants
description: Use when the user wants to choose a Pottery direction or refinement, including 시안 or alternatives.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Variants

> Show differences that could change the decision.

## Inputs

Open question, audience, device and request or approved brief.

## Rules

- **V1** For refinement compare one [axis](references/axes.md) at a time.
- **V2** Preserve settled decisions. Show only viable alternatives and skip settled choices.
- **V3** State when each wins and what it sacrifices.
- **V4** Follow `pottery` P3 for local exploration. Escalate only `pottery-build` B6 decisions.
- **V5** Share relevant fixtures without shortening content. For long state previews use Compare states and Match page scroll as needed, keeping each state's inputs independent.
- **V6** For refinements run `pottery verify src/variants/<task>` once across options. Compare the same task and fix errors.
- **V7** Show the options and recommendation. Wait when the user requested a choice or B6 requires a decision. Otherwise choose and continue.
- **V8** Remove only unchosen drafts created here. Show a requested mix again and revisit the question after two unresolved rounds.
- **V9** Compare motion with a still of equal size and copy.
- **V10** Follow `pottery-direction` D11 for direction choices, using the same facts and quick previews before full verification in build. Only formal comparisons need `design.md`.

## Steps

1. Use V10 for direction. Otherwise record the axis in [variants.md](references/variants-template.md) and isolate views and previews in `src/variants/<task>/`.
2. Compare desktop and 360px. Apply V7 and record the decision with `status: chosen`.

## Done when

Only the chosen draft advances to implementation.

## Before you finish

| Look for | Fix |
| --- | --- |
| Shared edits before choice | Isolate the preview. |
