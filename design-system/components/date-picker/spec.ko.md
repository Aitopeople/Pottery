# Date Picker

날짜를 보여 주는 폼 필드. 누르면 팝오버로 Calendar가 열린다.

## 사용

- 폼 안에서 날짜 하나를 고를 때 쓴다: 출고일, 마감일, 예약일.
- 생년월일처럼 직접 입력이 더 빠른 값은 Input을 쓴다. 달력을 화면에 펼쳐 두거나 기간을 고를 때는 Calendar를 쓴다.
- `value`는 보여 줄 날짜, `onChange`는 고른 날짜를 받는다. `value`가 없으면 자체 상태를 쓴다. 날짜를 고르면 달력이 닫힌다.
- 날짜는 로캘의 중간 길이 형식으로 보인다. 기본은 `Dec 9, 2026`, `locale={ko}`면 `2026. 12. 9.`. placeholder는 고르는 대상의 이름("출고일")으로 쓴다.

## 변형

없음. `spacing.control-md` 높이의 트리거 모양 하나다. 너비는 `className`으로 바꾼다.

## 상태

- `default` — 날짜가 없어 placeholder가 `color.fg.subtle`로 보인다 → `Default`
- `selected` — 날짜가 정해져 `color.fg.default`로 보인다 → `WithValue`
- `open` — 트리거 아래에 달력이 열리고 고른 날짜가 선택돼 있다 → `Open`
- `focus-visible` — 키보드로 포커스했을 때의 포커스 링 → `FocusVisible`
- `disabled` — `disabled` prop. 배경 `color.surface.muted`, 글자 `color.fg.disabled`, 포커스할 수 없다 → `Disabled`
- `invalid` — invalid인 Field 안에 있거나 `invalid`를 주면 테두리가 `color.danger.fg`가 된다. 트리거가 버튼이라 Field가 스크린 리더용 invalid를 붙이지 못하므로 `invalid`도 함께 준다. 그러면 `aria-invalid`가 붙는다 → `Invalid`
- 트리거에는 hover 스타일이 없다.

## 접근성

- 역할: 트리거는 `aria-haspopup="dialog"`와 `aria-expanded`를 가진 `<button>`이고(Base UI Popover), 팝업은 Calendar 그리드를 담은 비모달 `dialog`다.
- 키보드: `Tab`으로 트리거에 포커스하고 `Enter`나 `Space`로 달력을 연다. 안에서는 Calendar 키가 그대로 동작한다. 화살표로 하루와 한 주, `PageUp`/`PageDown`으로 한 달, `Home`/`End`로 주의 처음과 끝으로 간다. `Enter`나 `Space`로 포커스한 날짜를 고르면 달력이 닫히고 포커스가 트리거로 돌아온다. `Escape`는 고르지 않고 닫는다.
- 포커스: `:focus-visible`에서만 `color.focus` 외곽선, 두께 2px, 안쪽으로 1px. 열면 고른 날짜(없으면 오늘)에 포커스한다.
- 이름: FieldLabel이 있는 Field 안에 두거나 `aria-label`을 준다. Field 안에서는 레이블이 `aria-labelledby`로 트리거의 이름이 되고 고른 날짜가 뒤에 이어진다("출고일 2026. 12. 9."). 레이블을 누르면 트리거를 누를 때처럼 달력이 열리고, FieldDescription이나 FieldError는 설명으로 연결된다. aria-label은 보이는 글자를 대신하므로, 고른 날짜를 뒤에 붙여 읽힌다("출고일, 2026. 12. 9."). 둘 다 주면 `aria-label`이 우선한다. placeholder는 레이블이 아니다.
- 내장 문구: `placeholder` 기본값은 영어 "Pick a date"다. 제품 언어로 넘긴다. 예: `placeholder="출고일"`. 달력 문구와 날짜 형식은 `locale`(`react-day-picker/locale`, 예: `locale={ko}`)을 따르고, 없으면 영어다.

## 간격

- 트리거: 높이 `spacing.control-md`, 좌우 패딩 `spacing.sm`, 모서리 `radius.md`, 달력 아이콘은 오른쪽 끝.
- 팝오버: Calendar 둘레 패딩 `spacing.sm`, 트리거에서 6px 떨어지고 시작 쪽 가장자리에 맞춘다.

```pottery-rules
{
  "DatePicker": { "padding": "spacing.sm", "height": "spacing.control-md", "border-radius": "radius.md" }
}
```
