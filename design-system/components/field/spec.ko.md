# Field

레이블, 컨트롤, 도움말, 오류 문구를 하나의 입력 단위로 묶는다.

## 사용자가 정하는 내용

항상 남는 이름, 도움말과 검사 시점을 정한다. 여러 입력에 걸친 질문은 Fieldset을 쓴다.

## 사용

- 보이는 레이블이 필요한 폼 컨트롤은 모두 감싼다. 텍스트는 FieldControl을, Textarea·NativeSelect·Select·Combobox·Autocomplete 같은 컨트롤은 안에 둔다.
- 여러 Field를 한 제목 아래 묶으면 Fieldset, 함께 검증하고 제출하면 Form을 쓴다.
- FieldControl 옆에 맨 Label을 두지 않는다. FieldLabel은 컨트롤에 스스로 연결되지만 Label은 그렇지 않다.
- 오류 문구는 무엇이 틀렸는지만이 아니라 무엇을 하면 되는지 적는다("연락처를 입력한다").

## 변형

없음. FieldLabel, FieldControl, FieldDescription, FieldError를 필요한 만큼 조합한다.

## 좁은 화면

긴 이름은 입력 위로 올린다. 오류가 줄을 바꾸거나 사라진 뒤에도 입력과 오류의 시작선을 맞춘다.

## 상태

- `default` — 레이블, 컨트롤, 도움말. 오류는 검증에 실패할 때까지 숨는다 → `Default`
- `focus-visible` — 키보드로 포커스했을 때 컨트롤의 포커스 링 → `FocusVisible`
- `disabled` — Field의 `disabled`. 컨트롤이 `color.surface.muted`, `color.fg.disabled`가 되고 포커스할 수 없다 → `Disabled`
- `invalid` — Field의 `invalid`나 검증 실패. 컨트롤 테두리가 `color.danger.fg`가 되고 `aria-invalid`가 붙으며 FieldError가 보인다 → `Invalid`
- 검증은 기본적으로 폼을 제출할 때 하고, 그 뒤로는 바뀔 때마다 다시 한다(Base UI `validationMode="onSubmit"`). Field나 Form의 `validationMode`로 바꾼다.

## 접근성

- 역할: Field와 하위 요소는 평범한 요소를 렌더링한다. `<div>`, `<label>`, `<input>`, 도움말은 `<p>`, 오류는 `<div>`. 컨트롤은 자기 역할을 그대로 가진다.
- 키보드: Field가 더하는 키는 없다. `Tab`으로 컨트롤에 가고, 레이블을 누르면 컨트롤에 포커스한다.
- 포커스: `:focus-visible`에서만 컨트롤에 `color.focus` 외곽선, 두께 2px, 안쪽으로 1px.
- 이름: FieldLabel은 `for`/`id`와 `aria-labelledby`로 연결된다. FieldDescription과 보이는 FieldError는 `aria-describedby`로 연결돼 스크린 리더가 컨트롤과 함께 읽는다. 유효하지 않은 컨트롤에는 `aria-invalid="true"`가 붙는다.

## 간격

- 레이블, 컨트롤, 도움말, 오류 사이는 `spacing.2xs`.
- FieldControl: 높이 `spacing.control-md`, 좌우 패딩 `spacing.sm`, 모서리 `radius.md`.
- FieldLabel은 `text.body-sm` 중간 굵기, FieldDescription과 FieldError는 `text.caption`.

```pottery-rules
{
  "Field": { "gap": "spacing.2xs" },
  "FieldControl": { "padding": "spacing.sm", "height": "spacing.control-md", "border-radius": "radius.md" }
}
```
