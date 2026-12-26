# Popover

트리거 옆에 떠서 짧은 내용이나 작은 입력을 보여주는 패널.

## 사용자가 정하는 내용

트리거, 연관 작업과 돌아갈 초점을 정한다. 진행을 막는 작업에는 Dialog, 짧은 도움말엔 Tooltip을 우선한다.

## 사용

- 누르면 열리는 짧은 정보나 작은 입력에 쓴다.
- 마우스를 올려 여는 미리보기는 Hover Card를 쓴다. 아이콘 버튼의 이름은 Tooltip, 동작 목록은 Dropdown Menu를 쓴다.
- 사용자의 주의를 온전히 받아야 하는 작업은 Dialog를 쓴다.

## 변형

없음. PopoverContent의 `align`(`start`, `center`, `end`. 기본은 `center`)과 `sideOffset`(6px)은 위치만 바꾼다.
- `fit` — PopoverContent에 `fit`. 18rem 패널에 `spacing.md` 패딩 대신 내용 크기에 `spacing.sm` 패딩을 쓴다(DatePicker의 달력이 쓴다). 크기는 `className`의 `w-…`/`p-…`가 아니라 이것으로 바꾼다. 그렇지 않으면 패널 자체의 클래스와 충돌한다.

## 좁은 화면

각 모서리에 트리거를 놓고 확인한다. 팝업은 보이는 창 안에 두고 필요하면 내부 스크롤 한 곳을 둔다.

## 상태

- `default` — 닫힘. 트리거만 보인다 → `Default`
- `open` — `defaultOpen` 또는 `open`. 트리거 옆에 팝업이 커지며 나타난다 → `Open`

## 모션

- PopoverContent는 `transition-duration.fast` 동안 `ease.out`으로 나타난다. 트리거 쪽(`--transform-origin`)에서 `motion.scale-enter`부터 커지고, 트리거 쪽에서 `motion.offset-enter`만큼 밀려 나온다. 사라질 때는 더 짧게(`transition-duration.instant`) 흐려지며 같은 비율로 작아지고, 밀리지 않는다. 키보드로 열고 닫으면(Base UI의 `data-instant`) 전환 없이 바로 나타나고 사라진다.
- 동작 줄이기(시스템 설정, 또는 상위 요소의 `data-motion="reduce"`)에서는 흐려지기만 한다.

## 접근성

- 역할: PopoverContent는 모달이 아닌 `role="dialog"`로 렌더링된다. PopoverTitle이 이름(`aria-labelledby`), PopoverDescription이 설명(`aria-describedby`)이 된다. 트리거는 `aria-haspopup="dialog"`와 `aria-expanded`가 붙은 `<button>`이다.
- 키보드: 트리거에서 `Enter`나 `Space`로 열고 닫는다. `Escape`로 닫고, 바깥을 눌러도 닫힌다. 열려 있어도 페이지의 나머지는 그대로 쓸 수 있다.
- 포커스: 열리면 안쪽의 첫 번째 포커스 가능한 요소로, 없으면 팝업 자체로 간다. 설명만 있는 팝업이 넘치면 화살표 키로 끝까지 읽을 수 있어야 한다. 닫히면 트리거로 돌아온다.
- 이름: PopoverTitle을 넣거나 PopoverContent에 `aria-label`을 준다.

## 간격

- PopoverContent는 최대 너비 18rem이며 가용 공간 안에서 스크롤한다. 패딩 `spacing.md`, 모서리 `radius.md`, 테두리 `color.line.default`, 그림자 `shadow.menu`이고, 트리거에서 6px 떨어진다.
- PopoverDescription은 제목 아래 `spacing.2xs`에 둔다.

```pottery-rules
{
  "PopoverContent": { "padding": "spacing.md", "border-radius": "radius.md" },
  "PopoverDescription": { "margin": "spacing.2xs" }
}
```
