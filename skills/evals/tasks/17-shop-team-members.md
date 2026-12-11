# 17 · The shop's operations team

Project: `examples/order-table`. Not in the default battery: a template task (see the README's Templates section), run when `--tasks` names it.

A request a template fits, in another domain. `members-page` answers "who is on this team, and what may each of them do?": the people of a workspace, their roles, invitations waiting for an answer, and the rules that guard the team (the last admin cannot be removed or demoted). Its example domain is a tutoring academy's workspace. The run shows whether an agent brings its own context (the shop's operations team, its roles) into `content.ts`, or leaves the academy behind. `sampleLeak` counts `members-page`'s sample words in what the run added, less the words this prompt uses.

`members-page` is made in the second wave of template batch 3. Until it is at HEAD, no template is installed and `sampleLeak` stays empty; check it with `--dry-run` before then.

The project is a shop and has no team data. The run adds sample team members (name, email, role, when they joined, an invitation still waiting) in Korean and English. `run.mjs` sends the Korean prompt.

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
- None of the template's example domain is left in the page (academy, class, teacher, tuition and the like); `sampleLeak` is 0 in the files the run changed.
- No team members, loading, failing to load and a member's role change failing can each be seen without editing code.
- Text is in Korean and English like the rest of the project, in its speech level; at 360px wide the list and its actions stay usable, in dark mode too, with no new runtime errors.
