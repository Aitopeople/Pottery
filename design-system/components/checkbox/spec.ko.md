# Checkbox

unstyled와 classNames로 꾸밀 때도 포커스와 선택 상태를 구분한다.

목록에서 여러 항목을 고르거나 하나의 설정을 켜고 끈다. 상위 항목이 일부만 선택되면 `indeterminate`를 쓴다.

## 사용자가 정하는 내용

선택 대상, 접근 가능한 이름, 일괄 동작의 범위를 정한다. 같은 범위의 선택 결과로 부분 선택 상태를 계산한다.

## 사용

- 약관 동의나 테이블 행 선택처럼 서로 독립된 예/아니요 선택에 쓴다. 값은 폼을 저장할 때 반영된다.
- 한 질문 아래 관련된 선택지가 여러 개면 CheckboxGroup을 쓴다.
- 바꾸는 즉시 적용되는 설정은 Switch를 쓴다. 여러 선택지 중 하나만 고를 수 있으면 RadioGroup을 쓴다.
- 하위 항목이 일부만 선택된 상위 체크박스에 `indeterminate`를 준다. 표시용 상태라서 전부 선택되거나 전부 해제되면 직접 지워야 한다.

## 변형

`size`는 sm, md, lg 중 하나다. md는 `component.checkbox.size`를 따른다. 레이블은 상자 옆에 둔다.

## 좁은 화면

연결한 문구는 컨트롤 옆에서 줄바꿈한다. 마지막 줄을 눌러도 의도한 항목이 바뀌는지 확인한다.

## 상태

- `default` — 선택 안 됨. `color.line.strong` 테두리의 빈 상자 → `Unchecked`
- `checked` — `checked` 또는 `defaultChecked`. 상자가 `color.primary`로 채워지고 `color.on-primary` 체크 표시가 나온다 → `Checked`
- `indeterminate` — `indeterminate`. 같은 채움에 체크 대신 가로줄이 나오고 `aria-checked="mixed"`가 된다 → `Indeterminate`
- `disabled` — `disabled` prop. `data-disabled`가 붙고 불투명도 50%, 금지 커서가 되며 탭 순서에서 빠진다 → `Disabled`
- `focus-visible` — 키보드로 포커스했을 때의 포커스 링 → `FocusVisible`
- `invalid` — invalid인 Field 안에서 상자 테두리가 `color.danger.fg`가 된다(`data-invalid`) → `Invalid`
- hover 스타일은 없다.

## 접근성

- 역할: `aria-checked`(`true`, `false`, `mixed`)를 가진 `<span role="checkbox">`와, `name`과 `value`를 폼 제출에 싣는 숨은 `<input type="checkbox">`(Base UI Checkbox).
- 키보드: 비활성화되지 않았다면 `Tab`으로 포커스가 온다. `Space`로 켜고 끈다. `Enter`로는 바뀌지 않고, Base UI가 감싼 폼을 제출한다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px.
- 이름: 체크박스와 텍스트를 `<label>`로 감싼다(Base UI가 `aria-labelledby`로 잇는다). 보이는 레이블이 없으면 `aria-label`을 둔다.
- 체크 영역은 18px이지만 레이블을 감싸 터치 영역을 넓힌다. 그러면 레이블 전체를 눌러도 켜고 끌 수 있다(스토리 `WithLabel`).

## 간격

- 상자는 18px 정사각형, 모서리는 `component.checkbox.radius`(`radius.sm`), 체크 아이콘은 12px.
- 체크박스와 레이블 사이는 `spacing.xs`(감싸는 `<label>`에 준다. CheckboxGroupItem이 그렇게 한다).

```pottery-rules
{
  "Checkbox": { "border-radius": "radius.sm" }
}
```
