# Combobox

renderOption으로 항목을 구성한다. label에는 검색에 사용할 일반 텍스트를 유지한다.

입력하는 동안 정해진 선택지 목록을 걸러 주고, 그중 하나를, `multiple`이면 여럿을 고르는 입력.

`unstyled`로 기본 스타일을 빼면 초점과 상태 표시도 직접 정한다. `classNames`로 각 부위의 스타일을 지정할 수 있다.

## 사용자가 정하는 내용

허용 값과 표시 이름의 대응, 단일·복수 선택을 정한다. 자유 응답 하나는 Autocomplete, 여러 자유 입력은 TagsInput을 쓴다.

## 사용

- 선택지가 많아 검색이 필요할 때 쓴다(대략 10개 이상이거나, 사용자가 이름을 이미 아는 값).
- 훑어보고 고르는 짧은 목록은 Select, 목록에 없는 값도 받아야 하면 Autocomplete를 쓴다.
- `options`는 `{ label, value }` 배열로 넘긴다. `onValueChange`는 선택지 객체 전체를 받고, 지우면 `null`을 받는다. 값을 제어하려면 `value`에 선택지 객체나 `null`을 넘긴다.
- 선택지를 서버에서 찾을 때는 `onInputValueChange(text)`에서 요청하고 `filter={false}`를 넘겨 서버가 돌려준 결과를 그대로 보여 준다. 항목을 골라 입력이 채워질 때를 포함해 입력 글자가 바뀔 때마다 불린다. 입력이 잠시 멈춘 뒤에 요청한다.
- `multiple`이면 `value`와 `defaultValue`는 고른 순서대로 놓인 선택지 값 배열(`string[]`)이고, `onValueChange`는 새 배열을 받는다. 목록을 택배사나 상태 여러 개로 거를 때 쓴다. 검색하지 않고 체크하는 몇 개짜리 선택지는 Checkbox Group을 쓴다. 고른 값이 `options`에 없어도 칩은 마지막으로 본 레이블로, 본 적이 없으면 값 그대로 남고, 빼기 전까지 배열에 남는다.
- `name`을 주면 고른 값이 폼과 함께 제출된다. `multiple`이면 값마다 항목이 하나다. `required`를 주면 고르기 전에는 제출을 막는다. Field 안에서는 FieldError에 이유가 보인다.
- `emptyText`는 무슨 일이 일어났는지 그대로 적는다("찾는 택배사가 없다").

## 변형

- `single` — 값 하나. 입력에 그 레이블이 보인다 → `Default`
- `multiple` — `multiple`. 고른 선택지마다 입력 안 글자 앞에 칩이 놓이고, 고른 뒤에도 목록이 열려 있다 → `Multiple`

`spacing.control-md` 높이의 입력 모양 하나다(칩이 줄을 넘기면 높아진다). 너비는 `className`으로 바꾼다.

## 좁은 화면

선택한 칩을 줄바꿈한다. 다른 항목으로 검색한 뒤 검색어를 지우고 기존 선택과 마지막 삭제 동작이 남아 있는지 확인한다.

## 상태

- `default` — placeholder만 보이는 빈 입력 → `Default`
- `selected` — `defaultValue`를 줬다. 입력에 선택지 레이블이 보인다 → `WithValue`
- `open` — 팝업에 선택지가 펼쳐지고 고른 항목에 체크가 붙는다 → `Open`
- `empty` — 입력한 글자와 맞는 선택지가 없다. `emptyText`가 `color.fg.subtle`로 보인다 → `Empty`
- `focus-visible` — 키보드로 포커스했을 때의 포커스 링 → `FocusVisible`
- `disabled` — `disabled` prop. 배경 `color.surface.muted`, 글자 `color.fg.disabled`, 포커스할 수 없다 → `Disabled`
- `chips` — 값이 있는 `multiple`. 칩은 `color.surface.muted` 바탕에 `radius.sm`이고 각각 빼기 버튼이 있다. 한 줄에 다 들어가지 않으면 다음 줄로 넘어간다 → `MultipleWithValue`
- `invalid` — 유효하지 않은 Field 안에서 입력에 `data-invalid`가 붙고 테두리가 `color.danger.fg`가 된다 → `Invalid`
- hover는 가리킨 선택지를 `color.surface.muted`로 칠한다. 포인터 상호작용이라 스토리가 없다.

## 모션

- 목록는 `transition-duration.instant` 동안 `ease.out`으로 흐려지며 나타나고 사라진다. 움직이거나 커지지 않는다. 입력하는 동안 열리는 목록이라 움직이면 글자를 칠 때마다 눈에 걸린다.
- 움직임이 없으므로 동작 줄이기에서도 같다.

## 접근성

- 역할: 입력은 `aria-expanded`, `aria-activedescendant`를 가진 `role="combobox"`이고, 팝업은 `option`으로 이뤄진 `listbox`다(Base UI Combobox). 화살표 버튼은 포인터로 목록을 열 때 쓰며 Tab 순서에서 빠진다(`tabindex="-1"`).
- 키보드: `Tab`으로 입력에 포커스한다. 글자를 치면 목록이 열리고 걸러진다. `ArrowDown`/`ArrowUp`으로 목록을 열고 하이라이트를 옮긴다. `Enter`로 하이라이트한 선택지를 고르면 입력에 그 레이블이 채워지고 목록이 닫힌다. `Escape`로 목록을 닫는다. `multiple`에서는 `Enter`가 하이라이트한 선택지를 더하고(이미 골랐으면 뺀다) 목록은 열린 채로 둔다. 빈 입력에서 `Backspace`는 마지막 칩을 뺀다. 입력 맨 앞에서 `ArrowLeft`를 누르면 마지막 칩으로 포커스가 가고, `ArrowLeft`/`ArrowRight`로 칩 사이를 오가다 입력으로 돌아온다. 칩에서 `Backspace`나 `Delete`를 누르면 그 칩을 뺀다. 한국어처럼 IME로 글자를 조합하는 중에 누른 `Enter`는 조합만 끝내고, 하이라이트한 선택지를 고르거나 빼지 않는다.
- 포커스: 화살표 키로 칩에 갈 때를 빼면 포커스는 계속 입력에 있고, 하이라이트한 선택지는 `aria-activedescendant`로 읽힌다. `:focus-visible`에서만 `color.focus` 외곽선, 두께 2px, 안쪽으로 1px.
- 이름: `aria-label`을 주거나 FieldLabel이 있는 Field 안에 둔다(Base UI가 레이블과 FieldError를 입력에 연결한다). placeholder는 레이블이 아니다.
- 칩(`multiple`): 칩 줄은 "Selected"라는 이름의 `toolbar`다. 칩마다 레이블과 "Press Backspace or Delete to remove"(`aria-description`)를 읽고, 빼기 버튼 이름은 "Remove CJ Logistics"다. 위의 키로 같은 일을 하므로 빼기 버튼은 Tab 순서에서 빠진다. 하나라도 고르면 입력이 몇 개를 골랐고 어떻게 가는지 알려 준다("2 selected. From the start of the input, press Left Arrow to reach them"). 목록이 열려 있는 동안 Base UI는 목록 밖의 페이지와 함께 칩도 스크린 리더에서 숨긴다.
- 내장 문구: PotteryProvider나 페이지의 언어에 따라 한국어나 영어로 쓴다("목록 열기", "맞는 항목이 없어요", `multiple`이면 칩의 이름과 도움말). 바꿀 항목만 `labels`로 넘긴다. 맞는 항목이 없을 때의 문구는 `emptyText`로 바꾼다.
- 고른 선택지의 체크는 스크린 리더에서 숨긴 인라인 SVG이고, 상태는 `aria-selected`가 전한다.

## 간격

- 긴 칩 레이블은 칩 안에서 줄을 바꾼다. 빼기 버튼은 한 변이 `spacing.lg`(기본 24px)인 정사각형이다.
- 입력: 높이 `spacing.control-md`, 왼쪽 패딩 `spacing.sm`, 화살표 버튼 자리로 오른쪽 패딩 `spacing.control-md`, 모서리 `radius.md`. 칩이 여러 줄로 늘어나도 화살표 버튼은 `spacing.control-md` 정사각형을 유지한다.
- 팝업: 상하 패딩 `spacing.2xs`, `radius.md`, `shadow.menu`, 입력에서 4px 떨어진다.
- 칩(`multiple`): 입력 상자의 왼쪽 패딩 `spacing.2xs`, 상하 패딩 `spacing.3xs`. 칩 사이 `spacing.2xs`, 칩 왼쪽 패딩 `spacing.xs`, 빼기 버튼 앞 `spacing.3xs`, 모서리 `radius.sm`.
- 선택지와 빈 결과 문구: 상하 패딩 `spacing.xs`, 좌우 패딩 `spacing.sm`, 체크와 레이블 사이 `spacing.xs`.

```pottery-rules
{
  "Combobox": { "padding": "spacing.sm", "height": "spacing.control-md" }
}
```
