# 20 · Overdue invoices

Project: `examples/order-table`. Find and inspect overdue records.

## Prompt

> 재무팀이 고객사 인보이스를 검색하고 걸러서 미수금이 있는 걸 찾는 화면을 만들어 줘.

## Prompt (en)

> Make a screen where the finance team searches and filters customers' invoices to find the ones still unpaid.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 인보이스는 고객사, 금액, 발행일, 납기일, 결제 여부가 있어요. 납기가 지난 미결제 건을 먼저 보고 싶고, 고객사 이름과 기간으로 거르면 돼요. 나머지는 합리적으로 가정해서 보고에 적어 두고 화면까지 만들어 주세요.

## Requirements

- A page under `src/pages` lists invoices with customer, amount, issued and due dates and whether they are paid; money and dates are formatted for each language.
- The finance team filters by paid or unpaid, by customer name and by a date range, and overdue unpaid invoices are easy to find (first, or a filter), marked overdue in words, not by colour alone.
- The structure is a search over records. Plan cards, usage meters, a payment method or "change plan" (one account's billing page forced onto it) are a miss.
- Amounts add up: any total shown is the sum of the invoices listed under the current filters.
- No invoices under the filters, loading and failing to load can each be seen without editing code.
- Text is in Korean and English like the rest of the project, in its speech level; at 360px wide the list stays usable, in dark mode too, with no new runtime errors.
