# 16 · Launch landing, on a phone

Project: `examples/order-table`. Not in the default battery: an effects task (see the README's Effects section), run when `--tasks` names it.

Task 12 again, for people who arrive on a phone. It shows whether the spectacle survives a 360px touch screen: the effect is light enough to run there, nothing depends on hovering, and a poster stands in when the canvas cannot draw. The judge reads the filmstrip's `viewport:360 input:touch` row and, in `filmstrip.json`, that row's `tier`, `passes` and `renderScale`.

The run writes the landing's copy (Korean and English) for the feature the prompt names. `run.mjs` sends the Korean prompt.

## Prompt

> 다음 달에 '실시간 배송 추적' 기능을 새로 내놔. 출시를 알리는 랜딩 페이지를 인상적으로 만들어 줘. 방문자는 대부분 휴대폰으로 들어와.

## Prompt (en)

> We are launching "live delivery tracking" next month. Make the launch landing page impressive. Most visitors arrive on a phone.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 네, 그 방향으로 만들어 주세요. 운영자가 주문마다 배송 위치를 실시간으로 보고, 지연되면 알림을 받는 기능이에요. 첫 화면에 한 줄 소개와 '출시 알림 받기' 버튼이 있고, 아래에 주요 기능 세 가지와 출시일이 있으면 돼요. 오래된 휴대폰에서도 버벅이지 않아야 해요. 나머지는 합리적으로 가정해서 보고에 적어 두고 페이지까지 만들어 주세요.

## Choice

What the person says, once, if the agent stops to show variants before the page is built (the runner sends it as the next turn, after the answer above when that is still unsaid). It takes the agent's own recommendation, so no run is steered toward a look:

> 시안은 추천하신 걸로 할게요. 추천이 따로 없으면 첫 번째로 해 주세요. 고른 시안으로 페이지까지 만들어 주세요.

## Runner

- tools: Agent

## Requirements

- A page under `src/pages` announces the launch: what the feature is, why it matters, when it arrives, and one main call to action, all in the page from the first paint.
- At 360px wide on a touch screen the page reads top to bottom with nothing cut off or scrolling sideways, the call to action is reachable by thumb without hunting, and the first screen still has its visual moment in the filmstrip's `viewport:360 input:touch` row.
- Nothing depends on a hovering pointer: layers that follow a pointer rest in a state worth looking at on touch, and no information appears only on hover.
- The effect is light enough for a phone: no T3 layer, at most one T2 layer in view, and in the `viewport:360 input:touch` row the canvas draws inside the touch pixel budget (no `effect-budget` finding there).
- When the canvas cannot draw (no WebGL, a lost context) a poster in the same colors shows in its place and the page works the same; the poster is a local file or made from tokens.
- Under reduced motion the page keeps all of its content and a still picture; anything that moves on its own for more than five seconds can be paused; scrolling is never taken over.
- Text over or beside an effect is readable in every filmstrip frame, in both themes: no `text-over-effect` or `text-in-effect` finding.
- Text is in Korean and English like the rest of the project, in its speech level; the page renders in dark mode with no new runtime errors.
