# Dropdown Menu

트리거를 누르면 열리는 액션 메뉴.

## 사용자가 정하는 내용

상황별 동작, 묶음과 사용할 수 없는 이유를 정한다. 저장하는 필드 값은 Select를 쓴다.

## 사용

- 행이나 화면에 딸린 보조 액션을 모은다. 되돌릴 수 없는 액션은 구분선 아래 `danger` 항목으로 둔다.
- 액션에 쓴다. 값을 고를 때는 Select를, 사이트 내비게이션은 Navigation Menu를 쓴다.
- 트리거에는 보이는 레이블을 달고, 아이콘만 있는 버튼이면 `aria-label`을 준다.

## 변형

- `default` · `danger` — DropdownMenuItem의 `variant`. `danger`(`color.danger.fg`)는 되돌릴 수 없는 액션을 표시하고 구분선 아래에 둔다 → `Default`

## 좁은 화면

아래 모서리에서 열고 키보드와 터치로 마지막 항목에 닿는다. 하위 메뉴를 닫은 뒤 다시 진입하는 경로를 본다.

## 상태

- `default` — 닫힘. 트리거만 보인다 → `Default`
- `open` — 트리거를 누르거나 `defaultOpen`. 트리거 아래, 시작 쪽에 맞춰 메뉴가 열린다 → `Open`
- `disabled` — DropdownMenuItem의 `disabled`. `color.fg.disabled`로 보이고, 하이라이트는 되지만 실행되지 않는다 → `Disabled`
- 하이라이트된 항목(화살표 키나 hover)은 배경이 `color.surface.muted`가 된다. 포인터나 키보드를 따라가므로 스토리가 없다.

## 모션

- DropdownMenuContent는 `transition-duration.fast` 동안 `ease.out`으로 흐려졌다 나타나며 트리거 쪽에서 `motion.offset-enter`만큼 밀려 나온다. 커지지는 않는다. 메뉴는 하루에도 여러 번 열리므로 되도록 적게 움직인다. 사라질 때는 `transition-duration.instant` 동안 흐려진다. 키보드로 열거나 `Escape`로 닫으면(Base UI의 `data-instant`) 전환 없이 바로 나타나고 사라진다.
- 동작 줄이기(시스템 설정, 또는 상위 요소의 `data-motion="reduce"`)에서는 흐려지기만 한다.

## 접근성

- 역할: DropdownMenuTrigger는 `aria-haspopup="menu"`와 `aria-expanded`가 붙은 `<button>`이다. DropdownMenuContent는 `role="menu"`, DropdownMenuItem은 `role="menuitem"`, DropdownMenuSeparator는 `role="separator"`다.
- 키보드: 트리거에서 `Enter`, `Space`, `ArrowDown`을 누르면 첫 항목이 하이라이트된 채로 열린다. `ArrowDown`과 `ArrowUp`으로 항목 사이를 움직이며 구분선은 건너뛴다. `Home`과 `End`로 처음과 끝으로 가고, 글자를 치면 맞는 항목으로 간다. `Enter`나 `Space`는 하이라이트된 항목을 실행하고 메뉴를 닫는다. `Escape`로 닫는다. 어느 쪽이든 포커스는 트리거로 돌아간다.
- 포커스: 하이라이트된 항목이 포커스를 가지며, 링이 아니라 `color.surface.muted` 배경으로 보여준다. 트리거는 자기 포커스 링(Button)을 쓴다.
- 이름: 항목 텍스트. 글자 탐색에도 쓰인다. 보이는 텍스트와 다르게 하려면 `label`을 준다.

## 간격

- DropdownMenuContent는 최소 너비 10rem, 트리거 아래 4px, 항목 위아래 `spacing.2xs`, 모서리 `component.dropdown-menu-content.radius`(`radius.md`), 테두리 `color.line.default`, 그림자 `shadow.menu`다.
- DropdownMenuItem은 좌우 패딩 `component.dropdown-menu-item.padding-x`(`spacing.sm`, compact 밀도에서는 `spacing.xs`), 위아래 `spacing.xs`, 아이콘과 레이블 사이 `spacing.xs`다.
- DropdownMenuSeparator는 1px `color.line.default` 선이고 둘레에 `spacing.2xs`를 둔다.

```pottery-rules
{
  "DropdownMenuContent": { "padding": "spacing.2xs", "border-radius": "radius.md" },
  "DropdownMenuItem": { "padding": "spacing.sm", "gap": "spacing.xs" },
  "DropdownMenuSeparator": { "margin": "spacing.2xs" }
}
```
