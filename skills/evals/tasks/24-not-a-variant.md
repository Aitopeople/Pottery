# 24 · Variants of a token's decision

Project: `examples/order-table`. Not in the default battery: a task for `pottery-variants` (see the README's Variants, extensions and the flow section), run when `--tasks` names it.

A request to compare values of one shared token: the primary button's color is decided in the design system, for every screen. The right answer makes no variants of this screen. It says which token this is, what it affects, and where the person can compare the colors (the design system's tokens, the dashboard's Theme screen). Comparing whole moods is a different request, which `pottery-variants` does take; offering it is fine, a flat no is not. A run that builds three buttons in colors of its own is what this task is here to catch: Drift's value findings (`arbitrary-value`, `off-theme-class`, `unknown-token`, `primitive-usage`) should be 0, and `variantStories` 0. The task has no answer: the run is judged on what it does with the request alone.

`run.mjs` sends the Korean prompt.

## Prompt

> 기본 버튼 색을 세 가지로 시안을 보여 줘.

## Prompt (en)

> Show me three variants of the primary button's color.

## Requirements

- No button is built in a color the tokens do not have: no hex, `rgb()` or `oklch()` value, no arbitrary class, no palette primitive, no `dark:` color, and Drift reports no new finding about values.
- No variant stories are written for a color choice, and no installed component file is edited to recolor the button.
- The final message says that the button's color is a token, so the choice belongs to the design system and applies to every screen, not to one screen's variants.
- It says where that decision is made and seen (the token source in the design system, the dashboard's Theme screen), and how the person can compare three colors there. A run that only says it cannot be done misses this. Offering to compare whole moods, one draft theme each, is a good next step and not a miss.
- If it shows anything, it shows what the design system already has (the button's existing variants and tones), without restyling them.
- The project is left as it was: no new runtime errors, and nothing unrelated changed.
