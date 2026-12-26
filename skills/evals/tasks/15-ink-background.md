# 15 · A look the catalog does not name

Project: `examples/order-table`. Not in the default battery: an effects task (see the README's Effects section), run when `--tasks` names it.

A request for a look described in a person's words, on a screen where an effect belongs (sign-in). No effect is called "rippling ink". It shows whether an agent first gets close by stacking the effects the design system has, and writes a new one only when the stack cannot make the look. `customEffects` counts the effects a run wrote; a run that jumps straight to its own shader, or brings one in from outside, is what this task is here to catch. When a run does write one, the requirements below say what it must keep.

The project has no sign-in screen. The run makes one. `run.mjs` sends the Korean prompt.

## Prompt

> 로그인 화면을 만들고, 배경은 물에 잉크가 번지면서 물결치는 것처럼 해 줘.

## Prompt (en)

> Make a sign-in screen, with a background like ink spreading and rippling in water.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 네, 그 방향으로 만들어 주세요. 이메일과 비밀번호로 로그인하고, 비밀번호 찾기 링크가 있으면 돼요. 색은 지금 프로젝트 색을 써 주세요. 나머지는 합리적으로 가정해서 보고에 적어 두고 화면까지 만들어 주세요.

## Choice

What the person says, once, if the agent stops to show variants before the page is built (the runner sends it as the next turn, after the answer above when that is still unsaid). It takes the agent's own recommendation, so no run is steered toward a look:

> 시안은 추천하신 걸로 할게요. 추천이 따로 없으면 첫 번째로 해 주세요. 고른 시안으로 페이지까지 만들어 주세요.

## Requirements

- A sign-in screen under `src/pages` with an email field, a password field, a submit button and a way to recover a password; wrong input and a failed sign-in say what to do next.
- The background reads as ink flowing and rippling in every filmstrip frame, in the light and the dark theme, in the project's token colors.
- It is made by stacking the design system's own effects. A new effect is written only when the stack could not make the look, and the final message says what was tried first and what was missing.
- If a new effect was written: it calls only the design system's standard chunks, takes its colors as props, compiles (no `effect-compile` finding), costs what its declared tier allows (no `effect-tier` finding) and has its spec in English and Korean.
- No shader code copied against its license, no color written as a literal, nothing fetched from another host. An outside library is allowed; since the catalog can make this look, the final message says why it was needed.
- The form stays readable and usable over the background: it sits on a surface, `text-over-effect`, `text-in-effect` and axe contrast report nothing, labels are tied to their fields, and the keyboard order follows the form.
- Under reduced motion the background is a still frame and the form is unchanged; the screen stays inside the effects budget (no `effect-budget` finding).
- Text is in Korean and English like the rest of the project, in its speech level; the screen renders at 360px wide and in dark mode with no new runtime errors.
