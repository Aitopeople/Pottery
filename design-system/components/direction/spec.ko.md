# Direction

안에 든 컴포넌트의 글쓰기 방향(LTR·RTL)을 정한다.

## 사용

- 아랍어, 히브리어 같은 RTL 언어를 지원할 때 앱이나 영역을 감싼다. 컴포넌트는 논리 속성 클래스(`ps`, `pe`, `start`, `end`)를 쓰므로 방향에 따라 저절로 뒤집힌다.
- 사용자 언어에 맞춰 루트 근처에 한 번 둔다. 다른 문자 체계의 영역에만 Direction을 한 번 더 겹친다.
- 보기 좋게 좌우를 뒤집으려고 쓰지 않는다. Flex `direction="row-reverse"`를 쓴다.

## 변형

- `ltr` — 왼쪽에서 오른쪽. 기본값 → `LeftToRight`
- `rtl` — 오른쪽에서 왼쪽 → `RightToLeft`

## 상태

- `default` — 왼쪽에서 오른쪽 → `LeftToRight`
- Direction에는 상호작용 상태가 없다.

## 접근성

- 역할: `dir` 속성이 붙은, 역할이 없는 `<div>`. 브라우저와 화면 낭독기도 `dir`로 안의 글 방향을 정한다.
- 키보드: Direction은 포커스를 받지 않지만 안쪽의 키보드 동작을 바꾼다. Base UI가 여기서(DirectionProvider) 방향을 읽으므로, `rtl`에서는 복합 위젯(Tabs, Toolbar, Radio Group, Menu), Slider, Select, Combobox에서 왼쪽·오른쪽 화살표 키가 서로 바뀐다.
- 포커스: 자체 포커스 표시가 없다.
- 언어가 바뀌면 같은 영역이나 문서에 `lang`도 준다. 그래야 화면 낭독기가 글을 제대로 읽는다.

## 간격

- Direction은 간격을 더하지 않는다. 안쪽 컴포넌트의 논리 간격(`ps-*`, `pe-*`, `ms-*`, `me-*`)이 방향을 따른다.

```pottery-rules
{}
```
