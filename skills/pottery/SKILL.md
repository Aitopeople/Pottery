---
name: pottery
description: Use when editing Pottery UI. Even for a one-line label, verify the narrow screen in the changed languages and report results or gaps. For a new page, ask about missing business rules before editing.
user-invocable: false
metadata:
  pottery-kind: knowledge
  pottery-info-schema: 1
---

# Pottery

> Design freely, build consistently: tokens, component behavior and access hold everywhere, while what a page says and how it is composed belong to that page.

## Start here

Choose the smallest safe scope. Honor requested reviews, pending decisions and the project's own rules.

- **Local edit.** Approved wording or placement on one screen, behavior unchanged: edit in place and check that screen (P9). No workflow files or extra approvals.
- **Page or feature.** `pottery-direction` for what it is and how it is laid out, `pottery-build` to make it, `pottery-states` for the rest of its states.
- **Higher risk.** `pottery-flow` for an open goal, a multi-step or consequential action (money, access, deletion), a shared change or an end-to-end review.

For one known component run `pottery info <name> --json --brief --spec`. Without project context, pipe `pottery info --json --brief` to `pnpm exec node <this skill directory>/scripts/context.mjs`.

- `schema` is not 1, or an entry in `skills` is `outdated`: say so, suggest `pottery skills update`, and go on carefully.
- `config` is null: you are inside the design system.

## Rules

- **P1** Use the component for a job when there is one: look at the installed ones, then run `pottery find --kind component <purpose>` once per open role. Import through `config.components.alias`, or add it with `pottery add <name>`. Layout and pictures for this page are yours to make from tokens; a missing control, keyboard behavior or shared token goes to `pottery-extend`.
- **P2** Read a component's spec before using it, and choose the variant, size and props it names for the job.
- **P3** `className` on a component with a look places it: margin, size, flex and grid item, position (Drift `layout-only-classname`, `no-reach-in-selectors`). Layout parts such as Stack, Flex and Grid have no look, so give them one with token classes. Change a component's look with a class only when no prop does what this screen needs, and report why.
- **P4** Colors, fixed spacing, radii, type sizes, shadows and durations are tokens: `pottery find --value 16px`. Columns, widths, heights, position and space in proportion to the window or the parent (`py-[12vh]`) are the page's own. [Values](references/values.md) says where a value no token has goes, and what a marketing page may set.
- **P5** Do not fork the theme at a call site with `dark:` colors (Drift `no-theme-overrides`): tokens already switch.
- **P6** Use the component for every element in `rules.rawHtml`. Everything else may be plain semantic HTML.
- **P7** The project owns the installed files in `config.components.dir`, and an edit there changes every screen. Never edit one for a single screen: use a prop, a composition or a copy (`pottery add <name> --as <new-name>`). When every screen needs it, let the user choose between the installed file and the design system.
- **P8** Stories and example pages write text with `sample({ en, ko })` when `config.locales` lists both. Product screens follow the project's i18n; without one, ask which languages ship.
- **P9** Plan with `pottery verify --changed --plan`, use `--quick` only between edits, and finish with `rules.verify` and the affected targets without `--quick`. Finish with no errors, and fix each new warning or say in one line why it stays. Quote the commands and their summaries, and name what was skipped; a plan or zero targets proves nothing.
- **P10** Reuse evidence between stages only when inputs, targets and conditions are identical, and report fresh and reused checks apart. `--resume <key>` keeps finished runs; change the key when data, dependencies or environment change. Use fresh evidence for a release.
- **P11** Separate with alignment and space first, then one fill, rule or outline where a boundary is hard to see. Never draw the same boundary twice, and keep elevation for what overlaps or moves. Input edges, selection and focus stay visible, also in forced colors.
- **P12** Preview an update with `pottery add <name> --dry-run` and preserve project changes. Adoption, updates that hold files back, and recovery follow [updating](references/updating.md). A restore waits for the user.
- **P13** Shared components own semantics, keyboard, focus, states and token defaults; the caller owns content, fields, labels, order, sorting and page structure. Keep what the user chose. Stories and templates are examples, not requirements.
- **P14** For each risky promise test a witness, an input that would show the failure even if types, Drift and axe pass, and a control, a similar valid case that must keep working.
- **P15** Size with the component's own prop first (DialogContent `size="sm"`). `max-w-xs` to `max-w-7xl` have Tailwind's widths, but `w-md`, `min-w-md` and `basis-md` are spacing; name a container as `max-w-(--container-sm)`.

## Before you finish

| Look for | Fix |
| --- | --- |
| A shared component that assumes one record shape, section order or business rule | Move the decision to the caller and try another composition (P13) |
| `pottery check` not run since the last edit, or a result reported from memory | Run it, fix what it reports, quote it (P9) |
| Your own edit in `config.components.dir`, made for one screen | A prop, the composition or a copy; keep the project's earlier edits (P7) |
