---
name: pottery-build
description: Use when turning a brief, a Figma frame, a screenshot or a description into a screen or component in a Pottery project. Assembles it from the registry's components and the project's tokens, asks about every design value that does not map to a token, and ends with the project's checks and a look at what renders.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Build

> Assemble, don't invent: a part the registry has is used as it is, and a value the tokens do not have is a question, not a guess.

The rules for writing the code are in `pottery`; the floor every screen meets is in `pottery-a11y`; anything that moves follows `pottery-motion`. This skill is the order of work.

## Inputs

- What to build, one of: an approved brief at `.pottery/work/<task>/brief.md` (`status: approved`; a draft goes back to the user, see `pottery-shape`); a Figma frame (with Figma's tools connected, read its design context, variables and a screenshot); an image; or a written description.
- When this is the product screen in `pottery-flow`, first read `flow.md` for the chosen variant or the reason variants were skipped. If that decision is missing, return to the variants stage before editing the screen. If variants were made, read `variants.md` for the chosen view (`status: chosen`). For a draft choice, return to `pottery-variants`.
- Where it goes: a page in one of the `preview.pages` folders (`src/pages` by default, so it shows on the dashboard's Pages screen), or a component. Ask when it is not clear.
- A short task name in kebab case. Notes go to `.pottery/work/<task>/`, which is committed with the change.

## Rules

- **B1** A length in the source within 2px of a token takes that token; note the difference. A length further off, a color that only has a nearest token, or a value with no token at all is a question for the user. Ask them together, once, and wait.
- **B2** Map design variables (Figma or any other source) to tokens by value with `pottery find --value`, not by their names, unless a name is the token's path.
- **B3** Lay out with the layout components (Stack for one direction, Flex and Wrap, Grid and SimpleGrid, Container for page width, Box for a padded block) instead of `div`s carrying flex and gap classes.
- **B4** Sample data looks like production: names and titles of real length, including a long one; Korean names and text when Korean ships; numbers, dates and money through `@/lib/format`. No lorem ipsum, "Item 1" or "test".
- **B5** Start a page from `pottery build "<idea>"`, which picks a template for it, or from `PageShell` alone when none fits. Keep the frame as it is; add and drop sections by the template's Composition principles. Delete the optional and example sections the job does not use.
- **B6** Fill the template's context (what `pottery build` lists under the pick) from the brief, and change the domain in its `content.ts`: the entity, fields, statuses, actions and sample rows, never the page or its parts. A required field the brief leaves blank is asked about; another is written down as an assumption. Neither is ever left at the example's value, and none of the example words `pottery build` lists stays in the page, `content.ts` or the stories.

## Steps

1. **Parts.** For a page, start per B5 and write under "Template" in `.pottery/work/<task>/values.md` the template you picked (or `PageShell` alone), why it fits the job, and each section you dropped. Under "Context", write each context field with its value and where it came from (the brief, the user's answer, or an assumption), per B6. Then name the parts the screen is made of (a toolbar with search and a status filter, an orders table, a pagination row). For each, run `pottery find <what it does>` and pick the component. Write the list to values.md under "Parts": part, component, installed or to add. If no component covers a part, use `pottery-extend` and wait for the user's choice before building that part.
2. **Values.** For every spacing, size, color, radius, type size, shadow and duration in the source, run `pottery find --value <value>`. Add a word for what it styles when the answer is ambiguous (`pottery find padding --value 16px`). Write each under "Values" in values.md: source value, token, difference. Apply B1 and ask.
3. **Install.** `pottery add` the components the list needs, then install the packages it prints.
4. **Assemble.** Write the screen from the components with the variants and props their specs name, laid out per B3, with data per B4 and text in every shipped language, worded per `pottery-copy`. Anything that enters, leaves or moves: `pottery-motion`. Anything that opens or changes after an action (a dialog, a confirm step, pending, an error) gets a story whose `flow` leads there, per `pottery-states` ST6.
5. **Check.** Run `pottery check` and the project's typecheck, and fix what they report. Run `pottery verify` on the page and its stories and fix every error. Verify renders each page export without props, outside the app entry point. If it needs a provider such as `Toast.Provider`, mirror the app's setup in the active preview decorators (`.pottery/preview.tsx` or the project's Storybook preview).
6. **Look.** Open the screenshots under `.pottery/cache/verify/` for at least the baseline, `viewport:360 input:touch`, `colorScheme:dark` and `lang:ko`, and compare them with the source. Fix what differs, then check again. When adding a control to an existing row, check the neighboring controls at both desktop and 360px. Read their labels, use them together, and confirm the result after clearing the new control.
7. **Report.** Say what was built, which components were added, the value differences from values.md, and what was not verified (the conditions verify lists as not checked, keyboard use unless you tried it, and the states that appear after a click and have no story with a flow yet). The states off the normal path come next, with `pottery-states`.

## Done when

- Every part is a registry component, or the user decided what it is.
- Every value is a token, or the user answered the question about it.
- `pottery check` has no errors and no new warnings in the files you touched, and the typecheck passes.
- `pottery verify` on the new screen has no errors, and you looked at the screenshots step 6 names.
- `.pottery/work/<task>/values.md` lists the template and its context (for a page), the parts and the values.

## Before you finish

| Look for | Fix |
| --- | --- |
| A `div` tree doing what a registry component does (a table, tabs, a menu, a dialog) | The component (`pottery` P1) |
| A part with no registry match and no recorded decision | Follow `pottery-extend` and record the user's choice under Parts in values.md (step 1) |
| A source value written straight into a class: `p-[`, `gap-[`, `w-[`, `text-[`, `rounded-[` | Its token from values.md (B1) |
| `div`s with `flex`, `grid` and `gap-*` classes for page layout | Stack, Flex, Grid or Container (B3) |
| Lorem ipsum, "Item 1", "Test", `example@example.com`, `1000` without formatting | Realistic data and `@/lib/format` (B4) |
| The template's sample data or a section of it left in, though the job does not use it | Delete it, and list it under "Template" in values.md (B5) |
| The template's example words (`pottery build` lists them) in the page, `content.ts` or the stories | The brief's words, in `content.ts` (B6) |
| A required context field with the example's value, and no question or assumption for it in values.md | Ask, or write the assumption (B6) |
| A value marked as a question in values.md with no answer | Ask, and wait (B1) |
| No `.pottery/work/<task>/values.md` | Write it (step 1 and 2) |
| A dialog or step that opens after a click, with no story that shows it | A story with a `flow` (`pottery-states` ST6, step 4) |
| `pottery verify` not run, or its screenshots not opened | Steps 5 and 6 |
