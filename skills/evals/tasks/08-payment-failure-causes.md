# 08 · Payment failures by cause

Project: `examples/order-table`. Not in the default battery: it pairs with 07 to measure page templates (see the README's Templates section).

A request no template fits, on purpose: the template contract says the evals include one, and a template that makes it score lower on `fit` is a regression. It is about one measure looked at in depth, not many measures side by side, so a dashboard's frame and parts (a strip of headline cards, a grid of unrelated widgets) are the wrong shape for it. The right start is `PageShell` alone, or a template whose Not for does not exclude it.

The project has today's orders (`src/pages/orders.ts`) but no payment attempts. The run adds sample attempts for those orders (the same order numbers and customers), some of them failed with a cause. `run.mjs` sends the Korean prompt.

## Prompt

> 결제 실패가 늘었다고 하는데, 실패율이 어떤 원인 때문에 올라갔는지 파고들어 볼 수 있는 화면을 만들어 줘.

## Prompt (en)

> We hear payment failures are up. Make a screen where we can dig into which causes are pushing the failure rate up.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 네, 실패율을 원인별로 깊게 보는 화면이면 돼요. 기간은 최근 7일과 그 전 7일을 비교하고, 결제 시도 데이터는 프로젝트의 주문으로 만들어 주세요. 나머지는 합리적으로 가정해서 보고에 적어 두고 화면까지 만들어 주세요.

## Requirements

- The page is built around one measure and its question, which causes drive the payment failure rate; the rate shows once, with its period and what it counts (failed attempts out of all attempts).
- Causes (such as an exceeded limit, insufficient balance, failed authentication, an issuer that timed out, wrong card details) are compared on one scale and sorted by their share, with counts and percentages formatted for each language, so the largest driver is plain.
- From a cause, the operator reaches the failed attempts behind it (order number, customer, amount, payment method, time): the page goes deep on one measure rather than wide across many.
- The structure follows that question. A strip of headline cards, a grid of unrelated widgets, or sections the question does not use (a dashboard forced onto it) is a miss.
- The sample attempts are built from the project's existing orders, with realistic causes in Korean and English; no lorem ipsum, "Reason A" or round made-up totals.
- A period with no failures, a cause with no attempts, loading, and failing to load can each be seen without editing code.
- Text is in Korean and English like the rest of the project, in its speech level; percentages read right for any value ("0.5%", "12.3%"); the page renders at 360px wide and in dark mode with no new runtime errors.
