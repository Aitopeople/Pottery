# Combobox

입력하는 동안 정해진 선택지 목록을 걸러 주고, 그중 하나를 고르는 입력.

## 사용

- 선택지가 많아 검색이 필요할 때 쓴다(대략 10개 이상이거나, 사용자가 이름을 이미 아는 값).
- 훑어보고 고르는 짧은 목록은 Select, 목록에 없는 값도 받아야 하면 Autocomplete를 쓴다.
- `options`는 `{ label, value }` 배열로 넘긴다. `onValueChange`는 선택지 객체 전체를 받고, 지우면 `null`을 받는다.
- `emptyText`는 무슨 일이 일어났는지 그대로 적는다("찾는 택배사가 없다").

## 변형

없음. `spacing.control-md` 높이의 입력 모양 하나다. 너비는 `className`으로 바꾼다.

## 상태

- `default` — placeholder만 보이는 빈 입력 → `Default`
- `selected` — `defaultValue`를 줬다. 입력에 선택지 레이블이 보인다 → `WithValue`
- `open` — 팝업에 선택지가 펼쳐지고 고른 항목에 체크가 붙는다 → `Open`
- `empty` — 입력한 글자와 맞는 선택지가 없다. `emptyText`가 `color.fg.subtle`로 보인다 → `Empty`
- `focus-visible` — 키보드로 포커스했을 때의 포커스 링 → `FocusVisible`
- `disabled` — `disabled` prop. 배경 `color.surface.muted`, 글자 `color.fg.disabled`, 포커스할 수 없다 → `Disabled`
- `invalid` — 유효하지 않은 Field 안에서 입력에 `data-invalid`가 붙고 테두리가 `color.danger.fg`가 된다 → `Invalid`
- hover는 가리킨 선택지를 `color.surface.muted`로 칠한다. 포인터 상호작용이라 스토리가 없다.

## 모션

- 목록는 `transition-duration.instant` 동안 `ease.out`으로 흐려지며 나타나고 사라진다. 움직이거나 커지지 않는다. 입력하는 동안 열리는 목록이라 움직이면 글자를 칠 때마다 눈에 걸린다.
- 움직임이 없으므로 동작 줄이기에서도 같다.

## 접근성

- 역할: 입력은 `aria-expanded`, `aria-activedescendant`를 가진 `role="combobox"`이고, 팝업은 `option`으로 이뤄진 `listbox`다(Base UI Combobox). 화살표 버튼은 포인터로 목록을 열 때 쓰며 Tab 순서에서 빠진다(`tabindex="-1"`).
- 키보드: `Tab`으로 입력에 포커스한다. 글자를 치면 목록이 열리고 걸러진다. `ArrowDown`/`ArrowUp`으로 목록을 열고 하이라이트를 옮긴다. `Enter`로 하이라이트한 선택지를 고르면 입력에 그 레이블이 채워지고 목록이 닫힌다. `Escape`로 목록을 닫는다.
- 포커스: 포커스는 계속 입력에 있고, 하이라이트한 선택지는 `aria-activedescendant`로 읽힌다. `:focus-visible`에서만 `color.focus` 외곽선, 두께 2px, 안쪽으로 1px.
- 이름: `aria-label`을 주거나 FieldLabel이 있는 Field 안에 둔다(Base UI가 레이블과 FieldError를 입력에 연결한다). placeholder는 레이블이 아니다.
- 내장 문구: 영어가 기본이다(화살표 버튼 이름 "Show options", `emptyText` "No matches"). 다른 언어로 보이려면 바꿀 항목만 `labels`로 넘기고(예: `labels={{ open: "목록 열기" }}`) `emptyText`도 넘긴다.
- 고른 선택지의 체크는 스크린 리더에서 숨긴 인라인 SVG이고, 상태는 `aria-selected`가 전한다.

## 간격

- 입력: 높이 `spacing.control-md`, 왼쪽 패딩 `spacing.sm`, 화살표 버튼 자리로 오른쪽 패딩 `spacing.xl`, 모서리 `radius.md`. 화살표 버튼 너비는 `spacing.control-md`.
- 팝업: 상하 패딩 `spacing.2xs`, `radius.md`, `shadow.md`, 입력에서 4px 떨어진다.
- 선택지와 빈 결과 문구: 상하 패딩 `spacing.xs`, 좌우 패딩 `spacing.sm`, 체크와 레이블 사이 `spacing.xs`.

```pottery-rules
{
  "Combobox": { "padding": "spacing.sm", "height": "spacing.control-md" }
}
```
