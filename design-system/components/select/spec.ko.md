# Select

renderOption으로 항목을 구성한다. label에는 검색에 사용할 일반 텍스트를 유지한다.

id 또는 aria-labelledby로 이름을 연결하고 aria-describedby로 도움말을 연결한다. option.description은 부연 설명이다. 이름만으로도 각 항목을 구분한다.

팝업으로 열리는 목록에서 값 하나를 고른다.

`unstyled`로 기본 스타일을 빼면 초점과 상태 표시도 직접 정한다. `classNames`로 각 부위의 스타일을 지정할 수 있다.

## 사용자가 정하는 내용

선택지 문구와 값, 순서, 사용 가능 여부, 초기 선택을 정한다. 선택 해제와 연관 값의 처리 방식을 결정한다.

## 사용

- 선택지가 5개 이상이거나 화면 공간이 좁을 때 쓴다. 4개 이하는 RadioGroup을 검토한다.
- 목록이 길어서 검색해야 찾을 수 있으면 Combobox를 쓴다. 목록에 없는 값도 받아야 하면 Autocomplete를 쓴다.
- `name`을 주면 고른 값이 폼과 함께 제출되고, `required`를 주면 고르기 전에는 제출을 막는다.
- 모바일 중심 화면이나 아주 긴 단순 목록에는 플랫폼 기본 선택기를 띄우는 NativeSelect가 맞다.
- placeholder는 지시문이 아니라 고르는 대상의 이름("주문 상태")으로 쓴다.

## 변형

`size`로 트리거 최소 높이(sm, md, lg)를 고른다. 긴 값은 줄을 바꿔 표시한다.

## 좁은 화면

닫힌 상태에서도 선택값을 식별할 수 있게 한다. 가장자리에서 열고 가장 긴 선택지와 마지막 선택지, 키보드 복귀를 확인한다.

## 상태

- `default` — 아직 값이 없어 placeholder가 `color.fg.subtle`로 보인다 → `Default`
- `selected` — 값을 골랐다. 트리거에 그 레이블이 보인다 → `WithValue`
- `open` — 팝업에 선택지가 펼쳐지고 고른 항목에 체크가 붙는다. 비활성 선택지를 포함한다 → `Open`
- `focus-visible` — 키보드로 포커스했을 때의 포커스 링 → `FocusVisible`
- `disabled` — `disabled` prop. `data-disabled`가 붙고 불투명도 50%, 포커스할 수 없다
- `invalid` — invalid인 Field 안이거나(`data-invalid`) `aria-invalid`를 주면 트리거 테두리가 `color.danger.fg`가 된다. 고대비 모드에서는 점선이 된다 → `Invalid`
- hover는 트리거를 `color.surface.subtle`로, 가리킨 선택지를 `color.surface.muted`로 칠한다. 포인터 상호작용이라 스토리가 없다.

## 모션

- 목록은 `transition-duration.fast` 동안 `ease.out`으로 흐려지며 나타난다. 트리거 위나 아래에 놓이면 트리거 쪽에서 `motion.scale-enter`부터 커지고 `motion.offset-enter`만큼 밀려 나온다. 선택된 항목을 트리거에 맞춰 그 위에 열리면(`data-side="none"`, 마우스로 열 때 Base UI 기본) 항목이 트리거 자리에 머물도록 흐려지기만 한다. 사라질 때는 더 짧게(`transition-duration.instant`) 사라진다.
- 동작 줄이기(시스템 설정, 또는 상위 요소의 `data-motion="reduce"`)에서는 흐려지기만 한다.

## 접근성

- 역할: 트리거는 `role="combobox"`와 `aria-expanded`를 가진 `<button>`이고, 팝업은 `option`으로 이뤄진 `listbox`다(Base UI Select). 고른 선택지에는 `aria-selected`가 붙는다.
- 키보드: `Tab`으로 트리거에 포커스한다. `Enter`, `Space`, `ArrowDown`, `ArrowUp`으로 목록을 연다. 목록 안에서는 `ArrowDown`/`ArrowUp`으로 하이라이트를 옮기고, `Home`/`End`로 처음이나 끝 선택지로 가며, 글자를 치면 그 글자로 시작하는 다음 선택지로 간다. `Enter`나 `Space`로 하이라이트한 선택지를 고르고 목록을 닫는다. `Escape`는 값을 바꾸지 않고 닫는다. 비활성 선택지는 하이라이트되지만 고를 수 없다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px. 열면 포커스가 목록 안의 고른 선택지로 가고, 닫으면 트리거로 돌아온다.
- 이름: `aria-label`을 주거나 FieldLabel이 있는 Field 안에 둔다. placeholder는 레이블이 아니다.
- 내장 문구: PotteryProvider나 페이지의 언어에 따라 한국어나 영어로 쓴다("선택"). 바꿀 항목만 `placeholder`로 넘긴다.

## 간격

- 트리거의 최소 너비는 10rem과 사용 가능한 너비 중 작은 값이다. 너비가 부족하면 선택한 값이나 자리표시자는 줄을 바꿔 끝까지 보여준다.
- 트리거: 최소 높이 `spacing.control-md`, 좌우 패딩 `spacing.sm`, 값과 화살표 사이 `spacing.sm`, 모서리 `component.select.radius`.
- 팝업: 상하 패딩 `spacing.2xs`, `radius.md`, `shadow.menu`, 트리거에서 4px 떨어진다.
- 선택지: 상하 패딩 `spacing.xs`, 좌우 패딩 `spacing.sm`, 체크와 레이블 사이 `spacing.xs`.

```pottery-rules
{
  "Select": { "padding": "spacing.sm", "gap": "spacing.sm", "height": "spacing.control-md", "border-radius": "component.select.radius" }
}
```
