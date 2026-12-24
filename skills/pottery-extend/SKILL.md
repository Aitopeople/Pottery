---
name: pottery-extend
description: Use when something a screen needs is not in the design system of a Pottery project, because pottery find returns no component for a control, no variant or prop of a component fits, or a value has no token, or when a review recommends adding one. Shows what exists and why it does not fit, and stops for the user to choose between using what exists, a one-off, a recipe and a new design-system component. Not for laying out a page or restyling a component that fits.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Extend

> Prove it is missing before you make it, and lift what you make only as far as its use reaches.

A page's own layout, a composition of existing parts and a drawing for one screen are not extensions: make them (`pottery` P1).

## Inputs

- The gap: what the screen has to do, and what was not found.
- `values.md`, the review's Recommended items and the ledger `.pottery/extensions.md`, when they exist.

## Rules

- **E1** Before calling something missing, search once more by another word or language, read the closest specs and try composition. Record the searches and the behavior that is missing.
- **E2** Name the kind of change: inside a shared component, layout for one page, a composition, a product component, or a permanent addition to the system. Only the first and the last two come here. A variant is never faked where the component is used, or in an installed file for one screen (`pottery` P7).
- **E3** Count this screen, the others and the ledger. One or two uses make a one-off; the third, or two with a third in an approved brief, a recipe.
- **E4** A role, a keyboard model, focus behavior or a token other products need belongs in the design system. Before promoting a pattern show the same API with other content and actions (`pottery` P13).
- **E5** Record options, evidence and a recommendation, using what exists always among them. Keep `status: draft` and wait, unless the user already chose this scope: then quote them.
- **E6** A one-off sits next to its screen, outside `config.components.dir`: made from registry parts and tokens, data as props, a story, a name that says its job, a ledger line.
- **E7** A recipe is made of what exists, with a story and a line on when not to use it, and replaces the earlier one-offs in the same change.
- **E8** A design-system component enters as experimental and meets the gates `pottery maturity` reports; never raise its maturity or record a design review. Where the system cannot be changed, write a proposal and use a lower rung meanwhile.
- **E9** An exception has a reason, and an `until=` date unless it is a lasting choice (`pottery-review` R2 says who agrees). Findings in new code never go into the baseline.
- **E10** Reproduce a gap in the smallest composition and change the part that owns the behavior. Check a shared change as [the ladder](references/ladder.md) lists.

## Steps

1. **Prove.** Read the ledger, then apply E1. If a component covers the job, install it and go on building.
2. **Name and count.** Write the kind (E2), the uses (E3) and any new token or behavior (E4) in `.pottery/work/<task>/extend.md` with [the template](references/extend-template.md).
3. **Options.** Write the rungs open to this gap from [the ladder](references/ladder.md), with what each costs, and recommend one. The system can be changed when `pottery info --json` gives `config` null or `system.source`, not with `system.package`.
4. **Decision.** Show it and wait (E5).
5. **Do it.** Take the steps the ladder gives for the chosen rung, and nothing above it.
6. **Record.** Write `status: decided` and the user's words, a ledger line, and the part in `values.md`.

## Done when

- extend.md has the searches, near misses, count and options, and is `decided` only because the user chose.
- `pottery check` has no errors in what was written, and the ledger has its line.

## Before you finish

| Look for | Fix |
| --- | --- |
| A question to the user about a layout or a composition | Make it; it is not a gap (E2) |
| `role=` or key handling in a one-off or a recipe | The closest component, or a proposal (E4) |
| Something written while extend.md says `draft` | Stop, and ask (E5) |
| A recipe beside one-offs that do the same job | Replace them (E7) |
