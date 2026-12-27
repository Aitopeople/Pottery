# Button Group

joined={false}로 각 버튼의 모양과 간격을 유지한다.

관련 버튼을 한 덩어리로 붙여, 같은 대상에 대한 동작 묶음으로 읽히게 한다.

## 사용자가 정하는 내용

관련된 독립 동작과 순서를 정한다. 유지되는 선택은 ToggleGroup으로 표현한다.

## 사용

- 확대·축소나 분할 버튼의 두 부분처럼, 같은 대상에 대한 나란한 동작 두세 개(많아야 네 개)에 쓴다.
- 필터, 보기, 기간처럼 하나만 고르는 선택이면 ToggleGroup을 쓴다. 어떤 선택지가 켜져 있는지 보여준다.
- 화살표 키로 이동하는 도구가 많으면 Toolbar를 쓴다. 서로 관련 없는 동작은 따로 떨어진 버튼으로 두고 사이에 `spacing.sm`을 준다.
- 한 묶음의 버튼은 `variant`와 `size`를 맞춘다. 테두리가 이어지는 `secondary`가 가장 잘 읽힌다.

## 변형

없음. 변형과 크기는 안에 넣은 Button에서 정한다.

## 좁은 화면

한 줄에 맞지 않으면 보조 동작은 접근 가능한 메뉴로 옮긴다. 동작 이름과 순서를 보존한다.

## 상태

- `default` — 버튼이 맞닿아 붙고 바깥 모서리만 둥글다 → `Default`
- `disabled` — Button 하나에 `disabled`. 그 버튼만 불투명도 50%가 되고 탭 순서에서 빠지며, 묶음 모양은 그대로다 → `Disabled`
- `focus-visible` — 포커스된 Button에 포커스 링이 보인다 → `FocusVisible`
- hover와 누름 스타일은 Button에서 온다. 포인터 상호작용이라 스토리가 없다.

## 접근성

- 역할: `role="group"`. 버튼들이 무엇에 작용하는지 `aria-label`("문서 작업")로 밝혀 스크린 리더가 묶음을 알리게 한다.
- 키보드: Button마다 탭 정지점이 하나씩 있다. `Enter`와 `Space`로 포커스된 버튼을 실행한다. 화살표 키 이동은 없다(Toolbar와 ToggleGroup에는 있다).
- 포커스: `:focus-visible`에서만 각 Button의 `color.focus` 링, 두께 2px, 오프셋 2px.
- 이름: 각 Button의 보이는 레이블. 아이콘만 있는 버튼은 `aria-label`을 준다.

## 간격

- 같은 줄의 버튼은 앞 버튼 테두리와 1px 겹친다. 너비가 부족하면 문서 순서대로 다음 줄로 넘어가고 줄 사이는 1px 띄운다.
- 안쪽 모서리는 각지고, 첫 버튼과 마지막 버튼의 바깥 모서리만 `component.button.radius`를 쓴다.

```pottery-rules
{
  "ButtonGroup": { "border-radius": "component.button.radius" }
}
```
