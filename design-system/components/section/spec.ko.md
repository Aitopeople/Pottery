# Section

기본값은 spacing="none"이다. 일반 문서에서 인접한 구역 사이 간격을 더하려면 spacing="auto"를 선택한다.

제목과 내용을 한 구역으로 묶는다. CSS Grid, Flex 또는 부모 컴포넌트에서 간격을 정할 수 있다.

## 사용자가 정하는 내용

제목 단계, 주제와 동작을 정한다. 최상위 영역 간격은 PageShell, 내부 순서 배치는 Stack이 맡는다.

## 사용

- 요약, 최근 주문, 설정 묶음처럼 페이지의 최상위 구역에 쓰고, Container 안에 형제로 나란히 둔다.
- 구역 안 요소 사이 간격은 Stack을 쓴다.
- 테두리가 있는 면이 필요하면 Section 안에 Card를 둔다.

## 변형

auto는 일반 흐름에서 인접한 구역 사이에만 여백을 더한다. Stack, Flex, Wrap, Grid, SimpleGrid와 PageShell 안에서는 간격이 0이어도 부모 설정을 따른다.

## 좁은 화면

이웃한 섹션의 제목과 첫 내용 시작선을 맞춘다. 끝 동작을 제목 아래로 넘겨도 섹션 여백을 두 번 더하지 않는다.

## 상태

- `default` — 제목이 있는 두 구역 → `Default`
- Section에는 상호작용 상태가 없다.

## 접근성

- 역할: 네이티브 `<section>`. 접근 가능한 이름이 있어야 `region` 랜드마크가 되므로, 랜드마크로 찾아야 할 구역에는 제목을 가리키는 `aria-labelledby`를 준다.
- 구역마다 제목(페이지 `<h1>` 아래 `<h2>`)으로 시작해서 제목 탐색으로 닿게 한다.
- 키보드: 포커스를 받지 않는다.
- 포커스: 자체 포커스 표시가 없다.

## 간격

자동 간격을 선택한 경우에만 인접한 형제 사이에 layout.section-gap을 둔다.

```pottery-rules
{
  "Section": { "margin-top": "layout.section-gap" }
}
```
