# Five directions, one draft

How to find a direction in words (D7, D11), draft it whole, and have it judged by eyes that did not make it (D10). Words are cheap, so look widely there; code is where one idea gets good, so write one.

## Before any code

1. **Record first.** Copy [the template](design-template.md) to `.pottery/work/<task>/design.md` and fill in Facts and Assumptions (D1). This product's own screens are a source; a template or another product's finished page is not: five ideas thought up beside one example are that example five times.
2. **Write five directions**, a line each, for the whole page and not only its first screen.
   - *Lead*: what the eye meets first, and why it is that.
   - *Flow*: how the page runs from top to bottom, what is left out, and what a phone shows first.
   - *Character*: what carries it: type, color, images, motion, or restraint.
3. **Start them from different places**: a real piece of the product, an image only this name or place gives, the moment the thing is used, what the reader doubts, the data itself. What the person or the brand has settled holds in all five.
4. **Read them against each other.** Two with the same lead or the same order of sections are one: rewrite one of them. Mirroring a layout, reversing an order or changing a color is not a difference.
5. **Name the expected one**, the direction any page like this would have. It is usually the first that came to mind. Write it under Choice as `Expected`. At least two of the others are ordered by something else than it is. If it follows time, they do not: five pages that all follow the calendar are one page told five ways, however different their pictures are.
6. **Weigh the expected one like the rest.** Part its subject from its habits. The subject is often familiar because it is right; the habits are what comes along with it on every such page. Choose it only when it shows the content sooner and better than the other four. For a page that should be remembered ask of all five, too, what a reader would tell someone about it the next day: the expected one needs an answer that only this product gives. When it wins, add `Own` under Choice: which habits you leave out, and what only this product has that takes their place.
7. **Choose** by D11, set `chosen` and `status: chosen`, and run the direction check of `pottery-build`.

For a bakery's dawn delivery the expected one is a photograph of bread, three benefits, prices and a button. Others: the page is the paper bag at the door and opens downward; or it is the night's clock, from the dough at one to the doorbell at six, and the order stands where the reader's own hour is. The photograph may still win, because people buy bread with their eyes. Then the benefits and the row of prices go, and it is this morning's loaf, cut open, with the hour it left the oven.

## Draft it whole

Write the whole page in one go, every section in its place with real content, at desktop and 360px. If changing typography, compare the title fonts here (D8). Leave states, the dark theme and polish for later: the first judgement may take the page apart. Then run `pottery verify <page> --quick`.

## Have it judged

Start a context that has not seen your work: a new subagent, not a fork of this conversation. Give it only

- the path of [critique](critique.md), to read first;
- the request in the person's own words, and your Facts and Assumptions, pasted;
- the direction's name, for the heading of its answer, and no more about it;
- the image paths from `.pottery/cache/verify/<story>/`: `baseline.png` and `viewport_360_input_touch.png`, and, when the page moves or scrolls through scenes, `.pottery/verify/<story>/filmstrip.png` from its story tagged `immersive`;
- the round's number and `.pottery/work/<task>/critique.md`, to add its answer to.

Say nothing about why you chose the direction, what you like or what was hard. Where no such context can be started, read the images yourself by the same file, write `Judge: self`, and say so in the report.

Then:

- `refine`: do what it says, the composition first. Then take the pictures again, hold every point against them, and write what each picture shows under `## Answers` in `design.md` as `- Round 1: <...>`. When the page moves run `pottery verify <page>` without `--quick` for this, and read `motion_reduce.png` too. Where a fix gave the page another lead or another order of sections, have it judged once more. Otherwise finish the page.
- `change`: take another of the five, or the fact it names, and draft the page again instead of mending the old one. First set `chosen` and `Why` to the new direction, with a line under Options when it is not there yet, and run the check. Keep every judged draft until the page is finished.
- At most three rounds. A later draft is not always the better one: finish the best, and report what the critique still holds against it.

A direction the person chose stays theirs. On `change`, draft it again inside that direction; when the critique is against the direction itself, show it to them and ask.

When the person's words turn a drafted page another way, the record stays: add what they asked for under Options as one more direction, set `chosen` to it and `chosen-by: person`, quote them under `Words`, and run the check; layouts and drawn screens want a `Dropped` line for each of the others. Head no old round with the new name. The new draft is another page, so have it judged as the next round, and count its three rounds from there. A critique of the old draft says nothing about it.

Where you leave a point undone for a reason in the facts or the person's words, write it in `design.md` under `## Answers` as `- Round 1: <reason>`, not in `critique.md`, which the next judge sees. Quote the person there when they answered. Run the direction check with `--draft` before the polish.

## Two layouts in words

For a work screen that joins an existing product set `compare: layouts`. Write two layouts that differ in what comes first and where the work happens, choose one, and say why the other was dropped. The product's navigation, vocabulary and density hold in both (D9). The draft is judged the same way.

## Nothing to compare

When the person's design or words settle the lead, the layout and the type before anything is drafted, set `compare: none`, and under Choice write the reason and quote them. The draft is held against that design, not judged for its composition. A wish to move fast, or “do as you like”, settles nothing.
