# Data Table

열 정의(`columns`)와 행(`rows`)으로 표를 그리고, 행 선택과 빈 상태를 지원한다. 셀 간격은 Table을 따른다.

## 사용

- 데이터에서 오는 레코드 목록이 같은 열을 공유할 때 쓴다. 특히 사용자가 행을 골라 일괄 작업을 할 때 알맞다.
- 정렬과 페이지 나누기는 들어 있지 않다. `rows`를 정렬해서 넘기고, 표 아래에 Pagination을 둔다.
- 셀에 자유로운 마크업이 필요하거나, 헤더가 두 줄 이상이거나, 여러 열에 걸친 셀이 있으면 Table을 쓴다.
- 작업 버튼이 붙은 짧은 사람·사물 목록에는 쓰지 않는다. Item을 쓴다.

## 변형

- `selectable` — 첫 열에 체크박스를 둔다. 행마다 하나, 헤더에 전체 선택 하나
- `align-right` — `align: "right"`인 열. 오른쪽 정렬에 고정폭 숫자를 쓴다. 금액과 개수에 쓴다 → `Default`

## 상태

- `default` — 선택된 행이 없는 기본 상태 → `Default`
- `indeterminate` — 일부 행만 선택. 그 행은 배경이 칠해지고 체크되며, 헤더 체크박스는 가로줄을 보여 준다 → `Selectable`
- `all-selected` — 모든 행 선택. 헤더 체크박스도 체크된다 → `AllSelected`
- `empty` — 행이 없다. `empty` 메시지가 전체 너비 한 행을 채운다(기본값 "No data") → `Empty`
- 로딩은 아직 들어 있지 않다(이후 릴리스 예정). 그동안은 표 자리에 Skeleton 행이나 Spinner를 보여 준다.
- 선택 상태는 기본적으로 컴포넌트가 직접 관리한다. 제어하려면 `selected`와 `onSelectedChange`를 함께 넘긴다.

## 접근성

- 역할: 네이티브 `<table>`(Table). `selectable`이면 각 체크박스는 Base UI Checkbox다(`role="checkbox"`, `aria-checked`는 `true`, `false`, `mixed`).
- 키보드: `Tab`은 전체 선택 체크박스, 그다음 각 행의 체크박스를 읽는 순서대로 지난다. `Space`로 포커스된 체크박스를 전환하고, `Enter`로는 전환하지 않는다. 전체 선택을 전환하면 모든 행이 체크되거나 해제된다.
- 포커스: 체크박스에 `color.focus` 링이 보이고, 전환한 뒤에도 포커스가 그대로 남는다.
- 이름: `aria-label`을 넘긴다. `<table>`의 이름이 된다. 체크박스 이름은 "Select all rows"와 `getRowId`로 만든 "Select `<행 id>`"이므로, 행 id는 읽을 수 있는 값(DB 키가 아닌 주문번호 등)으로 정한다.
- 내장 문구: 영어가 기본이다(`Select all rows`, `Select <행 id>`). 다른 언어로 보이려면 바꿀 항목만 `labels`로 넘긴다. 예: `` labels={{ selectAll: "전체 선택", selectRow: (id) => `${id} 선택` }} `` 빈 표 문구는 `empty`다(기본 "No data").
- 선택된 행은 배경이 칠해지고 체크박스도 체크되므로, 색만으로 상태를 나타내지 않는다.
- `align: "right"`인 열은 TableHead와 TableCell에 `align="right"`를 넘기고 고정폭 숫자를 쓴다.

## 간격

- 셀은 Table을 따른다: `component.table-cell.padding` (`spacing.md`, compact 밀도에서는 `spacing.sm`), 헤더 높이 `spacing.control-md`.
- 체크박스 열은 너비 2.75rem에 오른쪽 패딩이 없어서, 첫 데이터 열이 가깝게 붙는다.
- 빈 행은 높이 8rem, 가운데 정렬, 글자색 `color.fg.subtle`.

```pottery-rules
{
  "DataTable": { "padding": "spacing.md" }
}
```
