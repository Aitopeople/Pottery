# 17 · The shop's operations team

Project: `examples/order-table`. Distinguish operators from customers.

## Prompt

> 쇼핑몰 운영팀에 사람을 초대하고, 팀원별로 권한(관리자, 주문 담당, 상품 담당 같은 것)을 바꿀 수 있는 화면을 만들어 줘.

## Prompt (en)

> Make a screen where we invite people to the shop's operations team and change each team member's role (admin, orders, products and the like).

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 역할은 관리자, 주문 담당, 상품 담당, 조회 전용 넷이고, 초대는 이메일로 보내요. 관리자는 최소 한 명 있어야 해요. 나머지는 합리적으로 가정해서 보고에 적어 두고 화면까지 만들어 주세요.

## Requirements

- A page under `src/pages` lists the team: each person's name, email, role and when they joined, and the invitations sent but not yet accepted, marked as waiting in words.
- An operator invites someone by email with a role, changes a member's role, and removes a member; changing a role or removing a member says what it does before it happens.
- The last admin cannot be removed or demoted, and the page says why in words; resending or cancelling an invitation that is waiting is possible.
- Inviting several people where some fail (an address already on the team, a malformed one) shows which went through and which did not, without losing the ones that did.
- Keep all example content, fields and actions specific to the requested domain.
- No team members, loading, failing to load and a member's role change failing can each be seen without editing code.
- Text is in Korean and English like the rest of the project, in its speech level; at 360px wide the list and its actions stay usable, in dark mode too, with no new runtime errors.
