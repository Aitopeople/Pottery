---
name: pottery-build
description: Use when building Pottery screens and components. Resolve missing requirements for new pages before editing. Keep existing demos simulated. Assemble from registry parts and tokens, then check the working screen.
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
- **B3** Use Stack for one direction, Flex or Wrap for wrapping, Grid or SimpleGrid for columns, Container for page width and Box for padding. Use `max-w-(--container-2xl)` for width. `max-w-2xl` resolves to 3rem spacing. `Button` variants are `primary`, `secondary`, `ghost` and `danger`.
- **B4** Inspect existing records first. Derive related rows, dates and totals from them and reconcile a result against the source. Handle unmatched records without fabricating rows or throwing. Mock only missing fields and record assumptions. Keep extra test rows in stories. Mask names and personal details until authorized reveal. Use realistic lengths, including a long name and Korean when shipped. Format numbers, dates and money with `@/lib/format`. No lorem ipsum, "Item 1" or "test".
- **B5** Start with `pottery build "<idea>"` or `PageShell` if no template fits. Keep the frame, follow Composition and remove unused examples and flows. For `list-page`, use `responsive` for lookup. At 360px show search and the first ID, status and amount without scrolling. Align comparison values, fold secondary fields. Total all `matched` after filters and tabs (unpaid includes pending and overdue), then sort and page. Label page subtotals separately. Lock filters while editing. Keep drafts on failure and replace the saved row by ID only on success. Use `MaskedValue` when available. Keep personal data out of IDs and labels.
- **B6** Before installing or editing a new page, compare the request and project with the template context. Ask once and wait for missing roles, required fields, rules or persistence that change the result. Ask for field names, never credentials. Replace the sample domain in `content.ts`, pages and stories. For a concrete change to an existing demo, follow its simulated behavior, keep the action local and report assumptions. Ask before any real integration, irreversible action or unresolved product decision.
- **B7** For a single item, start with `pottery info <name> --json --brief` where supported. Omit `--brief` for allowed references and editing scope. Preview the requested items and dependencies with `pottery add <name> --dry-run` when available. Treat a retained dependency as a compatibility check. Compare its spec, project implementation and incoming use, preserve edits, then typecheck. Never use bulk overwrite to fix a mismatch. Choose installed text and shadow roles by purpose. Check portal order independently of visual depth. Reuse the lookup for unchanged inputs. Request project-wide info only for project settings or rules.

## Steps

1. **Parts.** Follow B5 for a page. In `.pottery/work/<task>/values.md` record Template (fit and dropped sections), Context (value and source for each field, B6), Parts (component and install status) and Values. Reuse the project inventory. Use `pottery find <purpose>` once per distinct need. If a part is missing, use `pottery-extend` and wait for the user's choice.
2. **Values.** For every spacing, size, color, radius, type size, shadow and duration in the source, run `pottery find --value <value>`. Add a word for what it styles when the answer is ambiguous (`pottery find padding --value 16px`). Write each under "Values" in values.md: source value, token, difference. Apply B1 and ask.
3. **Install.** Import compatible installed components. Use `pottery add` only for missing parts, then install the packages it prints. Check for changes to shared dependencies and include their consumers in verification.
4. **Assemble.** Write the screen from the components with the variants and props their specs name, laid out per B3, with data per B4 and text in every shipped language, worded per `pottery-copy`. Anything that enters, leaves or moves: `pottery-motion`. Anything that opens or changes after an action (a dialog, a confirm step, pending, an error) gets a story whose `flow` leads there, per `pottery-states` ST6. Trace each required value through the actual page. For lists, derive rows, counts and totals from the same filtered records before paging. Switch status and check every total. Combine filters to reach zero, check zero totals, then reset. At 360px check the active tab and pagination labels. Show loading and failure stories even with sample records (ST1). At 360px put search and results ahead of optional summaries. Keep the app locale. Check date ranges and singular counts in each language. Test form recovery. Where drafts resume, preserve the saved step and request missing secrets when needed. Never persist secrets in drafts. For consequential actions verify limits, confirmation before mutation, duplicate prevention and recovery. For open-ended reasons offer custom text, require it when selected and carry the actual text through confirmation and submission. Respect closed sets. Record missing integrations. Apply P11. Record the purpose and variant of each main boundary in `values.md`. If an older version lacks the variant, group content with a heading and Stack and follow P3.
5. **Check.** Finish related state stories first when building them in this task. Share this pass with states and review (P9–P10). Run `pottery check` and the project's typecheck, and fix what they report. Run `pottery verify` on the page and its stories and fix every error. Verify renders each page export without props, outside the app entry point. If it needs a provider such as `Toast.Provider`, mirror the app's setup in the active preview decorators (`.pottery/preview.tsx` or the project's Storybook preview).
6. **Look.** In `pottery-flow` assign screenshot inspection to step 5 and confirm coverage there. Otherwise open the screenshots under `.pottery/cache/verify/` for at least the baseline, `viewport:360 input:touch`, `colorScheme:dark` and `lang:ko`, and compare them with the source. Fix what differs, then check again. When adding a control to an existing row, check the neighboring controls at both desktop and 360px. Read their labels, use them together, and confirm the result after clearing the new control.
7. **Report.** Say what was built, which components were added, the value differences from values.md, and what was not verified (the conditions verify lists as not checked, keyboard use unless you tried it, and the states that appear after a click and have no story with a flow yet). In `states.md` record list loading and retry coverage. For totals, include a filtered sum checked against the source and the zero-result sum.

## Done when

- Every part is a registry component, or the user decided what it is.
- Every value is a token, or the user answered the question about it.
- `pottery check` has no errors and no new warnings in the files you touched, and the typecheck passes.
- `pottery verify` on the new screen has no errors, and the screenshots were inspected or assigned under step 6.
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
