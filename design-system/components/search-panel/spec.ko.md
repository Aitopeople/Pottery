# Search Panel

백오피스 목록 위의 검색 조건 패널. 조건마다 라벨을 왼쪽 열에, 조건을 오른쪽 칸에 두고, 그 아래에 검색과 초기화 버튼을 둔다. `SearchField`는 조건 하나다. `MultiValueInput`은 엑셀에서 붙여 넣은 주문번호처럼 여러 값을 한 번에 받고, 몇 개를 읽었는지 알려 준다.

## 사용자가 정하는 내용

필드와 적용한 검색 조건, 초기화 값과 조회 요청을 정한다. 일괄 식별자는 MultiValueInput, 하나씩 지울 자유 입력은 TagsInput을 쓴다.

## 사용

- 여러 조건을 한꺼번에 정한 다음 검색하는 목록 위에 쓴다. 한국 판매자센터나 관리 콘솔의 기간, 주문번호 목록, 상태, 검색어 같은 조건이다. 목록은 조건이 바뀔 때마다가 아니라 검색을 누를 때 바뀐다.
- 바꾸자마자 적용되는 조건이 한두 개뿐이면 PageShell의 `filters` 줄에 컨트롤만 둔다.
- 조건 값은 페이지가 가진다(`@/lib/table-query`의 `useTableQuery`와 `setFilters`, 또는 페이지 자체 상태). `onSearch`는 그 값을 목록을 불러오는 쪽에 넘기고, `onReset`은 페이지의 기본값으로 되돌린다. 패널은 값을 갖지 않고 데이터를 가져오지도 않는다.
- 번호로 여러 레코드를 찾는 곳에 `MultiValueInput`을 쓴다. 서버가 한 번에 받는 개수가 정해져 있으면 `max`를 넘긴다.
- 자주 쓰는 조건을 앞에 둔다. 패널이 길고 검색을 정한 뒤에는 목록이 더 중요하면 `collapsible`을 쓴다.
- 검색과 초기화 버튼을 페이지 다른 곳에 두지 않고, 필드 안에 검색 버튼을 하나 더 두지 않는다.

## 변형

- `variant="filled"` → `Filled`. 표 위의 조건은 `color.surface.subtle` 바탕으로 묶고 바깥선과 조건 사이 선을 생략한다.

- `collapsible` — 머리글의 토글(`title` 문구)로 조건을 펼치고 접는다. `defaultOpen={false}`가 아니면 처음에 펼쳐져 있다 → `Collapsible`
- `columns-2` — `columns={2}`. 패널의 안쪽 폭이 64rem 이상이면 한 줄에 필드 두 개. `wide`인 필드는 한 줄을 다 쓴다. 짧은 조건이 많을 때 쓴다 → `TwoColumns`

## 상태

- `default` — 모든 조건이 보이고 아직 검색하지 않았다 → `Default`
- `collapsed` — `collapsible`이고 접혀 있다. 머리글과 토글만 보인다 → `Collapsed`
- `values-read` — 값이 있는 MultiValueInput. 아래 줄에 읽은 개수를 보여 준다("4개 입력") → `ValuesRead`
- `pasted` — 같은 값이 섞인 열을 붙여 넣었다. 값마다 한 번만 읽고 뺀 중복 개수를 알려 준다("4개 입력 · 중복 1개 제외") → `Pasted`
- `too-many` — `max`보다 많다. 아래 줄이 `color.danger.fg`로 바뀌어 한도를 말하고, 입력은 `aria-invalid`다. 패널은 그래도 검색한다. 검색할지는 페이지가 정한다 → `TooMany`
- `searched` — 검색을 누른 뒤. `onSearch`가 실행되고 페이지가 무엇으로 검색했는지 알려 준다 → `Searched`
- `reset` — 초기화를 누른 뒤. `onReset`이 페이지 기본값으로 되돌리고, MultiValueInput의 글자도 새 값을 따른다 → `ResetAfterChanges`
- 비어 있는 MultiValueInput은 개수 대신 값을 나누는 방법을 안내한다.
- 마우스를 올렸을 때의 모양은 Button과 토글의 것을 따른다.

## 좁은 화면

- 패널 안쪽 폭이 48rem 미만이면 필드마다 한 열이다. 라벨이 컨트롤 위에 온다. 한 필드 안의 컨트롤은 필요한 만큼 여러 줄로 넘어간다.
- 패널 안쪽 폭이 48rem 미만이면 검색과 초기화가 너비를 나눠 쓰고, 각 버튼을 6rem씩 둘 수 없으면 한 줄에 하나씩 쌓는다. 넓을 때는 조건 아래 가운데에 둔다.

## 접근성

- 역할: 패널은 `<form role="search">`이고, `title`(기본 "Search filters")이 이름인 검색 랜드마크다.
- 라벨: 컨트롤이 하나인 필드는 라벨이 그 컨트롤의 라벨이다. MultiValueInput은 필드 라벨을 스스로 가져간다. 다른 컨트롤은 `htmlFor`에 그 컨트롤의 `id`를 넘긴다. 컨트롤이 여러 개인 필드는 라벨이 이름인 `group`이다. 그 컨트롤마다 이름도 따로 준다(`aria-label="시작일"`).
- 키보드: `Tab`은 토글(`collapsible`일 때), 읽는 순서대로 각 조건, 그다음 검색과 초기화로 간다. 한 줄 입력에서 `Enter`를 누르면 여느 폼처럼 검색한다. MultiValueInput에서는 줄을 바꾼다. Button에서는 `Enter`나 `Space`로 누른다.
- IME: 한 줄 입력에서 한글(또는 다른 IME) 조합 중에 누른 `Enter`는 조합만 끝내고 검색하지 않는다.
- 포커스: 검색과 초기화를 눌러도 포커스는 그 자리에 있다. 초기화가 포커스를 옮기지 않는다. 토글은 Collapsible을 따른다(`aria-expanded`, `color.focus` 링).
- MultiValueInput의 개수 줄은 입력의 설명(`aria-describedby`)이자 polite 라이브 영역이라, 입력하거나 붙여 넣은 뒤 스크린 리더가 새 개수를 읽는다. `max`를 넘으면 입력이 `aria-invalid`가 되고, 빨간색만이 아니라 글로 한도를 말한다.
- 내장 문구: 영어가 기본이다. 바꿀 항목만 `labels`로 넘긴다. 예: SearchPanel에 `labels={{ title: "검색 조건", search: "검색", reset: "초기화" }}`, MultiValueInput에 `` labels={{ hint: "쉼표, 띄어쓰기, 줄바꿈으로 나눠 입력해요", count: (n, d) => `${n}개 입력${d ? ` · 중복 ${d}개 제외` : ""}`, tooMany: (n, max) => `${n}개를 입력했어요. 한 번에 ${max}개까지 검색할 수 있어요` }} ``.
- `name`을 주면 MultiValueInput은 값마다 폼 항목을 하나씩 보내므로, `onSearch`의 FormData에서 `getAll(name)`으로 읽는다.

## 간격

- 아래 테두리와 구분선은 기본값 outlined에만 해당한다.
- 패널 모서리 `radius.lg`, 테두리 `color.line.default`, 배경 `color.surface.default`, 글자 `text.body-sm`.
- 패널 안쪽 폭이 48rem 이상이면 라벨 열은 7~12rem 안에서 가장 긴 라벨에 맞춘다. 긴 라벨은 줄을 바꾼다. 배경은 `color.surface.subtle`, 위아래 `spacing.sm`, 양옆 `spacing.md`다. 조건 칸도 같은 여백이다. 필드 사이는 `color.line.default` 선으로 나눈다.
- 패널 안쪽 폭이 48rem 미만이면 필드는 위아래 `spacing.sm`, 양옆 `spacing.md`, 라벨과 컨트롤 사이 `spacing.xs`다.
- 필드 안 컨트롤 사이는 `spacing.xs`다.
- 검색과 초기화의 둘레는 `spacing.md`, 사이는 `spacing.xs`다. 패널 안쪽 폭이 12rem 미만이면 머리글과 필드, 동작의 좌우 여백은 `spacing.xs`다. 8.5rem 미만은 `spacing.2xs`로 줄여 날짜 전체가 보이게 한다.
- MultiValueInput의 개수 줄은 `text.label-sm`, `color.fg.subtle`이고 입력 아래 `spacing.2xs`에 있다.
- 접는 머리글은 위아래 `spacing.sm`, 양옆 `spacing.md`이고, 조건은 `color.line.default` 선 아래로 펼쳐진다.

```pottery-rules
{
  "SearchPanel": { "border-radius": "radius.lg" },
  "SearchField": { "padding": "spacing.md", "gap": "spacing.xs" }
}
```
