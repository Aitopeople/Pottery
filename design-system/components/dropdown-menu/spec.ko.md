# Dropdown Menu

트리거를 누르면 열리는 액션 메뉴.

## 사용자가 정하는 내용

상황별 동작, 묶음과 사용할 수 없는 이유를 정한다. 저장하는 필드 값은 Select를 쓴다.

## 사용

- 행이나 화면에 딸린 보조 액션을 모은다. 되돌릴 수 없는 액션은 구분선 아래 `danger` 항목으로 둔다.
- 액션과, 바로 적용되는 보기 설정(DropdownMenuCheckboxItem, DropdownMenuRadioItem)에 쓴다. 폼의 값을 고를 때는 Select를, 사이트 내비게이션은 Navigation Menu를 쓴다.
- 관련 액션을 한 단계 아래로 묶을 때는 DropdownMenuSub 안에 DropdownMenuSubTrigger와 DropdownMenuSubContent를 둔다. 하위 메뉴 안에 하위 메뉴를 또 두지 않고, 자주 쓰거나 되돌릴 수 없는 액션은 첫 단계에 둔다.
- 체크 항목과 라디오 항목을 골라도 메뉴는 열려 있다. 고른 뒤 닫으려면 `closeOnClick`을 넘긴다.
- 트리거에는 보이는 레이블을 달고, 아이콘만 있는 버튼이면 `aria-label`을 준다.

## 변형

- `default` · `danger` — DropdownMenuItem의 `variant`. `danger`(`color.danger.fg`)는 되돌릴 수 없는 액션을 표시하고 구분선 아래에 둔다 → `Default`
- `choices` — DropdownMenuCheckboxItem(`checked`, `defaultChecked`, `onCheckedChange`)과 DropdownMenuRadioGroup(`value`, `defaultValue`, `onValueChange`) 안의 DropdownMenuRadioItem → `Choices`
- `submenu` — DropdownMenuSub → `Submenu`

## 좁은 화면

아래 모서리에서 열고 키보드와 터치로 마지막 항목에 닿는다. 하위 메뉴를 닫은 뒤 다시 진입하는 경로를 본다.

## 상태

- `default` — 닫힘. 트리거만 보인다 → `Default`
- `open` — 트리거를 누르거나 `defaultOpen`. 트리거 아래, 시작 쪽에 맞춰 메뉴가 열린다 → `Open`
- `disabled` — DropdownMenuItem의 `disabled`. `color.fg.disabled`로 보이고, 하이라이트는 되지만 실행되지 않는다 → `Disabled`
- 하이라이트된 항목(화살표 키나 hover)은 배경이 `color.primary.subtle`, 글자가 `color.primary.fg`가 된다. `danger` 항목은 배경이 `color.danger.subtle`이고 글자는 빨간색 그대로다. 하위 메뉴가 열려 있는 동안 그 트리거도 하이라이트를 유지한다. 포인터나 키보드를 따라가므로 스토리가 없다.

## 모션

- DropdownMenuContent는 `transition-duration.fast` 동안 `ease.out`으로 흐려졌다 나타나며 트리거 쪽에서 `motion.offset-enter`만큼 밀려 나온다. 커지지는 않는다. 메뉴는 하루에도 여러 번 열리므로 되도록 적게 움직인다. 사라질 때는 `transition-duration.instant` 동안 흐려진다. 키보드로 열거나 `Escape`로 닫으면(Base UI의 `data-instant`) 전환 없이 바로 나타나고 사라진다.
- 동작 줄이기(시스템 설정, 또는 상위 요소의 `data-motion="reduce"`)에서는 흐려지기만 한다.

## 접근성

- 역할: DropdownMenuTrigger는 `aria-haspopup="menu"`와 `aria-expanded`가 붙은 `<button>`이다. DropdownMenuContent는 `role="menu"`, DropdownMenuItem은 `role="menuitem"`, DropdownMenuSeparator는 `role="separator"`다. DropdownMenuCheckboxItem은 `menuitemcheckbox`, DropdownMenuRadioItem은 `menuitemradio`이고 둘 다 `aria-checked`가 붙는다. DropdownMenuSubTrigger는 `aria-haspopup="menu"`와 `aria-expanded`가 붙은 `menuitem`이다.
- 키보드: 트리거에서 `Enter`, `Space`, `ArrowDown`을 누르면 첫 항목이 하이라이트된 채로 열린다. `ArrowDown`과 `ArrowUp`으로 항목 사이를 움직이며 구분선은 건너뛴다. `Home`과 `End`로 처음과 끝으로 가고, 글자를 치면 맞는 항목으로 간다. `Enter`나 `Space`는 하이라이트된 항목을 실행하고 메뉴를 닫는다. `Escape`로 닫는다. 어느 쪽이든 포커스는 트리거로 돌아간다. 체크 항목이나 라디오 항목에서 `Enter`나 `Space`를 누르면 값이 바뀌고 메뉴는 열려 있다. 하위 메뉴의 트리거에서 `ArrowRight`, `Enter`, `Space`를 누르면 하위 메뉴가 첫 항목에서 열리고, `ArrowLeft`나 `Escape`는 하위 메뉴만 닫고 그 트리거로 돌아간다. `dir="rtl"`인 Direction 안에서는 `ArrowLeft`로 열고 `ArrowRight`로 닫는다.
- 포커스: 하이라이트된 항목이 포커스를 가지며, 링이 아니라 하이라이트 배경으로 보여준다. 트리거는 자기 포커스 링(Button)을 쓴다.
- 이름: 항목 텍스트. 글자 탐색에도 쓰인다. 보이는 텍스트와 다르게 하려면 `label`을 준다. DropdownMenuRadioGroup에는 `aria-label`로 이름을 준다.

## 간격

- DropdownMenuContent는 최소 너비 10rem, 트리거 아래 4px, 항목 위아래 `spacing.2xs`, 모서리 `component.dropdown-menu-content.radius`(`radius.md`), 테두리 `color.line.default`, 그림자 `shadow.menu`다.
- DropdownMenuItem은 좌우 패딩 `component.dropdown-menu-item.padding-x`(`spacing.sm`, compact 밀도에서는 `spacing.xs`), 위아래 `spacing.xs`, 아이콘과 레이블 사이 `spacing.xs`다.
- 체크나 점은 레이블 앞 `spacing.icon-sm` 칸에 놓이고, 꺼져 있을 때도 칸은 비워 둔다. 하위 메뉴 화살표는 행 끝에 `spacing.icon-sm` 크기로 놓인다.
- DropdownMenuSubContent는 트리거 옆에, 좁은 화면에서는 자리가 있는 쪽에 열리고 표면은 DropdownMenuContent와 같다.
- DropdownMenuSeparator는 1px `color.line.default` 선이고 둘레에 `spacing.2xs`를 둔다.

```pottery-rules
{
  "DropdownMenuContent": { "padding": "spacing.2xs", "border-radius": "radius.md" },
  "DropdownMenuItem": { "padding": "spacing.sm", "gap": "spacing.xs" },
  "DropdownMenuSeparator": { "margin": "spacing.2xs" }
}
```
