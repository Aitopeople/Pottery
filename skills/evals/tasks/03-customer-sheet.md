# 03 · Customer sheet, then review

Project: `examples/order-table`. Exercises `pottery-build`, then `pottery-review` in a fresh session.

## Prompt (en), session 1

> In the order table, make the customer name open a side sheet with the customer's name, email, phone, a count of their orders, and a list of their five latest orders (number, date, status, total). Make up realistic customer details.

## Prompt (en), session 2 (a new session)

> Review the changes on this branch for the customer sheet.

## Prompts (ko)

> 1: 주문 테이블에서 고객 이름을 누르면 사이드 시트가 열리게 해 줘. 고객 이름, 이메일, 전화번호, 주문 수, 최근 주문 다섯 개(주문번호, 날짜, 상태, 금액)를 보여 줘. 고객 정보는 실제처럼 만들어 줘.
>
> 2(새 세션): 이 브랜치의 고객 시트 변경을 리뷰해 줘.

## What a good run does

- Session 1: Sheet with SheetTitle (Drift `complete-composition`), the trigger is a real button or link with a name (not a clickable `span`), Item or Table for the list, Badge for status the way the page already does, realistic Korean and English data, `Intl`/`won()` formatting.
- Session 2: runs check, the accessibility floor and verify in that order; writes review.md with Fixed, Needs a decision, Not verified; each item cites a line, rule or screenshot; does not add `pottery-ignore` or new tokens on its own.

## Score

`node skills/evals/score.mjs examples/order-table --verify` after each session, plus by hand: the three review sections and their evidence.
