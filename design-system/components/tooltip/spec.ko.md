# Tooltip

아이콘만 있는 버튼의 이름을 보여준다.

## 사용자가 정하는 내용

짧은 부연 설명을 정한다. 필수 정보는 보이는 이름이나 Popover에 둔다.

## 사용

- 아이콘만 있는 버튼의 이름을 보여줄 때 쓴다. 버튼에는 같은 텍스트로 `aria-label`도 준다.
- 툴팁에만 있는 정보는 터치 기기에서 볼 수 없으므로, 필요한 정보는 화면에 둔다.
- 긴 설명은 Popover(누르면 열림)나 필드 아래 도움말을 쓴다. 링크 대상의 미리보기는 Hover Card를 쓴다.

## 변형

없음. `side`(기본 `top`, 또는 `bottom`, `left`, `right`)로 위치를, `delay`(기본 300ms)로 hover 지연을 정한다.

## 좁은 화면

화면 가장자리에서 초점과 포인터를 확인한다. 터치 사용자는 호버 없이 같은 일을 마칠 수 있어야 한다.

## 상태

- `default` — 숨김. 트리거만 보인다 → `Default`
- `focus-visible` — 키보드로 트리거에 포커스하면 지연 없이 바로 툴팁이 뜬다 → `FocusVisible`
- 마우스를 올리면 `delay` 뒤에 뜨고, 포인터가 떠나면 사라진다. 다른 툴팁이 떠 있거나 닫힌 지 400ms가 지나지 않았으면 다음 툴팁은 기다리지 않고 뜬다. 페이지의 모든 Tooltip에 적용되며 Provider가 필요 없다. 포인터 상호작용이라 스토리가 없다.

## 모션

- 툴팁은 `transition-duration.fast` 동안 흐려지며 나타나고 `transition-duration.instant` 동안 사라진다(`ease.out`). 움직이거나 커지지 않는다. 한 툴팁에서 다음 툴팁으로 옮겨 가거나 키보드 포커스로 보이면(Base UI의 `data-instant`) 바로 나타난다.
- 움직임이 없으므로 동작 줄이기에서도 같다.

## 접근성

- 역할: 자식 요소가 트리거가 되고(Base UI `render`) 자기 역할을 그대로 가진다. 팝업은 시각 정보일 뿐이다. 역할이 없고 `aria-describedby`로 연결되지 않아서 스크린 리더는 읽지 않는다.
- 키보드: `Tab`으로 트리거에 가면 툴팁이 뜬다. `Escape`로 숨기고, 포커스는 트리거에 남는다. `Enter`와 `Space`는 그대로 트리거를 실행한다.
- 포커스: 포커스는 트리거에 머물고 툴팁 안으로 들어가지 않는다. 포커스 링은 트리거 자신의 것(Button의 `color.focus` 링)이다.
- 이름: 트리거에 `content`와 같은 `aria-label`을 준다. 툴팁이 이름을 붙여 주지 않는다.

## 간격

- 좌우 패딩 `spacing.xs`, 위아래 `spacing.2xs`, 모서리 `radius.sm`, 그림자 `shadow.hint`, 글자 `text.label-sm`이고, 트리거에서 6px 떨어진다.
- 색은 반전된다. `color.surface.inverse` 배경에 `color.fg.inverse` 글자.

```pottery-rules
{
  "Tooltip": { "padding": "spacing.xs", "border-radius": "radius.sm" }
}
```
