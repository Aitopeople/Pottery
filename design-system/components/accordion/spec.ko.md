# Accordion

제목을 눌러 각 구역의 내용을 펼치고 접는 목록이다.

## 사용자가 정하는 내용

섹션 이름과 여러 개를 함께 열어 둘지 정한다. 선택 영역이 하나면 Collapsible을 쓴다.

## 사용

- 자주 묻는 질문이나 선택 설정 묶음처럼, 훑어보다가 필요한 것만 펼치는 내용에 쓴다.
- 항상 봐야 하는 정보는 숨기지 않는다. 화면에 그대로 둔다.
- 한 영역만 펼치고 접을 때는 Collapsible을 쓴다. 같은 대상의 여러 화면을 오갈 때는 Tabs를 쓴다.
- 트리거는 패널에 무엇이 있는지 알 수 있는 질문이나 짧은 레이블로 쓴다.

## 변형

- `single` — 기본값. 한 항목을 열면 열려 있던 항목이 닫힌다 → `Default`
- `multiple` — Accordion에 `multiple`을 준다. 여러 항목을 동시에 열 수 있다

## 좁은 화면

긴 제목은 표시 아이콘을 줄이지 않고 줄바꿈한다. 가장 긴 섹션을 닫은 뒤 초점을 확인한다.

## 상태

- `default` — 기본 상태. `defaultValue`(또는 `value`)에 있는 항목이 열린 채로 시작한다 → `Default`
- `closed` — 모든 항목이 닫힌 상태. `keepMounted`나 `hiddenUntilFound`가 없으면 닫힌 패널은 DOM에서 빠진다
- `open` — 패널이 보이고 화살표가 180° 돈다(트리거에 `data-panel-open`) → `Default`
- `disabled` — Accordion이나 AccordionItem에 `disabled`. 트리거에 `data-disabled`가 붙고 불투명도 50%, 눌러도 반응하지 않고 탭 순서에서 빠진다
- `focus-visible` — 키보드로 트리거에 포커스했을 때의 포커스 링 → `FocusVisible`
- hover 전용 스타일은 없다. 포인터와 키보드 모두 같은 트리거로 펼치고 접는다.

## 모션

- AccordionContent는 높이 0에서 `--accordion-panel-height`까지 `transition-duration.normal` 동안 `ease.out`으로 열리고, 더 짧게(`transition-duration.fast`) 닫힌다. 아이콘은 `transition-duration.normal` 동안 돈다.
- 높이 변화는 동작 줄이기에서도 남는다. 화면을 가로질러 움직이는 것이 아니라 제자리에서 내용을 드러내기 때문이다.

## 접근성

- 역할: AccordionTrigger는 제목(기본 `<h3>`, Base UI Accordion.Header) 안의 네이티브 `<button>`이고 `aria-expanded`를 가진다(열려 있을 때는 `aria-controls`도). 패널은 `role="region"`이며 트리거가 이름을 준다.
- 키보드: `Tab`으로 트리거 사이를 이동한다(트리거마다 탭 정지점이 하나씩). `Enter`와 `Space`로 포커스된 항목을 펼치고 접는다. Base UI 1.9는 개정된 APG 패턴을 따르므로 화살표 키로 트리거 사이를 이동하지 않는다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px. 패널을 펼치거나 접어도 포커스는 트리거에 남는다.
- 이름: 트리거 텍스트. AccordionTrigger는 기본으로 `<h3>`로 감싼다. 페이지 구조에 맞게 `headingLevel`(2–6)로 바꾼다.
- `hiddenUntilFound`를 주면 닫힌 패널도 DOM에 남아 브라우저의 페이지 내 검색으로 열 수 있다.

## 간격

- 트리거는 레이블 위아래에 `spacing.md`, 레이블과 화살표 사이에 `spacing.sm`을 둔다.
- 패널 내용 아래에 `spacing.md` 패딩을 둔다.
- 항목 사이는 `color.line.default` 구분선으로 나누고, 첫 항목 위와 마지막 항목 아래에도 같은 선을 둔다.

```pottery-rules
{
  "AccordionTrigger": { "padding": "spacing.md", "gap": "spacing.sm" },
  "AccordionContent": { "padding": "spacing.md" }
}
```

트리거의 indicator에 요소나 null을 전달한다. 트리거와 콘텐츠에서 unstyled를 지원하며 콘텐츠의 classNames로 panel과 inner를 꾸밀 수 있다.
