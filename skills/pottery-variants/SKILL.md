---
name: pottery-variants
description: Use when a screen or component in a Pottery project could reasonably be built more than one way and the choice is the user's, because they ask for options, alternatives or 시안, or because an approved brief leaves a design decision open. For a landing or campaign page with no direction yet, builds three directions with their own lead, structure, title font and color. Otherwise builds three variants that differ on one named axis (structure, density, emphasis, flow or mood) from the same parts and data. Checks them in one pottery verify run and stops for the user to choose. Not for a choice the tokens, a component's spec or the brief already settles.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Variants

> Before a direction is chosen compare whole directions; after that change one thing. If you cannot name what differs, nobody can choose.

The choice of a variant is the second decision point, after the brief (`pottery-shape`): nothing past the variants is built until a person chooses. A variant is a slice of the screen built by `pottery-build`'s rules; the chosen one goes on to `pottery-build` and then `pottery-states`. A part the registry lacks is `pottery-extend`'s decision first.

## Inputs

- An approved brief at `.pottery/work/<task>/brief.md` (`status: approved`), or a request concrete enough to build (`pottery-shape` S6).
- The decision that is open: an open question in the brief, or what the user asked to see options for.
- Where the screen will go, and what is known about who uses it, how often and on which device.

## Rules

- **V1** One axis, unless V10 applies. Before building, name the axis (structure, density, emphasis, flow or mood, as [the axes](references/axes.md) define them) and write the question it answers in one sentence. The variants differ on that axis only: the brief, the data, the frame, the copy and the tokens are the same in all of them. On the mood axis the draft theme is the one thing that differs.
- **V2** Open decisions only. What a token, a component's spec or the approved brief already settles is not an axis, unless the person asks to compare moods. Keep explicit choices fixed. Return to `pottery-shape` if the job changes. With fewer than three options worth shipping, say so and show two, or none. Never pad the count. For the value of one shared token, follow P4 of `pottery` before drawing any mockup. Explain where to preview the system-wide change and stop. Use the same content, task and state for the existing screen and the candidate. Include the cost of changing a familiar workflow.
- **V3** Each variant says when it wins and what it gives up, one line each, in the brief's terms: who does this, how often, on which device. A variant built to be turned down is left out.
- **V4** Same parts. Variants are made of registry components and tokens, by the rules of `pottery` and `pottery-build`. No new token, component variant or component to make one look different; a variant that needs one waits for `pottery-extend`. A draft theme changes the values of existing tokens only. A direction may also draw its own picture (`pottery-immersive` I11) and use what `pottery` P4 leaves to a marketing page.
- **V5** Use one fixture for the normal path and one shared stress case that can change the decision. For density compare unequal labels and a missing optional part at the same narrow width. Keep working content intact. Send the remaining states to `pottery-states`.
- **V6** Use one `pottery verify` run covering all options. Fix errors, then operate the same task in each. Compare the decision criterion, such as the number of steps to read a full value. Report blocked paths, screenshot paths, findings and the literal summary under `pottery` P9.
- **V7** Stop. Show the variants with your recommendation and its reason, and wait. `variants.md` stays `status: draft` until the user chooses; then it is `chosen`, with their reason in their words. With nobody there to answer, end at the stop: never go on with your own pick.
- **V8** Only the chosen one stays. Move it to where the screen belongs and delete the other variants and the variants stories. A mix ("B with A's filter row") is built and shown once more. After two rounds without a choice, what is open is the brief: go back to `pottery-shape`.
- **V9** Pair the proposed motion with a still at the same size and copy. Compare where the eye lands and whether the next action stays in reach through the brightest frame.
- **V10** Explore first when a marketing page (`pottery` P4) has no direction: neither the person, the brand nor the brief says what should lead it. Build three directions that differ in lead, structure, title font and color together, from the same facts, claims and actions. Colors and fonts the brand has settled stay as they are in all three; the rest differs. Think them up from the product's facts before opening any landing template. Two that share a first-screen composition or a section order are one direction: rebuild one. [Exploring](references/exploring.md) has the steps. When the person said to go ahead without choosing, build one direction under `pottery-immersive` I0 instead. Screens people work in, and a page whose direction is chosen, follow V1.

## Steps

1. **Open or not.** Check V2. If the choice is settled, say what settles it and stop using this skill: the value of one token goes to the dashboard's Theme screen or to the design system, a color for one landing page to that page (`pottery` P4), wording to `pottery-copy`, a different problem to `pottery-shape`.
2. **Axis.** Under V10 follow [exploring](references/exploring.md) here instead of steps 2 to 5. Otherwise pick the axis the open decision sits on and write its question (V1). When the options differ on two axes, take the one the brief's job depends on more, hold the other fixed, and say which you held.
3. **Positions.** Choose up to three viable positions on the axis, each tied to a way the job is done (V3). Copy [the template](references/variants-template.md) to `.pottery/work/<task>/variants.md` and write them there before writing code.
4. **Parts and data.** Reuse the parts identified under `pottery` P1 and resolve any remaining roles. Write `src/variants/<task>/fixtures.ts` once, with data per `pottery-build` B4.
5. **Build.** One view per variant in `src/variants/<task>/`, named for what it is (`dense-table.tsx`, `card-list.tsx`, `split-view.tsx`) and taking its data as props (`pottery-states` ST1). One stories file, `variants.stories.tsx`, titled `Variants/<task>`, with one story per variant under the same name (`DenseTable`, `CardList`, `SplitView`) and the one extra state V5 allows. A, B and C are labels in variants.md, not names in code. For a marketing page (`pottery` P4), list this folder under `surfaces.marketing` until step 9 deletes it. A page theme per draft goes in `pottery/themes/`. On the mood axis build one view and one story, and keep the drafts out of the code; for one landing or campaign page, one story per draft puts its page theme on the view. [The axes](references/axes.md) describe both.
6. **Check.** Run `pottery check`, then `pottery verify src/variants/<task>` once for all of them: verify clears its screenshots at the start of every run, so separate runs leave only the last variant's. Fix the errors and run it again (V6).
7. **Look and keep.** Open each variant’s baseline, `viewport:360 input:touch`, `colorScheme:dark` and `lang:ko` screenshots. For density, also read the `lang:pseudo` overflow and clipping findings. Before the next verify run, copy the two PNGs per variant (baseline and 360px) from `.pottery/cache/verify/` into `.pottery/work/<task>/variants/`, using distinct names for each story and condition. Open the destination files and link those paths in variants.md. If permission prevents the copy, identify the missing images and ask for the specific copy at the comparison stop while the cache still holds them.
8. **Show and stop.** In one message: the axis and its question, the table (what differs, when it wins, what it gives up; for directions also the four lines of I0), the screenshot paths, where to see them live (the dashboard's Components screen, under `Variants/<task>`), the verify result, and your recommendation with its reason. Pair any letter with its view name so a reply such as “B” identifies one visible option. Ask for a choice or what to take from which. Wait (V7).
9. **After the choice.** Write the choice, the user's reason and `status: chosen` in variants.md. Move the chosen view to its place (a page in one of the `preview.pages` folders, or a component), delete `src/variants/<task>/` and the page themes nobody chose, remove the font packages only the others used, replace its `surfaces.marketing` entry with the page's path if it had one, and note the choice under "Variants" in `.pottery/work/<task>/values.md`. Go on with `pottery-build`. For a mix, or for "none of these", follow V8: ask what is wrong, and change the variant, the axis or the brief accordingly.

## Done when

- `.pottery/work/<task>/variants.md` names one axis and its question, or the three directions (V10), and each variant has its two lines (V3), its story, its screenshots and its findings.
- Before the choice: one `pottery verify` run covers every variant with no errors, the user has seen them, and nothing outside `src/variants/<task>/`, the work folder, its `surfaces.marketing` entry, the drafts' page themes with what `pottery tokens build` makes from them, and the font packages and registry parts the drafts added has changed.
- After the choice: variants.md is `chosen` with the user's reason, the chosen view is in its place, and `src/variants/<task>/`, the page themes and the font packages of the others are gone.

## Before you finish

| Look for | Fix |
| --- | --- |
| Variants after a direction is chosen that differ in a color, a font, a radius or a spacing value | If the person wants to compare moods, use the mood axis: one draft theme per variant, no values written into the view. The choice is applied on the Theme screen, or on the page alone for one landing or campaign page (V2, `pottery` P4) |
| Two things changed between variants (the layout and the density) | One axis; hold the other fixed (V1), unless these are directions (V10) |
| Directions with the same first-screen composition or section order, a shared header and closing, or a landing template's layout | Rebuild from another lead (V10) |
| A variant without its "wins when" or "gives up" line, or one you would not ship | Write the lines, or drop it and show two (V2, V3) |
| A new token, a component restyled beyond P3 of `pottery` or a hand-built control in one variant | Registry parts as they are; `pottery-extend` first when one is missing (V4) |
| Sample data written inside each variant | One `fixtures.ts` for all of them (V5) |
| Loading, empty and error stories for every variant | Delete them; the states come after the choice (V5) |
| Variants verified in separate runs, or screenshots cited only from `.pottery/cache/verify/` | One run on the folder; copy the screenshots to the work folder (V6, step 7) |
| A `Compare` story that renders the variants side by side | One story per variant (step 5) |
| Work past the variants while variants.md says `draft` | Stop, and ask (V7) |
| `src/variants/<task>/` still there after the choice, or a view nobody chose imported somewhere | Delete it (V8) |
| A third round of variants | Back to `pottery-shape`: the brief is what is open (V8) |
| An option fits by shortening the fixture | Restore identical text and compare access to the last action (V5, V6) |
