# Textarea

unstyled로 기본 스타일을 해제해도 autoGrow는 유지된다.

메모, 메시지, 설명을 적는 여러 줄 텍스트 입력이다.

## 사용자가 정하는 내용

입력 안내, 길이와 초안 저장 여부를 정한다. 한 줄은 Input을 쓴다.

## 사용

- 세 줄 이상 쓰는 입력에 쓴다. 한 줄이면 Input.
- 예상 길이에 맞게 `rows`를 준다. 상자는 최소 80px 높이이고 사용자가 크기를 바꿀 수 있다.
- Input처럼 레이블을 단다. Field 안에 FieldLabel, FieldDescription, FieldError와 함께 넣는다. Field 밖에서는 보이는 레이블을 `<label htmlFor>`로 잇고, 도움말이나 오류 문구는 `aria-describedby`로 잇는다.
- 글자 수 제한이 있으면 조용히 잘라내지 말고 아래에 남은 글자 수를 보여 준다.

## 변형

기본 높이는 `rows`를 따르고 최소 5rem이다. 대화상자가 이미 스크롤되는 경우 메모나 여러 값 붙여넣기, 긴 안내가 있는 입력에 `autoGrow`를 쓴다. 컨테이너 폭을 채우고 `rows`를 최소 행 수로 삼으며 값과 안내가 줄바꿈되면 함께 커진다. CSS `field-sizing: content`를 지원하지 않는 브라우저는 기본 행과 스크롤을 유지한다. 높이를 제한한 편집기는 별도 스크롤이 필요한지, 마지막 줄까지 닿는지 확인한다.

## 좁은 화면

붙여넣기, 조합 입력과 검사 오류 뒤에 마지막 줄을 본다. 화면 키보드 위에서 커서에 닿을 수 있어야 한다.

## 상태

- `default` — 비어 있고 placeholder를 `color.fg.subtle`로 보여 준다 → `Default`
- `readOnly` — 옅은 바탕과 점선 테두리를 쓴다. 값을 읽고 선택하거나 복사할 수 있다 → `ReadOnly`
- `disabled` — `disabled` prop. 배경 `color.surface.muted`, 글자 `color.fg.disabled`, 금지 커서가 되고 탭 순서에서 빠진다 → `Disabled`
- `invalid` — `aria-invalid`(또는 `data-invalid`). 테두리가 `color.danger.fg`가 된다. `invalid`인 Field 안에서는 저절로 붙고 FieldError도 연결된다. 그 밖에서는 오류 문구를 `aria-describedby`로 잇는다 → `Invalid`
- `focus-visible` — 테두리 위로 안쪽에 그리는 포커스 링 → `FocusVisible`
- hover 스타일은 없다.

## 접근성

- 역할: 네이티브 `<textarea>`를 Base UI Field.Control로 렌더링한다. Field 안에서는 레이블, 도움말, 오류, `name`, 비활성 상태를 그대로 받는다. 직접 넘긴 `id`, `aria-describedby`, `aria-label`도 그대로 쓴다.
- 키보드: 비활성화되지 않았다면 `Tab`으로 포커스가 온다. `Enter`는 줄을 바꾸고 폼을 제출하지 않는다. `Enter`로 보내는 메시지 입력은 자기 `onKeyDown`을 넘긴다. 한국어처럼 IME로 글자를 조합하는 중에 누른 `Enter`는 조합만 끝내고 그 핸들러에 닿지 않으므로, 마지막 글자가 잘린 채 메시지가 가지 않는다.
- 포커스: `:focus-visible`에서 `color.focus` 링, 두께 2px, 테두리를 덮도록 1px 안쪽.
- 이름: FieldLabel이나 보이는 `<label htmlFor>`. 레이블이 다른 방식으로 보일 때는 `aria-label`.

## 간격

- 좌우 패딩 `spacing.sm`, 위아래 패딩 `spacing.xs`, 모서리 `radius.md`, 테두리 `color.line.strong`, 최소 높이 80px.

```pottery-rules
{
  "Textarea": { "padding": "spacing.sm", "border-radius": "radius.md" }
}
```
