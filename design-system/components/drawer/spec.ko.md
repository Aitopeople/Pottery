# Drawer

화면 아래에서 올라오는 패널. 모바일의 보조 작업에 쓴다.

## 사용자가 정하는 내용

작업, 진입 위치와 닫기 조건을 정한다. 옆에 붙는 패널은 Sheet, 중앙의 질문은 Dialog를 쓴다.

## 사용

- 모바일에서 화면 아래에 띄우는 보조 작업에 쓴다. 필터, 정렬, 짧은 폼 같은 것이다.
- 끌어내려 닫을 수 있다. 모두가 스와이프할 수 있는 것은 아니므로 보이는 DrawerClose도 둔다.
- 데스크톱의 보조 작업은 Sheet를 쓴다. 화면 크기와 상관없이 짧은 확인은 Dialog를 쓴다.

## 변형

없음. 항상 아래에서 올라온다. 스타일은 Base UI 기본값인 `swipeDirection` `down`을 전제로 한다.

## 좁은 화면

낮은 가로 창과 화면 키보드에서 확인한다. 패널 전체가 화면 밖으로 밀리지 않고 제목과 마지막 동작 사이를 왕복해야 한다.

## 상태

- `default` — 닫힘. 트리거만 보인다 → `Default`
- `open` — `defaultOpen` 또는 `open`. 어두워진 페이지 위로 패널이 올라온다 → `Open`
- 패널을 아래로 끌면 포인터를 따라 내려가고, 기준선을 넘으면 닫힌다. 포인터 제스처라 스토리가 없다.

## 모션

- 배경은 `transition-duration.slow` 동안 흐려지며 나타나고 `transition-duration.normal` 동안 사라진다. DrawerContent는 아래에서 자기 크기만큼 `transition-duration.slow` 동안 `ease.out`으로 밀려 들어오고, `transition-duration.normal` 동안 밀려 나간다. 아래로 쓸어내리는 동안에는 손가락을 따라오고(Base UI의 `--drawer-swipe-movement-y`), 기준을 넘겨 놓으면 놓은 자리에서 나간다.
- 동작 줄이기(시스템 설정, 또는 상위 요소의 `data-motion="reduce"`)에서는 `motion.slide`가 0이 되어 밀리지 않고 제자리에서 흐려진다.

## 접근성

- 역할: DrawerContent는 모달 `role="dialog"`로 렌더링된다. DrawerTitle이 이름(`aria-labelledby`), DrawerDescription이 설명(`aria-describedby`)이 된다. 손잡이는 장식이다(`aria-hidden`). 트리거는 `aria-haspopup="dialog"`와 `aria-expanded`가 붙은 `<button>`이다.
- 키보드: 트리거에서 `Enter`나 `Space`로 연다. 열려 있는 동안 `Tab`과 `Shift+Tab`은 드로어 안에 머문다. `Escape`로 닫고, 배경을 눌러도 닫힌다.
- 포커스: 열리면 포커스가 드로어 안으로 들어가고, 닫히면 트리거로 돌아온다. 뒤쪽 페이지는 비활성이 되고 스크롤이 잠긴다.
- 이름: DrawerTitle은 항상 넣는다. 스와이프만으로 닫게 하지 말고 DrawerClose 버튼을 둔다.
- 필수 부품: DrawerContent 안의 DrawerTitle. 없으면 Drift의 `complete-composition`이 보고한다. 보이는 제목이 맞지 않을 때만 대신 `aria-label`이나 `aria-labelledby`로 이름을 준다.

## 간격

- DrawerContent는 좌우 패딩 `spacing.lg`, 위 `spacing.sm`, 아래 `spacing.xl`, 위쪽 모서리 `radius.xl`, 그림자 `shadow.modal`, 너비는 최대 40rem이다.
- 손잡이는 `color.line.strong` 색의 `radius.max` 알약 모양이고, 제목 위 `spacing.md`에 있다.
- DrawerDescription은 제목 아래 `spacing.xs`에 둔다.
- 배경은 `color.overlay`.

```pottery-rules
{
  "DrawerContent": { "padding": "spacing.lg", "border-radius": "radius.xl" },
  "DrawerDescription": { "margin": "spacing.xs" }
}
```

classNames로 각 레이어를 따로 꾸밀 수 있다 (backdrop, viewport, popup, handle).
