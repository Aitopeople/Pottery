# Number Field

양옆에 줄이기·늘리기 버튼이 있는 숫자 입력이다.

## 사용자가 정하는 내용

범위와 증감 단위, 표시 단위와 반올림을 정한다. 앞자리 0이 중요한 식별자는 Input을 쓴다.

## 사용

- 수량처럼 작은 범위의 정수에 쓴다. 금액처럼 큰 수는 Input에 inputMode="numeric".
- 값에 한계가 있으면 `min`과 `max`를 꼭 준다. 버튼과 `Home`/`End`가 이 한계를 따른다.
- 감으로 고르는 대략적인 값은 Slider를 쓴다(정확한 값이 필요하면 Number Field를 함께 둔다).
- 숫자로만 된 코드나 식별자(우편번호, 전화번호)에는 쓰지 않는다. Input을 쓴다.

## 변형

없음. 크기는 하나(높이 `spacing.control-md`)다. `className`은 버튼과 입력을 감싼 틀에 붙는다.

## 좁은 화면

양쪽 버튼 사이에서 음수와 긴 지역화 값을 본다. 부호와 단위, 한계를 확인할 수 있게 한다.

## 상태

- `default` — `defaultValue`(또는 `value`)의 값을 고정폭 숫자로 가운데 정렬해 보여 준다 → `Default`
- `disabled` — `disabled` prop. 틀이 `color.surface.muted`에 금지 커서가 되고, 값은 `color.fg.disabled`, 증감 버튼은 불투명도 50%가 되며(`data-disabled`), 입력은 포커스할 수 없고 타이핑을 무시한다 → `Disabled`
- `invalid` — invalid인 Field 안에서 틀 테두리가 `color.danger.fg`가 된다(`data-invalid`) → `Invalid`
- `focus-visible` — 입력에 포커스가 있는 동안 틀 전체에 `color.focus` 링 → `FocusVisible`
- 값이 `min`이나 `max`에 닿으면 해당 증감 버튼이 비활성화된다. 활성 증감 버튼에 hover하면 `color.surface.muted`가 된다. 포인터 상호작용이라 스토리가 없다.

## 접근성

- 역할: 두 `<button>` 사이의 텍스트 `<input>`(`inputMode="numeric"`, `aria-roledescription="Number field"`)이다(Base UI NumberField). NumberField에 준 `aria-label`은 input에 붙는다.
- 키보드: `Tab`으로 input에 포커스가 온다. 증감 버튼은 탭 순서에 없다. `ArrowUp`과 `ArrowDown`은 `step`만큼, `Shift`와 함께면 `largeStep`(10)만큼, `Alt`와 함께면 `smallStep`(0.1)만큼 값을 바꾼다. `min`과 `max`가 있으면 `Home`과 `End`로 그 값으로 간다. 숫자를 직접 입력할 수도 있다.
- 포커스: `:focus-within`에서 `color.focus` 링, 두께 2px, 틀 테두리 위로 1px 안쪽. 입력을 클릭해도 보인다.
- 이름: 보이는 레이블과 같은 `aria-label`을 NumberField에 준다. 증감 버튼의 이름은 기본으로 "Decrease"와 "Increase"다.
- 내장 문구: 영어가 기본이다(`Decrease`, `Increase`). 다른 언어로 보이려면 바꿀 항목만 `labels`로 넘긴다. 예: `labels={{ decrement: "줄이기", increment: "늘리기" }}`
- −와 + 기호는 스크린 리더에서 숨긴 인라인 SVG이고, 버튼 이름은 `labels`에서만 온다.

## 간격

- 틀은 높이 `spacing.control-md`, 테두리 `color.line.strong`, 모서리 `radius.md`.
- 기본 너비는 두 버튼과 입력 칸에 맞춘다. 각 버튼의 너비는 `component.number-field.button-width`이며 틀 너비의 3분의 1을 넘지 않는다. 입력 칸의 기본 너비는 `component.number-field.input-width` (4.5rem)이고 양옆에 `color.line.default` 구분선이 있다. 틀의 너비를 바꾸면 입력 칸이 두 버튼 사이를 채운다.

```pottery-rules
{
  "NumberField": { "height": "spacing.control-md", "border-radius": "radius.md" }
}
```
