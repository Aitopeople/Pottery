# Resizable

패널 사이 경계를 끌거나 키보드로 움직여 크기를 조절하는 패널 묶음.

## 사용

- 목록과 상세, 편집기와 미리보기처럼 사용자가 비율을 정하고 싶은 두 개(이상)의 영역에 쓴다.
- 영역이 쓸 수 없을 만큼 줄어들지 않도록 ResizablePanel마다 `defaultSize`와 `minSize`를 준다. 아예 숨겨도 되는 패널에만 `collapsible`을 준다.
- 고정 비율로 충분하면 쓰지 않는다. Grid를 쓴다. 페이지 위로 밀려 나오는 패널은 Sheet나 Drawer를 쓴다.
- 움직이지 않는 구분선은 Separator를 쓴다.

## 변형

없음. `orientation="horizontal"`로 쓴다. 핸들을 세로선으로만 그리므로 위아래로 쌓는 묶음(`vertical`)은 아직 지원하지 않는다.

## 상태

- `default` — 기본 상태의 두 패널과 핸들 → `Default`
- `focus-visible` — 키보드로 포커스하면 핸들 선이 `color.focus`로 바뀌고 `color.focus` 링이 둘러싼다 → `FocusVisible`
- `disabled` — ResizableHandle의 `disabled`. 탭 순서에서 빠지고, 키보드와 포인터로 크기를 바꿀 수 없으며 `aria-disabled`가 붙는다 → `Disabled`
- 핸들을 끄는 동안(`data-separator="active"`)에도 선이 `color.focus`로 바뀐다. 끌기는 포인터 상호작용이라 스토리가 없다.

## 접근성

- 역할: ResizableHandle은 `<div role="separator">`. `aria-orientation`(가로 묶음에서는 `vertical`), 앞 패널의 크기를 퍼센트로 나타내는 `aria-valuenow`, `aria-valuemin`, `aria-valuemax`, 그 패널을 가리키는 `aria-controls`가 붙는다. 패널은 평범한 `<div>`다.
- 키보드(react-resizable-panels): `Tab`으로 핸들에 포커스가 온다. 가로 묶음에서는 `ArrowLeft`와 `ArrowRight`로(세로 묶음에서는 `ArrowUp`과 `ArrowDown`으로) 5%씩 움직인다. `Home`과 `End`는 앞 패널을 최소, 최대 크기로 만든다. `Enter`는 앞 패널이 `collapsible`이면 접고 다시 펼친다. `F6`과 `Shift+F6`은 묶음 안의 다음, 이전 핸들로 포커스를 옮긴다.
- 포커스: `:focus-visible`에서 1px 선이 `color.focus`로 바뀌고, 두께 2px·오프셋 2px의 `color.focus` 링이 둘러싼다.
- 이름: 핸들에는 보이는 레이블이 없다. 무엇의 크기를 바꾸는지 알려 주는 `aria-label`을 핸들마다 준다("주문 목록 크기 조절").

## 간격

- 패널에는 패딩이 없다. 패널 안 내용에서 패딩을 준다.
- 핸들은 1px `color.line.default` 선이다. 포인터로 잡는 영역은 양쪽으로 `spacing.2xs`씩 넓다.

```pottery-rules
{
  "ResizableHandle": { "inset": "spacing.2xs" }
}
```
