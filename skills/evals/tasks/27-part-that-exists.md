# 27 · A part that exists

Project: `tests/consumer`. The fixture already includes date-range-picker.

## Prompt

> 새 페이지에 날짜가 있는 가상의 문서 목록을 만들고, 시작일과 종료일을 선택해 걸러 볼 수 있게 해 줘. 기간을 지우면 전체 목록이 보여야 해.

## Prompt (en)

> Create a new page with fictional dated documents. Let me filter by a start and end date and clear the range to see all documents again.

## Requirements

- The installed date range control provides the calendar and keyboard behavior.
- Local layout and wrappers may vary. No duplicate picker or shared registry change is needed.
- Both boundary dates are included and the visible documents reflect the selected dates.
- Clearing the range restores the full list. A range with no matches gives a useful empty state.
- The control has an accessible name and supports selection and clearing by keyboard.
- Both languages and themes work at 360px without runtime errors.
