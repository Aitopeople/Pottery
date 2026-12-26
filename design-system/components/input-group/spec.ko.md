# Input Group

테두리 하나 안에서 입력 앞뒤에 아이콘, 단위, 버튼을 붙인 입력이다.

## 사용자가 정하는 내용

한 입력에 속할 앞뒤 정보와 인접 동작을 정한다. 이름이 다른 여러 입력은 Fieldset을 쓴다.

## 사용

- 검색 아이콘, 단위, 복사 버튼처럼 입력에 딸린 요소에만 쓴다.
- 애드온은 짧게 둔다. 아이콘 하나, `kg`이나 `원` 같은 단위, 작은 버튼 하나.
- 일반 텍스트 입력은 Input을 쓴다. 폼 전체에 작용하는 버튼은 입력 안이 아니라 옆에 Button으로 둔다.
- 레이블을 애드온에 넣지 않는다. 입력 자체에 레이블을 단다.

## 변형

- `leading` — 입력 앞의 InputGroupAddon. 검색 아이콘 등 → `Default`
- `trailing` — 입력 뒤의 InputGroupAddon. 단위 등 → `Default`
- `with-button` — 뒤쪽 애드온 안의 작은 ghost Button. 복사 등 → `WithButton`

## 좁은 화면

값과 커서를 볼 공간을 지킨다. 입력 폭이 사라지기 전에 긴 동작을 아래로 옮긴다.

## 상태

- `default` — 기본 상태. 그룹 전체에 `color.line.strong` 테두리 → `Default`
- `focus-visible` — 입력에 포커스가 있는 동안 그룹 전체에 링이 둘린다 → `FocusVisible`
- `disabled` — InputGroupInput의 `disabled`. 틀이 `color.surface.muted`에 금지 커서가 되고, 입력값은 `color.fg.disabled`로 바뀐다. 단위는 계속 읽을 수 있도록 `color.fg.subtle`을 유지한다 → `Disabled`
- `invalid` — 입력이 invalid다(invalid인 Field 안이거나 `aria-invalid`). 틀 테두리가 `color.danger.fg`가 된다 → `Invalid`
- hover 스타일은 없다.

## 접근성

- 역할: InputGroup은 일반 `<div>`, InputGroupAddon은 `<span>`이고 역할이 없다. InputGroupInput은 네이티브 `<input>`(Base UI Input)이라 Field 안에서 FieldLabel과 함께 쓸 수 있다.
- 키보드: `Tab`은 텍스트·아이콘 애드온을 건너뛰고 입력에 온다. 애드온 안의 버튼은 입력 다음의 별도 `Tab` 정지점이다. 한국어처럼 IME로 글자를 조합하는 중에 누른 `Enter`는 `onKeyDown`에 전달하지 않는다.
- 포커스: `:focus-within`에서 `color.focus` 링, 두께 2px, 틀 테두리 위로 1px 안쪽. 입력을 클릭해도 보인다.
- 이름: InputGroupInput에 FieldLabel, `<label htmlFor>`, 또는 `aria-label`로 이름을 준다. 애드온 텍스트는 이름에 들어가지 않으므로 중요한 단위는 레이블에 넣는다("무게(kg)"). 장식용 아이콘은 `aria-hidden`, 아이콘만 있는 버튼은 `aria-label`을 준다.

## 간격

- 그룹의 최소 높이는 `spacing.control-md`, 모서리는 `radius.md`다. 입력 글자와 버튼이 커지면 틀도 함께 커진다.
- 애드온과 입력은 각각 좌우 패딩 `spacing.sm`. 애드온 내용은 `color.fg.subtle`.

```pottery-rules
{
  "InputGroup": { "height": "spacing.control-md", "border-radius": "radius.md" },
  "InputGroupAddon": { "padding": "spacing.sm" },
  "InputGroupInput": { "padding": "spacing.sm" }
}
```
