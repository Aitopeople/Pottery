# Toolbar

같은 대상에 대한 도구를 한곳에 모으고, 키보드에서는 탭 정지점 하나로 다룬다.

## 사용자가 정하는 내용

명령 순서와 묶음, 사용 가능한 동작을 정한다. 관계없는 입력은 별도 폼 필드로 둔다.

## 사용

- 선택한 행에 대한 일괄 작업이나 편집기의 서식 도구처럼, 같은 대상에 작용하는 도구 묶음에 쓴다.
- Tab으로 막대에 들어오고 화살표로 도구 사이를 이동하므로 막대 전체가 탭 정지점 하나다.
- 독립된 동작이 두세 개면 Button이나 ButtonGroup을 쓴다. 여러 선택지 중 하나를 고를 때는 ToggleGroup을 쓴다. 동작이 많으면 덜 쓰는 것을 DropdownMenu에 넣는다.
- 입력 필드를 넣을 때는 하나만, 맨 끝에 둔다. 화살표 키가 글자 커서도 움직이기 때문이다.

## 변형

- `horizontal` — 기본. 도구가 가로로 놓인다 → `Default`
- `vertical` — `orientation="vertical"`. 도구가 세로로 쌓이고 ToolbarSeparator가 가로로 놓이며, `↑`/`↓`로 도구 사이를 옮긴다 → `Vertical`

관련 도구는 ToolbarGroup으로 묶고 묶음 사이는 ToolbarSeparator로 나눈다.

## 좁은 화면

줄을 바꾸거나 우선순위가 낮은 동작을 접근 가능한 더보기 메뉴로 옮긴다. 크기 변경 전후에 초점 대상과 이름, 순서를 보존한다.

## 상태

- `default` — 기본 상태의 도구는 `color.fg.subtle` → `Default`
- `disabled` — ToolbarButton(또는 ToolbarGroup, Toolbar)에 `disabled`. `data-disabled`와 `aria-disabled`가 붙고 불투명도 50%, 눌러도 반응하지 않는다. 화살표 이동이 건너뛰지 않도록 포커스는 받는다
- `focus-visible` — 키보드로 도구에 포커스했을 때의 포커스 링 → `FocusVisible`
- hover는 도구 배경을 `color.surface.muted`, 글자를 `color.fg.default`로 바꾼다. 포인터 상호작용이라 스토리가 없다. Toggle을 그리는 ToolbarButton(`render={<Toggle />}`)은 눌린 동안(`data-pressed`) 레이블이나 아이콘 아래에 2px 선이 생기고 배경은 `color.primary.subtle`, 글자는 `color.primary.fg`가 된다.

## 접근성

- 역할: Toolbar는 `aria-orientation`을 가진 `role="toolbar"`다. 대상을 밝히는 `aria-label`("주문 일괄 작업")을 준다. ToolbarGroup은 `role="group"`, ToolbarSeparator는 `role="separator"`, ToolbarButton은 네이티브 `<button>`이다.
- 키보드: `Tab`으로 막대의 도구 하나에 들어오고, 다음 `Tab`으로 막대를 벗어난다. `←`와 `→`(세로 막대에서는 `↑`와 `↓`)로 도구 사이를 이동하고 양 끝에서 반대편으로 돈다. `Enter`와 `Space`로 포커스된 도구를 실행한다. `Home`과 `End`는 지원하지 않는다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px. 포커스가 돌아오면 마지막으로 포커스했던 도구로 간다.
- 이름: 각 도구의 보이는 레이블. 아이콘만 있는 도구는 `aria-label`을 준다.

## 간격

- 막대는 패딩 `spacing.3xs`, 도구와 묶음 사이 `spacing.3xs`, `color.line.default` 테두리와 `radius.md` 모서리.
- 공간이 좁으면 도구와 묶음이 문서 순서대로 다음 줄로 넘어간다. 도구는 최소 높이 `spacing.control-sm`, 좌우 패딩 `spacing.sm`, 아이콘과 레이블 사이 `spacing.xs`, 모서리 `radius.md`.
- ToolbarSeparator는 높이 `spacing.md`의 1px `color.line.default` 선이고 양옆에 `spacing.2xs`를 둔다.

```pottery-rules
{
  "Toolbar": { "padding": "spacing.3xs", "gap": "spacing.3xs", "border-radius": "radius.md" },
  "ToolbarButton": { "padding": "spacing.sm", "gap": "spacing.xs", "height": "spacing.control-sm", "border-radius": "radius.md" },
  "ToolbarGroup": { "gap": "spacing.3xs" },
  "ToolbarSeparator": { "margin": "spacing.2xs" }
}
```
