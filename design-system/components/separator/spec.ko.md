# Separator

내용을 나누는 가로·세로 구분선.

## 사용자가 정하는 내용

구분이 구조를 전달하는지 장식인지 정한다. 한 묶음 안에서는 간격을 우선한다.

## 사용

- 간격만으로 구분이 어려울 때만 쓴다. 빽빽한 패널의 묶음 사이, "배송 | 결제" 같은 인라인 항목 사이가 그렇다.
- 대부분은 Stack의 간격으로 충분하다.
- 메뉴 항목을 나눌 때는 쓰지 않는다. 메뉴의 구분선 파트를 쓴다. 끌어서 움직이는 패널 경계는 Resizable을 쓴다.

## 변형

- `horizontal` · `vertical` — `orientation`. 기본은 `horizontal`(전체 너비, 높이 1px)이고, `vertical`은 행 높이만큼 늘어난다 → `Both`

## 좁은 화면

실제 배치에 방향을 맞춘다. 행이 여러 줄로 바뀔 때 세로선만 남지 않게 한다.

## 상태

- `default` — 가로선 하나와 행 안의 세로선 하나 → `Both`
- Separator에는 상호작용 상태가 없다.

## 접근성

- 역할: `separator`(Base UI Separator가 `aria-orientation`이 붙은 `<div role="separator">`를 그린다).
- 키보드: 포커스를 받지 않는다. 움직이지 않는 구분선이다.
- 포커스: 없다.
- 이름: 필요 없다. 선만으로 묶음을 나타내지 말고 묶음마다 제목이나 레이블도 둔다.

## 간격

- Separator는 margin을 더하지 않는다. 양쪽 간격은 부모(Stack이나 flex 행)의 `gap`에서 온다.
- 선은 `color.line.default`, 두께 1px.

```pottery-rules
{}
```
