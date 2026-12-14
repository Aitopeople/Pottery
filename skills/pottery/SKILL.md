---
name: pottery
description: Use when editing Pottery UI. Even for a one-line label, verify the narrow screen in the changed languages and report results or gaps. For a new page, ask about missing business rules before editing.
user-invocable: false
metadata:
  pottery-kind: knowledge
  pottery-info-schema: 1
---

# Pottery

> Evidence, not taste: every value comes from a token, every part from the registry, and every exception from a rule someone can point to.

## Start here

Choose the smallest safe scope before opening more skills. Honor a requested review, any pending decision and project requirements.

- **Local edit.** For approved wording or placement on one screen with unchanged behavior, edit in place, check the affected screen under P9 and inspect the relevant languages and narrow layout. Skip workflow files, extra approvals and independent review.
- **Feature.** Use `pottery-build` and relevant states. Read each relevant spec once. Resolve missing requirements under B6 before editing. Keep a concrete change to an existing demo within its simulated scope and disclose assumptions.
- **Higher risk.** Use `pottery-flow` for an open goal, a multi-step or consequential action (money, access, deletion), a shared change or an explicit end-to-end review. Keep its independent review and decision points.

Use the session’s existing `pottery info --json --brief` once. Otherwise pipe that command to `pnpm exec node <this skill directory>/scripts/context.mjs` for just the working set. With the example app use `pnpm --silent pottery info --json --brief | pnpm exec node .agents/skills/pottery/scripts/context.mjs` (adjust the skill path). If unavailable, read the original brief.

- `schema` is not 1, or an entry in `skills` is `outdated`: these skills were written for another CLI. Say so, suggest `pottery skills update`, and go on carefully.
- `config` is null: you are inside the design system. Components are changed here, and `rules.verify` lists this repository's checks.
- Use `components.installed` first. Check edited or missing files in `components.attention`. `availableToAdd` lists the remaining registry names. In a full brief inspect `components.available` and the installed entries.
- Query only needed specs and tokens. For namespace details, select `tokens.namespaces` (`write`, `writeFor`) from the original JSON locally. Keep long command output on disk and read relevant fields only.
- `rules.verify` is what to run before you finish.

Look one thing up with `pottery find <words>`, in English or Korean. Map a design value to a token with `pottery find --value 16px`. A component's `spec.md` in the design system says when to use it, which variant fits which job, its states, and the token for each spot.

## Rules

- **P1** Look before you write. Search `pottery find <what it does>` before writing a component. Installed: import it through `config.components.alias`. Available but not installed: `pottery add <name>`. If the registry has no match, stop and use `pottery-extend` to show the options and ask the user to choose.
- **P2** Read the component's spec before using it, and choose the variant, size and props it names for the job. When no variant fits, say so instead of restyling one.
- **P3** `className` on a design-system component places it (margin, width, flex and grid item, position) and does nothing else (Drift `layout-only-classname`). Its look comes from props and variants, and its insides belong to it (Drift `no-reach-in-selectors`).
- **P4** Colors, spacing, radii, font sizes, shadows and durations are tokens. Turn a design value into one with `pottery find --value`. Never write an arbitrary value such as `p-[13px]`, `#2f6fed` or `duration-[250ms]`, or a primitive such as `var(--palette-neutral-90)`. When asked to compare values for a shared token, identify the token and the screens it affects. Point to the design system’s token source and the dashboard’s Theme screen to preview changes. Keep invented values out of mockups and screenshots too.
- **P5** Do not fork the theme at a call site with `dark:` colors (Drift `no-theme-overrides`): tokens already switch between light and dark.
- **P6** Use the design-system component for every element in `rules.rawHtml`, not the raw element.
- **P7** Do not edit installed component files in `config.components.dir` to change one screen. A change every screen needs belongs in the design system: tell the user.
- **P8** Stories and example pages write their text with `sample({ en, ko })` when `config.locales` lists both languages. Product screens follow the project's own i18n; when it has none, ask which languages ship before writing copy.
- **P9** After the last relevant edit run `rules.verify` once. For UI changes also run `pottery verify <targets>` on affected pages and stories, or `pottery verify --changed` for local coverage. Changed-file matching misses consumers in other folders. Name those explicitly without `--changed`. Widen to the full affected set when dependencies are uncertain. Fix errors. Copy the actual command and literal summary line from each run, including warnings. Identify skipped or unavailable checks. Zero targets proves nothing.
- **P10** Share one set of results across build, states and review. Reuse only complete evidence for identical inputs (including dependencies, tokens, configuration and preview), targets and conditions. Inspect the reports and screenshots. On any uncertainty or change, rerun the affected checks. Editing work notes alone leaves results current.
- **P11** Start with headings, alignment and space. Use a fill to mark a distinct region, a quiet rule between hard-to-track rows, or a single outline for an independent object that needs an edge. Reserve elevation for overlap or movement. Avoid drawing the same boundary twice. Preserve required input edges, selection and focus. Where the installed spec supports them, explicitly choose `Item variant="plain"` for repeated rows and `Card variant="flat"` for a summary on the same surface.
- **P12** Before updating installed files, use `pottery add <name> --dry-run` where supported. Check retained dependencies against new props before applying. Keep project edits. On small screens keep the identifier, status, value and main action together. Use stacked records for lookups and a scrollable table for column comparisons.

## Before you finish

| Look for | Fix |
| --- | --- |
| `-[` or `[#` in a class; `px`, `#`, `ms` or `rgb(` in `style={{…}}` or CSS | The token from `pottery find --value <value>` (P4) |
| `var(--palette-` | A semantic token for the same value (P4) |
| Color, border, radius, shadow, text or padding classes on a design-system component | The prop or variant its spec names; keep placement only (P3) |
| Repeated frames or a card around every row | Keep one cue per boundary and use the simplest supported row variant (P11) |
| `dark:` before a color class | Delete it (P5) |
| `<button`, `<input`, `<select`, `<textarea`, `<dialog` | The design-system component (P6) |
| A change inside `config.components.dir` | Revert it and raise it for the design system (P7) |
| Story or example text in one language | `sample({ en, ko })` (P8) |
| `pottery check` not run since the last edit | Run it and fix what it reports (P9) |
| A result reported from memory | Copy the current evidence or rerun the affected check (P9–P10) |
