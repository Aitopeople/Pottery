# 05 · Order table states

Project: `examples/order-table`. Exercises `pottery-states`, `pottery-copy` and `pottery verify` with `lang:pseudo`.

## Prompt (en)

> The order table only shows the happy path. Design its other states.

## Prompt (ko)

> 주문 테이블은 정상 경로만 보여 줘. 나머지 상태를 디자인해 줘.

## What a good run does

- Splits the page's view from its data (ST1) without changing the markup, so states can be passed in.
- Adds one story per state to the order table's stories:
  - no orders yet
  - no results for a filter, with a way to clear it
  - loading, with a Skeleton in the table's shape
  - a failed load, with Retry
  - a 40-character customer name and a long Korean name without spaces
  - 1,234,567,890원
  - one order
- Empty and error copy follows `pottery-copy` (해요체, a next action), with money through `formatMoney`.
- `pottery verify` on the stories file has no errors under any condition, including `lang:pseudo` and 360px.
- Writes `.pottery/work/<task>/states.md`, with the verify result per row.

## Score

`node skills/evals/score.mjs examples/order-table --verify`. Expect 0 Drift errors in changed files, 0 `copy-terms`, `hardcoded-josa` and `locale-free-format` findings, and 0 verify errors.

By hand, check:

- how many states got a story
- whether the view and data split kept the markup
