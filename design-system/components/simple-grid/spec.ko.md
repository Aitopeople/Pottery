# SimpleGrid

minChildWidth에는 sm, md, lg 또는 280px, 18rem, var(--tile) 등 CSS 길이 값을 쓸 수 있다. 최솟값은 가용 너비를 넘지 않는다.

gap과 별도로 rowGap과 columnGap을 정할 수 있다. align은 교차축을, justifyItems는 셀 내부 가로 정렬을 정한다. 반응형 값은 { base, md, lg }를 쓴다. 기본은 화면 기준이다. @container 부모 아래에서 respondTo="container"를 주면 42rem과 56rem 기준으로 전환한다.

카드 목록처럼 같은 너비의 칸을 나열한다. 열 수는 남는 너비에 따라 저절로 바뀐다.

## 사용자가 정하는 내용

사용 가능한 최소 칸 너비와 간격을 정한다. 칸 수 지정은 Grid, 카드 대응 영역 정렬은 CardGroup을 쓴다.

## 사용

- 카드, 지표 타일, 썸네일처럼 같은 종류의 항목을 반복할 때 쓴다. 칸이 행을 채우고 넘치면 다음 행으로 넘어가므로 브레이크포인트를 따로 관리하지 않는다.
- 구역마다 정해진 열 수를 차지하는 페이지 레이아웃은 Grid를 쓴다.
- 너비가 제각각인 태그나 칩은 Wrap을 쓴다.

## 변형

- `sm` · `md` · `lg` — `minChildWidth`로 정하는 칸의 최소 너비(12rem, 16rem, 22rem). 부모가 더 좁으면 부모 너비의 한 열로 줄인다. 기본은 `md` → `MinChildWidths`

## 좁은 화면

열 수가 바뀌기 직전과 직후를 본다. 넓은 자식이나 긴 단어도 한 열에서 들어가야 한다.

## 상태

- `default` — 최소 너비 `sm`으로 놓은 카드 행 → `Cards`
- SimpleGrid에는 상호작용 상태가 없다. 항목이 없으면 빈 상자만 남으므로 Empty를 대신 보여 준다.

## 접근성

- 역할: 역할이 없는 `<div>`. 칸들이 목록이고 화면 낭독기 사용자에게 개수가 중요하면 SimpleGrid에 `role="list"`, 각 칸에 `role="listitem"`을 준다.
- 키보드: 포커스를 받지 않는다. 탭 순서와 읽기 순서는 DOM 순서, 곧 왼쪽에서 오른쪽, 위 행에서 아래 행 순이다.
- 포커스: 자체 포커스 표시가 없다.

## 간격

- `gap`은 `spacing.*` 토큰 이름이나 `{ base, md, lg }`를 받는다. 기본은 `spacing.md`이고, 열 간격과 행 간격에 함께 적용된다.
- 칸 안쪽 여백은 칸이 정한다(Card는 `spacing.lg`).

```pottery-rules
{
  "SimpleGrid": { "gap": "spacing.md" }
}
```
