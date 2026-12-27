# Table

기본 헤더는 읽기 방향의 시작에 놓인다. start와 end는 읽기 방향을 따르고 left와 right는 물리적 위치를 따른다.

행과 열로 비교하는 데이터를 표의 기본 요소로 보여 준다.

## 사용

- 같은 열을 기준으로 여러 레코드를 비교할 때 쓴다: 프로젝트, 파일, 구성원.
- 셀에 자유로운 내용이 들어가거나 헤더가 두 줄 이상이면 마크업을 직접 쓴다.
- 프로젝트별 예산 내역을 읽기 전용으로 보여 줄 때는 프로젝트 행 바로 다음에 상세 행을 둔다. 상세 셀의 `colSpan`은 선택 열을 포함해 화면에 보이는 열 수와 맞춘다. 이 예시는 기존 Table 부품을 조합한다.
- 열 정의로 행 선택이나 빈 상태를 그려야 하면 Data Table을 쓴다. 행이 여러 페이지에 걸치면 어느 쪽이든 아래에 Pagination을 둔다.
- 레이아웃이나 레코드 하나의 필드를 보여 주는 데는 표를 쓰지 않는다. Grid나 Item 목록을 쓴다.

## 사용자가 정하는 내용

머리글·순서·값·정렬·펼침 내용은 사용자가 정한다. 페이지마다 열 경계를 유지하려면 `layout="fixed"`와 `colgroup`을 함께 쓴다. 기본값은 브라우저의 `auto`다.

높이를 제한하면 `stickyHeader`와 `maxHeight`를 조합할 수 있다. 셀별 `TableCell.overflowMode`가 표 설정보다 우선한다. 필수 정보는 `wrap`으로 읽게 하고 `truncate`와 `fade`는 잘린 문자열만 버튼으로 펼치고 접는다. 조작 요소는 항상 드러낸다. 화면이 넓어져 원문이 들어가도 초점이 걸린 펼침 버튼은 초점이 벗어날 때까지 유지한다. 글꼴이나 폭이 바뀌면 잘림을 다시 검사한다.

필드별로 안쪽 여백을 포함해 읽을 폭을 확보한다. `Faded`는 같은 폭의 세 열에 최소 24rem을 쓰는 예시다. 내용에 맞게 폭을 정한다. 필수 숫자는 온전히 표시한다. 생략한 글은 펼친 뒤에도 옆 셀을 가리지 않고 읽을 수 있는지 확인한다.

높이를 제한하면 표가 스크롤바 공간을 확보한다. 고정 머리글 아래에 조작 공간이 부족하면 머리글도 함께 움직인다. 고정 머리글과 고정 열은 표 안에서만 층을 이루므로 다이얼로그, 메뉴, 팝오버를 가리지 않는다. 배경은 표를 감싼 Card, Dialog, Sheet, Drawer, Popover의 색을 따른다. 직접 만든 배경 위에서는 `--surface-here`에 그 색을 지정한다. 원문을 펼칠 때 문서 자체에 스크롤바가 생기면 페이지에서 `PageShell scrollbarGutter="stable"`을 선택한다. 별도 스크롤 컨테이너를 쓰면 그 요소에서 `scrollbar-gutter: stable`을 시험한다. 표 자체는 문서 여백을 바꾸지 않는다.

## 변형

열 너비와 밀도를 따로 정한다. 기본 표면은 `plain`이다. `surface="quiet"`는 헤더 음영을 줄이고 `outlined`는 외곽선을 그린다. `inset`은 여백 없는 부모의 모서리를 이어받는다. 정적 행에는 호버가 없다. `highlightOnHover`는 본문 행 추적용으로 TableRow 또는 DataTable에서 켠다. 클릭 동작은 별도로 제공한다.

두 배치의 최소 행 높이는 compact 36px, regular 44px, spacious 52px에 해당하는 rem 값이다. 글자 확대와 터치 조작에는 더 높아질 수 있다. → `Faded`

`density`로 셀 위아래 여백(compact, regular, spacious)을 조정한다. `component.table-cell.padding-y`의 기본값은 spacing.xs이며 좌우 패딩과 연결할 수도 있다. `overflowMode="truncate"`에서 줄인 글을 누르면 펼쳐진다. 사용자 지정 콘텐츠는 그대로 보인다.

TableHead와 TableCell의 정렬은 `align`으로 정한다. 숫자 열에는 `align="right"`를 쓰고, 너비는 `className`으로 정한다.

## 좁은 화면

비교할 열은 내부 가로 스크롤에서 닿게 한다. 페이지가 있으면 너비를 정하고 짧은 행과 긴 행에서 머리글 경계를 비교한다. 말줄임에는 원문에 닿는 경로를 둔다.

## 상태

- `default` — 캡션이 있는 기본 상태 → `Default`
- `selected` — `TableRow selected`. `data-selected`가 붙고 배경이 `color.primary.subtle`이 된다 → `Default`
- `scrollable` — 표가 컨테이너보다 넓다. 컨테이너가 가로로 스크롤되고 포커스를 받으며 `data-scrollable`이 붙는다 → `Scrollable`
- `expandable` — 프로젝트마다 ‘항목 보기’ 버튼과 별도의 선택 체크박스가 있다 → `Expandable`
- `expanded` — 프로젝트 아래에 항목과 금액을 보여 준다. 프로젝트 행과 상세 행을 같은 프로젝트 ID로 묶어 정렬해도 선택과 펼침 상태를 유지한다. 필터로 사라진 프로젝트는 선택을 해제하고 상세 행을 접는다 → `Expanded`
- hover는 행을 `color.surface.subtle`로 칠한다. 포인터 상호작용이라 스토리가 없다.

## 접근성

- 역할: 스크롤 컨테이너 안의 네이티브 `<table>`. `TableHeader`는 `<thead>`, `TableRow`는 `<tr>`, `TableHead`는 `<th>`, `TableCell`은 `<td>`, `TableCaption`은 `<caption>`이다. `<thead>` 안의 헤더 셀이 열의 이름이 된다. 행 헤더에는 `scope="row"`를 준다.
- 키보드: 셀 안의 컨트롤(Checkbox, Button)은 일반 `Tab` 순서를 따른다. 표가 컨테이너보다 넓으면 컨테이너도 포커스를 받아(`tabIndex=0`) 키보드 사용자가 방향키로 스크롤할 수 있다. 컨테이너에 맞는 표는 Tab 멈춤을 더하지 않는다.
- 포커스: 스크롤되는 컨테이너는 `:focus-visible`에서 `color.focus` 링(두께 2px, 오프셋 2px)을 보여 준다. 셀 안의 컨트롤은 자기 포커스 링을 보여 준다.
- 이름: `TableCaption`을 두거나 `Table`에 `aria-label`을 준다(`<table>`에 그대로 전달된다). 스크롤되는 컨테이너는 같은 이름의 `region`이다(캡션은 `aria-labelledby`로 연결).
- 숫자 열은 오른쪽 정렬한다.
- 펼침 버튼의 접근 가능한 이름에 프로젝트 이름를 포함한다. 버튼에 `aria-expanded`를 지정하고 `aria-controls`로 상세 행과 연결한다. 접힌 행은 `hidden`으로 숨긴다. `Enter`나 `Space`로 펼치고 접는다. 상세 행에서 ‘항목 접기’나 `Escape`를 누르면 행을 숨기기 전에 해당 프로젝트의 펼침 버튼으로 포커스를 돌려준다.
- 정렬 버튼은 열 머리글에 두고 그 머리글의 `aria-sort`로 정렬 방향을 알린다.
- 선택한 행은 배경과 첫 셀 시작 쪽의 세로선으로 표시한다. 선택 동작에는 이름이 있는 체크박스를 함께 둔다.

## 간격

- 셀 패딩은 `component.table-cell.padding` (`spacing.md`, compact 밀도에서는 `spacing.sm`).
- 헤더 셀 높이는 `spacing.control-lg`, 좌우 패딩은 `component.table-head.padding-x` (`spacing.md`, compact 밀도에서는 `spacing.sm`).
- 표와 아래 캡션 사이는 `spacing.sm`.
- 체크박스가 든 헤더 셀과 셀은 끝 패딩이 없어 선택 열이 좁게 유지된다.
- 글자는 `text.body-sm`이다. 머리글 아래는 `color.line.default`, 반복 행 사이는 `color.line.subtle`, 선택한 행의 시작 쪽은 `color.line.interactive`를 쓴다.

```pottery-rules
{
  "TableCell": { "padding": "spacing.md" },
  "TableHead": { "padding": "spacing.md", "height": "spacing.control-lg" },
  "TableCaption": { "margin": "spacing.sm" }
}
```
