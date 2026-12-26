---
name: pottery
description: Use when editing Pottery UI. Start here for component lookup, local styling and verification.
user-invocable: false
metadata:
  pottery-kind: knowledge
  pottery-info-schema: 1
---

# Pottery

> Give each screen its own composition. Keep shared behavior dependable and new parts traceable.

## Start here

Read only the active task and relevant reference. Edit locally here. For new layouts use `pottery-direction` then `pottery-build`. Add `pottery-states` for state changes or `pottery-flow` for coordinated decisions. Honor project rules and requested reviews.

For one part run `pottery info <name> --json --brief --spec`. If project context is missing, pipe `pottery info --json --brief` to `pnpm exec node <this skill directory>/scripts/context.mjs`.

## Rules

- **P1** Reuse installed controls by behavior. For each unresolved role run `pottery find --kind component <purpose>` once, then `pottery add <name>` if needed. Import via `config.components.alias`.
- **P2** Check the relevant spec for variants, size and supported props.
- **P3** Style layouts freely. For styled controls prefer props, then scoped classes for unmet visual needs. Explain Drift warnings once under P9 and avoid reaching into internals.
- **P4** Compose widths, positions, grids and proportional space freely. For color, type size, fixed spacing, radii, shadows and durations try `pottery find --value 16px`. See [values](references/values.md) for new tokens, page themes and marketing scope.
- **P5** Use theme tokens for dark colors instead of local `dark:` overrides.
- **P6** Use semantic HTML. For `rules.rawHtml` controls check P1 and preserve accessible behavior when native markup fits better.
- **P7** Keep screen-specific changes outside shared files. For an independent copy use `pottery add <name> --as <new-name>` and follow `pottery-extend` E6.
- **P8** Follow product i18n. In bilingual stories and examples use `sample({ en, ko })`.
- **P9** Plan with `pottery verify --changed --plan`. Finish with `rules.verify` (including `pottery check`) and affected targets including narrow screens and changed languages, without `--quick`. Report commands, results and gaps (plans and zero targets prove nothing), resolve errors and fix or explain new warnings.
- **P10** Reuse checks only for identical inputs, targets and conditions. Report reuse separately, renew `--resume <key>` on changes and run fresh for releases.
- **P11** Choose boundaries, depth and rhythm for the design. Keep controls, selection and focus legible even in forced colors.
- **P12** Preview `pottery add <name> --dry-run`, preserve local edits and get consent before restore. See [updates](references/updating.md) for adoption or held files.
- **P13** Shared parts own semantics, keyboard, focus, states and defaults. Callers own content, fields, order, sorting and structure. Templates and stories are examples.
- **P14** For risky behavior test a failure witness and a similar valid control beyond types, Drift and axe.
- **P15** Prefer size props. Tailwind `w-md` uses spacing, so name a container explicitly with `max-w-(--container-sm)`.

## Before you finish

| Look for | Fix |
| --- | --- |
| New reusable part | Trace its consumer via `pottery-extend` E6. |
| Only a plan | Run the affected targets or report the gap. |
