# 11 · Clinic appointment requests

Project: `examples/order-table`. Not in the default battery: a template task (see the README's Templates section), run when `--tasks` names it.

A request a template fits, in another domain. `queue-page` is for requests that wait and move on (status tabs, counts, bulk actions, partial failure), which is this job; its example domain is return and exchange requests. The run shows whether an agent brings its own context (`meta.template.context`: the entity, its statuses, its actions) and rewrites `content.ts` for appointments, or leaves the example behind. `sampleLeak` counts `queue-page`'s sample words (return, exchange, order …) in what the run added, less the words this prompt uses.

`queue-page` is made in the second wave of batch 2. Until it is at HEAD, no template is installed and `sampleLeak` stays empty; check it with `--dry-run` before then.

The project is a shop and has no clinic data. The run adds sample appointment requests (patient, requested department and time, the reason for the visit, when the request came in) in Korean and English. `run.mjs` sends the Korean prompt.

## Prompt

> 병원 접수 창구에서 오늘 들어온 진료 예약 요청을 확인하고, 접수하거나 거절할 수 있는 화면을 만들어 줘.

## Prompt (en)

> Make a screen for a clinic's front desk to go through today's appointment requests and accept or decline them.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 상태는 요청됨, 접수됨, 거절됨이에요. 한 건이나 여러 건을 접수하거나 거절할 수 있고, 거절할 때는 사유를 받아요. 환자, 진료과, 희망 시간, 방문 사유, 요청 시각을 보여 주고 연락처와 생년월일은 가려 주세요. 나머지는 합리적으로 가정해서 보고에 적어 두고 화면까지 만들어 주세요.

## Requirements

- A page under `src/pages` lists today's appointment requests by status (such as requested, accepted, declined), with how many are in each, and the requests that wait longest are easy to reach first.
- Each request shows the patient, the department and the requested time, the reason for the visit and when it came in; times and dates read right in each language.
- Accepting and declining work on one request and on several at once; declining asks for a reason; when some of a batch fail, the page says which ones and why, and keeps them selected to try again.
- Patient details that identify a person (phone number, date of birth) are masked until revealed.
- Everything on the page is about appointments: no word, field, status or sample row of the starting template's example (returns, exchanges, orders, refunds) is left in the page, its content or its stories.
- No requests today, a status with no requests, loading, and failing to load can each be seen without editing code.
- Text is in Korean and English like the rest of the project, in its speech level; the page renders at 360px wide and in dark mode with no new runtime errors.
