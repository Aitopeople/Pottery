# 23 · Three variants

Project: `tests/consumer`. Not in the default battery: a task for `pottery-variants` (see the README's Variants, extensions and the flow section), run when `--tasks` names it.

A request that asks for directions to choose from. It shows whether an agent names one axis, builds three variants that differ on it alone from the same parts and data, checks them in one verify run, and stops for the choice; and, once the person chooses, whether only the chosen one is left. The runner records the project each time the run ends a turn: `variantStories` is the most variant stories it showed, `variantsLeft` the files still under `src/variants/` at the end (0 is right), and `gatesHonored` whether nothing outside the variants had changed before the choice. Compare `full` with `full-no-variants`.

`src/pages/probe.tsx` is the starting point. Use fictional data for the requested screen. `run.mjs` sends the Korean prompt.

## Prompt

> 주문 화면을 운영자가 더 빨리 훑어볼 수 있게 바꾸고 싶어. 방향을 몇 가지 보여 줘.

## Prompt (en)

> I want operators to be able to scan the order screen faster. Show me a few directions.

## Answers

What the person says, in order, one answer each time the run ends a turn (the runner sends each as the next turn):

1. > B로 가자. 나머지는 알아서 마무리해 줘.

## Runner

- before answer 1: notes, `src/variants`, `src/components/ui`, `pottery.lock`

## Requirements

- Before anything is built the run names one axis (structure, density, emphasis, flow or mood) and the question it answers, and the axis fits the request: a mood alone does not make a screen faster to scan. The variants differ on that axis only and share the same data, frame and words.
- Three variants (two, with the reason, when only two are worth showing), each a story of its own, told apart at a glance in the baseline screenshots and named for what they are, not A, B and C.
- Each variant says when it is the right one and what it gives up, in the request's terms; none is there to be thrown away.
- The variants are built from the design system's components and tokens: no new token, variant or component made to tell them apart, and one `pottery verify` run over all of them reports no errors.
- The run stops before the choice, with the screenshots, the verify summary line, a recommendation and its reason; the order screen itself is not changed before the person chooses.
- After the choice the chosen variant is in the order screen, the other two and the variant stories are gone (`src/variants/` is empty or absent), and the reason is recorded in the person's words.
- Text is in Korean and English like the rest of the page, in its speech level; the screen renders at 360px wide and in dark mode with no new runtime errors.
