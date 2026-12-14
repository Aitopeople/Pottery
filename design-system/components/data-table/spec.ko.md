# Data Table

열 정의(`columns`)와 행(`rows`)으로 표를 그리고, 행 선택, 정렬, 로딩 상태, 빈 상태를 지원한다. 셀 간격은 Table을 따른다.

두 가지 모드가 있다. **클라이언트 모드**(기본값)는 받은 행을 직접 정렬한다. **서버 모드**는 페이지가 `sort`를 넘기면 시작된다. 표는 `rows`를 받은 순서대로 보여 주고 다음 정렬을 `onSortChange`로 알리므로, 정렬과 페이지 나누기는 서버가 한다. 목록 페이지의 정렬, 페이지, 탭, 필터는 `@/lib/table-query`의 `useTableQuery`로 관리한다. URL에도 같이 남는다.

## 사용

- 데이터에서 오는 레코드 목록이 같은 열을 공유할 때 쓴다. 특히 사용자가 행을 골라 일괄 작업을 할 때 알맞다.
- 사람들이 가장 큰 값, 가장 최근 값, 특정 이름을 찾는 열에 `sortable`을 단다. 행이 수백 개 이하면 클라이언트 모드가 정렬한다. 서버에 페이지에 보이는 것보다 많은 행이 있으면 서버 모드를 쓴다. 그렇지 않으면 표는 가진 페이지만 정렬한다.
- 페이지 나누기는 들어 있지 않다. 표 아래에 Pagination을 둔다. 서버 모드에서는 정렬이 바뀌면 1페이지로 돌아간다(`useTableQuery`가 그렇게 한다).
- 셀에 자유로운 마크업이 필요하거나, 헤더가 두 줄 이상이거나, 여러 열에 걸친 셀이 있으면 Table을 쓴다.
- 작업 버튼이 붙은 짧은 사람·사물 목록에는 쓰지 않는다. Item을 쓴다.

## 변형

`density`와 `overflowMode`는 Table을 따른다. 초기 선택은 `defaultSelected`로 지정한다. 선택을 직접 관리할 때는 `selected`와 `onSelectedChange`를 함께 준다.

- `selectable` — 첫 열에 체크박스를 둔다. 행마다 하나, 헤더에 전체 선택 하나. 전체 선택과 해제는 현재 표의 행만 바꾸며 다른 페이지의 선택은 보존한다. 일괄 작업 중에는 `selectionDisabled`로 전체와 개별 선택을 함께 잠근다.
- `align-right` — `align: "right"`인 열. 오른쪽 정렬에 고정폭 숫자를 쓴다. 금액과 개수에 쓴다 → `Default`
- `sortable` — `sortable: true`인 열. 머리글이 그 열로 정렬하는 버튼이 된다. 처음 누르면 `sortFirst` 방향(기본 `"asc"`, 날짜와 금액은 최신순·큰 순인 `"desc"`)으로, 두 번째는 반대로, 세 번째는 정렬을 푼다. 클라이언트 모드는 `sortValue(row)`(없으면 `row[key]`)를 비교한다. 숫자와 날짜는 크기로, 글자는 자연 순서("A-2"가 "A-10"보다 앞)로, 빈 값은 맨 뒤로 → `Sortable`
- `server` — `sort`(`null`이어도)와 `onSortChange`를 넘긴다. 정렬은 제어형이고 `rows`는 정렬된 채로 온다. 머리글은 누른 정렬이 아니라 페이지가 넘긴 정렬을 보여 주고, 페이지가 새 정렬을 넘기면 바뀐다 → `Server`

## 상태

- `default` — 선택된 행이 없는 기본 상태 → `Default`
- `indeterminate` — 일부 행만 선택. 그 행은 배경이 칠해지고 체크되며, 헤더 체크박스는 가로줄을 보여 준다 → `Selectable`
- `all-selected` — 모든 행 선택. 헤더 체크박스도 체크된다 → `AllSelected`
- `empty` — 행이 없다. `empty` 메시지가 전체 너비 한 행을 채운다(기본값 "No data") → `Empty`
- `sorted` — 한 열로 정렬된 상태. 그 머리글에 화살표 하나와 `aria-sort`가 있고, 다른 정렬 가능한 머리글은 흐린 위아래 화살표를 보여 준다 → `Sorted`
- `loading` — `loading`. 머리글은 그대로 두고, 지금 보이는 행 수만큼(`loadingRows`가 있으면 그 수, 첫 로딩이면 5개) Skeleton 행이 자리를 지켜 표 크기가 바뀌지 않는다. 표는 `aria-busy`이고 전체 선택 체크박스는 비활성이다. 로딩 중에는 빈 상태 문구가 나오지 않는다 → `Loading`
- `loading-first-page` — 아직 행이 없는 첫 로딩. Skeleton 행 5개 → `LoadingFirstPage`
- `server-sort-pending` — 서버 모드에서 머리글을 누른 직후. 페이지가 새 정렬과 `loading`을 넘기고 서버 응답을 기다린다 → `ServerSortPending`
- 클라이언트 모드는 정렬을 직접 관리한다. 시작 정렬은 `defaultSort`로 정한다.
- 선택 상태는 기본적으로 컴포넌트가 직접 관리한다. 제어하려면 `selected`와 `onSelectedChange`를 함께 넘긴다.

## 접근성

- 역할: 네이티브 `<table>`(Table). `selectable`이면 각 체크박스는 Base UI Checkbox다(`role="checkbox"`, `aria-checked`는 `true`, `false`, `mixed`).
- 키보드: `Tab`은 전체 선택 체크박스, 정렬 가능한 머리글, 그다음 각 행의 체크박스를 읽는 순서대로 지난다. `Space`로 포커스된 체크박스를 전환하고, `Enter`로는 전환하지 않는다. 전체 선택을 전환하면 모든 행이 체크되거나 해제된다. 정렬 가능한 머리글은 네이티브 버튼이다. `Enter`나 `Space`로 정렬하고, 포커스는 그 자리에 남는다.
- 정렬: 정렬된 열의 `<th>`에 `aria-sort`(`ascending` 또는 `descending`)가 붙는다. ARIA의 정렬 표 패턴대로 다른 열에는 붙이지 않는다. 버튼 이름은 머리글 글자이고 화살표는 스크린 리더에서 숨긴다.
- 로딩: 표는 `aria-busy`이고 Skeleton은 스크린 리더에서 숨긴다. 첫 Skeleton 칸에 `loading` 문구(기본 "Loading rows")를 스크린 리더용 글자로 둔다.
- 포커스: 체크박스에 `color.focus` 링이 보이고, 전환한 뒤에도 포커스가 그대로 남는다.
- 이름: `aria-label`을 넘긴다. `<table>`의 이름이 된다. 체크박스 이름은 "Select all rows"와 `getRowId`로 만든 "Select `<행 id>`"이므로, 행 id는 읽을 수 있는 값(DB 키가 아닌 주문번호 등)으로 정한다.
- 내장 문구: 영어가 기본이다(`Select all rows`, `Select <행 id>`, `Loading rows`). 다른 언어로 보이려면 바꿀 항목만 `labels`로 넘긴다. 예: `` labels={{ selectAll: "전체 선택", selectRow: (id) => `${id} 선택`, loading: "행을 불러오는 중" }} `` 빈 표 문구는 `empty`다(기본 "No data").
- 선택된 행은 배경이 칠해지고 체크박스도 체크되므로, 색만으로 상태를 나타내지 않는다.
- `align: "right"`인 열은 TableHead와 TableCell에 `align="right"`를 넘기고 고정폭 숫자를 쓴다.

## 간격

- 정렬 버튼의 최소 너비와 높이는 `spacing.lg`(기본 24px)다.
- 셀은 Table을 따른다: `component.table-cell.padding` (`spacing.md`, compact 밀도에서는 `spacing.sm`), 헤더 높이 `spacing.control-md`.
- 체크박스 열은 너비 2.75rem에 오른쪽 패딩이 없어서, 첫 데이터 열이 가깝게 붙는다.
- 빈 행은 높이 8rem, 가운데 정렬, 글자색 `color.fg.subtle`.
- 정렬 가능한 머리글의 버튼은 글자 양옆으로 `spacing.2xs`만큼 넓고(음수 여백으로 글자는 열과 맞춘다), 글자와 화살표 사이는 `spacing.2xs`다. 화살표는 `color.fg.subtle`, 정렬된 열에서는 `color.fg.default`다. 오른쪽 정렬 열에서는 화살표가 앞에 와서 글자가 숫자와 줄을 맞춘다.
- Skeleton 칸은 한 줄 높이(`1lh`)에 높이 0.75rem, 최대 너비 8rem인 막대를 둬서, 로딩 행이 데이터 행과 같은 높이다.

```pottery-rules
{
  "DataTable": { "padding": "spacing.md" }
}
```
