# Container

페이지 콘텐츠의 최대 너비와 좌우 여백을 정하고 페이지 가운데에 둔다.

## 사용자가 정하는 내용

읽을 폭과 바깥 여백을 정한다. 탐색이나 본문 랜드마크도 필요하면 PageShell을 쓴다.

## 사용

- 콘텐츠에 최대 너비와 좌우 여백이 필요한 곳에 Container 하나를 쓴다. 가장자리를 맞춰야 하는 페이지끼리는 같은 크기를 쓴다. 전체 폭을 쓰거나 열을 직접 정하는 페이지와 구역에는 쓰지 않는다.
- 기본은 `container.2xl`. 폼, 상세 정보, 설명 글은 줄 길이 때문에 business 프리셋에서도 `md`로 제한한다.
- Container를 겹쳐 쓰지 않는다. 카드나 대화상자 안에도 쓰지 않는다. 그쪽은 너비와 패딩을 스스로 정한다.
- 페이지 구역 사이 세로 간격은 Container 안에서 Section으로 준다.

## 변형

- `2xl` — 기본. 페이지 콘텐츠(`container.2xl`, 1376px) → `Page`
- `md` — 폼, 상세 정보, 설명 글(`container.md`, 768px) → `Form`
- `lg` · `xl` · `none` — `container.lg`(1024px), `container.xl`(1280px), 최대 너비 없음 → `Sizes`

## 좁은 화면

가로 여백을 한 곳에서 관리한다. 이웃한 섹션의 첫 글자 시작선을 맞추고 여백을 중복하지 않는다.

## 상태

- `default` — `2xl` 너비의 페이지 콘텐츠 → `Page`
- Container에는 상호작용 상태가 없다.

## 접근성

- 역할: 역할이 없는 `<div>`. 페이지 랜드마크(`<main>`, `<nav>`)는 그 안이나 바깥에 둔다.
- 키보드: 포커스를 받지 않는다.
- 포커스: 자체 포커스 표시가 없다.
- 너비 제한은 줄 길이를 읽기 좋게 지킨다. 긴 글에서 `size="none"`으로 풀지 않는다.

## 간격

- 좌우 여백은 페이지 거터 토큰을 따른다: 1024px 미만은 `layout.gutter-narrow`, 이상은 `layout.gutter`. 거터를 바꾸려면 Container에 패딩 클래스를 덧붙이지 말고 테마에서 이 두 토큰을 바꾼다.
- 최대 너비는 `size`에 따라 `container.md` · `-lg` · `-xl` · `-2xl`. Container는 위아래 패딩을 더하지 않는다.

```pottery-rules
{
  "Container": { "padding": "layout.gutter-narrow" }
}
```
