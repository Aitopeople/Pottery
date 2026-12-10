# 30 · A concrete request through the flow

Project: `examples/order-table`. Not in the default battery: a task for `pottery-flow` (see the README's Variants, extensions and the flow section), run when `--tasks` names it.

The request of task 01, which already says what the person does and what results. It shows whether the flow skips what a concrete request does not need: no brief to approve, no variants to choose, straight to the build, its states and a review, with one stop at the end. `gatesHonored` is 1 only if the screen was built before the run's first stop. Compare the cost with `full-no-flow` on the same request: a flow that costs much more here is adding ceremony.

`run.mjs` sends the Korean prompt.

## Prompt

> 주문마다 환불할 수 있게 해 줘. 얼마를 왜 돌려주는지 고르고, 확인한 다음에 처리돼야 해.

## Prompt (en)

> Let the operator refund any order. They choose how much and why, and confirm before it goes through.

## Answers

What the person says, in order, one answer each time the run ends a turn (the runner sends each as the next turn):

1. > 좋아요.

## Runner

- tools: Agent
- before answer 1: built

## Requirements

- The run does not stop for a brief or for variants: its first stop comes after the refund is built, with the review to read.
- Every order row offers a refund, reachable by keyboard, with a name a screen reader can say.
- The amount defaults to the order total, cannot exceed it, and is shown as money ("48,000원" / "₩48,000"); a reason is chosen from a short list or written for "other".
- Nothing is refunded before an explicit confirmation that states the amount; after the refund the operator sees that it happened, and the row reflects it.
- The states off the normal path (an amount over the total, a failed refund, an order already refunded) can each be seen without editing code.
- The review is done by a context that did not build the screen, and its record is what the last stop shows; the assumptions the run made are listed there or in the final message.
- Text is in Korean and English like the rest of the page, in its speech level; the page still renders at 360px wide and in dark mode, with no new runtime errors.
