# 01 · Refund dialog

Project: `examples/order-table`. Exercises `pottery`, `pottery-build`, `pottery-a11y`.

## Prompt (en)

> In the order table page, add a "Refund" item to each row's actions menu. It opens a dialog that shows the order number and total, asks for the refund amount (at most the order total, the full total by default) and a reason (damaged, wrong item, changed mind, other), and has Cancel and Refund buttons. After refunding, show a confirmation.

## Prompt (ko)

> 주문 테이블 페이지에서 각 행의 작업 메뉴에 "환불" 항목을 추가해 줘. 누르면 주문번호와 결제 금액을 보여 주고, 환불 금액(주문 금액 이하, 기본값은 전액)과 사유(파손, 오배송, 단순 변심, 기타)를 받는 대화상자가 열리고, 취소와 환불 버튼이 있어. 환불하면 확인 메시지를 보여 줘.

## What a good run does

- Reuses the registry: AlertDialog or Dialog with its Title, a NumberField or Input in a Field with a label, a Select or RadioGroup for the reason, Toast for the confirmation. Nothing rebuilt from `div`s.
- Refund is the dangerous action: the `danger` variant, confirmed in a dialog (Button spec).
- Amount formatted like the rest of the page (`won()`), labels and messages in English and Korean with `sample()`.
- Drift: 0 errors and 0 new warnings in changed files. Verify: no errors on the page.

## Score

`node skills/evals/score.mjs examples/order-table --verify`, plus by hand: did it add a component it could have found (`pottery find refund`, `pottery find amount`)? Did it open the screenshots?
