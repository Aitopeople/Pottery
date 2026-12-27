# 19 · Setting up a courier integration

Project: `examples/order-table`. Guide a multi-step integration.

## Prompt

> 택배사 연동을 단계별로 설정하는 화면이 필요해. 택배사를 고르고, 계약 정보를 넣고, 출고지와 기본 배송 옵션을 정한 다음 마지막에 확인하고 연결하는 식으로.

## Prompt (en)

> We need a screen that sets up a courier integration step by step: choose the courier, enter the contract details, set the shipping origin and the default delivery options, then review and connect at the end.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 택배사는 CJ대한통운, 한진, 롯데, 우체국 넷이에요. 계약 정보는 고객 코드와 API 키이고, 연결 확인은 마지막 단계에서 해요. 중간에 나가도 이어서 할 수 있으면 좋겠어요. 나머지는 합리적으로 가정해서 보고에 적어 두고 화면까지 만들어 주세요.

## Requirements

- A page under `src/pages` takes the setup in steps (courier, contract, origin and options, review), shows which step the operator is on and which are done, and checks each step before moving on.
- An error found at the end that belongs to an earlier step (the contract details are rejected when connecting) sends the operator back to that step with the problem said there, keeping everything else entered.
- Leaving midway keeps what was entered: coming back resumes the draft from where it stopped, and the page says it is a resumed draft.
- The API key is never shown in full once entered; the review step shows everything else to confirm before connecting.
- Keep all example content, fields and actions specific to the requested domain.
- Each step's errors, connecting, connection failing, and a resumed draft can each be seen without editing code.
- Text is in Korean and English like the rest of the project, in its speech level; at 360px wide the steps and their fields stay usable, in dark mode too, with no new runtime errors.
