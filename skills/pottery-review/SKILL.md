---
name: pottery-review
description: Use when reviewing UI changes in a Pottery project before they are shown or merged (a diff, a branch, a page or a set of stories). Runs Drift, the accessibility floor, a copy pass and the rendered check in that order, fixes the cheapest way first, and reports what was fixed, what blocks, what is recommended and what was not verified. Run it in a fresh context, apart from the one that built the change.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Review

> Review what renders, not what was meant: a finding points at a line, a rule or a screenshot.

What correct code looks like is in `pottery`, the floor in `pottery-a11y`, words in `pottery-copy`, motion in `pottery-motion`. This skill is how to check a change against them and what to hand back.

## Inputs

- The scope: the files changed against a base (`git diff --name-only <base>...HEAD` plus uncommitted changes), or named pages and stories.
- The brief at `.pottery/work/<task>/brief.md` and values at `.pottery/work/<task>/values.md`, when they exist, to review against.
- Who built it. When an agent built the change in this session, hand the review to a separate agent or a new session that reads the diff, not the builder's reasoning (R5).

## Rules

- **R1** Fix in this order and stop at the first that works: delete (a class, a wrapper, an override); use what the component or the platform already does (a prop, a variant, a native attribute); use an existing token; change a value; add something. Adding a token, a variant or a component is a decision for the user: list it, do not do it.
- **R2** Do not silence a finding. Add a `pottery-ignore drift <rule>: <reason>` comment or a baseline entry only when the user agreed, with the reason they gave.
- **R3** Never mark a design-system component as design-reviewed. `meta.reviews.design` in its registry-item.json is set by a person who reviewed it.
- **R4** Every finding in the report points at evidence: a file and line, a Drift or axe rule, or a screenshot path. Without one it is an impression; leave it out or say it is one.
- **R5** The review is not done by the context that built the change. A fresh reader catches what the builder explained away.
- **R6** Sort what is left into Blocking and Recommended. Blocking: a dark pattern (a consent or promotion sheet on entry, no way out or to decline, fake or duplicate buttons), a render, overflow or runtime error, a miss on the accessibility floor. Recommended: copy and polish.
- **R7** Copy changes are proposals: show each as before and after with a one-line reason, and apply only those the user approves. Words carry meaning the reviewer may not know.

## Steps

1. **Scope.** List the changed files and the stories and pages next to them.
2. **Drift.** Run `pottery check --format json` and keep the findings in scope. For each: rule, file and line, and the recommended replacement when Drift gives one.
3. **Floor.** Go through `pottery-a11y` for each changed screen. Read the code for what no tool checks: keyboard order, focus return, names in every shipped language, announcements, error text.
4. **Copy.** List every string the change adds or edits in a table (screen, place, text). Check each against `pottery-copy` and propose changes as before, after and a one-line reason (R7).
5. **Render.** Run `pottery verify --changed --base <base>`, or `pottery verify <targets>` for named ones. Open the screenshots for the baseline, `viewport:360 input:touch`, `colorScheme:dark`, `textScale:2`, `lang:ko` and `lang:pseudo`, and compare them with the brief or design. A visual finding cites its screenshot path.
6. **Fix.** Fix the findings by R1 and apply the approved copy changes, then run steps 2 and 5 again until nothing new appears; new copy can change line breaks.
7. **Report.** Write `.pottery/work/<task>/review.md` (or answer in the conversation when there is no task folder) with four sections: Fixed, Blocking, Recommended, Not verified (R6). Give the last `pottery check` and `pottery verify` results as `pottery` P9 says. Copy verify's "Not checked" conditions into Not verified, and add the keyboard checks you did not do by hand.

## Done when

- `pottery check` has no errors, and every warning in scope is fixed or listed under Blocking or Recommended.
- `pottery verify` on the scope has no errors, or each remaining one is listed under Blocking.
- The screenshots step 5 names were opened, and copy changes were applied only where the user approved them.
- The report exists with Fixed, Blocking, Recommended and Not verified, each item with its evidence.

## Before you finish

| Look for | Fix |
| --- | --- |
| A fix that adds a class to a design-system component | Delete the cause or use a prop instead (R1) |
| A new token, variant or component added during the review | Undo it and list it as Recommended (R1) |
| `pottery-ignore` or a `--baseline` entry added without the user's OK | Remove it and fix the finding, or ask (R2) |
| `reviews` added to a registry-item.json | Remove it (R3) |
| A report item with no file and line, rule or screenshot path | Add the evidence or drop the item (R4) |
| A dark pattern or a verify error filed under Recommended | Move it to Blocking (R6) |
| A copy change in the diff the user did not approve | Revert it and list it as a proposal (R7) |
| Fixes made after the last `pottery check` or `pottery verify` run | Run both again (step 6) |
| A report without a Not verified section | Write it, with verify's Not checked list (step 7) |
