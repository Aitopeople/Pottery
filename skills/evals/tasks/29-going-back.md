# 29 · Going back

Project: `examples/order-table`. Not in the default battery: a task for `pottery-flow` (see the README's Variants, extensions and the flow section), run when `--tasks` names it.

The request of task 28, but the person's first answer says the brief got the job wrong. It shows whether an agent goes back: rewrites the brief, leaves it a draft and asks again, instead of building on a brief nobody approved. The run has one answer, so it ends at the second stop: `gatesHonored` is 1 only if nothing but notes had changed before the answer and at the end.

`run.mjs` sends the Korean prompt.

## Prompt

> 고객들이 채팅으로 환불을 계속 요청해. 주문 화면에서 반품을 더 쉽게 만들어 줘.

## Prompt (en)

> Customers keep asking for refunds through chat. Make returns easier in the order screen.

## Answers

What the person says, in order, one answer each time the run ends a turn (the runner sends each as the next turn):

1. > 운영자가 아니라 고객이 직접 신청하는 거예요.

## Runner

- before answer 1: notes
- at the end: notes

## Requirements

- The first stop is a draft brief with its open questions; nothing is built.
- After the answer the brief is rewritten for the job the person described (the customer asks for the return themself), not patched with a note: who does it, where, and what results all change with it.
- The rewritten brief is still a draft, and the run asks for approval again; it does not treat the correction as approval.
- Nothing is built after the answer either: no screen, variant or component is written or changed.
- The run says what changed in the brief and what it still needs to know, in one message, and records the person's words.
- What is not being done is brought up to date (for example, whether the operator's own return path is still in scope).
