# Toggle Group

한 틀 안에 토글을 한 줄로 두고 하나(`multiple`이면 여러 개)를 누른다.

## 사용

- 보기 방식처럼 짧은 선택지 2~4개에 쓴다. 폼 안의 선택은 Radio Group.
- 굵게·기울임·밑줄처럼 나란히 있는 독립된 서식 토글에는 `multiple`을 쓴다.
- 항목 레이블은 한 단어나 아이콘으로 쓴다. 내용 패널 사이를 오가는 데는 Tabs를 쓴다.
- 단일 모드에서 눌린 항목을 다시 누르면 눌림이 풀리고 값이 비게 된다. 값이 늘 있어야 하면(보기 전환) `required`를 준다. 눌린 항목을 다시 눌러도 아무 일도 없다.

## 변형

- `single` — 기본값. 한 항목을 누르면 다른 항목의 눌림이 풀린다 → `Default`
- `multiple` — ToggleGroup에 `multiple`. 여러 항목을 함께 누를 수 있다 → `Multiple`

## 상태

- `default` — `defaultValue`(또는 `value`)에 있는 항목이 눌린 상태 → `Default`
- `pressed` — 배경 `color.surface.muted`, 텍스트 `color.fg.default`, `aria-pressed="true"` → `Default`
- `disabled` — ToggleGroup에 `disabled`를 주면 모든 항목이, ToggleGroupItem에 주면 그 항목만 비활성화된다. 불투명도 50%가 되고 그룹이 탭 순서에서 빠진다 → `Disabled`
- `focus-visible` — 키보드로 항목에 포커스했을 때의 포커스 링 → `FocusVisible`
- hover는 항목에 눌린 상태의 색을 보여 준다. 포인터 상호작용이라 스토리가 없다.
- `required` — 단일 모드에서 항목 하나가 늘 눌려 있다 → `Required`

## 모션

- 누르는 동안 항목는 `transition-duration.instant` 동안 `ease.out`으로 `motion.scale-press`까지 줄었다가 떼면 돌아온다. hover 색도 같은 시간에 바뀐다. 비활성이면 줄지 않는다.
- 동작 줄이기(시스템 설정, 또는 상위 요소의 `data-motion="reduce"`)에서는 `motion.scale-press`가 1이라 줄지 않는다.

## 접근성

- 역할: ToggleGroup은 `<div role="group">`이고, ToggleGroupItem은 `aria-pressed`를 가진 네이티브 `<button>`(Base UI Toggle)이다. 그룹 이름은 `aria-label`이나 `aria-labelledby`로 준다.
- 키보드: 그룹 전체가 `Tab` 정지점 하나다. `ArrowLeft`와 `ArrowRight`로 항목 사이를 옮기고, 끝에서는 반대쪽 끝으로 돌아간다. `Home`과 `End`는 첫 항목과 마지막 항목으로 간다. `Enter`와 `Space`로 포커스된 항목을 누른다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px.
- 이름: 각 항목의 텍스트. 아이콘만 있으면 `aria-label`을 준다. 모든 ToggleGroupItem에 `value`를 준다.

## 간격

- 틀은 패딩 `spacing.3xs`, 항목 사이 `spacing.3xs`, 테두리 `color.line.default`, 모서리 `radius.md`.
- 항목은 높이 `spacing.control-sm`, 좌우 패딩 `spacing.sm`, 아이콘과 텍스트 사이 `spacing.xs`, 모서리 `radius.md`.

```pottery-rules
{
  "ToggleGroup": { "padding": "spacing.3xs", "gap": "spacing.3xs" },
  "ToggleGroupItem": { "padding": "spacing.sm", "gap": "spacing.xs", "height": "spacing.control-sm" }
}
```
