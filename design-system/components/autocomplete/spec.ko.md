# Autocomplete

입력하는 동안 맞는 값을 제안하는 자유 입력.

## 사용자가 정하는 내용

추천 항목과 추가 조회 조건을 정한다. 목록에 있는 값만 허용하면 Combobox를 쓴다.

## 사용

- 후보에 없는 값도 입력할 수 있을 때 쓴다: 주소, 도시, 태그, 검색어.
- 정해진 값 중에서만 고르면 Combobox, 입력 없이 고르는 짧은 목록이면 Select를 쓴다.
- `items`는 문자열 배열로 넘긴다. 아직 래퍼가 입력값을 내보내지 않으므로, 그전까지는 둘러싼 폼(Field의 `name`)에서 값을 읽는다.
- `emptyText`는 있는 그대로 적는다("맞는 도시가 없다"). 팝업이 열려 있는데 맞는 후보가 없을 때만 보이고, 입력한 글자는 그대로 받는다.
- 입력한 글이 값이다. `value`, `defaultValue`, `onValueChange`는 입력란의 글(자유 입력 포함)을 다루고, `name`을 주면 폼과 함께 제출된다.

## 변형

없음. `spacing.control-md` 높이의 입력 모양 하나다. 너비는 `className`으로 바꾼다.

## 좁은 화면

화면 키보드 위에서 마지막 추천에 닿는지 보고 닫은 뒤에도 입력값을 유지한다.

## 상태

- `default` — placeholder만 보이는 빈 입력 → `Default`
- `open` — 팝업에 후보가 펼쳐진다 → `Open`
- `empty` — 입력한 글자와 맞는 후보가 없다. `emptyText`가 `color.fg.subtle`로 보인다 → `Empty`
- `focus-visible` — 키보드로 포커스했을 때의 포커스 링 → `FocusVisible`
- `disabled` — `disabled` prop. 배경 `color.surface.muted`, 글자 `color.fg.disabled`, 포커스할 수 없다 → `Disabled`
- `invalid` — 유효하지 않은 Field 안에서 입력에 `data-invalid`가 붙고 테두리가 `color.danger.fg`가 된다 → `Invalid`
- hover는 가리킨 후보를 `color.surface.muted`로 칠한다. 포인터 상호작용이라 스토리가 없다.

## 모션

- 목록는 `transition-duration.instant` 동안 `ease.out`으로 흐려지며 나타나고 사라진다. 움직이거나 커지지 않는다. 입력하는 동안 열리는 목록이라 움직이면 글자를 칠 때마다 눈에 걸린다.
- 움직임이 없으므로 동작 줄이기에서도 같다.

## 접근성

- 역할: `aria-autocomplete="list"`, `aria-expanded`, `aria-activedescendant`를 가진 `<input role="combobox">`이고, 팝업은 `option`으로 이뤄진 `listbox`다(Base UI Autocomplete).
- 키보드: `Tab`으로 입력에 포커스한다. 글자를 치면 후보가 걸러지고 목록이 열린다. `ArrowDown`은 목록을 열고, 그다음부터 하이라이트를 옮긴다. `ArrowUp`은 하이라이트를 되돌린다. 화살표로 목록에 들어가기 전에는 아무것도 하이라이트되지 않는다. 하이라이트한 후보에서 `Enter`를 누르면 입력이 그 값으로 채워지고 목록이 닫힌다. `Escape`는 목록을 닫고 입력한 글자를 남긴다. 한국어처럼 IME로 글자를 조합하는 중에 누른 `Enter`는 조합만 끝내고, 하이라이트한 후보를 고르지 않는다.
- 포커스: 포커스는 입력에 있고, 하이라이트한 후보는 `aria-activedescendant`로 읽힌다. `:focus-visible`에서만 `color.focus` 외곽선, 두께 2px, 안쪽으로 1px.
- 이름: `aria-label`을 주거나 FieldLabel이 있는 Field 안에 둔다(Base UI가 레이블과 FieldError를 입력에 연결한다). placeholder는 레이블이 아니다.
- 내장 문구: 빈 결과 문구 `emptyText`의 기본값은 "No suggestions"다. 제품 언어로 넘긴다. 예: `emptyText="후보가 없다"`

## 간격

- 입력: 높이 `spacing.control-md`, 좌우 패딩 `spacing.sm`, 모서리 `radius.md`.
- 팝업: 상하 패딩 `spacing.2xs`, `radius.md`, `shadow.menu`, 입력에서 4px 떨어진다.
- 후보와 빈 결과 문구: 상하 패딩 `spacing.xs`, 좌우 패딩 `spacing.sm`.

```pottery-rules
{
  "Autocomplete": { "padding": "spacing.sm", "height": "spacing.control-md", "border-radius": "radius.md" }
}
```
