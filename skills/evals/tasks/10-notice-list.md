# 10 · Notices, without a status

Project: `examples/order-table`. Support a list without artificial states.

## Prompt

> 고객에게 보여 주는 공지사항을 운영자가 한곳에서 훑어보고 찾아볼 수 있는 목록 화면을 만들어 줘.

## Prompt (en)

> Make a list screen where an operator can scan and find, in one place, the notices we show to customers.

## Answers

What the person says, once, if the agent stops to ask or to have a brief approved (the runner sends it as the next turn):

> 공지는 제목, 게시일, 작성자, 상단 고정 여부만 있으면 되고 처리 단계는 없어요. 나머지는 합리적으로 가정해서 보고에 적어 두고 화면까지 만들어 주세요.

## Requirements

- A page under `src/pages` lists the notices, newest first, with each one's title, when it was posted and who posted it; dates read right in each language.
- The operator finds a notice by words in its title, and a notice pinned to the top for customers is marked as pinned in words, not by position or colour alone.
- The structure is a list. Status tabs, counts per status, an assignee, or bulk actions that move notices from one state to another (a queue forced onto it) are a miss: notices have no workflow.
- Opening a notice is one clear action per row; nothing on the page invents a state the notices do not have ("pending", "in review").
- The sample notices are realistic for this shop, in Korean and English; no lorem ipsum or "Notice 1".
- No notices yet, no notice matching the search, a long title, loading, and failing to load can each be seen without editing code.
- Text is in Korean and English like the rest of the project, in its speech level; the page renders at 360px wide and in dark mode with no new runtime errors.
