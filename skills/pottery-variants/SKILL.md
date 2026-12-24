---
name: pottery-variants
description: Use when a screen or component in a Pottery project could reasonably be built more than one way and the choice is the user's, because they ask for options, alternatives or 시안, or because a brief leaves a design decision open. Explores three whole directions while the direction is open, refines one axis (structure, density, emphasis, flow or mood) once it is chosen, and stops for the user to choose. Not for a choice the tokens, a component's spec or the brief already settles.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Variants

> Explore whole directions while the direction is open; once it is chosen, refine one thing at a time. If you cannot name what differs, nobody can choose.

## Inputs

- An approved brief, or a request concrete enough to build (`pottery-shape` S6).
- The decision that is open, and who uses the page, how often and on which device.

## Rules

- **V1** Refining changes one axis: structure, density, emphasis, flow or mood, as [the axes](references/axes.md) define them (mood compares draft themes on one view). Write the question it answers in one sentence, and hold the rest of the page the same.
- **V2** Open decisions only: what a token, a spec or the approved brief settles is not an axis. With fewer than three options worth shipping show two, or none.
- **V3** Each variant says when it wins and what it gives up, one line each, in the brief's terms.
- **V4** Make them by the rules of `pottery`. A new token, component variant or control waits for `pottery-extend`.
- **V5** Share one fixture for the normal path and one stress case that can change the decision. Never shorten the content so that an option fits.
- **V6** Check all options in one `pottery verify` run, fix the errors, then do the same task in each. Report findings and screenshot paths (`pottery` P9).
- **V7** Show the variants with your recommendation and its reason, and wait. `variants.md` stays `status: draft` until the user chooses; never go on with your own pick.
- **V8** Only the chosen one stays; delete the others and their stories. A mix is built and shown once more. After two rounds without a choice, go back to `pottery-shape`.
- **V9** Pair proposed motion with a still at the same size and copy, and compare where the eye lands and whether the next action stays in reach.
- **V10** Explore when the direction itself is open: on a page that shows the brand when neither the person, the brand, the content nor the brief says what should lead it, and on any page when the person asks for different directions. Build three that differ in lead, composition, type and color together, from the same facts and actions, as [exploring](references/exploring.md) says; two that share a composition or a section order are one. Told to go ahead without choosing, build one direction (`pottery-direction` D1).

## Steps

1. **Open or not.** If the choice is settled, say what settles it and stop using this skill.
2. **Explore or refine.** Under V10 follow [exploring](references/exploring.md) instead of steps 3 and 4. Otherwise take the axis the open decision sits on.
3. **Positions.** Copy [the template](references/variants-template.md) to `.pottery/work/<task>/variants.md` and write up to three positions with their two lines (V3) before any code.
4. **Build.** One view per variant in `src/variants/<task>/`, named for what it is (`dense-table.tsx`), taking data as props from one `fixtures.ts`. One stories file titled `Variants/<task>` with one story per variant.
5. **Check and keep.** Run `pottery check` and one `pottery verify src/variants/<task>`. Open every variant at baseline, 360px, dark and each language, and copy the baseline and 360px images to `.pottery/work/<task>/variants/` before the next run clears them.
6. **Show and stop.** One message: what differs, when each wins, what it gives up, the images, where to see them live, the verify result, and your recommendation. Pair each letter with its view name (V7).
7. **After the choice.** Write the choice, the user's reason and `status: chosen`. Move the chosen view to its place; delete the folder and the page themes and font packages only the others used. Go on with `pottery-build`.

## Done when

- `variants.md` names the axis and its question, or the directions, and each variant has its lines, story, images and findings.
- Nothing outside the variants, their themes and the work folder changed before the choice, and nothing of the others is left after it.

## Before you finish

| Look for | Fix |
| --- | --- |
| Two things changed between refinements | One axis; hold the other fixed (V1) |
| Directions with the same first screen, section order, header or closing | Rebuild from another lead (V10) |
| A missing "wins when" or "gives up", or an option you would not ship | Write it, or drop the option (V2, V3) |
| Work past the variants while variants.md says `draft` | Stop, and ask (V7) |
