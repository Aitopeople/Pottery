---
name: pottery-extend
description: Use when something a screen needs is not in the design system of a Pottery project, because pottery find returns no component for a part, no variant or prop of a component fits, or a value has no token, or when a review recommends adding one. Shows what exists and why it does not fit, counts how often the need repeats, and stops for the user to choose between using what exists, a one-off, a recipe and a new design-system component. Then does what that choice takes. Not for restyling a component that fits.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Extend

> Prove it is missing before you make it, and lift what you make only as far as its use reaches.

`pottery` (P1, P2), `pottery-build` and `pottery-review` stop and ask when the design system lacks something. This skill is what follows the stop: the evidence, the choice, and the work each choice takes. The choice is the user's.

A recipe here is a composition several screens of this product share, made of components and tokens that exist. The registry's recipes (`pottery find --kind recipe`) are installable motion and interaction pieces with a contract of their own. A missing shader effect is `pottery-immersive`'s to handle, under "When the catalog does not have it".

## Inputs

- The gap: what the screen has to do, and what was not found.
- The screen and its `.pottery/work/<task>/values.md`, when they exist; the review's Recommended items, when the gap comes from a review.
- The project's ledger of earlier decisions, `.pottery/extensions.md`, when it exists.
- From `pottery info --json`: `config` (null inside the design system), `system.source` and `system.package`, and `components.available`.

## Rules

- Try AppSurface for sticky headers, TabsList layout for wrapping and Select option descriptions before adding local CSS. Retest the consuming screen.

- **E1** For a suspected gap, reuse `pottery` P1 results. Try another term or language if the role is still unclear. Read the closest specs and try `pottery-review` R1 and composition first. Record the searches and the specific missing behavior. A display-only drawing for one screen is no gap: `pottery` P1 lets the screen draw it from tokens. It comes here when a third screen needs it.
- **E2** Name the gap: a part (no component does the job), a component variant or prop (the component exists), or a token (the value does not). A variant gap is not filled where the component is used, beyond a look P3 of `pottery` keeps, nor in an installed file for one screen (P7): use what exists and write what is lost, or change the design system. What P4 of `pottery` leaves to a marketing page is not a gap. Another missing value becomes a token: in the product's `@theme` when only this product needs the name, in the design system when others do.
- **E3** Count before choosing: this screen, other screens in the code, and the ledger. One or two uses make a one-off. The third use, or two with a third in an approved brief, makes a recipe.
- **E4** A reusable visual or interaction need belongs in the design system, including a role, a keyboard model, focus behavior or a token other products need. Apply `pottery` P13. Show the same API with different content or actions before promoting a product pattern to a shared component.
- **E5** Record existing options, evidence and recommendation. If the user has already chosen this scope, quote that decision in extend.md and proceed within it. For an open choice keep `status: draft`, offer existing parts too and wait for the decision before committing to the extension.
- **E6** A one-off is small and says what it is: a file next to the screen that uses it, outside `config.components.dir`, built from an existing registry component or a composition of them, using the system's tokens, taking its data as props, with a story, a name that says its job, and a line in the ledger.
- **E7** A recipe is made of what exists: no new token and no look of its own, a story, and one line on when not to use it. The earlier one-offs for the same job are replaced by it in the same change; left in place, the recipe is only a third copy. For a missing background look use `pottery-immersive`, “When the catalog does not have it”; for a picture of the page’s own, its I11. Specify the input, resting image, budget and fallback before adding a layer. A stronger example of an existing effect needs no new API.
- **E8** A design-system component enters as experimental, and goes no further. Meet the gates `pottery maturity` reports; never raise its maturity or record a design review (`pottery-review` R3). In a project that cannot change its design system, write a proposal for its owners, and use what exists or a one-off meanwhile.
- **E9** An exception has a reason and an end. `pottery-review` R2 says which ones need the user's agreement. Write the reason, and an `until=` date unless it records a lasting choice. Findings in new code never go into the baseline. Report the exception count from the summary line of `pottery check`.
- **E10** Reproduce a gap in the smallest composition, then change the data, container or consumer. Locate the owner of sizing, selection, focus and recovery. Extend that owner only for shared behavior. For a new API compile an unchanged caller, an alternate field order and an invalid case. Record dependencies, bundle change and fallback. Compare the verification plan with known external consumers. Include callers behind untracked aliases explicitly. Reproduce the same long content in the primitive and one importing screen. For a custom container whose content must stay inside its padding, use `data-pottery-contain` on that container in the story. Use the install plan’s blocker code, file, dependency or owner to find the smallest safe change. Never repair a held dependency by overwriting the team’s module.
- **E11** For a new layer declare its inputs, light treatment, still, source failure and teardown. Verify compilation in a browser. Check that another mount leaves one listener and one loop where needed, none after removal.

- For custom table cells keep header and value alignment paired. Preserve vertical insets, full controls and numbers. Prefer one line where it fits. Offer expansion for extra detail. Keep static headings and link-only rows free of row hover.

## Steps

1. **Ledger.** Read `.pottery/extensions.md` when it exists: has this need come up before, and what was decided then?
2. **Prove.** If a registry component covers the job, install it if needed and continue the build without opening an extension decision. For a suspected gap, apply E1. Look up the interaction as well as its appearance. For a short scale with one visible choice active, compare the registry’s radio and single-select toggle groups for direct selection, keyboard use and naming. If the requested interaction is still missing, put the searches and near misses in `.pottery/work/<task>/extend.md` using [the template](references/extend-template.md).
3. **Name and count.** Write the kind of gap (E2), the uses you counted (E3), and whether it needs a token or a behavior the system lacks (E4). Map each value it needs with `pottery find --value`.
4. **Who can change the system.** From `pottery info --json`: inside the design system (`config` is null), or with `system.source` set, a component can be added. With `system.package` set it cannot be added from here, and that option becomes a proposal. A token only this product needs goes in the product's `@theme` in every case.
5. **Options.** Write the rungs open to this gap, each with what it costs and what happens next, per [the ladder](references/ladder.md): use what exists (always), a product token for a token gap, a one-off, a recipe, a design-system component. Recommend one, with the reason.
6. **Decision.** Reuse a settled choice. For an open decision show extend.md and wait (E5). When the same step has other questions pending (`pottery-build` B1), ask them together.
7. **Do it.** By the choice:
   - *Use what exists*: choose the candidate that preserves the person’s action. Compare whether the choices stay visible, how many actions selection takes, and what the component supports by keyboard. Write any lost behavior or appearance in values.md.
   - *Product token*: declare a new name in the `@theme` of the stylesheet `styles.global` names, after the Pottery import, and use its utility. Pick a name the design system does not have.
   - *One-off*: To start a one-off from the closest component, copy it under a new name: `pottery add button --as status-button`. The copy is the product's own code: it is not in `pottery.lock`, `pottery add` never touches it, and the original stays as it is. Move both `status-button.tsx` and `status-button.stories.tsx` from `config.components.dir` into the screen's own directory. Keep their provenance comments and change the story's import of `@/components/ui/status-button` to `./status-button`. Finish the one-off per E6, run `pottery check`, and run `pottery verify` on its story.
   - *Recipe*: write `<components.dir>/recipes/<name>.tsx` and its stories, with a first-line comment that says it is this product's recipe, not one from the registry, and where it is used. It is a new file of the product's, not an edit to an installed one. Replace the earlier one-offs (E7). A motion or interaction piece follows the design system's recipe contract and `pottery-motion` instead.
   - *Design-system component*: in the design system, the component with a story for each variant and state, its spec in English and Korean, its registry item (maturity experimental, an owner the user names) and a keyboard test when it is interactive; a new token goes through `pottery tokens build`. Then `pottery registry build`, `pottery maturity <name>` until its machine gates pass, and `pottery add <name>` in the product.
   - *Proposal*: copy [the proposal template](references/proposal-template.md) to `.pottery/work/<task>/proposal-<name>.md` and fill it in; then go on with what exists, a product token or a one-off.
8. **Exceptions.** Only when the choice leaves a Drift finding in place: apply E9. An import of an experimental component (Drift `experimental-usage`) is the user's to accept, with their reason.
9. **Record.** Write `status: decided` and the user's words in extend.md, add one line to `.pottery/extensions.md` (the ladder has its header), and list the part under "Parts" in values.md.

## Done when

- extend.md has the searches, the near misses, the count, the options and the recommendation, and is `decided` only because the user chose.
- What was made is what the chosen rung takes and nothing above it: no token, component variant or component the user did not choose.
- `pottery check` has no errors in what was written, and each warning left is reported with its reason (`pottery` P9) or covered by an exception (E9).
- `.pottery/extensions.md` has a line for the decision.

## Before you finish

| Look for | Fix |
| --- | --- |
| A new component without evidence that composition falls short | Record the closest candidates and missing behavior (E1) |
| A class or `style` that gives a design-system component a look its props do not have, or an installed component edited to add a variant | Revert it unless P3 of `pottery` keeps it; use what exists and write the loss, or change the design system (E2) |
| An arbitrary value where it is used on an app screen, or a product token that repeats or redefines one the design system has | The nearest token, or a new name in the place E2 gives |
| A `div` or `span` with `onClick`, a hand-written `role=` or key handling in a one-off or a recipe | New behavior is the design system's: the closest component, or a proposal (E4) |
| A one-off, a recipe or a component written while extend.md says `draft` | Stop, and ask (E5) |
| Options that leave out using what exists | Add it (E5) |
| A one-off inside `config.components.dir`, without a story, or named for how it looks | Next to its screen; add the story; name the job (E6) |
| A recipe beside one-offs that still do the same job | Replace them with the recipe (E7) |
| A maturity above experimental, or `reviews`, in a registry-item.json you wrote | Experimental; remove the review (E8) |
| `pottery-ignore` without a reason, or a stand-in without `until=`, or a `--baseline` run after new code | A reason and a date, the user's where R2 asks for it; fix the finding, not the baseline (E9) |
| A decision with no line in `.pottery/extensions.md` | Add it (step 9) |
| A new shared prop names one example’s field | Vary the data and keep business choices in the caller. Test the previous consumer before shipping (E10) |
