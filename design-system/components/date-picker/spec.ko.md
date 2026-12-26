# Date Picker

날짜를 보여 주는 폼 필드. 누르면 팝오버로 Calendar가 열린다.

## 사용자가 정하는 내용

허용 날짜, 달력 표기와 저장할 날짜의 의미를 정한다. 기간 선택은 DateRangePicker를 쓴다.

## 사용

- 폼 안에서 날짜 하나를 고를 때 쓴다: 출고일, 마감일, 예약일.
- 직접 입력이 더 빠른 값은 Input을 쓴다. 기간은 Date Range Picker, 달력을 화면에 펼쳐 둘 때는 Calendar를 쓴다.
- 캡션에 월 목록과 연도 목록이 있다(`captionLayout="dropdown"`, 기본값). 생년월일이나 계약 시작일처럼 몇 년 떨어진 날짜도 달을 수십 번 넘기지 않고 두 번 골라서 간다. 연도 목록은 `startMonth`부터 `endMonth`까지다. 기본은 100년 전부터 10년 뒤까지이고, 말이 되는 날짜로 좁힌다(출고일이면 올해와 내년). 늘 가까운 날짜면 `captionLayout="label"`로 달을 글자로만 보인다.
- `value`로 날짜를 제어한다. `value={undefined}`로 지운다. `value`를 생략하면 자체 상태를 쓰며 `defaultValue`로 처음 날짜를 정한다. `onChange`는 선택한 날짜를 받는다. 날짜를 고르면 달력이 닫히고, 고른 날짜를 다시 눌러도 그대로 남는다. 날짜는 달력 아래 "지우기"로 지운다. `required`면 이 버튼이 없다.
- `name`은 날짜를 `YYYY-MM-DD`로 제출하고, `required`는 날짜가 없으면 제출을 막는다. 폼을 초기화하면 `defaultValue`로 돌아간다.
- 날짜는 언어의 중간 길이 형식으로 보인다. 영어는 `Dec 9, 2026`, 한국어는 `2026. 12. 9.`. 고른 날은 달력 날짜라서 시간대가 달라도 바뀌지 않는다. placeholder는 고르는 대상의 이름("출고일")으로 쓴다.

## 변형

없음. 최소 높이가 `spacing.control-md`인 트리거 모양 하나다. 너비는 `className`으로 바꾼다.

## 좁은 화면

가장자리에서 달력을 연다. 월을 바꿔도 표시 날짜, 선택한 날, 돌아오는 초점이 일치해야 한다.

## 상태

- `default` — 날짜가 없어 placeholder가 `color.fg.subtle`로 보인다 → `Default`
- `selected` — 날짜가 정해져 `color.fg.default`로 보인다 → `WithValue`
- `open` — 트리거 아래에 달력이 열리고 고른 날짜가 선택돼 있다 → `Open`
- `focus-visible` — 키보드로 포커스했을 때의 포커스 링 → `FocusVisible`
- `disabled` — `disabled` prop. 배경 `color.surface.muted`, 글자 `color.fg.disabled`, 포커스할 수 없다 → `Disabled`
- `invalid` — invalid인 Field 안에 있거나 `invalid`를 주면 테두리가 `color.danger.fg`가 된다. 트리거가 버튼이라 Field가 스크린 리더용 invalid를 붙이지 못하므로 `invalid`도 함께 준다. 그러면 `aria-invalid`가 붙는다 → `Invalid`
- 트리거에는 hover 스타일이 없다.

## 접근성

- 역할: 트리거는 `aria-haspopup="dialog"`와 `aria-expanded`를 가진 `<button>`이고(Base UI Popover), 팝업은 Calendar 그리드를 담은 비모달 `dialog`로, 필드와 이름이 같다.
- 키보드: `Tab`으로 트리거에 포커스하고 `Enter`나 `Space`로 달력을 연다. 안에서는 Calendar 키가 그대로 동작한다. 화살표로 하루와 한 주, `PageUp`/`PageDown`으로 한 달, `Shift`+`PageUp`/`PageDown`으로 한 해, `Home`/`End`로 주의 처음과 끝으로 간다. 날짜 칸에서 `Shift`+`Tab`을 누르면 연도 목록, 그다음 월 목록으로 간다. "Choose the Year", "Choose the Month"라는 이름의 네이티브 select이고 화살표 키로 바꾼다. `Enter`나 `Space`로 포커스한 날짜를 고르면 달력이 닫히고 포커스가 트리거로 돌아온다. `Escape`는 고르지 않고 닫는다.
- 포커스: `:focus-visible`에서만 `color.focus` 외곽선, 두께 2px, 안쪽으로 1px. 열면 고른 날짜(없으면 오늘)에 포커스한다.
- 이름: FieldLabel이 있는 Field 안에 두거나 `aria-label`을 준다. Field 안에서는 레이블이 `aria-labelledby`로 트리거의 이름이 되고 보이는 글자가 뒤에 이어진다. 고른 날짜("출고일 2026. 12. 9."), 날짜가 없으면 placeholder("출고일 날짜 선택")다. 이름에 늘 보이는 글자가 들어간다(WCAG 2.5.3). 레이블을 누르면 트리거를 누를 때처럼 달력이 열리고, FieldDescription이나 FieldError는 설명으로 연결된다. aria-label은 보이는 글자를 대신하므로, 고른 날짜나 placeholder를 뒤에 붙여 읽힌다("출고일, 2026. 12. 9."). 레이블이 이미 그 글자를 담고 있으면(`aria-label="출고일"`에 `placeholder="출고일"`) 붙이지 않는다. 둘 다 주면 `aria-label`이 우선한다. placeholder는 레이블이 아니다. 레이블 뒤에 읽힌다.
- 월·연도 목록은 레이블 위에 보이지 않게 얹은 네이티브 `<select>`다. 스크린 리더와 키보드는 진짜 select를 쓰고, 캡션은 달력의 글자 모양을 그대로 둔다. 포커스 링은 레이블에 그린다(`:has(:focus-visible)`).
- 내장 문구: `placeholder` 기본값은 한국어 "날짜 선택", 영어 "Pick a date"다. "지우기"는 `labels={{ clear }}`로 바꾼다. 문구와 달력, 날짜 형식은 `locale`(`react-day-picker/locale`)을 따르고, 없으면 PotteryProvider나 페이지의 언어를 따른다.

## 간격

- 트리거: 최소 높이 `spacing.control-md`, 좌우 패딩 `spacing.sm`, 모서리 `radius.md`, 달력 아이콘은 오른쪽 끝.
- 팝오버: Calendar 둘레 패딩 `spacing.sm`, 트리거에서 6px 떨어지고 시작 쪽 가장자리에 맞춘다.
- 월·연도 목록: 높이 `spacing.control-sm`, 좌우 패딩 `spacing.xs`, 모서리 `radius.md`. 두 목록 사이와 레이블과 화살표 사이는 `spacing.3xs`.

```pottery-rules
{
  "DatePicker": { "padding": "spacing.sm", "height": "spacing.control-md", "border-radius": "radius.md" }
}
```
