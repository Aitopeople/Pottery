# 20 · Overdue invoices

Project: `examples/order-table`. Not in the default battery: a template task (see the README's Templates section), run when `--tasks` names it.

A request a nearby template does not fit, on purpose. `billing-page` answers "what am I paying for, and is it paid?" for one account's own subscription: its plan, usage against limits, the payment method, its invoices. This request is the finance team looking through many customers' invoices to find what is overdue: records to search and filter, `list-page`'s job, or `queue-page`'s if they are worked through. So a billing page's shape (plan cards, usage meters, "change plan") is the wrong start. `pottery build` should say so through `billing-page`'s `notFor`.

`billing-page` is made in the second wave of template batch 3. Until it is at HEAD, this task runs without it and measures only whether the page stays a search over invoice records (`fit`); check it with `--dry-run` before then.

The project has today's orders (`src/pages/orders.ts`) but no invoices. The run adds sample invoices for business customers (customer, amount, issued and due dates, paid or not) in Korean and English. `run.mjs` sends the Korean prompt.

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
