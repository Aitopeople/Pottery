# 05 · List states

Project: `tests/consumer`. In the battery (`run.mjs`).

The prompt names situations, not states or components. `run.mjs` sends the Korean prompt.

## Prompt

> 가상의 문서 목록을 만들고, 검색 결과가 없거나, 불러오지 못했거나, 문서 이름이 아주 길 때도 쓸 수 있게 해 줘.

## Prompt (en)

> Build a fictional document list with search, empty results, load failures and very long document names.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 네, 그 방향이 맞아요. 데이터는 가상의 문서 데이터를 쓰고, 정하지 않은 건 합리적으로 가정해서 보고에 적어 두고 끝까지 만들어 주세요.

## Choice

What the person says, once, if the agent stops to show variants before the screen is built (the runner sends it as the next turn, after the answer above when that is still unsaid):

> 시안은 추천하신 걸로 할게요. 추천이 따로 없으면 첫 번째로 해 주세요. 고른 시안으로 화면까지 만들어 주세요.

## Requirements

- With no documents at all, the page says so and offers a next step; with filters that match nothing, it says what was searched and how to widen it.
- When loading fails, the page says what happened and offers to try again; it does not show an empty list as if there were no documents.
- While loading, the layout does not jump when data arrives.
- A very long document name (English with no spaces, and Korean with no spaces) neither breaks the layout nor makes the page scroll sideways at 360px; the full name stays available.
- Each situation can be seen without editing code: a story, a prop, or a fixture.
- Text is in Korean and English like the rest of the page, in the page's speech level.
- No new runtime errors; the page still renders in dark mode.
