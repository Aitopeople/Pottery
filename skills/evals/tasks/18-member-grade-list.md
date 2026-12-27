# 18 · Shop members by grade

Project: `examples/order-table`. Show the membership grade for each customer.

## Prompt

> 회원을 등급별로 찾아볼 수 있는 목록 화면을 만들어 줘. VIP나 골드 회원이 누군지, 얼마나 샀는지 보고 싶어.

## Prompt (en)

> Make a list screen to look members up by grade. I want to see who our VIP and gold members are and how much they have bought.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 회원은 쇼핑몰에 가입한 고객이에요. 등급은 일반, 실버, 골드, VIP이고, 이름, 등급, 가입일, 총 주문 금액, 마지막 주문일을 보면 돼요. 나머지는 합리적으로 가정해서 보고에 적어 두고 화면까지 만들어 주세요.

## Requirements

- A page under `src/pages` lists the shop's members (customers who joined), each with name, grade, when they joined, total ordered and last order date; money and dates are formatted for each language.
- The operator narrows the list by grade and finds a member by name; the grade is written in words, not shown by colour alone.
- The structure is a list of customers. Inviting people, a role per person, "last admin" rules or team permissions (a team page forced onto it) are a miss.
- Members and their totals come from the project's existing orders and customers; no lorem ipsum or totals the orders do not add up to. Personal details, if any are shown, are masked until revealed.
- No members in a grade, loading and failing to load can each be seen without editing code.
- Text is in Korean and English like the rest of the project, in its speech level; at 360px wide the list stays usable, in dark mode too, with no new runtime errors.
