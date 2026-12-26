# Checkbox Group

필터처럼 여러 값을 함께 고르는, 이름이 붙은 체크박스 목록이다.

## 사용자가 정하는 내용

그룹 이름, 선택지와 개수 제한을 정한다. 하나만 고르면 RadioGroup을 쓴다.

## 사용

- 한 질문 아래에서 선택지를 몇 개든 고를 때 쓴다. 표시할 상태, 알림 받을 채널 같은 것이다.
- 항목은 세로로 쌓인다. 레이블은 짧고 같은 형식으로 쓰고, 스크롤 없이 보이는 만큼만 둔다.
- 하나만 골라야 하면 RadioGroup을 쓴다. 켜고 끄는 선택이 하나뿐이면 Checkbox 하나를, 바로 적용되는 설정이면 Switch를 쓴다.
- 툴바에서 여러 토글을 함께 켤 때는 `multiple`을 준 ToggleGroup을 쓴다.

## 변형

없음. CheckboxGroupItem은 항상 Checkbox 뒤에 텍스트를 둔다. 다른 배치가 필요하면 CheckboxGroup 안에 Checkbox를 직접 조합한다.
CheckboxGroupItem은 레이블 줄에 붙는 `className`을 받고, 나머지 Checkbox prop(`disabled`, `autoFocus`)은 그대로 넘긴다.

## 좁은 화면

문구 길이 차이가 크면 한 열로 놓는다. 제한 오류를 그룹에 연결하고 확인할 수 있게 한다.

## 상태

- `default` — `defaultValue`(또는 `value`)에 있는 값이 선택된 상태 → `Default`
- `disabled` — CheckboxGroup에 `disabled`를 주면 모든 항목이, CheckboxGroupItem 하나에 주면 그 항목만 비활성화된다. 비활성 체크박스는 불투명도 50%가 되고 탭 순서에서 빠진다 → `Disabled`
- `focus-visible` — 키보드로 체크박스에 포커스했을 때의 포커스 링 → `FocusVisible`
- 각 항목은 Checkbox의 상태(선택, 선택 안 됨)도 가진다. hover 스타일은 없다.

## 접근성

- 역할: CheckboxGroup은 `<div role="group">`이다. CheckboxGroupItem은 Checkbox(`role="checkbox"`)를 감싼 `<label>`이라서 항목 텍스트가 체크박스의 이름이 된다.
- 그룹 이름: `aria-label`을 주거나, 화면에 보이는 질문을 `aria-labelledby`로 가리킨다. 폼 안이라면 legend가 있는 Fieldset도 된다.
- 키보드: 체크박스마다 `Tab` 정지점이 하나씩 있고 순서대로 이동한다. 비활성 항목은 건너뛴다. `Space`로 포커스된 체크박스를 켜고 끈다. 화살표 키 이동은 없다.
- 포커스: Checkbox의 포커스 링. `:focus-visible`에서만 `color.focus`, 두께 2px, 오프셋 2px.
- 그룹 값은 선택된 항목 `value`의 배열이고 `onValueChange`로 알려 준다. 폼과 함께 제출하려면 CheckboxGroup에 `name`을 준다. 체크된 항목마다 그 이름으로 `value`를 보낸다.

## 간격

- 항목 사이는 `spacing.xs`(CheckboxGroup).
- 체크박스와 텍스트 사이는 `spacing.xs`(CheckboxGroupItem). 항목 텍스트는 `text.body-sm`.

```pottery-rules
{
  "CheckboxGroup": { "gap": "spacing.xs" },
  "CheckboxGroupItem": { "gap": "spacing.xs" }
}
```
