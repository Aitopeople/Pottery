# Carousel

같은 무게의 슬라이드를 한 장씩 가로로 넘겨 보는 목록이다.

## 사용자가 정하는 내용

슬라이드와 순서, 이름, 탐색 방법을 정한다. 동시에 비교할 정보는 펼쳐진 목록을 우선한다.

## 사용

- 공지나 상품 이미지처럼 같은 무게의 콘텐츠를 넘겨 볼 때만 쓴다.
- 중요한 정보는 첫 장에 둔다. 다음 장으로 넘기지 않는 사람이 많다.
- 자동 넘김은 쓰지 않는다. Carousel에는 자동 재생이 없고, 바깥에서 덧붙이지도 않는다.
- 모든 항목이 중요하면 목록이나 그리드로 한꺼번에 보여준다. 순서가 있는 단계는 Stepper, 한 대상의 여러 보기는 Tabs를 쓴다.

## 변형

- `loop` — Carousel에 `loop`. 마지막 장에서 첫 장으로 돌아가므로 두 버튼 모두 비활성화되지 않는다

## 좁은 화면

밀지 않아도 탐색할 수 있게 한다. 슬라이드 위에서도 페이지를 세로로 스크롤할 수 있어야 한다.

## 상태

- `default` — 첫 장이 보인다. 돌아갈 장이 생길 때까지 이전 버튼이, 마지막 장에서는 다음 버튼이 비활성화된다 → `Default`
- 밀기와 끌기로도 장을 넘긴다. 포인터 상호작용이라 스토리가 없다.

## 접근성

- 역할: `aria-roledescription="carousel"`인 region이다. `aria-label`로 이름을 준다. CarouselItem은 `aria-roledescription="slide"`인 `role="group"`이고, "1 / 3"처럼 `aria-label`을 준다.
- 컨트롤: "Previous slide", "Next slide" 레이블을 가진 secondary `sm` Button 두 개이며, 내용은 스크린 리더에서 숨긴 인라인 SVG 화살표다.
- 내장 문구: 영어가 기본이다("Previous slide", "Next slide"). 다른 언어로 보이려면 바꿀 항목만 `labels`로 넘긴다. 예: `labels={{ previous: "이전", next: "다음" }}`
- 키보드: `Tab`으로 이전, 다음 버튼에 간다. `Enter`와 `Space`로 한 장씩 넘긴다. 슬라이드 위에서 화살표 키로 넘기는 기능은 없다.
- 포커스: 양 끝에서 버튼이 비활성화되어도 포커스를 유지하므로(`focusableWhenDisabled`, `aria-disabled`) 키보드 사용자가 페이지 맨 앞으로 튕기지 않는다. `:focus-visible`에서 Button의 `color.focus` 링이 보인다.
- 화면 밖으로 넘어간 슬라이드는 `inert`가 된다. 그 안의 링크와 버튼은 탭 순서에서 빠지고 스크린 리더도 건너뛴다. Embla가 어떤 장이 보이는지 재기 전까지는 모든 장에 닿을 수 있다.

## 간격

- 슬라이드 사이는 `spacing.md` 간격(CarouselItem의 왼쪽 패딩을 트랙이 상쇄한다).
- 컨트롤은 슬라이드 아래 `spacing.sm`에 오른쪽 정렬로 두고, 버튼 사이는 `spacing.xs`.

```pottery-rules
{
  "CarouselItem": { "padding": "spacing.md" }
}
```
