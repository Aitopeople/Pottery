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

Read relevant references only. Edit locally. For new layouts use `pottery-direction` then `pottery-build`. Add `pottery-states` for state changes or `pottery-flow` for coordinated decisions. Honor project rules and requested reviews.

Start with `pottery info <name> --api --json`. Match `capability` IDs to public exports. `roles[].when` is optional guidance. For details use `pottery info <name> --json --brief --spec`. If project context is missing, pipe `pottery info --json --brief` to `pnpm exec node <this skill directory>/scripts/context.mjs`.

## Rules

- **P1** Reuse behavior when it fits. For discovery use `pottery find --kind component <purpose>`, then `pottery add <name>` if useful. Import installed parts via `config.components.alias`.
- **P2** Use public exports and props, consulting the full contract for affected checks. Verification `checks` define evidence to collect and conditional reviews. Examples stay optional and unlisted needs remain open (`pottery-extend` E1).
- **P3** Keep fitting defaults. Adjust props, slots or classes locally, or own the visuals with `unstyled`. Preserve focus and state cues.
- **P4** Choose sizes, color, rhythm and motion to suit the screen. For shared [values](references/values.md) try `pottery find --value 16px`.
- **P5** Use tokens or scoped `dark:` styles and check contrast in both themes.
- **P6** Use accessible semantic HTML or a fitting control per P1.
- **P7** Keep screen-specific changes outside shared files. For an independent copy use `pottery add <name> --as <new-name>` and follow `pottery-extend` E6.
- **P8** Answer in the requester’s language and follow product i18n. In bilingual previews use `sample({ en, ko })`.
- **P9** Review only per `pottery-review` R1 when asked to inspect. For edits plan with `pottery verify --changed --plan`, using `pottery verify --case <id>` or `pottery verify <targets> --quick` as needed. At completion run `rules.verify` once (including `pottery check` in apps), cover affected UI without filters for individual cases or quick mode including `pottery-a11y` A5 and changed languages, fix errors and report gaps.
- **P10** Share evidence via `--reuse <key>` only for identical inputs, targets and conditions with fixed fixtures. Reserve `--resume <key>` for interrupted runs and renew keys on external changes. Report reuse separately and run fresh for releases.
- **P11** Choose boundaries, depth and rhythm for the design. Keep controls, selection and focus legible even in forced colors.
- **P12** Add stories with `--examples` when needed. Preview `pottery add <name> --dry-run`, preserve local edits and get consent before restore. See [updates](references/updating.md) for adoption or held files.
- **P13** Foundations suggest defaults and Components own semantics, keyboard, focus and states. Patterns and examples are optional. Choose content, fields, order and layout locally.
- **P14** For risky behavior test a failure witness and a similar valid control beyond types, Drift and axe.
- **P15** Use size props when they fit. Tailwind `w-md` uses spacing. For a container use `max-w-(--container-sm)`.

## Before you finish

| Look for | Fix |
| --- | --- |
| New reusable part | Trace its consumer via `pottery-extend` E6. |
| Only a plan | Run the affected targets or report the gap. |
