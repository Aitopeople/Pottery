# Stack

축별 간격을 지정하면 해당 지점부터 gap보다 우선한다. 첫 지정 지점 전에는 기본값을 유지한다. align은 교차축을, justify는 주축 분배를 정한다. 반응형 값은 { base, md, lg }를 쓴다. 기본은 화면 기준이다. @container 부모 아래에서 respondTo="container"를 주면 42rem과 56rem 기준으로 전환한다.

긴 텍스트를 담은 가변 자식에 shrinkChildren을 쓴다. 실제 패널 폭에서 동작 대상의 최소 크기를 확인한다.

형제 요소 사이의 간격을 한 방향으로, 한 곳에서 정한다. 특정 자식만 간격을 달리할 때는 margin을 쓸 수 있다.

## 사용자가 정하는 내용

방향, 간격과 줄바꿈 허용 여부를 정한다. 여러 행의 열 경계를 맞추면 Grid를 쓴다.

## 사용

- 폼 필드, 카드 내용, 필터 행처럼 한 열이나 한 행에 고른 간격으로 놓을 요소에 쓴다.
- `Stack`은 기본이 열이다. `HStack`은 항목을 세로 가운데로 맞춘 행, `VStack`은 열이다.
- 페이지 구역 사이에는, 페이지끼리 같은 리듬을 쓰면 Section을, 페이지가 리듬을 직접 정하면 간격 유틸리티를 쓴다.
- Stack에서도 방향 반전과 균등 배치를 지원한다. 행과 줄바꿈에는 Flex나 Wrap도 쓸 수 있다.

## 변형

- `column` — Stack과 VStack. 자식을 위에서 아래로 놓는다
- `row` — HStack 또는 `direction="row"`. 자식을 왼쪽에서 오른쪽으로 놓고 세로 가운데로 맞춘다


## 좁은 화면

좁은 동작 행은 줄바꿈하거나 세로로 전환한다. 읽기와 키보드 순서는 유지한다.

## 상태

- `default` — 기본 상태의 열 → `Column`
- Stack에는 상호작용 상태가 없다.

## 접근성

- 역할: 역할이 없는 `<div>`.
- 키보드: 포커스를 받지 않는다. 탭 순서와 읽기 순서는 자식의 DOM 순서를 따른다.
- 포커스: 자체 포커스 표시가 없다.
- 관련된 컨트롤 묶음에 이름이 필요하면 Fieldset이나 ButtonGroup을 쓰거나, Stack에 `role="group"`과 `aria-label`을 준다.

## 간격

- `gap`은 간격 눈금과 용도별 이름을 받는다. 반응형 값은 `{ base, md, lg }`.
- 기본 간격은 Stack, HStack, VStack 모두 `spacing.md`.

```pottery-rules
{
  "Stack": { "gap": "spacing.md" },
  "HStack": { "gap": "spacing.md" },
  "VStack": { "gap": "spacing.md" }
}
```

간격은 반응형 프리셋과 CSS 길이 또는 변수를 지원한다. Grid의 열은 columns="2fr 3fr"처럼 지정할 수 있다.
