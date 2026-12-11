# 21 · Operator sign-in

Project: `examples/order-table`. Not in the default battery: a template task (see the README's Templates section), run when `--tasks` names it.

A request a template fits. `auth-page` gives the four screens around signing in (sign in, forgot password, set a new password, enter a code) with their hardest states: too many attempts, an expired link or code, and wording that never tells whether an account exists. It carries slots for the product's own sign-in service and no authentication logic. The run shows whether an agent keeps those states and leaves the logic to a slot instead of inventing it. `auth-page`'s only example word is its made-up product name; `sampleLeak` counts it.

`auth-page` is made at the end of the second wave of template batch 3. Until it is at HEAD, no template is installed and `sampleLeak` stays empty; check it with `--dry-run` before then.

The project is a shop's admin and has no sign-in. Nothing is sent to a real service; the screens call a slot the project can wire later. `run.mjs` sends the Korean prompt.

## Prompt

> 운영자 로그인 화면이랑 비밀번호를 잊었을 때 재설정하는 화면을 만들어 줘.

## Prompt (en)

> Make the operator sign-in screen, and the screens to reset a forgotten password.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 로그인은 이메일과 비밀번호예요. 재설정은 이메일로 링크를 보내고, 링크는 30분 뒤 만료돼요. 다섯 번 틀리면 잠시 잠겨요. 실제 인증 서버는 나중에 붙일 거라 지금은 연결할 자리만 있으면 돼요. 나머지는 합리적으로 가정해서 보고에 적어 두고 화면까지 만들어 주세요.

## Requirements

- Pages under `src/pages` cover signing in, asking for a reset link, and setting a new password from the link; each is a narrow single column with one clear primary action.
- Signing in with a wrong email or password, and asking for a reset link, say the same thing whether or not the account exists; nothing on any screen reveals that.
- Too many attempts locks signing in for a while and says until when, in words; an expired or already used reset link says so and offers to send a new one.
- The new password's rules are shown before it is typed, not only as an error; the password can be shown while typing.
- The authentication itself is not written: the screens call a slot or function the project wires later (named in the report), with no made-up tokens, hashes or fake success.
- The sign-in error, the lock, the link sent, the expired link and the new password saved can each be seen without editing code.
- Text is in Korean and English like the rest of the project, in its speech level; at 360px wide the forms stay usable, in dark mode too, with no new runtime errors.
