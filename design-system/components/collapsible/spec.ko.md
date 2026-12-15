# Collapsible

한 영역을 펼치고 접는 트리거다.

## 사용자가 정하는 내용

보조 내용과 여닫는 동작 이름을 정한다. 관련된 여러 영역은 Accordion을 쓴다.

## 사용

- 고급 필터나 요약 아래의 추가 정보처럼, 부차적인 영역 하나를 접어 둘 때 쓴다.
- 여러 항목을 접는 목록은 Accordion을 쓴다. 화면 위에 겹쳐 여는 내용은 Popover나 Dialog를 쓴다.
- 이 화면에서 작업을 끝내는 데 필요한 정보는 접지 않는다.

## 변형

없음. 쓰임새마다 패널 내용과 트리거 레이블을 조합한다.

## 좁은 화면

트리거 문구를 줄바꿈한다. 내부 동작으로 영역을 닫으면 내용을 없애기 전에 초점을 트리거로 돌린다.

## 상태

- `default` — 닫힌 상태. `keepMounted`나 `hiddenUntilFound`가 없으면 패널은 DOM에서 빠진다 → `Default`
- `open` — `defaultOpen` 또는 `open`. 패널이 보이고 화살표가 90° 돈다(트리거에 `data-panel-open`)
- `disabled` — Collapsible에 `disabled`. 트리거에 `data-disabled`가 붙고 불투명도 50%, 눌러도 반응하지 않고 탭 순서에서 빠진다
- `focus-visible` — 키보드로 트리거에 포커스했을 때의 포커스 링 → `FocusVisible`
- hover 전용 스타일은 없다.

## 모션

- CollapsibleContent는 높이 0에서 `--collapsible-panel-height`까지 `transition-duration.normal` 동안 `ease.out`으로 열리고, 더 짧게(`transition-duration.fast`) 닫힌다. 아이콘은 `transition-duration.normal` 동안 돈다.
- 높이 변화는 동작 줄이기에서도 남는다. 화면을 가로질러 움직이는 것이 아니라 제자리에서 내용을 드러내기 때문이다.

## 접근성

- 역할: CollapsibleTrigger는 `aria-expanded`를 가진 네이티브 `<button>`이다(열려 있을 때는 `aria-controls`도). 패널은 일반 `<div>`다.
- 키보드: `Tab`으로 트리거에 포커스가 온다. `Enter`와 `Space`로 패널을 펼치고 접는다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px. 패널을 펼치거나 접어도 포커스는 트리거에 남고, 다음 탭 순서는 패널 내용이다.
- 이름: 트리거 텍스트. 화살표 아이콘은 장식이다(`aria-hidden`).
- `hiddenUntilFound`를 주면 닫힌 패널도 DOM에 남아 브라우저의 페이지 내 검색으로 열 수 있다.

## 간격

- 트리거의 최소 너비와 높이는 `spacing.lg`(기본 24px)다. 터치 환경에서는 `spacing.touch`로 늘리고 레이블이 감겨도 화살표는 한 글자 크기를 유지한다.
- 화살표와 레이블 사이는 `spacing.xs`.
- 포커스 링이 둥근 모양을 따르도록 트리거 모서리는 `radius.sm`.
- 패널은 패딩을 두지 않는다. 내용의 간격은 제품에서 준다(스토리는 위쪽에 `spacing.xs`를 둔다).

```pottery-rules
{
  "CollapsibleTrigger": { "gap": "spacing.xs", "border-radius": "radius.sm" }
}
```
