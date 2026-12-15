# Section

페이지 구역. 페이지 단위 세로 간격은 Section이 맡아서 모든 페이지가 같은 리듬을 갖는다.

## 사용자가 정하는 내용

제목 단계, 주제와 동작을 정한다. 최상위 영역 간격은 PageShell, 내부 순서 배치는 Stack이 맡는다.

## 사용

- 요약, 최근 주문, 설정 묶음처럼 페이지의 최상위 구역에 쓰고, Container 안에 형제로 나란히 둔다.
- 구역 안 요소 사이 간격은 Stack을 쓴다.
- 구역 사이에 margin이나 패딩 클래스를 덧붙이지 않는다. 테마에서 `layout.*` 토큰을 바꾼다.
- 테두리가 있는 면이 필요하면 Section 안에 Card를 둔다.

## 변형

없음. 간격은 위치로만 정해진다. 첫 구역과 마지막 구역은 페이지 위쪽, 콘텐츠 아래쪽 간격을 받는다.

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

- 위아래 패딩은 `layout.section-gap`(`spacing.2xl`).
- 첫 구역의 위 패딩은 `layout.page-top`(`spacing.xl`), 마지막 구역의 아래 패딩은 `layout.content-bottom`(`spacing.3xl`).
- Section은 좌우 패딩을 더하지 않는다. 페이지 거터는 Container가 정한다.

```pottery-rules
{
  "Section": { "padding": "layout.section-gap" }
}
```
