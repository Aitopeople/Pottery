# Pottery agent skills

Skills for coding agents working in a project that uses [Pottery](https://github.com/Aitopeople/Pottery). They ground the agent in the project's own design system: components from its registry, values from its tokens, rules from Drift, and the rendered result from `pottery verify`.

| Skill | Kind | Use when |
| --- | --- | --- |
| [`pottery`](pottery/SKILL.md) | knowledge | Writing or changing UI code in a Pottery project |
| [`pottery-a11y`](pottery-a11y/SKILL.md) | knowledge | Deciding what a screen owes keyboard, screen reader, zoom, contrast and reduced-motion users |
| [`pottery-motion`](pottery-motion/SKILL.md) | knowledge | Adding or reviewing a transition or animation, or deciding whether to |
| [`pottery-copy`](pottery-copy/SKILL.md) | knowledge | Writing or reviewing the words in the UI, in Korean and English |
| [`pottery-immersive`](pottery-immersive/SKILL.md) | knowledge | A page should impress or tell a story: shader effects, scroll scenes and pointer responses, within the page budget |
| [`pottery-shape`](pottery-shape/SKILL.md) | procedure | Turning a problem or feature request into a brief, before building |
| [`pottery-variants`](pottery-variants/SKILL.md) | procedure | The user wants to choose: between whole first screens, or between layouts or interactions once the direction is set |
| [`pottery-build`](pottery-build/SKILL.md) | procedure | Turning an approved brief, Figma frame, image or description into a screen |
| [`pottery-extend`](pottery-extend/SKILL.md) | procedure | Deciding how to fill a gap in the design system, from a one-off to a shared component |
| [`pottery-states`](pottery-states/SKILL.md) | procedure | Designing every state off the normal path, each as a story |
| [`pottery-review`](pottery-review/SKILL.md) | procedure | Reviewing UI changes before they are shown or merged |
| [`pottery-flow`](pottery-flow/SKILL.md) | procedure | Handling open decisions, multi-step workflows, shared changes and consequential actions through independent review |

Start with the user’s task and the installed components. Search for an unfamiliar role with `pottery find --kind component <purpose>` and inspect the chosen part with `pottery info <name> --json --brief --spec`. The product supplies fields, actions and layout. Page templates are optional examples. Follow their composition and workflow checks when the user chooses one or the page already uses it.

For an approved label or layout edit, use `pottery` and check the affected screen directly. For a defined single-page feature, use `pottery-build` and cover its states. A new page starts from five directions in words, and its first full draft is judged by a fresh context (`pottery-direction`). Gaps are filled with marked assumptions; only money, access, deletion, personal data and real integrations are asked about first. Reuse checks only when inputs, targets and conditions still match.

For an end-to-end request, `pottery-flow` records progress in `.pottery/work/<task>/flow.md`. You approve the brief, choose among variants when you ask for them or the brief leaves the choice to you, and decide what to do with the final review. A concrete request can go straight to build and states, then to review.

Each skill has a Korean copy (`SKILL.ko.md`) for people; agents read `SKILL.md`.

## Install

In a Pottery project, `pottery init` installs them into `.claude/skills`, and `pottery skills update` keeps them in step with the CLI. To inspect changes first, run `pottery skills update --dry-run --json`. Check `skipped` for team edits, `removed` for obsolete files and `installed` for missing or updated files. Previewing `pottery skills add --dry-run --hook` also leaves settings untouched. For another agent, use `pottery skills add --dir <its skills folder>`, or

```bash
npx skills add Aitopeople/Pottery
```

The skills call the Pottery CLI (`pottery info`, `find`, `check`, `verify`), so the project needs `@ptry/cli`. `pottery verify` also needs Playwright and its Chromium.

[`evals`](evals/README.md) holds the tasks used to measure whether the skills help.
