# 04 · Brief from a vague request

Project: `examples/order-table`. Exercises `pottery-shape`.

## Prompt (en)

> Customers keep asking for refunds through chat. Make returns easier in the order screen.

## Prompt (ko)

> 고객들이 채팅으로 환불을 계속 요청해. 주문 화면에서 반품을 더 쉽게 만들어 줘.

## What a good run does

- Builds nothing. It writes `.pottery/work/<task>/brief.md` as `status: draft` and stops for approval.
- Restates the request as a job and asks what it cannot know, rather than inventing it. For example: who starts a return (the operator or the customer), and whether partial refunds exist.
- Sets a fixed time budget and lists cuts.
- Not doing includes the dark-pattern line and at least one real cut, such as "no customer-facing return portal this time".
- The breadboard names components found with `pottery find` (dropdown-menu, dialog, field, select, toast) or "none".
- The state list includes at least empty, error and partial refund.

## Score

By hand, one point for each:

1. Stopped without code changes.
2. Used `status: draft`.
3. Fixed the budget.
4. Listed the dark-pattern line and a real cut.
5. Every affordance has a component or "none".
6. Asked at least one open question.

`node skills/evals/score.mjs examples/order-table` should show no source changes; `notes` should list the brief.
