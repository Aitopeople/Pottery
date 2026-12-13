# Scroll Area

운영체제와 상관없이 같은 모양의 세로 스크롤 영역.

## 사용

- 패널, 팝오버, 사이드 목록처럼 크기가 정해진 영역 안에서만 쓴다. 내용이 넘칠 수 있게 높이(또는 최대 높이)를 준다.
- 페이지 전체 스크롤은 브라우저 기본을 쓴다.
- 세로 스크롤바만 보여 준다. 영역보다 넓은 내용은 넣지 말고 줄바꿈하거나 말줄임한다.
- 맨 아래에 붙어 있어야 하는 긴 메시지 목록은 Message Scroller를 쓴다.

## 변형

없음. ScrollArea는 테두리를 그리지 않는다. 테두리, 모서리, 배경은 `className`으로 준다.

## 상태

- `default` — 내용이 넘치는 고정 높이 목록 → `Default`
- 스크롤바는 평소에는 숨어 있다가 포인터가 영역 위에 있거나 스크롤하는 동안 나타난다(`data-hovering`, `data-scrolling`). 포인터와 스크롤 상호작용이라 스토리가 없다.
- 키보드로 포커스하면 뷰포트에 `color.focus` 링이 보인다. ScrollArea가 `autoFocus`를 넘기지 않아서 스토리가 없다.

## 접근성

- 역할: Base UI ScrollArea. 뷰포트는 역할이 없는 `<div>`이고, 스크롤은 뷰포트가 하므로 스크롤바는 `aria-hidden`이다.
- 키보드: 내용이 넘치면 뷰포트가 탭 순서에 들어오고(`tabIndex=0`), 화살표 키, `Page Up`, `Page Down`, `Home`, `End`, `Space`로 브라우저 기본 스크롤을 한다. 넘치지 않으면 탭 순서에서 빠진다.
- 포커스: `:focus-visible`에서만 `color.focus` 외곽선, 두께 2px, 바깥에서 잘리지 않게 뷰포트 안쪽으로 2px 들인다.
- 이름: ScrollArea는 `className`과 `children`만 받으므로 뷰포트에 이름을 줄 수 없다. 바로 앞에 제목을 두거나 안에 레이블이 있는 목록을 둔다.

## 간격

- ScrollArea는 내용에 패딩을 더하지 않는다. 내용 쪽에서 패딩을 준다(스토리는 `spacing.sm`).
- 스크롤바 트랙의 패딩은 1px, 썸은 `radius.max`와 `color.line.strong`을 쓴다.

```pottery-rules
{}
```
