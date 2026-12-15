# Radio Group

늘 보이는 짧은 목록에서 선택지 하나를 고른다.

## 사용자가 정하는 내용

질문 이름과 배타적인 선택지, 초깃값을 정한다. 독립 선택은 CheckboxGroup을 쓴다.

## 사용

- 선택지가 2~4개이고 모두 보여야 할 때 쓴다. 5개 이상이면 Select.
- 가장 흔하거나 안전한 선택지가 있으면 미리 선택해 둔다. 라디오는 한 번 고르면 다시 비울 수 없다.
- 여러 개를 고를 수 있으면 CheckboxGroup을 쓴다. 켜고 끄는 설정 하나는 Switch나 Checkbox를 쓴다.
- 폼 밖에서 보기 방식이나 모드를 바꿀 때는 ToggleGroup을 쓴다.

## 변형

없음. 항목은 세로로 쌓이고, RadioGroupItem은 라디오 뒤에 레이블 텍스트를 둔다.

## 좁은 화면

문구가 길면 한 열로 놓고 화살표 키 순서를 유지한다. 글을 눌렀을 때 해당 선택지가 선택돼야 한다.

## 상태

- `default` — `defaultValue`(또는 `value`)의 선택지가 선택된 상태 → `Default`
- `checked` — 라디오 테두리가 `color.primary`가 되고 8px `color.primary` 점이 나온다 → `Default`
- `disabled` — RadioGroup에 `disabled`를 주면 모든 선택지가, RadioGroupItem 하나에 주면 그 선택지만 비활성화된다(`Default`에 있다). 비활성 라디오는 불투명도 50%가 되고 화살표 키 이동에서 빠진다 → `Disabled`
- `focus-visible` — 키보드로 라디오에 포커스했을 때의 포커스 링 → `FocusVisible`
- `invalid` — invalid인 Field 안에서 라디오마다 테두리가 `color.danger.fg`가 된다(`data-invalid`) → `Invalid`
- hover 스타일은 없다.

## 접근성

- 역할: RadioGroup은 `role="radiogroup"`이다. 각 라디오는 `aria-checked`를 가진 `<span role="radio">`와 폼 제출용 숨은 `<input type="radio">`다(Base UI Radio). RadioGroupItem이 둘을 `<label>`로 감싸므로 항목 텍스트가 라디오의 이름이 된다.
- 그룹 이름은 `aria-label`로 주거나, 화면에 보이는 질문을 `aria-labelledby`로 가리킨다.
- 키보드: 그룹 전체가 `Tab` 정지점 하나이고, 선택된 라디오(없으면 첫 라디오)에 포커스가 온다. 화살표 키로 이전·다음 활성 라디오로 옮기면서 선택하고, 끝에서는 반대쪽 끝으로 돌아간다. `Space`로 포커스된 라디오를 선택한다. `Enter`는 아무 동작도 하지 않는다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px.

## 간격

- 선택지 사이(RadioGroup)와 라디오·텍스트 사이(RadioGroupItem)는 `spacing.xs`. 선택지 텍스트는 `text.body-sm`.
- 라디오는 18px, 모서리는 `radius.max`(원), 점은 8px.

```pottery-rules
{
  "RadioGroup": { "gap": "spacing.xs" },
  "RadioGroupItem": { "gap": "spacing.xs" }
}
```
