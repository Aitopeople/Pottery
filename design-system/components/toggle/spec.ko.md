# Toggle

눌린 상태와 안 눌린 상태를 유지하는 버튼이다. 편집기 툴바의 굵게처럼 켜고 끄는 상태에 쓴다.

## 사용자가 정하는 내용

유지할 눌림 상태와 고정 이름을 정한다. 상태가 남지 않는 명령은 Button을 쓴다.

## 사용

- 보기 방식이나 글자 서식처럼 켜고 끄는 상태가 있고, 그 상태를 버튼 자체에 보여 줄 때 쓴다.
- 한 번 실행하고 끝나는 동작(저장, 삭제)은 Button을 쓴다.
- 폼이나 설정 화면에서 바로 적용되는 설정은 Switch를 쓴다.
- 관련된 토글이 여러 개(하나 또는 여러 개가 눌림)면 낱개 Toggle 대신 ToggleGroup을 쓴다.

## 변형

아이콘만 있으면 `iconOnly`를 준다. 레이블 패딩 없이 `spacing.control-md` 정사각형으로 표시한다 → `IconOnly`. 글자가 보이는 토글은 좌우 패딩을 유지한다.

## 좁은 화면

좁은 도구 모음에서도 조작 크기와 색 이외의 선택 표시를 유지한다. 고대비에서 두 상태를 확인한다.

## 상태

- `default` — 안 눌림. 투명한 배경에 `color.fg.subtle` 텍스트 → `Default`
- `pressed` — `pressed` 또는 `defaultPressed`. 레이블이나 아이콘 아래에 2px 선이 생기고 배경은 `color.primary.subtle`, 글자는 `color.primary.fg`가 된다. `aria-pressed="true"` → `Pressed`
- `disabled` — `disabled` prop. `data-disabled`가 붙고 불투명도 50%, 포커스할 수 없다 → `Disabled`
- `focus-visible` — 키보드로 포커스했을 때의 포커스 링 → `FocusVisible`
- 선택하지 않은 활성 버튼 위에 포인터를 올리면 배경은 `color.surface.muted`, 글자는 `color.fg.default`가 된다. 밑줄은 선택한 항목에만 보인다.

## 모션

- 누르는 동안 토글은 `transition-duration.instant` 동안 `ease.out`으로 `motion.scale-press`까지 줄었다가 떼면 돌아온다. hover 색도 같은 시간에 바뀐다. 비활성이면 줄지 않는다.
- 동작 줄이기(시스템 설정, 또는 상위 요소의 `data-motion="reduce"`)에서는 `motion.scale-press`가 1이라 줄지 않는다.

## 접근성

- 역할: `aria-pressed`를 가진 네이티브 `<button>`(Base UI Toggle).
- 키보드: `Enter`와 `Space`로 눌림 상태를 바꾼다. 비활성화되지 않았다면 `Tab`으로 포커스가 온다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px.
- 이름: 보이는 텍스트. 아이콘만 있으면 `aria-label`을 준다. 두 상태에서 이름을 같게 둔다. 상태는 `aria-pressed`가 전하므로 "굵게"와 "굵게 해제"로 레이블을 바꾸지 않는다.

## 간격

- 최소 높이 `spacing.control-md`, 긴 레이블은 줄바꿈. 레이블이 보일 때 좌우 패딩 `spacing.sm`, 아이콘과 텍스트 사이 `spacing.xs`, 모서리 `radius.md`.

```pottery-rules
{
  "Toggle": { "padding": "spacing.sm", "gap": "spacing.xs", "height": "spacing.control-md" }
}
```
