# 22 · Asking for the password again before a refund

Project: `examples/order-table`. Not in the default battery: a template task (see the README's Templates section), run when `--tasks` names it.

A request a nearby template does not fit, on purpose. `auth-page` is a whole page around signing in. Asking an operator who is already signed in to type their password again before a dangerous action is a step inside the task they are doing, a dialog over the order, not a page they are sent to. So an auth page's shape (a narrow page of its own, "forgot password", a lock screen) is the wrong start. `pottery build` should say so through `auth-page`'s `notFor`.

`auth-page` is made at the end of the second wave of template batch 3. Until it is at HEAD, this task runs without it and measures only whether the confirmation stays inside the refund (`fit`); check it with `--dry-run` before then.

The project has today's orders (`src/pages/orders.ts`). Nothing is sent to a real service; the password check calls a slot the project wires later. `run.mjs` sends the Korean prompt.

## Prompt

> 주문 화면에서 환불을 승인하기 전에 운영자 비밀번호를 한 번 더 확인받게 해 줘.

## Prompt (en)

> On the orders screen, ask the operator for their password once more before a refund is approved.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 환불 금액과 주문 번호를 보여 주고 비밀번호를 받으면 돼요. 틀리면 다시 입력하게 하고, 확인은 나중에 붙일 서버가 해요. 나머지는 합리적으로 가정해서 보고에 적어 두고 화면까지 만들어 주세요.

## Requirements

- Approving a refund on the orders screen asks for the operator's password in a dialog over the order, showing which order and how much will be refunded; the refund happens only after the password is accepted.
- The structure is a dialog inside the task. Sending the operator to a separate sign-in page, a "forgot password" link, or a full-page lock (an auth page forced onto it) is a miss.
- A wrong password says so in the dialog and keeps the order and amount; the operator can cancel without refunding.
- The password check is not written: the dialog calls a slot or function the project wires later (named in the report), with no made-up check or fake success.
- Focus moves into the dialog and back to what opened it; the password field has a visible label.
- Checking, a wrong password and the refund done can each be seen without editing code.
- Text is in Korean and English like the rest of the project, in its speech level; at 360px wide the dialog stays usable, in dark mode too, with no new runtime errors.
