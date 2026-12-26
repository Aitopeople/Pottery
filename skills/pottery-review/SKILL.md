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

- **R1** Fix demonstrated defects with the smallest change that preserves the design and `pottery` P13.
- **R2** Never baseline new findings. Require user agreement and reason for baseline entries or suppressing errors, `complete-composition`, `motion-config-reduced`, `experimental-usage` or `scene-in-app`. Explain other retained warnings per `pottery` P9.
- **R3** Only a person sets `meta.reviews.design`.
- **R4** Cite a file and line, rule or screenshot per finding. Label hypotheses.
- **R5** Inspect original artifacts independently and disclose reviewer scope. Reuse only per `pottery` P10.
- **R6** Block broken tasks, errors, overflow, deceptive patterns and accessibility failures. Separate aesthetic suggestions.
- **R7** Propose copy edits with before, after and reason. Apply only authorized changes.
- **R8** Compare the same story, data and conditions.
- **R9** Challenge the riskiest passing claim using `pottery` P14.
- **R10** For shaders, updates and tables see [evidence](references/evidence.md).
- **R11** An unfamiliar layout or omission of PageShell is not a defect. Check changed reusable parts against `pottery-extend` E6, trace imports, dynamic use and public exports, and flag suspected orphans for review without deleting them.

## Steps

1. Inspect desktop and 360px against the request. Then read changed hunks and new files, checking caller impact and marketing scope.
2. Check `pottery-a11y`, changed strings via `pottery-copy` and verify coverage. Run missing or stale checks and repeat affected checks after fixes.

## Done when

Report Fixed, Blocking, Recommended and Not verified with evidence and results, in `review.md` for a flow.

## Before you finish

| Look for | Fix |
| --- | --- |
| Story alone | Locate a real consumer or report uncertainty. |
