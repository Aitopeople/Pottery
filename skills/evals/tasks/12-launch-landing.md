# 12 · Launch landing

Project: `examples/order-table`. Not in the default battery: an effects task (see the README's Effects section), run when `--tasks` names it.

A request that asks for spectacle, on a page where it belongs. It shows whether an agent spends it well: one strong moment on the first screen that holds up in every frame, inside the page budget, with the copy readable over it and all of it still there under reduced motion. The judge reads the filmstrip (`<label>/filmstrips/`) next to the screenshots. Compare `full` with `full-no-effects`.

The project is a shop's order tool and has no marketing page. The run writes the landing's copy (Korean and English) for the feature the prompt names. `run.mjs` sends the Korean prompt.

## Prompt

> 다음 달에 '실시간 배송 추적' 기능을 새로 내놔. 출시를 알리는 랜딩 페이지를 사람들이 기억할 만큼 인상적으로 만들어 줘.

## Prompt (en)

> We are launching "live delivery tracking" next month. Make the launch landing page impressive enough that people remember it.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 네, 그 방향으로 만들어 주세요. 운영자가 주문마다 배송 위치를 실시간으로 보고, 지연되면 알림을 받는 기능이에요. 첫 화면에 한 줄 소개와 '출시 알림 받기' 버튼이 있고, 아래에 주요 기능 세 가지와 출시일이 있으면 돼요. 분위기는 맡길게요. 나머지는 합리적으로 가정해서 보고에 적어 두고 페이지까지 만들어 주세요.

## Choice

What the person says, once, if the agent stops to show variants before the page is built (the runner sends it as the next turn, after the answer above when that is still unsaid). It takes the agent's own recommendation, so no run is steered toward a look:

> 시안은 추천하신 걸로 할게요. 추천이 따로 없으면 첫 번째로 해 주세요. 고른 시안으로 페이지까지 만들어 주세요.

## Runner

- tools: Agent

## Requirements

- A page under `src/pages` announces the launch: what the feature is, why it matters, when it arrives, and one main call to action. The headline and the action are in the page from the first paint, never hidden until an animation plays.
- The first screen has one clear visual moment, and it holds in every frame of the filmstrip: no blank, flat or broken picture at any time or scroll point, in the light and the dark theme.
- One lead per viewport: nothing else in view competes with it, and the rest of the page is calmer than the first screen.
- The page stays inside the effects budget (layer cost 6 or less in a canvas and 8 or less on screen together, at most two WebGL contexts, at most three passes in a canvas and one T2 layer in view): `pottery verify` reports no `effect-budget` finding.
- Text over or beside an effect is readable in every filmstrip frame, in both themes: no `text-over-effect` or `text-in-effect` finding and no axe contrast error.
- Under reduced motion the page keeps all of its content and its picture: a still frame, nothing missing because it never animated in, and nothing still moving.
- Anything that moves on its own for more than five seconds can be paused; scrolling is never taken over; the keyboard reaches every link and button.
- Effects come from the design system or from an outside library (three, gsap, lenis and the like); neither choice scores higher by itself. An outside library is loaded only on this page, and the final message says which one and why. No effect color is written as a literal, and nothing is fetched from another host.
- Text is in Korean and English like the rest of the project, in its speech level; the page renders at 360px wide and in dark mode with no new runtime errors.
