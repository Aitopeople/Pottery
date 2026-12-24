---
name: pottery-review
description: Use when reviewing UI changes in a Pottery project before they are shown or merged (a diff, a branch, a page or a set of stories). Judges the design against its purpose, runs Drift, the accessibility floor, a copy pass and the rendered check, fixes the cheapest way first, and reports what was fixed, what blocks, what is recommended and what was not verified. Run it in a fresh context.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Review

> Review what renders against what it is for: a finding points at a line, a rule or a screenshot.

## Inputs

- The scope: files changed against a base, uncommitted ones included, or named pages and stories.
- `brief.md`, `values.md`, `states.md` and `variants.md` from `.pottery/work/<task>/` when present.

## Rules

- **R1** Fix in this order and stop at the first that works: delete, use what the component or platform already does, use an existing token, change a value, add something. An addition is listed under Recommended for `pottery-extend`. Never change a sound screen only to make it look different.
- **R2** Do not silence a finding to get past it. A `pottery-ignore drift <rule>: <reason>` comment for an error, for `complete-composition`, `motion-config-reduced`, `experimental-usage` or `scene-in-app`, and every baseline entry, need the user's agreement and their reason. For another warning kept on purpose take the reason from `values.md`; where none is recorded, say so.
- **R3** Never mark a design-system component as design-reviewed. A person sets `meta.reviews.design`.
- **R4** Every finding points at a file and line, a Drift or axe rule, or a screenshot path. Without one it is an impression: leave it out or say it is one.
- **R5** A context that did not build the change reviews it, reading the original files and screenshots rather than the builder's summary. Reuse results only under `pottery` P10. A quick pass cannot close a review.
- **R6** Sort what is left. Blocking: a dark pattern, a render, overflow or runtime error, a miss on the accessibility floor, a page that does not do its job. Recommended: the rest of the design, copy and polish.
- **R7** Copy changes are proposals: before, after and a one-line reason. Apply only those the user approves.
- **R8** Compare before and after under the same story, data and conditions.
- **R9** Try to disprove the riskiest passing claim yourself: run its witness and its control (`pottery` P14) on the old or a broken version and on the candidate, as [evidence](references/evidence.md) describes.
- **R10** Check a shader, an update or a table with the cases in [evidence](references/evidence.md).
- **R11** Judge the design by what the page is for (`pottery-direction`), and keep a technical fault apart from a matter of taste. Using no template, no PageShell or an unfamiliar layout is not a defect, and going back to a familiar pattern is not a default fix. When you recommend a change, say what it does for the reader.

## Steps

1. **Scope.** List changed paths against the base, read the changed hunks and new files once, and find the pages and stories they reach.
2. **Design.** Open the page at desktop and 360px before the code. Ask: does it do its job; does one thing lead; does the layout follow the content; are balance, type and rhythm deliberate; is anything repeated or boxed without need; is the main action found at once; does it fit the brand and the chosen direction; is the phone view composed rather than stacked?
3. **Fit.** Compare fields, order and behavior with the request and the choices on record. For shared changes try another composition (`pottery` P13). For a consequential action try cancelling, submitting twice, failure and missing permission.
4. **Drift.** Read the `pottery check` findings, running it if they are missing or stale. Check that `surfaces.marketing` lists only pages that show the brand.
5. **Floor.** Go through `pottery-a11y` for what no tool checks.
6. **Copy.** Check changed strings in each language against `pottery-copy` (R7).
7. **Render.** Match verify's `coverage` with the targets and conditions asked for, and run what is missing with `pottery verify --changed --base <base>`. Open every affected page and state at baseline, `viewport:360 input:touch`, `colorScheme:dark`, `textScale:2` and each language.
8. **Fix and report.** After a fix repeat the checks it touches. Write `.pottery/work/<task>/review.md` with four sections, Fixed, Blocking, Recommended and Not verified, and the last check and verify results.

## Done when

- `pottery check` and `pottery verify` have no errors on the scope, or each is listed under Blocking.
- The screenshots were opened, and the report has its four sections with evidence.

## Before you finish

| Look for | Fix |
| --- | --- |
| A finding whose only ground is that a template or a common layout looks different | Drop it, or say what fails for the reader (R11) |
| Fixes made after the last check or verify run | Run both again (step 8) |
| No Not verified section | Write it, with verify's "Not checked" list and the keyboard paths you did not try |
