# Item

ItemContent의 fluid로 기본 최소 너비보다 좁게 줄일 수 있다.

direction과 align으로 미디어, 글, 동작의 배치를 바꾼다. 세로 및 역순 세로 배치는 콘텐츠의 자연스러운 높이를 따른다.

목록의 한 줄을 미디어, 제목과 설명, 작업이라는 일정한 구조로 만든다.

## 사용자가 정하는 내용

앞쪽 요소와 주 이름, 보조 정보와 동작을 정한다. 여러 레코드의 속성을 나란히 비교하면 Table을 쓴다.

## 사용

- 사람, 파일, 연동 항목 같은 짧은 목록의 행에 쓴다. 각 행에 제목, 필요하면 설명, 작업 한두 개가 있다.
- Avatar나 아이콘은 `ItemMedia`, 글자는 `ItemContent`(`ItemTitle`, `ItemDescription`), Button은 `ItemActions`에 둔다.
- 행을 열 기준으로 비교한다면 Table이나 Data Table을 쓴다. 목록에 속하지 않는 독립된 덩어리는 Card를 쓴다.
- 제목과 설명은 줄을 바꿔 끝까지 보여 준다. 공간이 부족하면 작업 버튼은 다음 줄로 내려간다.

## 변형

- `plain` → `Plain`. 반복 행은 위아래 `spacing.sm` 여백으로 시작한다.
- `muted` → `Muted`. 한 행을 `color.surface.subtle`로 구분한다. 선택 표시는 별도로 제공한다.
- `outlined` → `Outlined`. 독립된 행을 한 겹 선으로 감싼다. 기존 화면의 기본값이다.

## 좁은 화면

끝 동작이 줄을 바꿔도 항목 이름을 읽을 수 있어야 한다. 행 전체 링크 안에 다른 동작을 중첩하지 않는다.

## 상태

- `default` — 미디어, 제목, 설명, 작업 하나가 있는 기본 상태 → `Default`
- 항목은 상호작용하지 않으므로 자체 hover, 선택, 눌림 상태가 없다.

## 접근성

- 역할: `Item`은 일반 `<div>`, `ItemTitle`과 `ItemDescription`은 `<p>`다. 목록이라면 `<ul>`/`<li>` 안에 넣어서(또는 `role="list"` 안에서 `role="listitem"`을 줘서) 스크린 리더가 개수를 알리게 한다.
- 키보드: 항목 자체에는 없다. `ItemActions` 안의 컨트롤만 일반 `Tab` 순서로 포커스를 받는다.
- 포커스: 항목에는 없다. 안의 컨트롤이 자기 포커스 링을 보여 준다.
- 이름: 작업 버튼은 행의 제목 없이 읽히므로, 혼자 읽어도 뜻이 통하게 이름을 짓거나 제목을 넣는다(`aria-label="김하늘 배정"`).

## 간격

- muted와 outlined의 패딩은 `spacing.md`, 미디어·본문·작업 사이도 `spacing.md`.
- 제목과 설명 사이는 `spacing.3xs`.
- 작업 버튼 사이는 `spacing.xs`.
- outlined의 모서리 `radius.md`, 테두리 `color.line.default`, 표면 `color.surface.default`.

```pottery-rules
{
  "Item": { "padding": "spacing.md", "gap": "spacing.md" },
  "ItemContent": { "gap": "spacing.3xs" },
  "ItemActions": { "gap": "spacing.xs" }
}
```
