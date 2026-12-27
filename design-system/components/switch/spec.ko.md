# Switch

unstyled와 classNames로 꾸밀 때도 포커스와 선택 상태를 구분한다.

설정 하나를 켜거나 끄고, 바뀐 값은 즉시 적용된다.

## 사용자가 정하는 내용

설정과 즉시 적용할 동작, 실패 시 처리를 정한다. 제출할 때 적용하는 선택은 Checkbox를 쓴다.

## 사용

- 누르는 즉시 적용되는 설정에만 쓴다. 저장 버튼을 눌러야 반영되는 값은 Checkbox.
- 동작이 아니라 설정 이름을 레이블로 쓴다. "자동 송장 출력 켜기"가 아니라 "자동 송장 출력". 켜짐과 꺼짐은 스위치가 보여 준다.
- 적용이 실패하거나 오래 걸릴 수 있으면 결과를 옆에(인라인 상태나 Toast로) 보여 주고, 실패하면 스위치를 되돌린다.
- 이름 있는 두 선택지(월간과 연간 등) 중에 고를 때는 RadioGroup이나 ToggleGroup을 쓴다.

## 변형

`size`는 sm, md, lg 중 하나다. md 트랙의 너비는 `component.switch.thumb-size`의 두 배에 좌우 패딩을 더한 값이다.

## 좁은 화면

설명이 길어도 이름과 조작을 가까이 둔다. 저장 실패 때 이름이 바뀌거나 초점이 옮겨지지 않는지 본다.

## 상태

- `default` — 꺼짐. `color.line.strong` 트랙에 썸이 시작 쪽에 있다 → `Off`
- `checked` — 켜짐. 트랙이 `color.primary`가 되고 썸이 끝 쪽으로 움직인다 → `On`
- `disabled` — `disabled` prop. `data-disabled`가 붙고 불투명도 50%, 탭 순서에서 빠진다 → `Disabled`
- `focus-visible` — 키보드로 포커스했을 때의 포커스 링 → `FocusVisible`
- `invalid` — invalid인 Field 안에서 트랙 둘레에 1px `color.danger.fg` 링이 생긴다(`data-invalid`). 트랙에는 눈에 보이는 테두리가 없다 → `Invalid`
- hover 스타일은 없다.

## 접근성

- 역할: `aria-checked`를 가진 `<span role="switch">`와 폼 제출용 숨은 `<input type="checkbox">`(Base UI Switch).
- 키보드: 비활성화되지 않았다면 `Tab`으로 포커스가 온다. `Space`와 `Enter` 모두 켜고 끈다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px.
- 이름: `aria-label`을 주거나, 보이는 텍스트와 함께 `<label>`로 감싼다. 이름에 "켜짐"·"꺼짐"을 넣지 않는다. `aria-checked`가 이미 알려 준다.

## 간격

- 기본 트랙은 높이 20px, 너비 36px, 모서리 `radius.max`이고, 16px 썸(`shadow.sm`) 둘레에 `spacing.3xs` 패딩을 둔다. 트랙 위아래의 투명 테두리를 포함한 클릭 영역의 최소 높이는 `spacing.lg`다. 켜지면 썸은 글의 진행 방향으로 16px 움직인다. LTR에서는 오른쪽, RTL에서는 왼쪽이다.

```pottery-rules
{
  "Switch": { "padding": "spacing.3xs" }
}
```
