# Tabs

TabsList layout 기본값은 scroll이다. 짧은 항목 몇 개는 fit, 여러 줄은 wrap을 쓴다. 폭 변경과 키보드 이동 후 선택 표시를 확인한다.

같은 대상에 대한 내용을 한 화면 안에서 여러 보기로 나눈다.

`unstyled`로 기본 스타일을 빼면 초점과 상태 표시도 직접 정한다. 각 부품에서 `className`과 `unstyled`를 따로 지정한다. 목록에는 `indicatorClassName`도 쓸 수 있다.

## 사용자가 정하는 내용

패널 이름, 안정적인 값과 초기 선택을 정한다. URL에 선택을 남길지 결정한다. 다른 목적지로 이동할 때는 링크를 쓴다.

## 사용

- 주문의 상세, 배송, 처리 기록처럼 같은 대상의 다른 측면을 나눠 보여줄 때 쓴다.
- 탭 사이를 오가도 입력한 값이 사라지지 않게 한다.
- 순서대로 거쳐야 하는 단계에는 탭을 쓰지 않는다. Stepper를 쓴다. 페이지 사이를 이동할 때는 링크나 Sidebar를, 제자리에서 구역을 펼칠 때는 Accordion을 쓴다.
- 탭 레이블은 짧게 쓰고, 탭 목록이 두 줄로 넘어가지 않게 한다.

## 변형

`variant`로 line 또는 pill을 고른다. 가로·세로 배치에 `size`(sm, md, lg)를 조합한다.

- `horizontal` — 기본. 탭이 한 줄로 놓이고 표시선이 선택된 탭 아래에 있다 → `Default`
- `vertical` — Tabs에 `orientation="vertical"`. 목록이 패널 왼쪽에 서고 표시선이 목록 오른쪽 가장자리를 따라가며, `↑`/`↓`로 탭 사이를 옮긴다 → `Vertical`

## 좁은 화면

각 탭 이름을 읽을 수 있게 한다. 긴 가로 탭 목록은 내부에서 스크롤한다. Home과 End, 화살표 키를 눌러 활성 탭과 초점선이 함께 보이는지 본다.

## 상태

- `default` — `defaultValue`(또는 `value`)의 탭이 선택된다. 표시선이 그 아래에 오고 레이블은 `color.fg.default`를 쓴다 → `Default`
- `disabled` — TabsTab에 `disabled`. `data-disabled`와 `aria-disabled`가 붙고 불투명도 50%. 화살표 키로는 갈 수 있지만 선택할 수 없다
- `focus-visible` — 키보드로 탭에 포커스했을 때의 포커스 링 → `FocusVisible`
- hover는 선택되지 않은 레이블을 `color.fg.subtle`에서 `color.fg.default`로 바꾼다. 포인터 상호작용이라 스토리가 없다.

## 모션

- 표시줄은 선택된 탭으로 `transition-duration.normal` 동안 `ease.in-out`으로 옮겨 가며 크기를 맞춘다. 이미 화면에 있는 요소가 새 자리로 움직이는 것이기 때문이다.
- 동작 줄이기에서도 움직인다. 탭 목록 안에서만 움직이고, 어느 탭으로 바뀌었는지 따라가기 쉽게 해 준다.

## 접근성

- 역할: TabsList는 `role="tablist"`, TabsTab은 `aria-selected`와 `aria-controls`를 가진 `<button role="tab">`, TabsPanel은 탭이 이름을 주는 `role="tabpanel"`이다.
- 키보드: `Tab`으로 목록에 들어오면 선택된 탭에 포커스가 온다(목록 전체가 탭 정지점 하나). `←`와 `→`(세로 목록에서는 `↑`와 `↓`)로 포커스를 옮기고 양 끝에서 반대편으로 돈다. `Home`과 `End`는 첫 탭과 마지막 탭으로 간다. `Enter`나 `Space`로 포커스된 탭을 선택한다. 포커스만으로 선택하려면 TabsList에 `activateOnFocus`를 준다. 목록에서 `Tab`을 누르면 열린 패널로 간다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px. 탭과 패널 모두 같다.
- 이름: 탭 레이블. 패널은 탭에서 이름을 받으므로 따로 주지 않는다.
- TabsPanel에 `keepMounted`가 없으면 선택된 패널만 DOM에 있다. 탭을 오가도 값이 남도록 폼 상태는 패널 밖에 두거나 `keepMounted`를 쓴다.

## 간격

- 세로 목록은 전체 너비의 절반까지만 차지한다. 긴 레이블과 패널 텍스트는 각 열 안에서 줄을 바꾼다.
- 탭 사이는 `spacing.md`.
- 탭 레이블 위아래는 `spacing.sm`.
- 탭 목록과 패널 내용 사이는 `spacing.md`.
- 목록 아래에는 `color.line.default` 테두리가 있고, 두께 2px 표시선은 `color.fg.default`를 쓴다.
- 세로: 탭 사이 `spacing.2xs`, 레이블 위아래 `spacing.xs`, 목록과 패널 사이 `spacing.lg`. 표시선은 목록의 오른쪽 테두리 위에 있다.

```pottery-rules
{
  "TabsList": { "gap": "spacing.md" },
  "TabsTab": { "padding": "spacing.sm" },
  "TabsPanel": { "padding": "spacing.md" }
}
```
