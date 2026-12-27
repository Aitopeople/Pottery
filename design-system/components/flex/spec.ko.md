# Flex

gap과 별도로 rowGap과 columnGap을 정할 수 있다. align은 교차축을, justify는 주축 분배를 정한다. 반응형 값은 { base, md, lg }를 쓴다. 기본은 화면 기준이다. @container 부모 아래에서 respondTo="container"를 주면 42rem과 56rem 기준으로 전환한다.

방향, 정렬, 양끝 배치, 줄바꿈까지 조정하는 flex 배치.

## 사용자가 정하는 내용

축과 분배, 정렬, 줄바꿈을 정한다. 단순 순서는 Stack, 여러 줄의 공통 열은 Grid를 우선한다.

## 사용

- Stack으로 부족할 때 쓴다. 방향 반전(`row-reverse`, `column-reverse`), 양끝 정렬이나 균등 배치가 필요한 경우다.
- 한 방향 배치와 간격만 필요하면 Stack을 먼저 쓴다.
- 나머지는 모아 두고 한 요소만 끝으로 밀려면 Flex나 HStack 안에 Spacer를 둔다.
- 넘치면 줄이 바뀌는 태그나 칩은 Wrap을 쓴다. 열 배치는 Grid나 SimpleGrid를 쓴다.

## 변형

없음. 배치는 prop으로 정한다: `direction`(기본 `row`, `column`, `row-reverse`, `column-reverse`), `align`(`start`, `center`, `end`, `stretch`, `baseline`), `justify`(`start`, `center`, `end`, `between`, `around`), `wrap`, `gap`.

## 좁은 화면

동작끼리 부딪히기 전에 긴 내용을 줄이거나 줄바꿈한다. 줄바꿈 뒤 첫 줄과 마지막 줄의 기준선을 본다.

## 상태

- `default` — 양끝으로 벌린 행 → `Between`
- Flex에는 상호작용 상태가 없다.

## 접근성

- 역할: 역할이 없는 `<div>`.
- 키보드: 포커스를 받지 않는다. 탭 순서는 자식의 DOM 순서를 따른다.
- 포커스: 자체 포커스 표시가 없다.
- `row-reverse`와 `column-reverse`는 보이는 순서만 바꾸고 읽기 순서와 탭 순서는 바꾸지 않는다. 순서에 의미가 있으면 쓰지 말고 마크업에서 자식 순서를 바꾼다.

## 간격

- `gap`은 `spacing.*` 토큰 이름이나 `{ base, md, lg }`를 받는다. 기본 간격은 없다.
- 한 행에 놓인 컨트롤 사이는 나란한 버튼처럼 `spacing.sm`을 쓴다.

```pottery-rules
{
  "Flex": { "gap": "spacing.sm" }
}
```
