---
name: pottery
description: Use when writing or changing UI code in a project that has pottery.config.ts, or in a Pottery design-system repository. Grounds the work in the project's own components, tokens and Drift rules, and ends it with the project's checks.
user-invocable: false
metadata:
  pottery-kind: knowledge
  pottery-info-schema: 1
---

# Pottery

> Evidence, not taste: every value comes from a token, every part from the registry, and every exception from a rule someone can point to.

## Start here

Read the project's facts once per session with `pottery info --json --brief`. Skip it when the session already has that output (a SessionStart hook puts it there).

- `schema` is not 1, or an entry in `skills` is `outdated`: these skills were written for another CLI. Say so, suggest `pottery skills update`, and go on carefully.
- `config` is null: you are inside the design system. Components are changed here, and `rules.verify` lists this repository's checks.
- `components.available` is what exists; `components.installed` is what this project has. A `modified` file was edited by the team.
- `tokens.namespaces` lists every token name and how to write it (`write`, and `writeFor` for names with a role of their own).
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
- **P9** Finish with the commands in `rules.verify`, and `pottery verify --changed` when you changed UI, run after your last edit; fix what they report. Report each result as the command and its summary line copied from that run (`pottery verify --changed`: `9 errors, 7 warnings`), never a number you remember or worked out. Say which checks you could not run, in those words.

## Before you finish

| Look for | Fix |
| --- | --- |
| `-[` or `[#` in a class; `px`, `#`, `ms` or `rgb(` in `style={{…}}` or CSS | The token from `pottery find --value <value>` (P4) |
| `var(--palette-` | A semantic token for the same value (P4) |
| Color, border, radius, shadow, text or padding classes on a design-system component | The prop or variant its spec names; keep placement only (P3) |
| `dark:` before a color class | Delete it (P5) |
| `<button`, `<input`, `<select`, `<textarea`, `<dialog` | The design-system component (P6) |
| A change inside `config.components.dir` | Revert it and raise it for the design system (P7) |
| Story or example text in one language | `sample({ en, ko })` (P8) |
| `pottery check` not run since the last edit | Run it and fix what it reports (P9) |
| A check result in your report that is not copied from a run after your last edit | Run it again and copy its summary line (P9) |
