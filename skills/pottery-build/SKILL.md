---
name: pottery-build
description: Use when building Pottery screens and components. Resolve missing requirements for new pages before editing. Keep existing demos simulated. Assemble from registry parts and tokens, then check the working screen.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Build

> Compose registry components around the user’s task. Keep product decisions in the calling screen.

The rules for writing the code are in `pottery`; the floor every screen meets is in `pottery-a11y`; anything that moves follows `pottery-motion`. This skill is the order of work.

## Inputs

- What to build, one of: an approved brief at `.pottery/work/<task>/brief.md` (`status: approved`; a draft goes back to the user, see `pottery-shape`); a Figma frame (with Figma's tools connected, read its design context, variables and a screenshot); an image; or a written description.
- When this is the product screen in `pottery-flow`, first read `flow.md` for the chosen variant or the reason variants were skipped. If that decision is missing, return to the variants stage before editing the screen. If variants were made, read `variants.md` for the chosen view (`status: chosen`). For a draft choice, return to `pottery-variants`.
- Where it goes: a page in one of the `preview.pages` folders (`src/pages` by default, `src/screens` in a Next.js project, so it shows on the dashboard's Pages screen), or a component. Ask when it is not clear.
- A short task name in kebab case. Notes go to `.pottery/work/<task>/`, which is committed with the change.

## Rules

- Use PaginationLinks for URLs and Pagination for local state. Preserve the host theme and test the narrowest real panel with long tab labels.

- **B1** A length in the source within 2px of a token takes that token; note the difference. A length further off, a color that only has a nearest token, or a value with no token at all is a question for the user. Ask them together, once, and wait. On a marketing page `pottery` P4 answers instead: set the color on the page, keep the length the composition needs, and report both.
- **B2** Map design variables (Figma or any other source) to tokens by value with `pottery find --value`, not by their names, unless a name is the token's path.
- **B3** Keep the caller’s frame. Use Stack for one direction, Flex or Wrap for wrapping, Container for width. In Grid, check the effective span at every breakpoint, including inherited values. Read installed props before use. Inspect the project's existing helpers and theme before adoption. If src/lib is occupied, consider a separate `components.libDir` such as `src/pottery/lib` with the project's @/ alias. Verify the generated imports.
- **B4** Inspect existing records first. Derive related rows, dates and totals from them and reconcile a result against the source. Handle unmatched records without fabricating rows or throwing. In demos, mock only missing fields and record assumptions. Keep extra test rows in stories. Mask personal data until authorized reveal. Use `MaskedValue` where available. Keep secrets and private values out of IDs and labels. Include long text and Korean when shipped. Format numbers, dates and money with `@/lib/format`. No lorem ipsum, "Item 1" or "test".
- For tables, preserve the caller’s fields and order. For paging, use DataTable with `layout="fixed"` and column sizing. Start with single-line strings and disclosure. Keep essential values and actions accessible. Check narrow lookup or comparison, column boundaries and focus after sorting, filtering, selection and paging.
- For item moves, pair DragDrop with Droppable or Sortable. Provide a static single-item preview, a touch grip and equivalent menu or keyboard actions. Check cancellation, consecutive moves and save failure.
- **B5** Page templates are optional. Only inspect one if the user asks for a template or the target already uses it. For a marketing page choose the direction first (`pottery-immersive` I0); a landing template then shows how, not what. For a requested search use `pottery find --kind template <purpose>`. Check `pottery info <name> --json` for fit, exclusions, context and required, optional and example parts. Follow Composition in `template.md` where available. Resolve conflicts before installing. Preserve its frame, remove unused sections and flows, and replace sample terms in the page, stories and any `content.ts`. Check the retained workflow under `pottery-states` ST7.
- **B6** Before adding files or editing, check the request, agreed decisions and project sources. Ask once and wait only for missing roles, fields, business rules or persistence decisions that affect the result. Ask for field names, never credentials. Keep an existing demo simulated and report assumptions. Ask before real integration, irreversible action or an unresolved product decision.
- **B7** Compare the item’s exports, props and composition with the installed code. Omit `--brief` when token references and editing details matter. Preview the requested items and dependencies with `pottery add <name> --dry-run` when available. Treat a retained dependency as a compatibility check. Compare its spec, project implementation and incoming use, preserve edits, then typecheck. Never use bulk overwrite to fix a mismatch. Choose installed text and shadow roles by purpose. Check portal order independently of visual depth.
- **B8** Pick alignment by what people compare. For independent cards use natural height. For a shared action edge use `CardGroup align="footer"`. For peer values use `CardGroup align="compare"` with direct Card children, CardHeader containing CardTitle and optional CardDescription, then CardContent and optional CardFooter. StatGroup suits several measures of similar weight. When one of them is the answer, give it the lead under B11 and keep the others smaller.
- **B9** Choose one vertical scroll owner per task. Constrain the viewport with a shrinkable track. In a document page whose length changes, opt into `scrollbarGutter="stable"` on PageShell. Keep horizontal tables local. Open overlays in the same window, check content width with and without the scrollbar, then follow `pottery-a11y` A15.
- **B10** Keep the first heading and action in the DOM while the shader loads. Measure compressed bytes and first visible draw on the same fixture before and after. Check the importing page after remount. For decorative motion, choose the smallest surface that serves the interaction. Check a real input in its parent. Keep copy and pause controls out of the moving layer.
- **B11** For a new or reshaped page people work in, write one sentence before choosing parts: what must they know or do first? Let it decide the layout. Put that answer first and make it the largest thing on the page. A dashboard is usually made of cards, charts and tables: take the ones the answer needs, and none is required. Use the product’s sidebar when it has one; do not add one for a single page. Choose the form of each part from its data with [data forms](references/data-forms.md). A structure the user chose, or a template used under B5, comes first.
- **B12** Whatever the layout, keep its content whole. Test unequal titles, omitted slots and single-column flow. Avoid fixed text heights, blank fillers and clipping. For a constrained value, fit the parent’s inner width. Let the grid shrink and wrap grouped numbers with their sign and unit. Keep the full value available.

- Keep column order and meaning with the caller. Set density separately from layout. Use inset inside a flush card, outlined for a standalone frame, quiet for an unshaded header. Give each edge one owner.

## Steps

1. **Answer and parts.** Resolve B6. For a page under B11, write its sentence and sketch the layout from it before looking for parts. Then map the task to components under `pottery` P1–P2 and P13. In `.pottery/work/<task>/values.md` record Answer (the B11 sentence, when it applies), Parts (role, component or “drawn”, and install status), Context (required inputs and sources) and Values. Add Template (fit, context and dropped sections) only when using one under B5.
2. **Values.** For each distinct unmapped design value, run `pottery find --value <value>`. Add a word for what it styles when the answer is ambiguous (`pottery find padding --value 16px`). Write each under "Values" in values.md: source value, token, difference. Apply B1 and ask.
3. **Install.** Import compatible installed components. Use `pottery add` only for missing parts, then install the packages it prints. Check for changes to shared dependencies and include their consumers in verification.
4. **Assemble.** Use documented props and variants, B3 for layout, B4 for data, `pottery-copy` in each shipped language and `pottery-motion` for motion. Record each main boundary’s purpose and variant under P11. Trace required values through the rendered screen. Cover action states with `flow` stories under `pottery-states` ST6. Check what applies.
   - For lookup, keep the key information and action together at 360px. For comparison, keep related values aligned and reachable. Check requested column names, order, alignment and sort direction after paging or filtering.
   - Where totals exist, reconcile the filtered set before paging. Distinguish page subtotals. Check changes, zero results and reset. Keep the app locale and check ranges and singular counts.
   - During edits, prevent losing the active record, retain drafts on failure and update the correct record on success. Resume at the saved step without persisting secrets.
   - For consequential actions, check permissions, limits, confirmation before mutation, duplicate prevention and recovery. Respect closed sets. For open-ended reasons, require text when custom entry is selected and trace it through confirmation and submission. Record missing integrations.
5. **Check.** Finish related state stories first when building them in this task. Share this pass with states and review (P9–P10). Run `pottery check` and the project's typecheck. Fix the errors and handle warnings as P9 says. Run `pottery verify` on affected stories and consuming pages and fix every error. Verify renders each page export without props, outside the app entry point. If it needs a provider such as `Toast.Provider`, mirror the app's setup in the active preview decorators (`.pottery/preview.tsx` or the project's Storybook preview). Check the P9 plan against the changed component, importing screens and preview providers. For changes to shared layout, expand the affected targets with `--stress`.
6. **Look.** In `pottery-flow` assign screenshot inspection to step 5 and confirm coverage there. Otherwise open the screenshots under `.pottery/cache/verify/` for at least the baseline, `viewport:360 input:touch`, `colorScheme:dark` and `lang:ko`, and compare them with the source. Fix what differs, then check again. When adding a control to an existing row, check the neighboring controls at both desktop and 360px. Read their labels, use them together, and confirm the result after clearing the new control.
7. **Report.** Say what was built, which components were added, the value differences from values.md, and what was not verified (the conditions verify lists as not checked, keyboard use unless you tried it, and the states that appear after a click and have no story with a flow yet). In `states.md` record list loading and retry coverage. For totals, include a filtered sum checked against the source and the zero-result sum.

## Done when

- Every part is a registry component, a display-only drawing made from tokens (`pottery` P1), or something the user decided.
- Every value is a token, one `pottery` P4 leaves to a marketing page, or the answer to a question the user settled.
- `pottery check` has no errors, each new warning in the files you touched is fixed or reported with its reason (`pottery` P9), and the typecheck passes.
- `pottery verify` on the affected targets has no errors, and the screenshots were inspected or assigned under step 6.
- `.pottery/work/<task>/values.md` lists the answer (B11), parts, context and values, with template details only if used.

## Before you finish

| Look for | Fix |
| --- | --- |
| A `div` tree doing what a registry component does (a table, tabs, a menu, a dialog) | The component (`pottery` P1) |
| A control or shared part with no registry match and no recorded decision | Follow `pottery-extend` and record the user's choice under Parts in values.md (step 1) |
| The answer is the same size as every other number, or a card, chart or table is there only because dashboards have one | Give the answer the lead and drop the rest (B11) |
| A source value written straight into a class: `p-[`, `gap-[`, `w-[`, `text-[`, `rounded-[` | Its token from values.md, unless the page is a marketing page (B1) |
| `div`s with `flex`, `grid` and `gap-*` classes for page layout | Stack, Flex, Grid or Container (B3) |
| Lorem ipsum, "Item 1", "Test", `example@example.com`, `1000` without formatting | Realistic data and `@/lib/format` (B4) |
| The template's sample data or a section of it left in, though the job does not use it | Delete it, and list it under "Template" in values.md (B5) |
| A field, action or column order borrowed from sample data | Restore the requested composition and check its source (`pottery` P13, B6) |
| A required context field with only the example as evidence | Check the project or ask before proceeding (B6) |
| A value marked as a question in values.md with no answer | Ask, and wait (B1) |
| No `.pottery/work/<task>/values.md` | Write it (step 1 and 2) |
| A dialog or step that opens after a click, with no story that shows it | A story with a `flow` (`pottery-states` ST6, step 4) |
| `pottery verify` not run, or its screenshots not opened | Steps 5 and 6 |
| Equal outer boxes hide moving controls | Compare slot positions and scroll owners before and after wrapping or filtering (B8, B9) |
