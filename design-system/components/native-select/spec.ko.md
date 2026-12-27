# Native Select

classNames로 root, control, icon을 꾸민다. unstyled에서는 브라우저 기본 선택 표시를 사용한다.

다른 입력과 같은 모양으로 꾸민 브라우저 기본 `<select>`.

## 사용자가 정하는 내용

기본 선택지의 값과 이름, 폼 동작을 정한다. 별도 팝업은 Select, 검색은 Combobox를 쓴다.

## 사용

- 선택지가 많거나 모바일이 주 사용 환경일 때 쓴다. 운영체제의 선택기가 빠르고 익숙하다.
- 검색이 필요하면 Combobox를 쓴다. 데스크톱에서 체크 표시가 있는 팝업 목록이 필요하면 Select를 쓴다.
- 자식으로 `<option>`을 넘긴다. placeholder가 필요하면 첫 항목으로 `<option value="" disabled>`를 두고 `defaultValue=""`를 준다.

## 변형

없음. `spacing.control-md` 높이의 모양 하나다. 너비는 `className`으로 바꾼다.

## 좁은 화면

기본 입력과 운영체제 선택창에서 가장 긴 값을 본다. 플랫폼이 자르면 가까이에 원문을 제공한다.

## 상태

- `default` — 기본 상태. 첫 선택지가 보인다 → `Default`
- `focus-visible` — 키보드로 포커스했을 때의 포커스 링 → `FocusVisible`
- `invalid` — `aria-invalid`(또는 `data-invalid`)를 주면 테두리가 `color.danger.fg`가 된다 → `Invalid`
- `disabled` — `disabled` prop. 배경이 `color.surface.muted`, 커서가 not-allowed가 되고 포커스할 수 없다
- hover 스타일은 없다.

## 접근성

- 역할: 네이티브 `<select>`(접근성 트리에서는 `combobox`). 선택지는 스크린 리더와 플랫폼 선택기가 처리한다.
- 키보드: `Tab`으로 포커스한다. 나머지는 브라우저가 처리한다. `ArrowUp`/`ArrowDown`으로 선택지를 바꾸거나(플랫폼에 따라 목록을 연다), `Alt`+`ArrowDown`이나 `Space`로 목록을 열고, 글자를 치면 맞는 선택지로 가며, `Escape`로 닫는다.
- 포커스: `:focus-visible`에서만 `color.focus` 외곽선, 두께 2px, 안쪽으로 1px.
- 이름: Field 안에서는 FieldLabel, FieldDescription, FieldError, `name`, 비활성 상태가 저절로 연결된다. 그 밖에서는 `aria-label`을 주거나 Label을 `htmlFor`/`id`로 연결한다. `aria-invalid`를 줄 때는 보이는 오류 문구를 `aria-describedby`로 연결한다.
- 화살표 아이콘은 장식이다(`aria-hidden`).

## 간격

- 높이 `spacing.control-md`, 모서리 `radius.md`.
- 왼쪽 패딩 `spacing.sm`. 오른쪽 패딩 `spacing.xl`은 글자가 화살표에 닿지 않게 하고, 화살표는 오른쪽 끝에서 `spacing.sm` 안쪽에 있다.

```pottery-rules
{
  "NativeSelect": { "padding-right": "spacing.xl", "padding": "spacing.sm", "height": "spacing.control-md", "border-radius": "radius.md" }
}
```
