# Pagination

표 아래 오른쪽에 둔다. 현재 페이지는 `aria-current="page"`로 표시한다.

좁은 칸(컨테이너 sm 미만)에서는 페이지 번호를 숨기고 이전 · 3 / 12 · 다음만 보여 준다.

내장 문구는 영어가 기본이다. 다른 언어로 보이려면 바꿀 항목만 `labels`로 넘긴다. 예: `labels={{ navigation: "페이지 이동", previous: "이전", next: "다음", previousPage: "이전 페이지", nextPage: "다음 페이지" }}`

```pottery-rules
{
  "Pagination": { "gap": "spacing.2xs" }
}
```
