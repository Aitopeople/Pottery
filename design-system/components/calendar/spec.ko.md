# Calendar

날짜 하나나 기간을 고르는 월 단위 달력. react-day-picker로 만들었다.

## 사용자가 정하는 내용

허용 날짜, 선택 방식과 언어를 정한다. 입력과 팝업이 필요한 날짜 선택은 DatePicker를 쓴다.

## 사용

- 날짜를 화면에 펼쳐 둘 때 쓴다: 예약 화면, 배송 일정, 계속 열려 있는 기간 필터.
- 폼 안의 입력 칸에서 열리는 형태는 Date Picker를 쓴다. 생년월일처럼 직접 입력이 더 빠른 값은 Input을 쓴다.
- react-day-picker의 prop을 그대로 넘긴다: `mode`, `selected`, `onSelect`, `disabled`, `defaultMonth`, `numberOfMonths`. 앞뒤 달의 날짜도 기본으로 보인다.
- `captionLayout="dropdown"`에 `startMonth`, `endMonth`를 주면 캡션에 월 목록과 연도 목록이 같은 모양으로 들어간다(Date Picker와 Date Range Picker가 쓴다).

## 변형

- `single` — `mode="single"`, 날짜 하나 → `Default`
- `range` — `mode="range"`. 양 끝은 `color.primary.default`, 사이 날짜는 `color.primary.subtle` → `Range`

## 좁은 화면

가장 긴 월 이름, 일곱 요일의 열 정렬과 경계에서 달을 넘길 때의 초점을 확인한다.

## 상태

- `default` — 선택한 날짜 하나가 `color.primary.default`로 표시된 한 달. 강제 색상 모드에서도 선택한 날짜를 알아볼 수 있게 밑줄을 긋는다 → `Default`
- `disabled` — `disabled`에 걸린 날짜는 불투명도 50%의 `color.fg.disabled`로 보이고, 고를 수 없으며 화살표 키가 건너뛴다 → `Disabled`
- `focus-visible` — 키보드로 포커스한 날짜의 포커스 링 → `FocusVisible`
- 오늘은 `color.primary.fg` 굵은 글씨, 앞뒤 달의 날짜는 `color.fg.subtle`다. 둘 다 날짜에 따라 달라서 따로 스토리가 없다.
- hover는 날짜나 달 이동 버튼을 `color.surface.muted`로 칠한다. 포인터 상호작용이라 스토리가 없다.

## 접근성

- 역할: 달마다 그 달 이름("2026년 12월")을 가진 `grid`이고, 날짜는 `<button>`이고, 이름은 버튼에 보이는 숫자로 시작한 뒤 전체 날짜와 상태를 읽는다("7, 2026년 12월 7일 월요일, 선택됨", "7, Monday, December 7th, 2026, selected"). 보이는 숫자로 시작해야 음성 입력 사용자가 보이는 대로 말할 수 있다(WCAG 2.5.3, 레이블 속 이름). 영어는 "7th", 한국어는 "7일"로 쓰므로 어떤 날짜 형식에도 숫자만 따로 들어 있지 않다. 스크린 리더가 숫자를 두 번 읽는 것이 그 대가다. 달 제목은 polite 라이브 영역이라 달을 바꾸면 읽힌다. 요일 머리글은 스크린 리더에서 숨기고, 날짜 이름에 요일이 들어간다.
- 키보드: `Tab`은 이전 달·다음 달 버튼을 거쳐 그리드의 선택한 날짜(없으면 오늘)로 간다. Tab 순서에는 날짜 하나만 들어간다. `ArrowLeft`/`ArrowRight`로 하루, `ArrowUp`/`ArrowDown`으로 한 주, `Home`/`End`로 주의 처음이나 끝(로캘의 첫 요일 기준. 영어와 한국어 모두 일요일), `PageUp`/`PageDown`으로 한 달, `Shift`+`PageUp`/`PageDown`으로 한 해를 옮긴다. `Enter`나 `Space`로 포커스한 날짜를 고른다. 비활성 날짜는 건너뛴다.
- 날짜와 이전 달·다음 달 버튼은 `:focus-visible`에서 2px 간격을 두고 두께 2px의 `color.focus` 링을 그린다. `autoFocus`를 주면 마운트할 때 선택한 날짜(없으면 오늘)에 포커스한다.
- 이름: 그리드와 날짜 이름은 react-day-picker의 로캘이 만든다. 달력의 용도가 분명하지 않으면 둘러싼 영역에 제목이나 레이블을 붙인다.
- 내장 문구: PotteryProvider나 페이지의 언어에 따라 한국어나 영어로 쓴다(달·요일 이름, "이전 달로 이동", "오늘, …"). "오늘"은 PotteryProvider의 시간대로 정한다. 다른 언어로 보이려면 `react-day-picker/locale`의 로캘을 `locale`로 넘긴다. 예: `locale={ja}`. 스크린 리더 문구만 바꾸려면 react-day-picker의 `labels`를 넘긴다.

## 간격

- 날짜와 요일 머리글은 가용 너비를 일곱 열로 균등하게 나누고 최소 높이 `spacing.control-md`를 유지한다. 날짜 모서리는 `radius.md`이고 달 이동 버튼은 `spacing.control-sm` 정사각형이다.
- 제목의 최소 높이는 `spacing.control-sm`이고 달 이동 버튼 사이에서 줄바꿈한다. 제목과 그리드 사이 `spacing.sm`, `numberOfMonths`가 2 이상이면 달 사이 `spacing.md`.

```pottery-rules
{
  "Calendar": { "gap": "spacing.md" }
}
```
