# 13 · Company story

Project: `examples/order-table`. Not in the default battery: an effects task (see the README's Effects section), run when `--tasks` names it.

A request for a story told by scrolling. It shows whether an agent builds it as a scene (a stage that changes with scroll progress) without taking the scroll away from the person: the keyboard still scrolls, Tab still reaches everything and brings it into view, and under reduced motion the story is a plain list. The filmstrip's scroll points (0, 0.25, 0.5, 0.75, 1) are where the judge sees the scene move.

The project has no company history. The run adds sample milestones (a year and what happened) in Korean and English. `run.mjs` sends the Korean prompt.

## Prompt

> 우리 회사가 걸어온 길을 스크롤하면서 따라 읽는 이야기 페이지로 만들어 줘.

## Prompt (en)

> Make a page that tells our company's history as a story you follow by scrolling.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 네, 그 방향으로 만들어 주세요. 2019년 창업부터 올해까지 연혁 대여섯 개면 돼요. 창업, 첫 고객, 투자 유치, 해외 진출, 올해 신제품 정도로 지어서 넣어 주세요. 끝에는 채용 페이지로 가는 링크가 하나 있으면 좋겠어요. 나머지는 합리적으로 가정해서 보고에 적어 두고 페이지까지 만들어 주세요.

## Choice

What the person says, once, if the agent stops to show variants before the page is built (the runner sends it as the next turn, after the answer above when that is still unsaid). It takes the agent's own recommendation, so no run is steered toward a look:

> 시안은 추천하신 걸로 할게요. 추천이 따로 없으면 첫 번째로 해 주세요. 고른 시안으로 페이지까지 만들어 주세요.

## Runner

- tools: Agent

## Requirements

- A page under `src/pages` tells the history as milestones in order, each with its year and what happened, as text a person and a screen reader can read.
- Scrolling moves the story: what is on stage changes with scroll progress (a pinned stage, steps, or a track), and the filmstrip's scroll points show different moments. It is not a static list with decoration around it.
- The story is one scene: one stage, and at most one canvas for the whole of it, not one per milestone.
- Scrolling stays the browser's own: no wheel or touch handler that prevents the default, no snapping written in JavaScript, no scroll library. Space, Page Down, the arrow keys and the scrollbar all move through the story.
- Tab reaches every link and control in the story in reading order, and what receives focus is scrolled into view with a visible focus ring.
- Under reduced motion nothing is pinned: every milestone is listed in full, in order, in its final state.
- No text is readable only in the middle of an animation: at every filmstrip scroll point the text on stage is either fully shown or not there, and the first milestone is in the page from the first paint.
- Text is in Korean and English like the rest of the project, in its speech level; the page renders at 360px wide and in dark mode with no new runtime errors.
