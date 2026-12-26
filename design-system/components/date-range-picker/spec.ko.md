# Date Range Picker

기간을 보여 주는 폼 필드. 누르면 팝오버가 열리고, 빠른 기간 버튼이나 두 날짜 직접 입력, 월과 연도를 옮길 수 있는 달력으로 기간을 고른다.

## 사용자가 정하는 내용

양 끝의 포함 여부, 허용 기간과 한쪽만 고른 상태의 처리를 정한다. 하루는 DatePicker를 쓴다.

## 사용

- 무언가를 거르거나 범위를 정하는 기간에 쓴다: 이번 달 주문, 정산 기간의 결제, 보고서의 날짜 범위.
- 날짜 하나는 Date Picker를 쓴다. 늘 직접 입력하는 기간(폼 안의 계약 시작일과 종료일)이면 Input 두 개가 더 빠를 수 있다.
- `value`는 `{ from, to }`다. 양 끝을 포함하고, 각각 현지 자정의 `Date`다. 없으면 `null`. `onChange`는 새 기간을, 지우면 `null`을 받는다. `value={undefined}`로도 기간을 지운다. `value`를 생략하면 `defaultValue`를 시작값으로 자체 상태를 쓴다.
- `presets="default"`는 오늘, 어제, 최근 7일, 최근 30일, 이번 달, 지난달을 `today`(기본은 PotteryProvider 시간대의 현재 날짜)부터 세어 넣는다. 정산 기간처럼 제품이 쓰는 기간이 있으면 `{ label, range: (today) => ({ from, to }) }` 목록을 대신 넘긴다. `presets`가 없으면 버튼도 없다.
- `fromName`과 `toName`은 두 날짜를 `YYYY-MM-DD`로 제출한다. `required`는 기간이 없으면 제출을 막고 "지우기"를 빼며, 폼을 초기화하면 `defaultValue`로 돌아간다.
- `startMonth`와 `endMonth`는 달력과 직접 입력하는 날짜를 함께 제한한다.
- `basis`는 기간 앞에 어느 날짜로 세는지(주문일, 결제일) 고르는 목록을 둔다: `{ options, value, onChange }`. 기간이 뜻할 수 있는 날짜가 하나뿐이면 넣지 않는다.
- 트리거는 `@/lib/format`의 `formatRange`로 기간을 쓴다. 영어는 `Dec 3 – 9, 2026`, 한국어는 점과 `~`를 쓰는 형식(`2026. 12. 3. ~ …`)이다. 날짜 입력은 `YYYY-MM-DD`를 읽고 `2026.12.9`, `2026/12/09`, `20261209`도 읽는다. 어느 언어에서나 `YYYY-MM-DD`로 보여서 입력한 날짜가 헷갈리지 않는다.

## 변형

- `presets` — `presets="default"`. 빠른 기간 버튼이 달력 옆에, 좁은 화면에서는 위에 놓인다 → `Open`
- `no-presets` — `presets` 없음. 입력과 달력만 → `NoPresets`
- `custom-presets` — 제품이 정한 기간 목록 → `CustomPresets`
- `basis` — `basis`. 트리거 앞에 기간 기준 목록 → `WithBasis`

## 좁은 화면

줄바꿈돼도 시작과 끝을 구분한다. 월 경계를 넘고 취소한 뒤 다시 열어 기간이 임의로 바뀌지 않는지 확인한다.

## 상태

- `default` — 기간 없음. placeholder가 `color.fg.subtle`로 보인다 → `Default`
- `selected` — 기간이 정해져 `color.fg.default`로 보인다 → `WithValue`
- `open` — 팝오버에 빠른 기간 버튼, 입력, 달력이 열린다. 고른 버튼은 `color.primary.subtle`이다 → `Open`
- `typed-error` — 날짜가 아닌 값이나 시작일보다 앞선 종료일을 입력했다. 그 입력에 `aria-invalid`가 붙고 입력 아래에 `color.danger.fg` 메시지가 보인다. 기간은 바뀌지 않는다 → `TypedError`
- `narrow` — 좁은 필드에서는 줄을 바꿔 두 날짜를 모두 보여 준다 → `Narrow`
- `basis-narrow` — `basis`가 있을 때 목록 옆에 트리거가 13rem보다 좁게 남으면, 트리거가 목록 아래로 내려가 너비를 다 쓴다. placeholder나 기간이 몇 글자로 잘리지 않는다 → `BasisNarrow`
- `focus-visible` — 키보드로 포커스했을 때의 포커스 링 → `FocusVisible`
- `disabled` — `disabled` prop. 배경 `color.surface.muted`, 글자 `color.fg.disabled`, 포커스할 수 없다. 기간 기준 목록도 함께 비활성이 된다 → `Disabled`
- `invalid` — invalid인 Field 안에 있거나 `invalid`를 주면 테두리가 `color.danger.fg`가 된다. `aria-invalid`가 붙도록 `invalid`도 함께 준다 → `Invalid`
- hover는 빠른 기간 버튼이나 날짜를 `color.surface.muted`로 칠한다. 포인터 상호작용이라 스토리가 없다.

## 접근성

- 역할: 트리거는 `aria-haspopup="dialog"`, `aria-expanded`를 가진 `<button>`이고(Base UI Popover) 팝업은 모달이 아닌 `dialog`로, 필드와 이름이 같다. 빠른 기간 버튼은 "Quick periods"라는 이름의 `group` 안에 있는 `aria-pressed` 버튼이다(지금 기간과 같은 버튼이 눌린 상태). 입력은 "Start date", "End date"라는 이름의 텍스트 상자다. 달력은 캡션에 월·연도 목록이 있는 Calendar `grid`다. 기간 기준 목록은 "Date basis"라는 이름의 Select다.
- 키보드: `Tab`은 기간 기준 목록(있으면), 그다음 트리거로 간다. `Enter`나 `Space`로 팝오버를 열면 첫 빠른 기간 버튼(없으면 시작일 입력)에 포커스한다. `Tab`으로 빠른 기간 버튼, 두 입력, 이전·다음 달 버튼, 월·연도 목록을 지나 날짜 칸으로 들어가고, 기간이 있으면 그다음 "Clear"로 간다. 빠른 기간 버튼에서 `Enter`를 누르면 그 기간을 고르고 닫는다. 입력에서 `Enter`를 누르면 두 날짜를 적용하고 닫는다. 입력을 떠나면 그 값을 읽어 시작일을 달력에 보인다. 날짜 칸에서는 화살표로 하루와 한 주, `PageUp`/`PageDown`으로 한 달, `Shift`+`PageUp`/`PageDown`으로 한 해를 옮긴다. 첫 `Enter`(또는 `Space`)가 기간을 시작하고 두 번째가 끝내며 닫는다. 순서는 어느 쪽이든 된다. `Escape`는 닫고 기간을 그대로 둔다. 다른 방법으로 닫으면 입력에 넣은 올바른 두 날짜를 적용한다. 입력이 덜 됐거나 틀렸으면 한 번은 닫지 않고 빠진 내용을 알린 뒤 그 입력에 포커스한다. 다시 닫으면 입력한 글을 버린다.
- IME: 한국어처럼 IME로 날짜 입력에서 글자를 조합하는 중에 누른 `Enter`는 조합만 끝내고 날짜를 적용하지 않는다.
- 포커스: 트리거는 `:focus-visible`에서 `color.focus` 외곽선, 두께 2px, 안쪽으로 1px. 빠른 기간 버튼, 입력, 날짜는 각 컴포넌트의 포커스 링을 쓴다. 닫으면 포커스가 트리거로 돌아온다.
- 이름: FieldLabel이 있는 Field 안에 두거나 `aria-label`을 준다. 이름에는 늘 트리거에 보이는 글자가 들어간다(WCAG 2.5.3, 레이블 속 이름). Field 안에서는 레이블이 `aria-labelledby`로 트리거 이름이 되고 그 뒤에 기간이나 placeholder가 붙는다. `aria-label`은 보이는 글자를 대신하므로 그 뒤에 기간을, 기간이 없으면 placeholder를 덧붙인다("Order date, Dec 3 – 9, 2026", "Order date, Pick a period").
- 오류: 잘못 입력한 날짜는 polite 라이브 영역으로 알리고 `aria-describedby`로 그 입력에 연결한다. 메시지는 무엇을 입력할지("Enter a date like 2026-12-09")나 무엇이 틀렸는지("The end date is before the start date")를 말한다.
- 내장 문구: 한국어나 영어로 쓴다(`placeholder`, 빠른 기간 이름, "시작일", "종료일", 형식 안내, 오류 메시지, "날짜 기준", "지우기"). 바꿀 항목만 `labels`로 넘긴다. 이 문구와 달력, 트리거의 날짜 형식은 모두 `locale`(`react-day-picker/locale`)을 따르고, 없으면 PotteryProvider나 페이지의 언어를 따른다.

## 간격

- 트리거의 최소 높이는 `spacing.control-md`, 좌우 패딩 `spacing.sm`, 모서리 `radius.md`, 글자와 달력 아이콘 사이 `spacing.xs`. 기간 기준 목록은 그 앞 `spacing.2xs`에 놓인다. 안내 문구가 길면 줄바꿈한다. 트리거는 목록 옆에서 13rem 이상을 지키고, 모자라면 `spacing.2xs` 아래로 내려간다.
- 팝오버: 패딩 `spacing.sm`(Popover `fit`). 빠른 기간 버튼과 나머지 사이, 입력과 메시지와 달력 사이 `spacing.sm`.
- 빠른 기간 버튼: `spacing.control-sm` 높이의 ghost 버튼, 사이 `spacing.2xs`. `md` 너비(48rem)부터는 달력 옆 세로 줄, 그보다 좁으면 달력 위에서 가로로 줄바꿈한다.
- 입력란 높이는 `spacing.control-md`이고 대시 양옆 간격은 `spacing.2xs`다. 내용 너비가 15rem 미만이면 대시를 숨기고 두 입력란을 위아래로 놓는다. 팝오버는 화면 안에 두고 달력의 일곱 열을 가용 너비에 맞춘다.

```pottery-rules
{
  "DateRangePicker": { "padding": "spacing.sm", "height": "spacing.control-md", "border-radius": "radius.md" }
}
```
