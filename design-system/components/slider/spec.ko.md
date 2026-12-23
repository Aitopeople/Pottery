# Slider

트랙 위의 썸을 끌어 범위 안에서 값을 고른다.

## 사용자가 정하는 내용

범위와 증감 단위, 표시 단위와 접근 가능한 값을 정한다. 정밀한 입력은 NumberField를 쓴다.

## 사용

- 할인율이나 음량처럼 정확한 값보다 대략적인 범위가 중요할 때 쓴다. 정확한 값이 필요하면 Number Field를 함께 둔다.
- 사람들이 값을 읽어야 하면 현재 값을 슬라이더 옆(또는 레이블)에 보여 준다.
- `min`, `max`, `step`을 의미 있는 값으로 정한다. 기본 범위는 0~100, 간격 1이다.
- 정확한 숫자 입력만 필요하면 Number Field나 Input을 쓴다. 범위를 고르려면 값을 두 개 넘긴다(`defaultValue={[20, 60]}`). 값마다 썸을 하나씩 그린다.

## 변형

가로 방향이고 컨테이너 너비를 채운다. 너비는 `className`(예: `max-w-…`)으로 제한한다.
- `vertical` — `orientation="vertical"`. 트랙을 세우고 가장 작은 값을 아래에 둔다. 높이는 최소 8rem이고, 더 높이려면 `className`(예: `h-…`)으로 정한다 → `Vertical`
- `range` — 값 두 개, 썸 두 개. 채움이 둘 사이에 놓인다 → `Range`

## 좁은 화면

양 끝과 손잡이 조작 공간을 유지한다. 트랙 옆에서 스크롤이 되고 키로 양 끝에 닿는지 확인한다.

## 상태

- `default` — 썸이 `defaultValue`(또는 `value`)에 있고, 트랙의 채워진 부분이 `color.primary`다 → `Default`
- `disabled` — `disabled` prop. `data-disabled`가 붙고 불투명도 50%, 포인터와 키보드 입력을 무시하며 탭 순서에서 빠진다 → `Disabled`
- `focus-visible` — 키보드로 포커스했을 때 썸 둘레의 포커스 링 → `FocusVisible`
- 끄는 동안 썸에 `data-dragging`이 붙는다. hover나 드래그 전용 스타일은 없다.

## 접근성

- 역할: 썸 안에 화면에 보이지 않는 `<input type="range">`(역할 `slider`)가 있고 `aria-valuenow`, `min`, `max`를 가진다(Base UI Slider). Slider에 준 `aria-label`은 이 input에 붙는다.
- 키보드: `Tab`으로 썸에 포커스가 온다. `ArrowRight`/`ArrowUp`은 `step`만큼 올리고 `ArrowLeft`/`ArrowDown`은 내린다. `Shift`와 함께 누르거나 `PageUp`/`PageDown`을 누르면 `largeStep`(기본 10)만큼 움직인다. `Home`과 `End`는 `min`과 `max`로 간다.
- 포커스: 썸의 input이 `:focus-visible`일 때 썸 둘레에 `color.focus` 링, 두께 2px, 오프셋 2px.
- 이름: 보이는 레이블과 같은 `aria-label`을 Slider에 준다. 래퍼는 `aria-label`만 썸의 input으로 넘긴다. 범위에서는 `labels.thumb`가 그 이름으로 썸마다 이름을 만든다("Price, minimum", "Price, maximum"). 숫자만으로 뜻이 모호하면(퍼센트, 금액) Slider에 `format`(`Intl.NumberFormat` 옵션)을 준다. Base UI가 서식을 적용한 값을 `aria-valuetext`로 읽어 준다.
- 내장 문구: PotteryProvider나 페이지의 언어에 따라 한국어나 영어로 쓴다(범위 손잡이의 이름, "가격, 최솟값"). 바꿀 항목만 `labels`로 넘긴다.

## 간격

- 컨트롤 줄 높이는 `spacing.control-sm`이라 포인터와 터치로 썸을 잡을 여유가 있다.
- 세로일 때는 컨트롤의 너비가 `spacing.control-sm`이다.
- 트랙은 높이 6px, 끝이 `radius.max`, 색은 `color.surface.muted`. 썸은 18px, `radius.max`, 2px `color.primary` 테두리와 `shadow.sm`.

```pottery-rules
{
  "Slider": { "height": "spacing.control-sm" }
}
```
