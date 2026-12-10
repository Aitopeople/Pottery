# 움직이는 하이라이트

항목 여러 개가 함께 쓰는 하이라이트 하나. 세그먼트 컨트롤, 툴바, 메뉴, 사이드 내비게이션에 쓴다. 선택이
바뀌면 배경 하나가 꺼지고 다른 배경이 켜지는 대신 하이라이트가 옛 항목에서 새 항목으로 미끄러진다.
`follow="pointer"`이면 항목 위의 마우스나 펜도 따라가고, 키보드 포커스도 같은 모션으로 따라간다.

## 동작 방식

`<MotionHighlight>`는 하이라이트가 어느 항목에 있는지 들고 있고 자기 상자는 그리지 않는다
(`display: contents`). 그래서 Base UI 토글 그룹, 툴바, 목록을 레이아웃이나 역할을 바꾸지 않고 감쌀 수 있다.
항목마다 `<MotionHighlightIndicator value>`가 있다. 항목 내용 뒤의 빈 상자이고 `aria-hidden`,
`pointer-events: none`이다. 현재 항목의 표시기가 `layoutId` 하나를 가진 `motion.span`으로 하이라이트를 그리고,
자기만의 `LayoutGroup` 안에 있으므로 Motion이 직전 자리에서 미끄러뜨린다. 항목은 표시기의 부모 요소다.

- **키보드도 같은 모션.** `value` 모드에서는 하이라이트가 선택을 따라간다. 클릭이든, 화살표 키와 Enter든,
  코드든 상관없다. `pointer` 모드에서는 포인터가 올라간 항목, 그다음 키보드 포커스가 있는 항목
  (`:focus-visible`), 그다음 `value` 순서로 따라간다. 두 항목 사이의 틈에서는 제자리에 있다. 터치는 선택만
  한다. 터치 포인터로는 움직이지 않는다.
- **transform만.** Motion의 레이아웃 애니메이션이 하이라이트를 옮기고 늘린다. 항목은 움직이지 않는다.
- **속도.** 기본은 `snappy`(`spring.snappy`), 드물게 바뀌는 선택에는 `gentle`, 하루에도 수백 번 바꾸는 곳에는
  `instant`(M1). 동작 줄이기에서는 `PotteryMotionConfig`를 거쳐 즉시 옮겨 간다.
- **상태는 항목에 있다.** 하이라이트는 장식이다. 보조 기술은 항목의 `aria-pressed`, `aria-selected`,
  `aria-current`를 읽고, 글자색도 그것으로 바꿔야 한다.

## 구성 요소와 Props

| 구성 요소 | Prop | 값 | 기본값 | 하는 일 |
| --- | --- | --- | --- | --- |
| `MotionHighlight` | `value` | 문자열, `null` | `null` | 선택한 항목. `null`이면 없음 |
| | `follow` | `value`, `pointer` | `value` | 선택만 따라갈지, 포인터와 키보드 포커스도 따라갈지 |
| | `speed` | `snappy`, `gentle`, `instant` | `snappy` | 하이라이트가 움직이는 방식 |
| `MotionHighlightIndicator` | `value` | 문자열 | | 자신이 들어 있는 항목의 값 |
| | `className` | 클래스 | `rounded-md bg-surface-muted` | 하이라이트의 모양. 기본값을 대신한다 |

항목마다 `relative isolate`여야 하이라이트가 내용 뒤, 그룹 배경 위에 놓인다. 그리고 항목에는 자체 선택 배경이나
호버 배경이 없어야 한다. 있으면 하이라이트가 도착하기 전에 새 항목이 먼저 밝아진다. Pottery의 `cn`은 클래스를
합치지 않고 이어 붙이기만 하므로, 컴포넌트에 `bg-transparent`를 넘겨도 컴포넌트 자체의 배경을 지우지 못한다.
항목은 `ToggleGroupItem`이 아니라 Base UI의 `Toggle`이나 평범한 링크, 버튼으로 만든다.

## 동작

| 조건 | 일어나는 일 |
| --- | --- |
| 첫 렌더, 서버 렌더 | 하이라이트가 `value`에 멈춰 있다 |
| `value`가 바뀜(클릭, 키보드, 코드) | 하이라이트가 새 항목으로 미끄러진다 |
| `follow="pointer"`: 항목 위의 마우스나 펜 | 하이라이트가 그리로 미끄러진다. 그룹을 벗어나면 포커스된 항목이나 `value`로 돌아간다 |
| `follow="pointer"`: Tab이나 화살표 키로 포커스 이동 | 하이라이트가 포커스를 따라 미끄러진다. 포커스가 그룹을 떠나면 `value`로 돌아간다 |
| 터치 | 선택만 하이라이트를 옮긴다 |
| `value`가 `null`이고 포인터도 포커스도 없음 | 하이라이트가 없다 |
| 동작 줄이기(시스템 또는 `data-motion="reduce"`) | 하이라이트가 바로 옮겨 간다 |

## 쓰는 곳

- Base UI 토글 그룹으로 만든 세그먼트 컨트롤이나 보기 전환, 툴바, 메뉴, 사이드 내비게이션.
- 호버 자체가 피드백인 내비게이션과 메뉴에서는 `follow="pointer"`.

## 쓰지 않을 때

- `Tabs`. Base UI의 `Tabs.Indicator`가 이미 CSS로 탭 사이를 미끄러진다.
- 표의 줄, 목록의 줄, 하루 종일 화살표 키로 오가는 옵션. 모션 없이, 또는 항목 자체의 `duration-instant` 배경을
  쓴다(M1).
- 항목이 여러 줄로 넘어가거나 가로로 스크롤되는 곳. 하이라이트가 가로질러 지나간다.
- 하이라이트만으로 선택을 보여 줄 때. 하이라이트는 `aria-hidden`이고 강제 색상 모드에서 사라지므로 항목 자체의
  상태(`aria-pressed`, 굵기, 색)도 선택을 보여 줘야 한다.

## 메타데이터

`surface: app`, `weight: light`, `loops: false`, `needs: ["motion"]`. `motion-config`에 의존한다.
