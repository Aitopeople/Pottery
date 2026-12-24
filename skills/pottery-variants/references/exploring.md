# Exploring directions

For a page whose direction is open (`pottery-variants` V10), most often one that shows the brand. Build three directions that differ in everything the eye meets and in nothing the reader is told. The person answers one question: which one looks like this product?

| The same in all three | Different in each |
| --- | --- |
| The facts and numbers, from one `fixtures.ts` | The lead (`pottery-direction` D3, D7) |
| What the copy claims | The structure: how the first screen is composed, the order of the sections, how the page opens and ends |
| What each action does and where it leads | The title font (D8), on a page that shows the brand |
| Access, reduced motion and the narrow screen | The page theme: palette and light or dark |
| Colors and fonts the brand has settled | Whatever of those the brand leaves open |

## Before any code

1. **Facts first.** Collect what only this product can say from the product, the brief and the person, and write it in `fixtures.ts`. Do not open a landing template or another product's finished page yet; this product's own screens are a source. Three directions thought up beside one example are that example three times.
2. **Three leads.** Write the four lines of `pottery-direction` D1 for each direction, each with a lead of its own. The three kinds of candidate in D7 are a start. Replace one a competitor could also use with another that carries the fact.
3. **Three structures.** For each direction write one sentence on what stands where on the first screen, and the sections in order. Compare the three. Mirroring a layout or renaming a section is not a difference: if two share a composition or an order, rework one now.
4. **Record.** Copy [the template](directions-template.md) to `.pottery/work/<task>/variants.md` and fill it in, with when each direction wins and what it gives up (V3).

## Build and check

- Work in `src/variants/<task>/` (`pottery-variants` step 4). When the page shows the brand, list the folder under `surfaces.marketing` until the choice.
- One view and one story per direction, named for its lead (`paper-stack.tsx`, `PaperStack`). Import the title font in the view's own file. Give each story `tags: ["reflow"]`, and `"immersive"` too when it has an effect or an `ArtStage`.
- One page theme per direction, `pottery/themes/<task>-<lead>.json`, on the view's root as `data-page-theme`. Run `pottery tokens build` once for all three.
- Give each direction its own opening and ending. A shared header, closing or frame makes three pages look like one.
- Build far enough to judge: the first screen and every section with real facts. States and polish wait for the choice.
- Run `pottery verify src/variants/<task>` once for all three. Put the three first screens side by side, then the three full pages. Hide the product's name: is it still this product, and can you tell which direction is which from its outline? If two came out with the same composition or section order, rebuild one before showing any.
- Look for what verify passes: text whose contrast axe cannot judge because an SVG or canvas lies behind it, even under an opaque section; a line broken letter by letter; a big title over the text below it at 360px and 200%.

## After the choice

Delete the other views, their page themes and the font packages only they used, and run `pottery tokens build` again. For a landing page, now read a landing template for how it handles the narrow screen, reduced motion and the fallback (`pottery-immersive`, “The stack”). Before a later comparison writes a new `variants.md`, rename this record to `directions.md`. From there a comparison changes one axis (V1), and its rounds are counted anew (V8).
