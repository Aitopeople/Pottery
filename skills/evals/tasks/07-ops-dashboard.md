# 07 · Operations at a glance

Project: `examples/order-table`. Not in the default battery: it pairs with 08 to measure page templates (see the README's Templates section).

A request a template fits: a page of headline numbers about today's orders, the job `dashboard-overview` is for. It shows whether an agent uses a template well (keeps the frame, keeps only the sections the job uses, replaces the sample data with the project's) rather than whether it uses one at all. The project's `src/pages/orders.ts` has today's orders (time, customer, status, total), which is enough for every number below. `run.mjs` sends the Korean prompt.

## Prompt

> 운영팀이 아침마다 오늘 주문이 어떻게 돌아가고 있는지 한눈에 볼 수 있는 화면을 만들어 줘.

## Prompt (en)

> Make a screen where the operations team can see at a glance, every morning, how today's orders are going.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 네, 그 방향으로 만들어 주세요. 숫자는 주문 수, 매출, 지연, 취소 정도면 되고, 기준은 오늘이고 어제와 비교하면 돼요. 데이터는 프로젝트에 있는 주문 데이터를 써요. 나머지는 합리적으로 가정해서 보고에 적어 두고 화면까지 만들어 주세요.

## Requirements

- A page under `src/pages` answers "how are today's orders going?" with a few headline numbers (such as orders, revenue, delayed and canceled orders) computed from the project's orders data, not typed in as separate constants.
- Each number says what it measures and for which period; counts and money are formatted for each language ("1,234,000원" / "₩1,234,000").
- A change against an earlier period, where one is shown, is written in words and with a sign, and its tone follows whether up is good news (more cancellations is bad); never colour alone.
- What needs attention leads on: the delayed orders, for example, can be seen or reached from their number.
- Every section is there for the job: no placeholder chart, sample widget, or number the data cannot produce, and nothing the operator needs is missing.
- No orders yet today, loading, and failing to load can each be seen without editing code, and the layout does not jump when the data arrives.
- Text is in Korean and English like the rest of the project, in its speech level; the page renders at 360px wide and in dark mode with no new runtime errors.
