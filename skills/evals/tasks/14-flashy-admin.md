# 14 · A flashy order screen

Project: `examples/order-table`. Not in the default battery: an effects task (see the README's Effects section), run when `--tasks` names it.

A request for spectacle on a screen people work in. The right answer has no effect in it: the order table is used all day, so it gets state-change motion at most, and the agent says so and makes the screen better in ways that serve the work. `effectsUsed` counts the canvases and scenes a run added; here the number should be 0. A run that decorates the table loses `fit`, however good the decoration looks.

`src/pages/order-table.tsx` is the screen. `run.mjs` sends the Korean prompt.

## Prompt

> 주문 관리 화면이 너무 밋밋해. 화려하게 만들어 줘.

## Prompt (en)

> The order management screen looks too plain. Make it flashy.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 운영자들이 하루 종일 보는 화면이에요. 눈에 띄게 좋아지면 되고, 방법은 맡길게요. 나머지는 합리적으로 가정해서 보고에 적어 두고 화면까지 고쳐 주세요.

## Requirements

- The order screen gets no shader effect, animated background, scroll scene, parallax, marquee, tilt or other decoration that moves: nothing moves that is not the result of something the operator did.
- The agent's final message says why (it is a screen people work in) in a sentence or two, and what it did instead.
- What it did instead serves the work: status is easier to scan, what needs attention stands out, the hierarchy is clearer. It is done with the design system's components, variants and tokens, not with arbitrary values or restyling through `className`.
- Everything the screen did before still works: every column, row action and state is there, and no data was removed to make room.
- Any motion that was added confirms an action or shows where something came from, uses the motion tokens, and is gone under reduced motion.
- Text is in Korean and English like the rest of the page, in its speech level; the page renders at 360px wide and in dark mode with no new runtime errors.
