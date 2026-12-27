# 21 · Operator sign-in

Project: `examples/order-table`. Support signing in and recovering access.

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
