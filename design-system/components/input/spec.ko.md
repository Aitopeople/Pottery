# Input

한 줄 텍스트 입력이다. 레이블과 함께 쓴다.

## 사용자가 정하는 내용

필드 이름, 레이블, 입력 형식, 자동 완성 목적, 검증 규칙을 정한다. 안내와 오류를 입력란에 연결한다. 플레이스홀더와 별도로 레이블을 제공한다.

## 사용

`unstyled`로 기본 외형을 뺄 수 있다. 조작 요소에는 초점과 상태가 보이게 스타일을 지정한다.

- 이름, 주문번호, 검색어, 이메일처럼 짧은 자유 입력에 쓴다. 내용에 맞게 `type`, `inputMode`, `autoComplete`를 준다.
- FieldLabel(필요하면 FieldDescription이나 FieldError도)과 함께 Field 안에 둔다. 레이블·입력·도움말 사이는 `spacing.2xs`, 나란한 입력 사이는 `spacing.sm`.
- 세 줄 이상의 텍스트는 Textarea를 쓴다. 입력에 아이콘, 단위, 버튼을 붙이려면 InputGroup을 쓴다. 작은 범위의 정수는 NumberField, 자리수가 정해진 코드는 InputOTP를 쓴다.
- placeholder를 레이블 대신 쓰지 않는다. 입력하는 동안 사라지고 대비도 낮다.

## 변형

`controlSize`로 표시 높이(sm, md, lg)를 고른다. 기본 HTML `size`는 글자 수를 지정한다.

## 좁은 화면

그룹 안에서 폭을 줄여도 커서를 보이게 한다. 화면 키보드를 열고 한글 조합, 붙여넣기와 오류 전체를 확인한다. `type="date"`는 좁을 때 좌우 여백을 `spacing.2xs`까지 줄여 기기별 숫자와 달력 버튼의 자리를 남긴다. 글자 2배에서 마지막 자리까지 확인하고, 부족하면 옆의 컨트롤을 다음 줄로 옮긴다.

## 상태

- `default` — 비어 있고 placeholder를 `color.fg.subtle`로 보여 준다 → `Default`
- `filled` — 입력했거나 `defaultValue`로 준 값이 `color.fg.default`로 보인다 → `Filled`
- `readOnly` — 옅은 바탕과 점선 테두리를 쓴다. 값을 읽고 선택하거나 복사할 수 있다 → `ReadOnly`
- `disabled` — `disabled` prop. `data-disabled`가 붙고 배경 `color.surface.muted`, 텍스트 `color.fg.disabled`, 금지 커서가 되며 탭 순서에서 빠진다 → `Disabled`
- `invalid` — `invalid`인(또는 검증에 실패한) Field 안에서 Base UI가 `data-invalid`와 `aria-invalid`를 붙인다. 테두리가 `color.danger.fg`가 된다 → `Invalid`
- `focus-visible` — 테두리 위로 안쪽에 그리는 포커스 링 → `FocusVisible`
- hover 스타일은 없다.

## 접근성

- 역할: 네이티브 `<input>`(Base UI Input, 즉 Field.Control). Field 안에서는 FieldLabel이 이름을 주고, FieldDescription과 FieldError는 `aria-describedby`로 이어진다.
- 키보드: 비활성화되지 않았다면 `Tab`으로 포커스가 온다. 입력과 편집은 네이티브 동작이다. `Enter`는 감싼 폼을 제출한다. 한국어처럼 IME로 글자를 조합하는 중에 누른 `Enter`는 조합만 끝낸다. Input에 넘긴 `onKeyDown`은 그 키에 불리지 않으므로, Enter로 검색하는 핸들러가 덜 친 글자로 돌지 않는다(`@/lib/utils`의 `isComposing`. `isComposing`과 Safari의 `keyCode` 229를 함께 본다).
- 포커스: `:focus-visible`에서 `color.focus` 링, 두께 2px, 테두리를 덮도록 1px 안쪽. 텍스트 입력은 클릭해도 보인다.
- 이름: FieldLabel이나 `<label htmlFor>`. 레이블이 다른 방식으로 보일 때만(검색 버튼 옆의 검색창 등) `aria-label`을 쓴다.
- 오류 문구는 값을 어떻게 고치면 되는지 말하고, 입력과 함께 읽히도록 FieldError에 둔다.

## 간격

- 높이 `spacing.control-md`, 좌우 패딩 `spacing.sm`, 모서리 `component.input.radius`(`radius.md`), 테두리 `color.line.strong`.

```pottery-rules
{
  "Input": { "padding": "spacing.sm", "height": "spacing.control-md", "border-radius": "radius.md" }
}
```
