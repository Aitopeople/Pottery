# Navigation Menu

사이트 상단 내비게이션과 펼쳐지는 하위 메뉴.

## 사용자가 정하는 내용

사이트의 목적지, 현재 위치와 묶음을 정한다. 명령은 Menubar를 쓴다.

## 사용

- 사이트 상단의 1차 내비게이션에 쓴다. 하위 메뉴는 한 단계까지만 둔다.
- 액션이 아니라 링크를 넣는다. 명령은 Menubar나 Dropdown Menu를, 앱의 옆 내비게이션은 Sidebar를 쓴다.

## 변형

없음.

## 좁은 화면

메뉴를 접어도 모든 목적지와 현재 위치 표시를 유지한다. 이동 뒤 닫힘과 초점을 본다.

## 상태

- `default` — 모든 하위 메뉴가 닫힘 → `Default`
- `open` — NavigationMenu의 `defaultValue`가 NavigationMenuItem의 `value`와 같거나, 트리거에 마우스를 올리거나 누름. 열린 동안 트리거 배경은 `color.surface.muted`로 남는다 → `Open`
- `focus-visible` — 키보드로 포커스한 트리거나 링크의 포커스 링 → `FocusVisible`
- 트리거에 마우스를 올리면 50ms 뒤 하위 메뉴가 열리고, 마우스가 올라간 트리거와 링크는 배경이 `color.surface.muted`가 된다. 포인터 상호작용이라 스토리가 없다.

## 모션

- 팝업는 `transition-duration.fast` 동안 `ease.out`으로 나타난다. 트리거 쪽(`--transform-origin`)에서 `motion.scale-enter`부터 커지고, 트리거 쪽에서 `motion.offset-enter`만큼 밀려 나온다. 사라질 때는 더 짧게(`transition-duration.instant`) 흐려지며 같은 비율로 작아지고, 밀리지 않는다.
- 동작 줄이기(시스템 설정, 또는 상위 요소의 `data-motion="reduce"`)에서는 흐려지기만 한다.

## 접근성

- 역할: NavigationMenu는 항목 목록을 감싼 `<nav>`로 렌더링된다. NavigationMenuTrigger는 `aria-expanded`가 붙은 `<button>`이고, 꺾쇠 아이콘은 `aria-hidden`인 인라인 SVG다. NavigationMenuLink는 `<a>`다. 현재 페이지는 `active`를 줘서 `aria-current="page"`로 표시한다.
- 키보드: `Tab`으로 첫 항목에 간다. `ArrowLeft`와 `ArrowRight`로 최상위 항목 사이를 움직인다. 트리거에서 `Enter`, `Space`, `ArrowDown`을 누르면 하위 메뉴가 열리고, 이어서 `Tab`으로 그 안의 링크로 간다. `Escape`는 하위 메뉴를 닫고 트리거로 포커스를 돌려준다.
- 포커스: 트리거와 링크는 `:focus-visible`에서 `color.focus` 링, 두께 2px, 오프셋 2px을 보인다.
- 이름: 트리거와 링크의 텍스트. 한 페이지에 `<nav>`가 둘 이상이면 `aria-label`을 준다.

## 간격

- 최상위 항목 사이는 `spacing.3xs`.
- NavigationMenuTrigger는 좌우 패딩 `spacing.sm`, 위아래 `spacing.xs`, 모서리 `radius.md`, 레이블과 ▾ 아이콘 사이 `spacing.2xs`다.
- 팝업은 6px 아래에 열리고, 모서리 `radius.md`, 테두리 `color.line.default`, 그림자 `shadow.menu`이며, 열린 내용에 맞춰 크기가 바뀐다.
- NavigationMenuContent는 최대 24rem 너비의 그리드다. 두 열이 들어가지 않으면 한 열로 바꾸고 높이가 부족하면 안에서 스크롤한다. 패딩 `spacing.md`, 간격 `spacing.xs`다.
- NavigationMenuLink는 좌우 패딩 `spacing.sm`, 위아래 `spacing.xs`, 모서리 `radius.md`다.

```pottery-rules
{
  "NavigationMenuTrigger": { "padding": "spacing.sm", "gap": "spacing.2xs", "border-radius": "radius.md" },
  "NavigationMenuContent": { "padding": "spacing.md", "gap": "spacing.xs" },
  "NavigationMenuLink": { "padding": "spacing.sm", "border-radius": "radius.md" }
}
```
