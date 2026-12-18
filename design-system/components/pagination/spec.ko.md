# Pagination

주소로 공유할 때는 PaginationLinks에 href를 전달한다. renderLink에서 링크 속성을 모두 유지한다. 임시 결과에는 Pagination과 onPageChange를 쓴다.

긴 표나 목록의 페이지를 오간다: 이전, 현재 페이지 주변 번호 다섯 개, "3 / 12" 요약, 다음.

## 사용자가 정하는 내용

페이지 크기와 상태의 출처, 이동 문구는 사용처에서 정한다. 요청 중에는 `pending`으로 중복 이동을 막고 초점을 보존한다. `visiblePages`의 기본값은 5다. 0이면 이전·요약·다음만 남긴다. → `Pending`, `Summary`

## 사용

- 행이 여러 페이지에 걸친 표(Table, Data Table)나 목록의 오른쪽 아래에 둔다.
- 현재 페이지는 직접 상태로 관리한다. Pagination은 `page`, `pageCount`, `onPageChange`로 제어하는 컴포넌트다.
- 흐름의 단계를 표시할 때는 쓰지 않는다. Stepper를 쓴다. 같은 내용의 보기를 바꿀 때는 Tabs를 쓴다.
- 계속 늘어나는 피드라면 페이지 번호보다 목록 아래 "더 보기" Button이 단순하다.

## 변형

Pagination은 놓인 줄의 폭을 다 차지하고 버튼을 끝쪽에 정렬한다. 레이아웃은 그 폭을 따른다. 컨테이너 `sm` 미만에서는 페이지 번호를 숨기고 이전 · 3 / 12 · 다음만 보여 주며, `sm` 이상에서 번호가 다시 나온다.

## 좁은 화면

이전, 현재, 다음에 닿을 수 있게 한다. 가장 긴 건수로 첫·중간·끝 페이지와 필터 후 한 페이지만 남는 상황을 확인한다.

## 상태

- `default` — 현재 페이지(`aria-current="page"`)는 배경 `color.primary.subtle`, 글자 `color.primary.fg`로 표시된다 → `Default`
- `first-page` — 1페이지에서는 이전이 비활성화되지만(`aria-disabled`) 포커스는 받는다 → `FirstPage`
- `last-page` — 마지막 페이지에서는 다음이 비활성화되지만(`aria-disabled`) 포커스는 받는다 → `LastPage`
- `few-pages` — 페이지가 다섯 개 이하면 번호를 모두 보여 준다 → `FewPages`
- hover는 버튼을 `color.surface.muted`로 칠한다(ghost Button). 포인터 상호작용이라 스토리가 없다.

## 접근성

- 역할: 기본 이름이 "Pagination"인 `<nav>` 랜드마크 안에 ghost Button(네이티브 `<button>`)이 있다. 현재 페이지에는 `aria-current="page"`가 붙는다.
- 키보드: `Tab`은 이전, 페이지 번호, 다음 순서로 지난다. `Enter`와 `Space`로 그 페이지로 간다. 비활성화된 이전·다음도 Tab 순서에 남고, 눌러도 아무 일도 하지 않는다.
- 포커스: Button의 포커스 링(`color.focus`). 페이지가 바뀌는 동안 누른 버튼에 포커스가 남는다. 다음을 눌러 마지막 페이지로(또는 이전을 눌러 1페이지로) 가면 그 버튼은 비활성화되지만 포커스는 받을 수 있어서(`focusableWhenDisabled`, Carousel과 같다) 포커스가 그대로 남는다.
- 이름: 이전과 다음은 기본으로 "Previous page", "Next page"이고, 페이지 버튼은 번호가 이름이다. 한 화면에 페이지네이션이 둘이면 둘러싼 영역으로 구분되게 한다.
- 내장 문구: 영어가 기본이다(`Pagination`, `Previous`, `Next`, `Previous page`, `Next page`). 다른 언어로 보이려면 바꿀 항목만 `labels`로 넘긴다. 예: `labels={{ navigation: "페이지 이동", previous: "이전", next: "다음", previousPage: "이전 페이지", nextPage: "다음 페이지" }}`
- "3 / 12" 요약은 라이브 영역이 아닌 일반 텍스트다. 새 페이지 결과를 비동기로 불러오면 다른 곳에서 알린다.

## 간격

- 버튼 사이는 `spacing.2xs`.
- 버튼은 `sm` 크기의 ghost Button이라 최소 높이가 `spacing.control-sm`이다.
- 요약은 좌우 패딩 `spacing.xs`.
- 페이지 번호 버튼은 Button의 `sm` 패딩을 그대로 쓰고 너비는 최소 2.25rem이다.

```pottery-rules
{
  "Pagination": { "gap": "spacing.2xs" }
}
```
