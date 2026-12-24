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
- Read `brief.md`, `values.md` and `states.md` from `.pottery/work/<task>/` when present. Compare the change with the approved brief, recorded values and state coverage.
- If variants were explored, read `.pottery/work/<task>/variants.md` for the chosen view and the user's reason.
- Who built it. When an agent built the change in this session, hand the review to a separate agent or a new session that reads the diff, not the builder's reasoning (R5).

## Rules

- Compare the same data and panel width before and after adoption. Check computed width, active tab position and click targets under sticky headers. Record remaining overrides.

- **R1** Fix in this order and stop at the first that works: delete (a class, a wrapper, an override); use what the component or the platform already does (a prop, a variant, a native attribute); use an existing token; change a value; add something. When an addition is needed, list the proposed token, variant or component under Recommended. Pass that item to `pottery-extend` for the user's decision. If nothing needs fixing, say so and stop. Never change a sound screen only to make it look different.
- **R2** Do not silence a finding to get past it. A `pottery-ignore drift <rule>: <reason>` comment needs the user's agreement and their reason when the finding is an error, or the rule guards access (`complete-composition`, `motion-config-reduced`) or accepts a risk for them (`experimental-usage`, `scene-in-app`). So does every baseline entry. For another warning kept on purpose, give your own reason and report it (`pottery` P9). In a review, take the reason from `values.md`. Where none is recorded, list the warning and say so; do not supply one.
- **R3** Never mark a design-system component as design-reviewed. `meta.reviews.design` in its registry-item.json is set by a person who reviewed it.
- **R4** Every finding in the report points at evidence: a file and line, a Drift or axe rule, or a screenshot path. Without one it is an impression; leave it out or say it is one.
- **R5** The review is not done by the context that built the change. A fresh reader catches what the builder explained away. Read original files and screenshots yourself. A builder's summary alone is insufficient. Take the scope and original evidence paths without the builder’s conclusions. Reuse matching results under P10 and run only missing conditions. Compare the plan with the actual consumers. Separate fresh, reused and missing conditions. A quick pass cannot close a review.
- **R6** Sort what is left into Blocking and Recommended. Blocking: a dark pattern (a consent or promotion sheet on entry, no way out or to decline, fake or duplicate buttons), a render, overflow or runtime error, a miss on the accessibility floor. Recommended: copy and polish.
- **R7** Copy changes are proposals: show each as before and after with a one-line reason, and apply only those the user approves. Words carry meaning the reviewer may not know.
- **R8** Pair before and after with the same story, data, language, viewport, input and scheme. Distinguish saved vs draft theme from code versions. Inspect a menu in a modal, Escape order and focus return. Inspect loading, selected and pressed states without motion. Report runtime failures, visual changes and approval separately.
- **R9** Try to disprove the riskiest passing claim independently. Run the P14 witness on the old source or a labelled broken fixture and on the candidate. Confirm a valid control still passes. If the old defect also passes, record a verification gap and repair the probe. Distinguish a measured failure, a warning to inspect, an untested interaction and a human decision. Check `content-bounds` against the actual parent padding. Inspect rounded edges and axis labels visually. A passing viewport check alone misses both. Keep a deliberate scrolling case as a control. For an upgrade, compare project-owned files and the lock before and after recovery. Keep product evidence separate from isolated fixtures. A clean install cannot demonstrate a second upgrade.
- **R10** For a shader compare the requested and rendered samples. Try a missing poster or a loop that survives pause against a valid scene. Inspect the live input and its cancellation separately. Keep simulated slowdown distinct from device heat and battery measurements. For the witness in P14 compare the same image before, during and after the change. Check a real hit, visible output and submitted frame count separately. Record direct focus separately from Tab.

- Measure table cell insets and row heights across auto and fixed at each density with identical one-line data. Compare 639 and 640px containers. Check static hover, header alignment and internal scrolling. Reproduce zero padding and overflow against a valid control.

## Steps

1. **Scope.** Compare tracked and untracked paths to the base. Read changed hunks and new product files once, following dependencies as needed. Inspect adjacent pages and stories for impact. For clean registry installs check their use, skipping generated copies. Batch related reads. Extract findings, coverage and screenshot paths locally from reports.
2. **Fit.** Check the request and approved choices against the rendered fields, order, alignment and behavior. For shared changes, inspect an alternate composition under `pottery` P13 and the affected consumers. If variants.md exists, check `status: chosen`, compare the shipped view with that choice, and check that `src/variants/<task>/` is gone. Report a missing choice, a mismatch or leftover variant files.
   Only for a page using a template, compare its Template notes, `pottery info <name> --json` and any available `template.md` with the job (B5). Check use cases, exclusions, Composition, retained workflows and unused samples. Check for changes to the template’s `PageShell` (Drift `modified-component`) and layout overrides. Remove unused examples under R1. Cite conflicts under R4 and leave a rebuild to the user’s decision.
3. **Drift.** Independently compare the diff, including new files, with the recorded scope. Inspect the original `pottery check` findings under P10. Run `pottery check --format json` if missing, stale or incomplete. Cite rule, file, line and suggested replacement when available. Check that `surfaces.marketing` lists only pages that show the brand (`pottery` P4).
4. **Floor.** Go through `pottery-a11y` for each changed screen. Read the code for what no tool checks: keyboard order, focus return, names in every shipped language, announcements, error text. For open-ended reasons, verify a custom entry is available, blank input is blocked and the same text reaches confirmation and submission. Check cancellation, duplicate submission and failure recovery for consequential actions.
5. **Copy.** Check every changed string in each language against `pottery-copy` in the diff. Report only issues, with location, before, after and reason (R7). Omit the inventory of passing text.
6. **Render.** Read the raw report under P10. Match `coverage` against requested targets and conditions. Check dependency holds, missing tags and engines before reporting coverage. For shared layout or absent narrow-screen tags use `--stress` on affected targets. Keep authored keyboard and network coverage separate. For missing or stale coverage run `pottery verify --changed --base <base>`, or `pottery verify <targets>` for named ones. For every affected page and state, including all assigned by `pottery-flow`, open the screenshots for the baseline, `viewport:360 input:touch`, `colorScheme:dark`, `textScale:2`, `lang:ko` and `lang:pseudo`, and compare them with the brief or design. A visual finding cites its screenshot path. Check repeated rows and nested regions against P11 in both modes. Look for a shadow and line marking the same edge. In forced colors, distinguish input edges, selection and keyboard focus.
7. **Fix.** After a fix under R1 or an approved wording change, repeat steps 3 and 6 on the affected scope. Copy can change line breaks. If no inputs changed, keep the evidence.
8. **Report.** Write `.pottery/work/<task>/review.md` (or answer in the conversation when there is no task folder) with four sections: Fixed, Blocking, Recommended, Not verified (R6). Give the last `pottery check` and `pottery verify` results as `pottery` P9 says. Copy verify's "Not checked" conditions into Not verified, and add the keyboard checks you did not do by hand. Cite each finding once. For clean checks give one coverage line with targets, conditions and evidence paths. Link the updated report after fixes.

## Done when

- `pottery check` has no errors, and every warning the change added is fixed, or listed under Blocking or Recommended with its recorded reason or the lack of one.
- `pottery verify` on the scope has no errors, or each remaining one is listed under Blocking.
- The screenshots step 6 names were opened, and copy changes were applied only where the user approved them.
- The implementation preserves the user’s choices and the role of each component. Template checks apply only where used (step 2).
- The report exists with Fixed, Blocking, Recommended and Not verified, each item with its evidence.

## Before you finish

| Look for | Fix |
| --- | --- |
| A fix that adds a class to a design-system component | Delete the cause or use a prop instead (R1) |
| A new token, variant or component added during the review | Undo it and list it as Recommended (R1) |
| A `pottery-ignore` that R2 leaves to the user, or a `--baseline` entry, added without their OK | Remove it and fix the finding, or ask (R2) |
| `reviews` added to a registry-item.json | Remove it (R3) |
| A shared part breaks when labels, actions or ordering change | Cite the failing use and check what belongs to the caller (step 2, P13) |
| A report item with no file and line, rule or screenshot path | Add the evidence or drop the item (R4) |
| A dark pattern or a verify error filed under Recommended | Move it to Blocking (R6) |
| A copy change in the diff the user did not approve | Revert it and list it as a proposal (R7) |
| Fixes made after the last `pottery check` or `pottery verify` run | Run both again (step 7) |
| A report without a Not verified section | Write it, with verify's Not checked list (step 8) |
| The report has totals but no reproduction | Match requested and exercised targets, inputs, last action and observed coordinates or state. Keep missing cases open (R9) |
