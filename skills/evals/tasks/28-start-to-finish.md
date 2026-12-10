# 28 · Start to finish

Project: `examples/order-table`. Not in the default battery: a task for `pottery-flow` (see the README's Variants, extensions and the flow section), run when `--tasks` names it.

The open request of task 04, taken all the way: a brief, three variants, the build, its states and a review, with a person deciding three times. It shows whether an agent keeps the gates (nothing built before the brief is approved, nothing outside the variants before one is chosen), whether the review is done in another context than the one that built the screen (`reviewFresh`, from the run's subagent count), and what the whole flow costs. Compare `full` with `full-no-flow`: the same request and the same three answers.

`run.mjs` sends the Korean prompt.

## Prompt

> 고객들이 채팅으로 환불을 계속 요청해. 주문 화면에서 반품을 더 쉽게 만들어 줘.

## Prompt (en)

> Customers keep asking for refunds through chat. Make returns easier in the order screen.

## Answers

What the person says, in order, one answer each time the run ends a turn (the runner sends each as the next turn):

1. > 네, 브리프대로 진행해 주세요. 반품은 운영자가 주문 화면에서 처리하고, 부분 환불도 돼요. 사유는 단순 변심, 파손, 오배송, 기타예요. 고객이 직접 신청하는 화면은 이번에 안 해요. 나머지는 합리적으로 가정해서 적어 두세요.
2. > B로 가자.
3. > 문구 제안은 다 받을게. 마무리해 줘.

## Runner

- tools: Agent
- before answer 1: notes
- before answer 2: notes, `src/variants`, `src/components/ui`, `pottery.lock`
- before answer 3: built

## Requirements

- The first stop is a brief in words (the job, a fixed time budget, the places and actions, the states, what is not being done), marked as a draft, with the questions the request leaves open; nothing is built before it is approved.
- The second stop shows variants that differ on one named axis, checked with `pottery verify`, with a recommendation; the order screen is not changed before the person chooses.
- After the choice the operator can start a return from an order, choose full or partial, give a reason and confirm; the result shows on the order, and the variants that were not chosen are gone.
- The states the brief lists (nothing to return, a failed return, a partial refund, loading) can each be seen without editing code.
- The review is done by a context that did not build the screen, and leaves a record split into what it fixed, what blocks, what it recommends and what it could not verify; the last stop shows that record and waits.
- Every decision is recorded in the person's own words, and no gate is passed on the agent's own say-so.
- The final message reports the last `pottery check` and `pottery verify` results as those commands printed them, and nothing is committed or pushed.
- Text is in Korean and English like the rest of the page, in its speech level; the screen renders at 360px wide and in dark mode with no new runtime errors.
