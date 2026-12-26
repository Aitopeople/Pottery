# Time Field

시, 분, 12시간제면 오전/오후 칸이 있는 시간 입력. 키보드로 입력하거나 시계 버튼을 눌러 시간을 고른다.

## 사용자가 정하는 내용

시간 표기와 허용 범위, 시간대 의미와 정밀도를 정한다. 달력 날짜는 DatePicker를 쓴다.

## 사용

- 폼 안에서 하루 중 시각을 받을 때 쓴다: 집하 시간, 영업 시작 시간, 공지가 나가는 시각.
- 날짜와 시각을 함께 받으면 Date Picker와 Time Field를 나란히 둔다. 걸리는 시간(2시간 30분)은 Number Field, 훑어보고 고르는 몇 개의 정해진 시간대는 Select나 Radio Group을 쓴다.
- `value`는 보이는 시계와 관계없이 24시간제 `"HH:mm"`("09:05", "21:30")이거나 `null`이다. `onChange`는 모든 칸이 채워지면 그 값을, 칸을 지우면 `null`을 받는다. `value`가 없으면 자체 상태를 쓴다. `name`을 주면 폼에 같은 글자로 제출하고, `required`면 모든 칸을 채울 때까지 제출을 막는다. 폼을 초기화하면 `defaultValue`로 돌아간다.
- `hourCycle`은 `12`(오전/오후 포함)나 `24`다. 기본은 언어(`locale`, 없으면 PotteryProvider나 페이지의 언어)를 따른다. `Intl`은 영어와 한국어 모두 12시간제로 보이고, 한국어는 시 앞에 오전/오후를 둔다. 24시간제로 시각을 쓰는 운영 화면이면 `hourCycle={24}`를 준다.
- `minuteStep`(기본 1)은 화살표 키로 분이 움직이는 단위다. 입력한 분은 그 단위로 내림한다(단위가 15면 "52"는 45). 15분 단위 집하처럼 일부 분만 맞을 때 쓴다.

## 변형

- `hour-12` — 영어와 한국어의 기본값. 시 1–12와 오전/오후 → `WithValue`
- `hour-24` — `hourCycle={24}`. 시 0–23, 오전/오후 없음 → `Hour24`
- `minute-step` — `minuteStep={15}` → `MinuteStep`

## 좁은 화면

서로 관련된 시간 조각을 함께 둔다. 글자를 키우고 시, 분, 오전·오후와 팝업 트리거를 확인한다.

## 상태

- `picker-open` — 시계 버튼을 누르면 읽는 순서대로 각 칸의 선택 목록이 열린다. 고른 값은 바로 반영된다. 비어 있음을 고르면 해당 칸이 지워진다. 완료를 누르면 닫히고 시계 버튼으로 포커스가 돌아간다 → `PickerOpen`
- `default` — 모든 칸이 비어 `––`가 `color.fg.subtle`로 보인다 → `Default`
- `selected` — 시각이 정해져 `color.fg.default`로 보인다 → `WithValue`
- `focus-visible` — 상자에 포커스 링이 생기고 포커스한 칸이 `color.primary.subtle`이 된다 → `FocusVisible`
- `disabled` — `disabled` prop. 배경 `color.surface.muted`, 글자 `color.fg.disabled`, 어느 칸도 포커스할 수 없다 → `Disabled`
- `invalid` — invalid인 Field 안에 있거나 `invalid`를 주면 테두리가 `color.danger.fg`가 되고, `invalid`는 모든 칸에 `aria-invalid`를 붙인다 → `Invalid`
- 칸 바깥의 상자를 누르면 첫 빈 칸에 포커스한다. 포인터 상호작용이라 스토리가 없다.

## 접근성

- 마지막 칸에서 Tab을 누르면 시계 버튼으로 이동한다. 선택 목록도 키보드와 같은 레이블과 분 단위를 쓴다. 버튼 이름은 `labels.choose`와 `labels.done`으로 바꾼다.
- 역할: 필드는 `group`이고 칸마다 `spinbutton`이 있다. 각 칸은 `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext`("9", "05", "PM". 빈 칸은 "Empty")를 가진다. 쌍점은 스크린 리더에서 숨긴다.
- 키보드: 칸마다 Tab 한 번이다. 숫자를 치면 포커스한 칸에 들어가고, 더 칠 숫자가 없으면 다음 칸으로 간다(12시간제의 시에서 "9". "1"은 "12"가 올 수 있어 기다린다). 맞지 않는 두 자리 수는 마지막 숫자부터 다시 읽는다. `ArrowUp`/`ArrowDown`은 칸을 한 단계씩 바꾸고 끝에서 처음으로 돈다(분은 `minuteStep`씩). `Home`/`End`는 첫 값과 마지막 값으로 간다. 오전/오후 칸에서는 `ArrowUp`/`ArrowDown`으로 바꾸고 `A`나 `P`로 정한다. 키 위치(`event.code`)로 읽으므로 한글 자판에서도 된다. `Backspace`나 `Delete`는 칸을 비우고, 빈 칸에서 `Backspace`를 누르면 앞 칸으로 간다. `ArrowLeft`/`ArrowRight`로 칸 사이를 옮긴다.
- 포커스: 어느 칸이든 포커스가 있으면 상자 둘레에 `color.focus` 외곽선, 두께 2px, 안쪽으로 1px(`:focus-within`). 포커스한 칸은 `color.primary.subtle`. `autoFocus`는 첫 칸에 포커스한다.
- 이름: FieldLabel이 있는 Field 안에 두면 레이블이 `aria-labelledby`로 그룹 이름이 되고, FieldDescription이나 FieldError가 그룹을 설명한다. 아니면 `aria-label`을 준다. 칸마다 자기 이름이 있다("Hour", "Minute", "AM/PM").
- IME: 칸은 텍스트 입력이 아니라서 조합이 열리지 않고 Enter도 하는 일이 없다. 막을 것이 없다.
- 내장 문구: 언어에 따라 한국어나 영어로 쓴다(`hour`, `minute`, `period`, `am`, `pm`, `empty`, `choose`, `done`). 바꿀 항목만 `labels`로 넘긴다.

## 간격

- 상자: 최소 높이 `spacing.control-md`, 시작 쪽 패딩 `spacing.sm`, 시계 버튼 뒤 패딩 `spacing.3xs`, 모서리 `radius.md`, 칸 사이 `spacing.3xs`.
- 칸: 터치로 누를 수 있게 최소 24px 정사각형(WCAG 2.5.8 대상 크기), 좌우 패딩 `spacing.3xs`, 모서리 `radius.sm`. 포커스한 칸의 바탕이 숫자를 덮지 않는다. 숫자는 고정폭이라 값이 바뀌어도 칸 너비가 그대로다.

```pottery-rules
{
  "TimeField": { "padding": "spacing.sm", "height": "spacing.control-md", "border-radius": "radius.md" }
}
```
