# Typography

제목, 본문, 인라인 코드의 글자 스타일. 글자 크기는 text 토큰 이름으로만 고른다.

## 사용자가 정하는 내용

글자 크기와 별개로 의미에 맞는 요소를 정한다. 폼 이름은 Label, 키는 Kbd를 쓴다.

## 사용

- 구역 제목에는 `Heading`, 문단과 보조 설명에는 `Text`, 문장 속 식별자(주문번호, 토큰 이름)에는 `Code`를 쓴다.
- 제목 단계(`level`)와 크기(`size`)는 따로 정한다: 문서 구조는 `level`, 보이는 크기는 `size`. 작은 제목도 `h2`일 수 있다.
- `display-xl`과 `display-lg`는 화면 폭에 따라 커지고 줄 길이를 고르게 나눈다. 어떤 화면이든 그 화면을 이끄는 것에 쓴다. 랜딩, 글, 앨범의 제목이나 업무 화면의 답 하나가 그렇다. 반복되거나 조작 옆에 놓이는 글자는 `display` 이하를 쓴다.
- display 크기 셋은 `font.display`, `tracking.display`, `font-weight.title`을 읽는다. 앞의 둘은 기본값이 없다. 제목은 제품이 `h1`에 정한 서체와 자간을, 그것도 없으면 주변 글의 것을 따른다. `className`에 쓴 서체 클래스는 테마보다 우선한다. 굵기는 semibold다. 굵기가 하나뿐인 서체라면 그 굵기로 맞춘다. 제품의 테마에서 정하거나, 랜딩 한 페이지라면 페이지 테마에서 정한다.
- 여러 줄 코드에는 CodeBlock, 키에는 Kbd, 폼 필드 이름에는 Label을 쓴다.
- 임의 클래스(`text-[15px]`)로 크기를 정하지 않는다. 가장 가까운 text 토큰을 고른다.

## 변형

- `heading-size` — Heading `size`: `display-xl` · `display-lg` · `display` · `lg` · `md`(기본) · `sm` → `Scale`, `LandingScale`
- `text-size` — Text `size`: `lg` · `md`(기본) · `sm` · `label` → `TextSizes`
- `tone` — Text `tone`: `default` · `subtle` · `danger` · `success` → `Tones`
- `code` — `color.surface.muted` 위 `font.mono`로 쓰는 인라인 `Code` → `Scale`

## 좁은 화면

긴 한글 제목, 띄어쓰기 없는 문자열과 글자 두 배를 시험한다. 글자 크기에 맞춰 행 높이도 늘린다.

## 상태

- `default` — `md` 크기의 본문 → `Body`
- 글자 스타일에는 상호작용 상태가 없다.

## 접근성

- 역할: `Heading`은 `level`에 따라 `h1`–`h4`(기본 `h2`), `Text`는 `<p>`, `Code`는 `<code>`를 그린다.
- 키보드: 없음. 글자는 포커스를 받지 않는다.
- 포커스: 없음.
- 이름: 제목은 자기가 시작하는 구역의 이름이 되고, 스크린 리더 사용자는 제목으로 이동한다. `level`은 보이는 크기가 아니라 페이지 구조로 정하고, 단계를 건너뛰지 않는다.
- `danger`와 `success` 톤은 색일 뿐이다. 무슨 일인지 글로도 적는다(빨간 글씨만이 아니라 "결제 실패 2건").
- 본문은 text 토큰의 줄 간격(한국어 본문 1.6)을 쓴다. 문단에 `leading-*`로 줄 간격을 좁히지 않는다.

## 간격

- 크기는 Heading이 `text.display-xl`, `text.display-lg`, `text.display-md`, `text.heading-lg`, `text.heading-md`, `text.heading-sm`, Text가 `text.body-lg`, `text.body-md`, `text.body-sm`, `text.label-sm`.
- `Code`는 좌우 패딩 `spacing.2xs`, 모서리 `radius.sm`.
- 제목과 문단 사이 간격은 글자 컴포넌트가 아니라 레이아웃(Stack의 `gap`)에서 정한다.

```pottery-rules
{
  "Code": { "padding": "spacing.2xs", "border-radius": "radius.sm" }
}
```
