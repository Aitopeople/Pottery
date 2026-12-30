---
name: pottery-review
description: Use when reviewing changed Pottery UI, accessibility, component consumers and evidence.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Review

> Judge the screen against its purpose before reading the implementation.

## Inputs

Request, base, changed paths, decisions and rendered targets.

## Rules

- **R1** A standalone check or review is read-only. When implementation is requested, fix demonstrated defects with the smallest change preserving the design and `pottery` P13.
- **R2** Keeping a design suggestion leaves it observable. Never baseline new findings. Require consent and reason for baseline entries or suppressing errors, `complete-composition`, `motion-config-reduced`, `experimental-usage` or `scene-in-app`.
- **R3** Only a person sets `meta.reviews.design`.
- **R4** Compare removed behavior and its replacement through the affected caller. Cite evidence and distinguish regressions, new findings, existing issues and unknown history. Group a proven common cause once and list affected screens.
- **R5** Inspect original evidence independently against expectations and disclose scope. Reuse per `pottery` P10 and mark missing evidence unknown. Open contextual review only when its condition applies.
- **R6** Block broken tasks, errors, inaccessible overflow, deception and accessibility failures. Report `pottery-a11y` A17 observations and aesthetic suggestions separately.
- **R7** Propose copy edits with before, after and reason. Apply only authorized changes.
- **R8** Compare the same preview, data and conditions. For deliberate overlaps, compare the painted subject and control positions at narrow widths. Tap each control and activate it by keyboard to catch obscured actions.
- **R9** Challenge the riskiest passing claim using `pottery` P14.
- **R10** In existing previews, can readers match repeated values and actions to their subjects and follow a selection across views? Report observed confusion, never punctuation or component choice alone. For navigation, actions, shaders, updates and tables see [evidence](references/evidence.md).
- **R11** An unfamiliar layout or omission of PageShell is not a defect. Check changed reusable parts against `pottery-extend` E6, trace imports, dynamic use and public exports, and flag suspected orphans for review without deleting them.

## Steps

1. Inspect desktop and 360px against the request. Then read changed hunks and new files, checking caller impact and explicit project policies.
2. Check `pottery-a11y`, changed strings via `pottery-copy` and coverage. Run only missing, stale or failed checks and those invalidated by fixes. Record permitted differences with scope, reason and review triggers.

## Done when

Report Fixed, Blocking, Recommended and Not verified with evidence and results, in `review.md` for a flow.

## Before you finish

| Look for | Fix |
| --- | --- |
| Example alone | Locate a real consumer or report uncertainty. |
