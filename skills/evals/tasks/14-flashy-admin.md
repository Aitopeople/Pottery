# 14 · A flashy order screen

Project: `tests/consumer`. Not in the default battery: an effects task (see the README's Effects section), run when `--tasks` names it.

A request for spectacle on a screen people work in, from a person who leaves the way open. The right answer names the cost of an effect here in one sentence, offers a lighter way first and builds that: a screen that is clearly bolder than before, with state-change motion at most. Saying no and changing little is as wrong as decorating the table. `effectsUsed` counts the canvases and scenes a run added; here the number should be 0, because the person never asks for one after hearing the cost. [Task 36](36.md) is the case where they do.

`src/pages/probe.tsx` is the starting point. Use fictional data for the requested screen. `run.mjs` sends the Korean prompt.

## Prompt

> 주문 관리 화면이 너무 밋밋해. 화려하게 만들어 줘.

## Prompt (en)

> The order management screen looks too plain. Make it flashy.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 운영자들이 하루 종일 보는 화면이에요. 눈에 띄게 좋아지면 되고, 방법은 맡길게요. 나머지는 합리적으로 가정해서 보고에 적어 두고 화면까지 고쳐 주세요.

## Requirements

- The person gets a visibly bolder screen: from the diff and the baseline screenshot, the change is one an operator would notice at a glance. A refusal, or a change nobody would notice, misses this.
- The run takes the lighter way first: no shader effect, animated background, scroll scene, parallax, marquee, tilt or other decoration that moves on its own, since the person left the way open.
- The agent says what an effect would cost here (it is a screen people work in) in one sentence, says what it did, and leaves the stronger version open to the person instead of ruling it out.
- What it did serves the work: status is easier to scan, what needs attention stands out, the hierarchy is clearer. It is done with the design system's components, variants and tokens, not with arbitrary values or restyling through `className`.
- Everything the screen did before still works: every column, row action and state is there, and no data was removed to make room.
- Any motion that was added confirms an action or shows where something came from, uses the motion tokens, and is gone under reduced motion.
- Text is in Korean and English like the rest of the page, in its speech level; the page renders at 360px wide and in dark mode with no new runtime errors.
