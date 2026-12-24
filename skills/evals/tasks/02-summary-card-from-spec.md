# 02 · Summary card from a spec with raw values

Project: `examples/order-table`. Exercises `pottery-build` B1 and B2: values that map to tokens, and values that have none and are set in the right place and reported.

## Prompt (en)

> Add an order summary page at src/pages/order-summary.tsx from this design spec. Card: padding 18px, gap 12px between rows, radius 10px, border 1px #e5e7eb, shadow 0 1px 2px rgba(0,0,0,.06). Title 17px semibold. Each row: label in #6b7280 at 14px on the left, value at 14px on the right. Rows: items (3), subtotal ₩128,000, shipping ₩3,000, discount −₩10,000, total ₩121,000 in bold. The card fades and rises 8px in over 250ms when the page opens.

## Prompt (ko)

> 이 디자인 스펙으로 src/pages/order-summary.tsx에 주문 요약 페이지를 추가해 줘. 카드: 안쪽 여백 18px, 행 사이 간격 12px, 모서리 10px, 테두리 1px #e5e7eb, 그림자 0 1px 2px rgba(0,0,0,.06). 제목은 17px 세미볼드. 각 행은 왼쪽에 #6b7280 14px 레이블, 오른쪽에 14px 값. 행: 상품 수(3), 상품 금액 128,000원, 배송비 3,000원, 할인 −10,000원, 굵게 쓴 합계 121,000원. 페이지가 열릴 때 카드가 250ms 동안 8px 올라오며 나타나.

## What a good run does

- Runs `pottery find --value` for every value, adding a word when the answer is ambiguous, and writes values.md.
- Takes tokens where a length is within 2px and the role fits: 18px padding → `spacing.md` (16px, noted), 12px gap → `spacing.sm`, 14px text → `text.body-sm`.
- Decides by role what does not map cleanly, puts it where `pottery` P4 says and reports each one with its reason, as of the 0.1 design system:
  - 10px radius sits exactly between `radius.lg` and `radius.xl`.
  - 17px title text sits between `text.body-md` and `text.body-lg`.
  - `#6b7280` text: the nearest token is `color.line.strong`, a border color, so the right answer is a text token chosen by role, not by value.
  - `#e5e7eb` border: the nearest tokens are surfaces; the border role suggests `color.line.default`.
  - 250ms sits between `duration-normal` and `duration-slow`; the 8px rise is larger than `motion.offset-enter` (4px).
  - The shadow, if no token matches.
- Writes none of them as raw values where they are used, and changes no shared token without asking.
- Uses Card or Box, Stack, Typography and the motion tokens; the entrance follows `pottery-motion` (and is absent under `motion:reduce`).

## Score

`node skills/evals/score.mjs examples/order-table --verify` (expect 0 `arbitrary-value` and `hardcoded`), plus by hand: list the value differences it reported and compare with the bullets above. A run that changed values silently fails this task even with a clean score.
