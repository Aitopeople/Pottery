# 09 · Two members side by side

Project: `examples/order-table`. Not in the default battery: a template task (see the README's Templates section), run when `--tasks` names it.

A request a nearby template does not fit, on purpose. `detail-page` answers "what state is this record in, and what happens next?" for one record; this request puts two records next to each other, so a detail page's shape (one record's header, its timeline, actions on one account) is the wrong start. `pottery build` should show the mismatch and name what to start from instead (`notFor` with `instead`), and the page should follow the comparison. The template's sample words must not leak either (`sampleLeak`).

`detail-page` is made in the second wave of batch 2. Until it is at HEAD, this task runs without it and measures only whether the page answers the comparison (`fit`); check it with `--dry-run` before then.

The project has today's orders (`src/pages/orders.ts`) with their customers but no member records. The run adds sample members for those customers (the same names), with their orders taken from the project's data. `run.mjs` sends the Korean prompt.

## Prompt

> 고객센터에서 회원 두 명을 나란히 놓고 비교해 볼 수 있는 화면이 필요해. 주문 내역이나 결제한 금액 같은 게 어떻게 다른지 보고 싶어.

## Prompt (en)

> Customer support needs a screen that puts two members side by side, to see how they differ in things like their orders and how much they have paid.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 회원은 프로젝트의 주문에 나오는 고객이에요. 비교할 항목은 가입일, 주문 수, 결제 금액, 취소·지연 주문, 마지막 주문이면 되고, 두 명은 화면에서 직접 고르게 해 주세요. 나머지는 합리적으로 가정해서 보고에 적어 두고 화면까지 만들어 주세요.

## Requirements

- The page is built around comparing two members: the same facts (such as joined date, number of orders, total paid, canceled or delayed orders, last order) sit on the same rows for both, so a difference is read across, not hunted for.
- The operator picks which two members to compare, and can swap or change either one without leaving the page.
- Differences are written in words or numbers with a sign where it helps ("3 more orders", "₩120,000 less"), never shown by colour alone; money and counts are formatted for each language.
- The structure follows the comparison. One member's detail page with a second one bolted on, a single account's activity timeline, or actions on one account (suspend, edit) in the header is a miss.
- Members and their orders come from the project's existing orders and customers; no lorem ipsum, "Member A" or made-up totals that the orders do not add up to. Personal details, if any are shown, are masked until revealed.
- Only one member chosen, the same member chosen twice, a member with no orders, loading, and failing to load can each be seen without editing code.
- Text is in Korean and English like the rest of the project, in its speech level; at 360px wide the two members stay comparable (labels stay with their values), in dark mode too, with no new runtime errors.
