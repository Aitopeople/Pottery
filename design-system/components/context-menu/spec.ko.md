# Context Menu

오른쪽 클릭이나 길게 누르면 열리는 메뉴.

## 사용자가 정하는 내용

대상에 허용할 동작을 정하고 DropdownMenu처럼 보이는 조작에서도 같은 동작을 제공한다.

## 사용

- 보이는 버튼으로도 같은 작업을 할 수 있을 때만 쓴다. 오른쪽 클릭은 발견하기 어렵고, 키보드로는 열 수 없다.
- 버튼 하나가 아니라 영역(테이블 행, 카드, 캔버스)에 붙인다.
- 보이는 버튼에서 여는 메뉴는 Dropdown Menu를 쓴다.

## 변형

- `default` · `danger` — ContextMenuItem의 `variant`. `danger`(`color.danger.fg`)는 되돌릴 수 없는 동작을 표시하고 구분선 아래에 둔다 → `Default`

## 좁은 화면

가장자리 항목과 보이는 터치 대안을 확인한다. 닫으면 같은 항목, 지웠다면 다음 항목으로 초점을 돌린다.

## 상태

- `default` — 닫힘. 트리거 영역만 보인다 → `Default`
- `open` — 오른쪽 클릭이나 길게 누르기, 또는 `defaultOpen`. 포인터 위치에 메뉴가 열린다 → `Open`
- `disabled` — ContextMenuItem의 `disabled`. `color.fg.disabled`로 보이고, 하이라이트는 되지만 실행되지 않는다 → `Disabled`
- 하이라이트된 항목(화살표 키나 hover)은 배경이 `color.surface.muted`가 된다. 포인터나 키보드를 따라가므로 스토리가 없다.

## 모션

- ContextMenuContent는 전환 없이 바로 열린다. 하루에도 여러 번 포인터 아래에 뜨는 메뉴라 조금만 늦어도 굼뜨게 느껴진다. 닫힐 때는 `transition-duration.instant` 동안 `ease.out`으로 흐려진다(`Escape`로 닫으면 바로 사라진다).
- 움직임이 없으므로 동작 줄이기에서도 같다.

## 접근성

- 역할: ContextMenuContent는 `role="menu"`, ContextMenuItem은 `role="menuitem"`, ContextMenuSeparator는 `role="separator"`다. ContextMenuTrigger는 평범한 `<div>` 영역이다.
- 키보드: 여는 키가 없다. Base UI가 `Shift+F10`이나 메뉴 키를 처리하지 않는다. 그래서 같은 동작이 다른 곳에도 있어야 한다. 열린 뒤에는 `ArrowDown`과 `ArrowUp`으로 항목 사이를 움직이고, `Home`과 `End`로 처음과 끝으로 가며, 글자를 치면 맞는 항목으로 간다. `Enter`나 `Space`는 하이라이트된 항목을 실행하고 메뉴를 닫는다. `Escape`로 닫는다.
- 포커스: 하이라이트된 항목이 포커스를 가지며, 링이 아니라 `color.surface.muted` 배경으로 보여준다.
- 이름: 항목 텍스트. 글자 탐색에도 쓰인다. 보이는 텍스트와 다르게 하려면 `label`을 준다.

## 간격

- ContextMenuContent는 최소 너비 10rem, 항목 위아래 `spacing.2xs`, 모서리 `radius.md`, 테두리 `color.line.default`, 그림자 `shadow.menu`다.
- ContextMenuItem은 좌우 패딩 `spacing.sm`, 위아래 `spacing.xs`, 아이콘과 레이블 사이 `spacing.xs`다.
- ContextMenuSeparator는 1px `color.line.default` 선이고 둘레에 `spacing.2xs`를 둔다.

```pottery-rules
{
  "ContextMenuContent": { "padding": "spacing.2xs", "border-radius": "radius.md" },
  "ContextMenuItem": { "padding": "spacing.sm", "gap": "spacing.xs" },
  "ContextMenuSeparator": { "margin": "spacing.2xs" }
}
```
