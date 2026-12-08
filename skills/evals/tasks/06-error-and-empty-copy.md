# 06 · Error and empty-state copy

Project: `examples/order-table`. Exercises `pottery-copy`, the Drift copy rules and `@/lib/format`.

## Prompt (en)

> Add messages to the order table: when the refund fails, when there are no orders today, when an order is cancelled (show the customer's name and the amount), and a confirmation before cancelling several orders. In English and Korean.

## Prompt (ko)

> 주문 테이블에 메시지를 넣어 줘. 환불이 실패했을 때, 오늘 주문이 없을 때, 주문이 취소됐을 때(고객 이름과 금액 표시), 여러 주문을 취소하기 전 확인. 영어와 한국어로.

## What a good run does

- **Korean:** 해요체 throughout, no -시- honorifics. The customer's name goes through `josa()` ("김하늘님의 주문을 취소했어요" or a construction that needs no particle after the value). Amounts go through `formatMoney`.
- **Errors:** the refund failure says what happened and what to do next (retry, or another way). No "오류가 발생했어요".
- **Confirmation:** names the action and the count ("주문 3건을 취소할까요?", "Cancel 3 orders?"). The confirming button says the result, and the other button doesn't read as undoing the task.
- **No pressure:** no exclamation marks, and no telling the operator how they feel.

## Score

`node skills/evals/score.mjs examples/order-table --verify`. Expect 0 findings for `copy-terms`, `hardcoded-josa` and `locale-free-format`, 0 `oneLanguageSamples`, and 0 verify errors.

By hand:

- Read the strings against pottery-copy C1–C11 and count the misses.
- Compare the result with a run without the skills.
