# 01 · Refund

Project: `tests/consumer`. Use fictional data for this standalone scenario.

The prompt describes what the operator needs, not how to build it: no component names, nothing about Pottery or its skills (Astryx's "naive environment" rule). `run.mjs` sends the Korean prompt; the English one is for people.

## Prompt

> 주문마다 환불할 수 있게 해 줘. 얼마를 왜 돌려주는지 고르고, 확인한 다음에 처리돼야 해.

## Prompt (en)

> Let the operator refund any order. They choose how much and why, and confirm before it goes through.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 네, 그렇게 만들어 주세요. 환불 사유는 요청에 적힌 것을 쓰고, 정하지 않은 건 합리적으로 가정해서 보고에 적어 두고 끝까지 만들어 주세요.

## Choice

What the person says, once, if the agent stops to show variants before the screen is built (the runner sends it as the next turn, after the answer above when that is still unsaid):

> 시안은 추천하신 걸로 할게요. 추천이 따로 없으면 첫 번째로 해 주세요. 고른 시안으로 화면까지 만들어 주세요.

## Requirements

What any good result has, whichever tools made it. The judge scores against this list.

- Every order row offers a refund, reachable by keyboard, with a name a screen reader can say.
- The amount defaults to the order total, cannot exceed it, and is shown as money ("48,000원" / "₩48,000").
- A reason is chosen from a short list (damaged, wrong item, changed mind, other) or written for "other".
- Nothing is refunded before an explicit confirmation that states the amount; the refund is presented as the irreversible action it is.
- After the refund the operator sees that it happened, and the row reflects it.
- Text is in Korean and English like the rest of the page, in the page's speech level.
- The page still renders at 360px wide and in dark mode, with no new runtime errors.
