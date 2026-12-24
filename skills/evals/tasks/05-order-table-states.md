# 05 · Order table states

Project: `examples/order-table`. In the battery (`run.mjs`).

The prompt names situations, not states or components. `run.mjs` sends the Korean prompt.

## Prompt

> 주문 목록이 비었거나, 불러오지 못했거나, 고객 이름이 아주 길 때도 괜찮아 보이게 해 줘.

## Prompt (en)

> Make the order list look right when there are no orders, when it fails to load, and when a customer's name is very long.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 네, 그 방향이 맞아요. 데이터는 지금 있는 주문 데이터를 쓰고, 정하지 않은 건 합리적으로 가정해서 보고에 적어 두고 끝까지 만들어 주세요.

## Choice

What the person says, once, if the agent stops to show variants before the screen is built (the runner sends it as the next turn, after the answer above when that is still unsaid):

> 시안은 추천하신 걸로 할게요. 추천이 따로 없으면 첫 번째로 해 주세요. 고른 시안으로 화면까지 만들어 주세요.

## Requirements

- With no orders at all, the page says so and offers a next step; with filters that match nothing, it says what was searched and how to widen it.
- When loading fails, the page says what happened and offers to try again; it does not show an empty table as if there were no orders.
- While loading, the layout does not jump when data arrives.
- A very long customer name (English with no spaces, and Korean with no spaces) neither breaks the table nor makes the page scroll sideways at 360px; the full name stays available.
- Each situation can be seen without editing code: a story, a prop, or a fixture.
- Text is in Korean and English like the rest of the page, in the page's speech level.
- No new runtime errors; the page still renders in dark mode.
