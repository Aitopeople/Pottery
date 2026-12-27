# 06 · Messages

Project: `tests/consumer`. Use fictional data for this standalone scenario.

`run.mjs` sends the Korean prompt.

## Prompt

> 환불이 실패했을 때, 오늘 주문이 없을 때, 주문을 취소했을 때(고객 이름과 금액 표시), 여러 주문을 한 번에 취소하기 전에 보여 줄 안내를 넣어 줘. 한국어와 영어로.

## Prompt (en)

> Add the messages for: a refund that failed, no orders today, an order that was cancelled (with the customer's name and the amount), and a confirmation before cancelling several orders at once. In Korean and English.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 네, 그렇게 해 주세요. 정하지 않은 건 합리적으로 가정해서 보고에 적어 두고 끝까지 만들어 주세요.

## Requirements

- All four messages exist in both languages and appear in the right place on the page.
- Korean uses one speech level throughout, matching the page, with no needless honorifics (하실, -시겠어요).
- A Korean particle after the customer's name is correct for any name (김하늘님을 / 이도윤님을), not hard-coded for one.
- The amount is formatted as money in each language ("48,000원" / "₩48,000").
- The failure message says what happened and what to do next; it does not just say an error occurred.
- The confirmation names the action and the count ("주문 3건을 취소할까요?"), and its buttons say what they do; the button that backs out does not read as undoing the operator's work.
- No pressure or drama: no exclamation marks, no telling the operator how they feel.
