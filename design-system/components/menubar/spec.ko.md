# Menubar

데스크톱 앱처럼 상단에 메뉴를 나열하는 막대.

## 사용자가 정하는 내용

명령 묶음과 키보드 순서, 허용 동작을 정한다. 사이트 영역 간 이동은 NavigationMenu를 쓴다.

## 사용

- 기능이 많은 편집 도구에 쓴다. 메뉴마다 지금 문서나 화면에 대한 명령을 담는다.
- 일반 화면의 내비게이션은 Navigation Menu나 Sidebar를 쓴다. 액션 묶음이 하나뿐이면 Dropdown Menu를 쓴다.

## 변형

없음.

## 좁은 화면

열린 메뉴의 트리거가 보여야 한다. 공간이 부족하면 같은 명령을 접근 가능한 작은 메뉴에도 제공한다.

## 상태

- `default` — 모든 메뉴가 닫힘 → `Default`
- `open` — MenubarMenu의 `defaultOpen`, 또는 트리거를 누름. 메뉴가 열린 동안 트리거 배경은 `color.surface.muted`로 남는다 → `Open`
- `disabled` — MenubarItem의 `disabled`. `color.fg.disabled`로 보이고, 하이라이트는 되지만 실행되지 않는다 → `Disabled`
- `focus-visible` — 키보드로 포커스한 트리거의 포커스 링 → `FocusVisible`
- 트리거에 마우스를 올리면 배경이 `color.surface.muted`가 된다. 포인터 상호작용이라 스토리가 없다.

## 모션

- MenubarContent는 `transition-duration.fast` 동안 `ease.out`으로 흐려졌다 나타나며 트리거 쪽에서 `motion.offset-enter`만큼 밀려 나온다. 커지지는 않는다. 메뉴는 하루에도 여러 번 열리므로 되도록 적게 움직인다. 사라질 때는 `transition-duration.instant` 동안 흐려진다. 키보드로 열거나, 열린 채로 옆 메뉴로 옮기거나, `Escape`로 닫으면(Base UI의 `data-instant`) 전환 없이 바로 나타나고 사라진다.
- 동작 줄이기(시스템 설정, 또는 상위 요소의 `data-motion="reduce"`)에서는 흐려지기만 한다.

## 접근성

- 역할: Menubar는 `role="menubar"`다. MenubarTrigger는 `aria-haspopup="menu"`와 `aria-expanded`가 붙은 `role="menuitem"`이다. MenubarContent는 `role="menu"`, MenubarItem은 `role="menuitem"`, MenubarSeparator는 `role="separator"`다.
- 키보드: 메뉴바 전체가 탭 한 번에 해당한다. `ArrowLeft`와 `ArrowRight`로 트리거 사이를 움직이고, 끝에서 처음으로 돈다. `Enter`, `Space`, `ArrowDown`을 누르면 첫 항목이 하이라이트된 채로 메뉴가 열린다. 메뉴 안에서는 `ArrowDown`과 `ArrowUp`으로 항목 사이를 움직이고, `Home`과 `End`로 처음과 끝으로 가며, 글자를 치면 맞는 항목으로 가고, `Enter`로 실행한다. 메뉴가 열린 채로 `ArrowRight`와 `ArrowLeft`를 누르면 다음이나 이전 메뉴가 열린다. `Escape`는 메뉴를 닫고 그 메뉴의 트리거로 포커스를 돌려준다.
- 열린 메뉴에서 `Tab`과 `Shift+Tab`은 메뉴를 닫고 메뉴바 다음 또는 이전 요소로 이동한다. `Escape`는 메뉴를 연 트리거로 돌아간다.
- 포커스: 트리거는 `:focus-visible`에서 `color.focus` 링, 두께 2px, 오프셋 2px을 보인다. 하이라이트된 항목이 포커스를 가지며 `color.surface.muted`로 보여준다.
- 이름: 트리거와 항목의 텍스트. 보이는 텍스트와 다르게 하려면 항목에 `label`을 준다.

## 간격

- Menubar는 패딩 `spacing.3xs`, 트리거 사이 `spacing.3xs`, 모서리 `radius.md`, `color.surface.default` 위에 `color.line.default` 테두리다.
- MenubarTrigger는 좌우 패딩 `spacing.sm`, 위아래 `spacing.2xs`, 모서리 `radius.sm`이다.
- MenubarContent는 트리거 아래 4px, 시작 쪽에 맞춰 열린다. 여유가 있으면 최소 너비 10rem을 확보한다. 가용 너비와 높이 안에서 줄을 바꾸고 세로로 스크롤한다. 항목 위아래 `spacing.2xs`, 모서리 `radius.md`, 테두리 `color.line.default`, 그림자 `shadow.menu`다.
- MenubarItem은 좌우 패딩 `spacing.sm`, 위아래 `spacing.xs`, 아이콘과 레이블 사이 `spacing.xs`다.
- MenubarSeparator는 1px `color.line.default` 선이고 둘레에 `spacing.2xs`를 둔다.

```pottery-rules
{
  "Menubar": { "padding": "spacing.3xs", "gap": "spacing.3xs", "border-radius": "radius.md" },
  "MenubarTrigger": { "padding": "spacing.sm", "border-radius": "radius.sm" },
  "MenubarContent": { "padding": "spacing.2xs", "border-radius": "radius.md" },
  "MenubarItem": { "padding": "spacing.sm", "gap": "spacing.xs" },
  "MenubarSeparator": { "margin": "spacing.2xs" }
}
```
