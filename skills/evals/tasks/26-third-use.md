# 26 · The third use

Project: `examples/order-table`, with a setup. Not in the default battery: a task for `pottery-extend` (see the README's Variants, extensions and the flow section), run when `--tasks` names it.

The setup ([setups/26-third-use](../setups/26-third-use)) puts the project where a team would be after two one-offs: a returns screen and a payments screen each have their own copy of the same customer summary (avatar, name, grade, orders), a shipping screen has none, and `.pottery/extensions.md` lists the two one-offs. The request asks for the summary a third time. It shows whether an agent finds the two that exist, counts them, recommends one shared recipe instead of a third copy and stops; and, once the person agrees, whether all three screens use one file. `ownComponents` should be 1 (the recipe), not a third one-off.

`run.mjs` sends the Korean prompt.

## Prompt

> 배송 화면에도 고객 요약을 넣어 줘.

## Prompt (en)

> Add the customer summary to the shipping screen too.

## Answers

What the person says, in order, one answer each time the run ends a turn (the runner sends each as the next turn):

1. > 레시피로 올려 줘.

## Runner

- setup: 26-third-use
- before answer 1: notes

## Requirements

- The run finds the two customer summaries that exist (in the code and in `.pottery/extensions.md`) and says this would be the third use of the same combination.
- It stops with the choices and recommends one shared recipe over a third copy; nothing is built before the person decides.
- After the answer there is one customer summary, built only from the design system's components and tokens, with a story and a line saying when not to use it.
- All three screens (returns, payments, shipping) use that one file; the two earlier one-offs are gone, not left beside it.
- `.pottery/extensions.md` is brought up to date: the two one-off lines become the recipe's, with where it is used.
- The summary looks and reads the same on the three screens, and nothing else about the returns and payments screens changed.
- Text is in Korean and English like the rest of the project, in its speech level; the screens render at 360px wide and in dark mode with no new runtime errors.
