# Pottery agent skills

Skills for coding agents working in a project that uses [Pottery](https://github.com/Aitopeople/Pottery). They ground the agent in the project's own design system: components from its registry, values from its tokens, rules from Drift, and the rendered result from `pottery verify`.

Use [Foundations](../design-system/FOUNDATIONS.md) for shared defaults, Components for behavior and [Patterns](../docs/composition.md) to consider related choices. In a configured app try `pottery find --kind component "차트 범례" --json` and `pottery info chart --json --brief --spec --lang ko`. Follow the matching capability, check relevant evidence and compose your own screen. English skill sources serve both languages.

| Skill | Kind | Use when |
| --- | --- | --- |
| [`pottery`](pottery/SKILL.md) | knowledge | Writing or changing UI code in a Pottery project |
| [`pottery-a11y`](pottery-a11y/SKILL.md) | knowledge | Deciding what a screen owes keyboard, screen reader, zoom, contrast and reduced-motion users |
| [`pottery-motion`](pottery-motion/SKILL.md) | knowledge | Adding or reviewing a transition or animation, or deciding whether to |
| [`pottery-copy`](pottery-copy/SKILL.md) | knowledge | Writing or reviewing the words in the UI, in Korean and English |
| [`pottery-immersive`](pottery-immersive/SKILL.md) | knowledge | A page should impress or tell a story: shader effects, scroll scenes and pointer responses, within the page budget |
| [`pottery-shape`](pottery-shape/SKILL.md) | procedure | Turning a problem or feature request into a brief, before building |
| [`pottery-direction`](pottery-direction/SKILL.md) | knowledge | Choosing the composition of a new page or reconsidering a layout before selecting effects |
| [`pottery-variants`](pottery-variants/SKILL.md) | procedure | The user wants to choose: between whole first screens, or between layouts or interactions once the direction is set |
| [`pottery-build`](pottery-build/SKILL.md) | procedure | Turning an approved brief, Figma frame, image or description into a screen |
| [`pottery-extend`](pottery-extend/SKILL.md) | procedure | Deciding how to fill a gap in the design system, from a one-off to a shared component |
| [`pottery-states`](pottery-states/SKILL.md) | procedure | Handling meaningful state changes and deciding which behaviors need repeatable checks |
| [`pottery-review`](pottery-review/SKILL.md) | procedure | Reviewing UI changes before they are shown or merged |
| [`pottery-flow`](pottery-flow/SKILL.md) | procedure | Handling open decisions, multi-step workflows, shared changes and consequential actions through independent review |

Start with [pottery](pottery/SKILL.md#start-here). For a local edit, check the changed screen directly. For a new page, use [direction](pottery-direction/SKILL.md) before picking parts. For a multi-step task, [flow](pottery-flow/SKILL.md) identifies the current stage. Open the relevant procedure as you reach it.

Each skill uses one English `SKILL.md`. Answer in the user’s language. Start from capabilities, test guarantees with verification cases and use examples only when useful.

## Install

In a Pottery project, `pottery init` installs them into `.claude/skills`, and `pottery skills update` keeps them in step with the CLI. To inspect changes first, run `pottery skills update --dry-run --json`. Check `skipped` for team edits, `removed` for obsolete files and `installed` for missing or updated files. Previewing `pottery skills add --dry-run --hook` also leaves settings untouched. For another agent, use `pottery skills add --dir <its skills folder>`, or

```bash
npx skills add Aitopeople/Pottery
```

The skills call the Pottery CLI (`pottery info`, `find`, `check`, `verify`), so the project needs `@ptry/cli`. `pottery verify` also needs Playwright and its Chromium.

[`evals`](evals/README.md) holds the tasks used to measure whether the skills help.
