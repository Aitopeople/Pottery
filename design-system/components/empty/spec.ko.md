# Empty

align으로 내용을 정렬한다. classNames로 icon, title, description, action을 따로 꾸밀 수 있다. textAlign으로 본문 정렬을 요소 위치와 별도로 정한다.

왜 보여 줄 것이 없는지와 다음에 무엇을 하면 되는지를 알려 준다.

## 사용자가 정하는 내용

첫 사용, 검색 결과 없음, 비운 상태를 구분하고 다음 동작을 정한다. 실패는 Alert로 알린다.

## 사용

- 목록, 표, 검색 결과에 데이터가 없을 때 쓴다: 새 계정, 일치하는 결과가 없는 필터, 비운 받은편지함.
- 왜 비었는지(`title`)와 다음에 할 일(`description`, 할 일이 있으면 `action`)을 함께 적는다.
- Data Table 안에서는 이 컴포넌트 대신 `empty` prop을 쓴다. 메시지가 표 안에 남는다.
- 오류에는 쓰지 않는다. 불러오기에 실패했다면 다시 시도할 수 있는 Alert를 쓴다. 불러오는 동안에는 Skeleton이나 Spinner를 쓴다.

## 변형

- `with-action` — 제목 위에 원 안의 `icon`을, 설명 아래에 `action`(보통 Button)을 더한다

## 좁은 화면

설명과 다음 동작을 한 묶음으로 유지한다. 낮은 패널에서는 장식 여백을 먼저 줄인다.

## 상태

- `default` — 제목과 설명만 있는 기본 상태 → `Default`
- Empty에는 상호작용 상태가 없다. `action`이 자기 상태를 가진다.

## 접근성

- 역할: 일반 `<div>`. 제목은 제목 요소로, 기본은 `<h3>`이고 페이지 구조에 맞게 `headingLevel`(2–6)로 바꾼다. 설명은 `<p>`다.
- 키보드: Empty 자체에는 없다. `action`이 일반 `Tab` 순서로 포커스를 받는다.
- 포커스: Empty에는 없다. 작업 버튼이 자기 포커스 링을 보여 준다. 필터 결과가 Empty로 바뀌어도 포커스는 필터 컨트롤에 둔다.
- 이름: 제목, 설명, 작업 순서로 읽힌다. 아이콘은 장식이라 스크린 리더에서 숨긴다(`aria-hidden`). 이모지도 소리 내어 읽히지 않는다.
- Empty는 스스로 알리지 않는다. 검색 뒤에 나타난다면 결과 개수를 `role="status"` 영역에서 알린다.

## 간격

- 위아래 패딩은 `spacing.xl`, 좌우는 `spacing.md`. 아이콘·제목·설명·작업 사이는 `spacing.sm`.
- 작업 위에는 `spacing.xs`를 더 둔다.
- 아이콘 원은 너비 `spacing.2xl`, 배경 `color.surface.muted`, 모서리 `radius.max`.
- 설명은 최대 너비 24rem.

```pottery-rules
{
  "Empty": { "padding": "spacing.xl", "gap": "spacing.sm" }
}
```
