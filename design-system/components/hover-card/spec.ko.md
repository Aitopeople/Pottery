# Hover Card

링크에 마우스를 올리거나 포커스하면 뜨는 미리보기 카드.

## 사용자가 정하는 내용

보충 정보와 전체 내용을 볼 위치를 정한다. 사용자가 열어 조작해야 하면 Popover를 쓴다.

## 사용

- 링크 대상의 요약을 미리 보여준다. 사람, 주문, 상품 같은 것이다.
- 꼭 필요한 정보는 넣지 않는다. 터치 기기에서는 열리지 않기 때문이다. 카드의 내용은 링크한 페이지에도 모두 있어야 한다.
- 버튼이나 링크를 넣지 않는다. 키보드 포커스가 카드 안으로 들어가지 않는다. 누르면 열리는 상호작용 내용은 Popover를 쓴다.

## 변형

없음.

## 좁은 화면

호버 없이 핵심 정보와 동작에 접근하게 한다. 터치와 키보드로 같은 곳에 도달하는지 본다.

## 상태

- `default` — 닫힘. 트리거는 밑줄 있는 `color.primary.fg` 색 링크다. 밑줄은 늘 있다. 링크는 보통 문장 안에 있고, 다크 모드에서는 색만으로는 주변 글자와 대비가 3:1에 못 미치기 때문이다 → `Default`
- `open` — 링크에 마우스를 올리거나 포커스하고 600ms 뒤, 또는 `defaultOpen` → `Open`
- `focus-visible` — 키보드로 포커스한 링크의 포커스 링. 지연 뒤 카드가 따라 열린다 → `FocusVisible`
- 마우스를 올리면 지연 뒤 카드가 열린다. 포인터가 떠나고 300ms 뒤 닫힌다. 포인터 상호작용이라 스토리가 없다.

## 모션

- HoverCardContent는 `transition-duration.fast` 동안 `ease.out`으로 나타난다. 트리거 쪽(`--transform-origin`)에서 `motion.scale-enter`부터 커지고, 트리거 쪽에서 `motion.offset-enter`만큼 밀려 나온다. 사라질 때는 더 짧게(`transition-duration.instant`) 흐려지며 같은 비율로 작아지고, 밀리지 않는다.
- 동작 줄이기(시스템 설정, 또는 상위 요소의 `data-motion="reduce"`)에서는 흐려지기만 한다.

## 접근성

- 역할: HoverCardTrigger는 `<a>`다. 실제 `href`를 준다. 카드에는 역할이 없고 트리거와 연결되지 않아서 스크린 리더는 링크만 읽는다. 링크 텍스트만으로 뜻이 통해야 한다.
- 키보드: `Tab`으로 링크에 가면 지연 뒤 카드가 열리고, 포커스는 링크에 남는다. `Escape`로 카드를 닫는다. `Enter`는 링크로 이동한다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px. 포커스가 카드 안으로 들어가지 않는다.
- 이름: 링크 텍스트.

## 간격

- HoverCardContent는 최대 너비 18rem이며 가용 공간 안에서 스크롤한다. 패딩 `spacing.md`, 모서리 `radius.md`, 테두리 `color.line.default`, 그림자 `shadow.menu`이고, 링크에서 6px 떨어진다(`sideOffset`).
- 안쪽 내용의 간격은 직접 정한다. 스토리는 이름과 세부 정보 사이에 `spacing.2xs`를 둔다.

```pottery-rules
{
  "HoverCardContent": { "padding": "spacing.md", "border-radius": "radius.md" }
}
```
