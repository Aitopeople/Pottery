# Three first screens, for a person who wants to choose

Only when the person asked to see options for the direction (`pottery-variants` V10). Otherwise one direction is chosen in words and drafted whole ([directions](directions.md)).

1. Write the five directions first. Take the three that differ most, the expected one among them when its subject is right, set `compare: screens`, and keep only those three under Options.
2. Work in `src/variants/<task>/`: one view per option, named as in Options (`paper-bag.tsx`), and one stories file titled `Variants/<task>` with one story each, tagged `["reflow"]`, and `"immersive"` too when it has an effect or an `ArtStage`.
3. Draw the first screen only, with the real copy, from one `fixtures.ts`: facts, claims, actions and what the person has settled are the same in all three. Draw what an option needs yourself, or as a still that stands for the motion you mean; examples stay closed until the choice (D7).
4. When an option has colors of its own, give it a page theme, `pottery/themes/<task>-<name>.json`, on the view's root as `data-page-theme`, and run `pottery tokens build` once for all three. If needed, import a new title font in the view's own file. When the page shows the brand, list the folder under `surfaces.marketing` until the choice.
5. Run `pottery verify src/variants/<task> --quick` once. Copy each option's `baseline.png` and `viewport_360_input_touch.png` from `.pottery/cache/verify/<story>/` to `.pottery/work/<task>/` as `<name>-desktop.png` and `<name>-360.png`, before the next run clears them.
6. Show the images with your pick and its reason, and what each gives up. Leave `status: draft` and wait. Their choice is `chosen-by: person`, with their words and a `Dropped <name>` line for each of the others under Choice.
7. Run the direction check of `pottery-build`. Then move the chosen view to its place and remove only unused files and dependencies created for discarded previews, and run `pottery tokens build` again if a theme went. The whole page is drafted from it and judged (D10), inside the direction they chose: a critique of the direction itself goes to them, not to another option of yours.
