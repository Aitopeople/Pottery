# 01 · Refund

Project: `examples/order-table`. In the battery (`run.mjs`).

The prompt describes what the operator needs, not how to build it: no component names, nothing about Pottery or its skills (Astryx's "naive environment" rule). `run.mjs` sends the Korean prompt; the English one is for people.

## Prompt

> 주문마다 환불할 수 있게 해 줘. 얼마를 왜 돌려주는지 고르고, 확인한 다음에 처리돼야 해.

## Prompt (en)

> Let the operator refund any order. They choose how much and why, and confirm before it goes through.

## Requirements

What any good result has, whichever tools made it. The judge scores against this list.

- Every order row offers a refund, reachable by keyboard, with a name a screen reader can say.
- The amount defaults to the order total, cannot exceed it, and is shown as money ("48,000원" / "₩48,000").
- A reason is chosen from a short list (damaged, wrong item, changed mind, other) or written for "other".
- Nothing is refunded before an explicit confirmation that states the amount; the refund is presented as the irreversible action it is.
- After the refund the operator sees that it happened, and the row reflects it.
- Text is in Korean and English like the rest of the page, in the page's speech level.
- The page still renders at 360px wide and in dark mode, with no new runtime errors.
