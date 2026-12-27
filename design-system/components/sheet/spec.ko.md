# Sheet

화면 옆에서 밀려 나오는 패널. 상세 보기와 긴 편집에 쓴다.

## 사용자가 정하는 내용

붙을 가장자리와 작업, 트리거와 닫기 조건을 정한다. 중앙에서 진행을 멈추는 경우 Dialog를 쓴다.

## 사용

- 목록을 보면서 한 항목의 상세나 편집을 할 때 쓴다.
- 짧은 입력이나 확인은 Dialog를 쓴다. 모바일에서는 Drawer를 쓴다.
- 닫기 동작은 SheetFooter에 둬서 나갈 길이 항상 보이게 한다.

## 변형

- `right` — 오른쪽 가장자리에서 나온다. `side`의 기본값 → `Right`
- `left` — `side="left"`. 내비게이션 패널에 쓴다 → `Left`

## 좁은 화면

낮은 창에서 제목, 첫 입력, 마지막 동작과 닫기를 확인한다. 패널 안에서 스크롤하고 닫은 뒤 배경 스크롤과 트리거 초점이 돌아오는지 본다. 패널을 연 채 높이를 줄여도 공간이 충분하면 초점이 이동하지 않고 해당 요소 전체가 보여야 한다.

## 상태

- `default` — 닫힘. 트리거만 보인다 → `Right`
- `open` — `defaultOpen` 또는 `open`. 화면 높이만큼의 패널이 어두워진 페이지 위로 밀려 나온다 → `Open`

## 모션

- 배경은 `transition-duration.slow` 동안 흐려지며 나타나고 `transition-duration.normal` 동안 사라진다. SheetContent는 `side` 쪽에서 자기 크기만큼 `transition-duration.slow` 동안 `ease.out`으로 밀려 들어오고, `transition-duration.normal` 동안 밀려 나간다.
- 동작 줄이기(시스템 설정, 또는 상위 요소의 `data-motion="reduce"`)에서는 `motion.slide`가 0이 되어 밀리지 않고 제자리에서 흐려진다.

## 접근성

- 역할: Sheet는 Base UI Dialog다. SheetContent는 모달 `role="dialog"`로 렌더링된다. SheetTitle이 이름(`aria-labelledby`), SheetDescription이 설명(`aria-describedby`)이 된다. 트리거는 `aria-haspopup="dialog"`와 `aria-expanded`가 붙은 `<button>`이다.
- 키보드: 트리거에서 `Enter`나 `Space`로 연다. 열려 있는 동안 `Tab`과 `Shift+Tab`은 시트 안에서만 돈다. `Escape`로 닫고, 배경을 눌러도 닫힌다.
- 포커스: 열리면 첫 번째 포커스 가능한 요소로 가고, 닫히면 트리거로 돌아온다. 뒤쪽 페이지는 비활성이 되고 스크롤이 잠긴다.
- 이름: SheetTitle은 항상 넣는다.
- 필수 부품: SheetContent 안의 SheetTitle. 없으면 Drift의 `complete-composition`이 보고한다. 보이는 제목이 맞지 않을 때만 대신 `aria-label`이나 `aria-labelledby`로 이름을 준다.

## 간격

- SheetContent는 화면 높이를 다 쓰고 너비는 최대 26rem, 패딩 `spacing.lg`, 그림자 `shadow.modal`다. 모서리는 둥글리지 않는다.
- SheetDescription은 제목 아래 `spacing.xs`에 둔다.
- SheetFooter는 아래에 붙고, 위로 `spacing.lg`를 띄우며 버튼 사이는 `spacing.sm`, 오른쪽 정렬이다.
- 배경은 `color.overlay`.

```pottery-rules
{
  "SheetContent": { "padding": "spacing.lg" },
  "SheetDescription": { "margin": "spacing.xs" },
  "SheetFooter": { "padding": "spacing.lg", "gap": "spacing.sm" }
}
```

classNames로 각 레이어를 따로 꾸밀 수 있다 (backdrop, popup).
