---
name: pottery
description: Use when editing Pottery UI. Even for a one-line label, verify the narrow screen in the changed languages and report results or gaps. For a new page, ask about missing business rules before editing.
user-invocable: false
metadata:
  pottery-kind: knowledge
  pottery-info-schema: 1
---

# Pottery

> Evidence for how it works, nerve for what it says: values come from tokens, parts from the registry and exceptions from a rule someone can point to, while the idea, the picture and the title of a landing page are its own.

## Start here

Choose the smallest safe scope before opening more skills. Honor a requested review, any pending decision and project requirements.

- **Local edit.** For approved wording or placement on one screen with unchanged behavior, edit in place, check the affected screen under P9 and inspect the relevant languages and narrow layout. Skip workflow files, extra approvals and independent review.
- **Feature.** Use `pottery-build` and relevant states. Read each relevant spec once. Resolve missing requirements under B6 before editing. Keep a concrete change to an existing demo within its simulated scope and disclose assumptions.
- **Higher risk.** Use `pottery-flow` for an open goal, a multi-step or consequential action (money, access, deletion), a shared change or an explicit end-to-end review. Keep its independent review and decision points.

Reuse current project settings and checks. For one known component, start with `pottery info <name> --json --brief --spec` where supported. Read the role, usage, states and caller decisions once. If unavailable, check the local spec and implementation. When project context is missing, pipe `pottery info --json --brief` to `pnpm exec node <this skill directory>/scripts/context.mjs` for just the working set. With the example app use `pnpm --silent pottery info --json --brief | pnpm exec node .agents/skills/pottery/scripts/context.mjs` (adjust the skill path). If unavailable, read the original brief.

- `schema` is not 1, or an entry in `skills` is `outdated`: these skills were written for another CLI. Say so, suggest `pottery skills update`, and go on carefully.
- `config` is null: you are inside the design system. Components are changed here, and `rules.verify` lists this repository's checks.
- Use `components.installed` first. Check edited or missing files in `components.attention`. `availableToAdd` lists the remaining registry names. In a full brief inspect `components.available` and the installed entries.
- Query only needed specs and tokens. For namespace details, select `tokens.namespaces` (`write`, `writeFor`) from the original JSON locally. Keep long command output on disk and read relevant fields only.
- `rules.verify` is what to run before you finish.

Map a design value to a token with `pottery find --value 16px`. A component's `spec.md` in the design system says when to use it, which variant fits which job, its states, and the token for each spot.

## Rules

- Before adopting into an existing app, run `pottery init --preflight` with its config or --system. Inspect width collisions and theme resets before importing CSS.

- **P1** Match each action or display role to installed components first. For each unresolved role, try `pottery find --kind component <purpose>` once in English or Korean. Check `role.when` for the named export. Compare specs for partial or ambiguous matches. Reuse results across stages. Import through `config.components.alias` or add a missing dependency with `pottery add <name>`. When composition leaves a gap, sort it. Draw a display-only picture or arrangement for this screen from tokens without asking, and give it an equivalent in text or a Table. Use `pottery-extend` for the user’s decision on a control, a keyboard or focus behavior, a new shared token, or a drawing needed a third time.
- **P2** Read the component's spec before using it, and choose the variant, size and props it names for the job. When no variant fits, say so; P3 says when a class may stand in.
- **P3** `className` on a design-system component places it (margin, width, flex and grid item, position) and does nothing else (Drift `layout-only-classname`). Its look comes from props and variants, and its insides belong to it (Drift `no-reach-in-selectors`). Keep a class that changes the look only when no prop gives what this one screen needs, and report why (P9). A marketing page (P4) may set a component's look; write it with `!`, as in `rounded-full!`, or the component's own class can win.
- **P4** Colors, spacing, radii, font sizes, shadows and durations are tokens. Turn a design value into one with `pottery find --value`. Never write an arbitrary value where it is used, such as `p-[13px]`, `#2f6fed` or `duration-[250ms]`, or a primitive such as `var(--palette-neutral-90)`. When asked to compare values for a shared token, identify the token and the screens it affects. Point to the design system’s token source and the dashboard’s Theme screen to preview changes. On a landing, product or campaign page use the large tokens: `text-display-xl` for the first title, `text-display-lg` for section titles, `py-section` between sections and `duration-reveal` for content appearing. A changed value has one of three places. For every screen, change the token in `pottery/theme.json`. For one landing or campaign page, write a page theme: `pottery/themes/<name>.json` with `seeds` for a brand color or font and `overrides` for single tokens, then `pottery tokens build` and `data-page-theme="<name>"` on the page's root. It reaches the menus and dialogs the page opens, and the build stops at low contrast. For a name only this product needs, declare a token in its `@theme`. When you build a landing or campaign page, list its path under `surfaces.marketing` in `pottery.config.ts` and report it. On such a marketing page sizes, spacing, corners, shadows and timing are the page's own: use a token where one fits and the value the composition needs where none does. Never list a screen people work in to pass a check. There the one answer (`pottery-build` B11) may take a display size and the rest keeps the ordinary scale. On every other screen keep invented values out of mockups and screenshots too.
- **P5** Do not fork the theme at a call site with `dark:` colors (Drift `no-theme-overrides`): tokens already switch between light and dark.
- **P6** Use the design-system component for every element in `rules.rawHtml`, not the raw element.
- **P7** The project owns the installed files in `config.components.dir` and may edit them, but an edit changes every screen that uses them. Do not edit one to change a single screen. When every screen needs the change, tell the user and let them choose between editing the installed file and changing the design system.
- **P8** Stories and example pages write their text with `sample({ en, ko })` when `config.locales` lists both languages. Product screens follow the project's own i18n; when it has none, ask which languages ship before writing copy.
- **P9** Start with `pottery verify --changed --plan` for paired files and transitive importers. Group related edits. Use `--quick` only for intermediate feedback. At the feature boundary run `rules.verify` and the affected stories and pages without `--quick`. Check `coverage.review` and untested conditions. Name callers outside the graph without `--changed`. Finish with no errors. Fix each new warning, or say in one line why it stays: in the report, and in `values.md` when the task has one. `pottery-review` R2 names the ones only the user may accept. Quote the actual command and summary, and identify skipped checks. A plan or zero targets proves nothing.
- **P10** Share complete evidence across build, states and review only for identical inputs, targets and conditions. For deterministic local runs use `pottery verify <targets> --resume <key>` from the first run. Change the non-secret key when fixtures, dependencies or environment change. Keep the original screenshots. Report fresh and reused checks separately. Rerun on uncertainty and use fresh evidence for release.
- **P11** Start with headings, alignment and space. Use a fill to mark a distinct region, a quiet rule between hard-to-track rows, or a single outline for an independent object that needs an edge. Reserve elevation for overlap or movement. Avoid drawing the same boundary twice. Preserve required input edges, selection and focus. Choose variants by what the content needs. For example, `Item variant="plain"` often suits repeated rows and `Card variant="flat"` a summary on the same surface.
- **P12** Before updating, use `pottery add <name> --dry-run` where supported. Check that retained modules supply the exports and props used by new callers, including copies made with `--as`. For shared edits, preview all affected owners together. Preserve project changes and report held items separately. For an existing project read the install paths, including `components.libDir`. Bind an agreed plan to `add --expect <revision>` and stop if inputs change. Inspect `pottery recovery --json` before proposing a restore. Never infer consent to apply it.
- **P13** Shared components own semantics, keyboard and focus behavior, states and token defaults. Callers supply content and actions. Preserve the user’s fields, labels, order, alignment, sorting and page structure. A field can associate an error with its input while the product decides what is valid. A table can expose sorting while the caller chooses sortable columns. Treat stories and templates as examples.
- **P14** For each risky promise, name a witness and a control. A witness is an input that would show the failure even if types, Drift and axe pass. A control is a similar valid case the check must allow. Record the relevant action, expected observation and actual result once under P10. If no failing version exists, label a constructed example as such.
- **P15** Use the component's documented size first. Keep DialogContent at its default or set `size="sm"` for a smaller prompt. Do not set a dialog width with `max-w-sm`. In Pottery `max-w-xs` to `max-w-7xl` have Tailwind's widths, but `w-md`, `min-w-md` and `basis-md` resolve to spacing. For a separate page region use a width owner or an explicit container token such as `max-w-(--container-sm)`. Inspect actual width and click the final action (Drift `off-theme-class`).
- **P16** Separate a shader's autonomous time, direct input and static fallback. Name the scene, seed, requested time and progress. A matching still cannot prove that live input works.

## Before you finish

| Look for | Fix |
| --- | --- |
| A shared component that assumes a particular record shape, section order or business rule | Move the decision to the caller and test a different composition (P13) |
| `-[` or `[#` in a class; `px`, `#`, `ms` or `rgb(` in `style={{…}}` or CSS, outside what P4 leaves to a marketing page and to token definitions | The token from `pottery find --value <value>` (P4) |
| `var(--palette-` | A semantic token for the same value (P4) |
| Color, border, radius, shadow, text or padding classes on a design-system component | The prop or variant its spec names. Keep placement, and a look only where P3 allows it |
| Repeated frames or a card around every row | Keep one cue per boundary and use the simplest supported row variant (P11) |
| `dark:` before a color class | Delete it (P5) |
| `<button`, `<input`, `<select`, `<textarea`, `<dialog` | The design-system component (P6) |
| Your own edit inside `config.components.dir`, made for one screen | Move it to a prop, the composition or a copy (`pottery add <name> --as <new-name>`). Keep the project's earlier edits (P7) |
| Story or example text in one language | `sample({ en, ko })` (P8) |
| `pottery check` not run since the last edit | Run it and fix what it reports (P9) |
| A result reported from memory | Copy the current evidence or rerun the affected check (P9–P10) |
| Only short matching data passed | Pair the risky input with a valid exception and trace both to the caller (P14) |
| A narrow panel with a familiar sizing shorthand | Check computed width and reachable controls. Prefer its size prop or remove the override (P15) |
