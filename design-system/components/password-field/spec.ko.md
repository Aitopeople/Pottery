# Password field

비밀번호 입력. 입력하는 글자는 가려지고, 입력 뒤의 버튼으로 글자를 볼 수 있다. Caps Lock이 켜져 있으면 알리고, 새 비밀번호가 어떤 규칙을 지켰는지 목록으로 보여 줄 수 있다.

## 사용자가 정하는 내용

비밀번호의 용도와 자동 완성 힌트, 검사 조건을 정한다. 피드백이나 기록에 값을 남기지 않는다.

## 사용

- 비밀번호가 보일 때 `revealable`을 끄면 즉시 가린다. 옵션을 다시 켜도 숨김을 유지한다.
- 비밀번호에는 모두 이것을 쓴다. 로그인, 새 비밀번호 설정, 위험한 작업 앞의 재확인이 그렇다. 일회용 코드에는 InputOTP를, 요청해야만 보여 주는 개인정보(휴대폰 번호)에는 MaskedValue를 쓴다.
- Input처럼 Field 안에 FieldLabel과 함께 둔다. `value`와 `onChange(value)`는 입력한 그대로의 비밀번호다.
- `autoComplete`는 필수다. 비밀번호 관리자가 이 값으로 동작한다. 로그인하는 곳은 `"current-password"`, 새로 정하는 곳은 `"new-password"`다.
- `rules`는 비밀번호를 새로 정하는 곳에만 넘긴다. 규칙 하나는 `{ id, label, test }`다. 목록은 입력 전부터 보이므로, 규칙을 알려고 먼저 틀려 볼 필요가 없다. 로그인 폼에는 넘기지 않는다. 남에게 올바른 비밀번호의 모양을 알려 줄 뿐, 이미 비밀번호가 있는 사람에게는 도움이 되지 않는다.
- 규칙 목록은 필드를 오류로 만들지 않는다. 값이 틀렸는지는 페이지가 포커스를 잃을 때나 제출할 때 정하고, Field로 알린다(`invalid`와, 무엇을 고칠지 말하는 FieldError).
- "비밀번호 확인" 칸을 따로 두지 않는다. 입력한 것은 보기 버튼으로 확인한다.
- 값을 자르지 않고, 붙여넣기를 막지 않고, 강도를 추정하지 않는다. 바깥에서 덧붙이지도 않는다. 공백도 비밀번호의 일부일 수 있고, 비밀번호 관리자는 붙여 넣는다.
- `revealable={false}`는 버튼을 뺀다. 비밀번호를 보여서는 안 되는 화면(함께 보는 화면, 키오스크)에 쓴다.

## 변형

- `without-reveal` — `revealable={false}`: 버튼 없이 입력만 있다 → `WithoutReveal`

## 좁은 화면

글자가 커져도 표시 전환 동작에 닿게 한다. 가리기 상태가 바뀔 때 커서와 키보드를 확인한다.

## 상태

- `default` — 비어 있다. 글자를 보여 주는 버튼이 틀 안, 입력 뒤에 있다 → `Default`
- `filled` — 입력한 비밀번호가 점으로 가려져 있다 → `Filled`
- `revealed` — 버튼이 눌려 있다(`aria-pressed="true"`, ghost Button의 눌린 모습). 입력이 텍스트 필드가 되어 글자가 보인다. 다시 누르면 가린다. 폼을 제출할 때도 다시 가려서, 브라우저가 비밀번호를 폼 입력 기록으로 남기지 않게 한다 → `Revealed`
- `caps-lock` — 입력에 포커스가 있고 Caps Lock이 켜져 있다. 입력 아래에 `labels.capsLock`이 `color.warning.fg`로 보인다. Caps Lock을 끄거나 포커스를 잃으면 사라진다 → `CapsLock`
- `rules` — `rules`를 넘겼고 아직 입력이 없다. 규칙마다 빈 동그라미와 `labels.unmet`이 있다 → `Rules`
- `rules-some-met` — 지킨 규칙은 체크와 `labels.met`을 `color.success.fg`로 보인다. 나머지는 그대로다 → `RulesSomeMet`
- `rules-all-met` — 모든 규칙을 지켰다. 필드는 비밀번호가 받아들여졌다고 말하지 않는다. 그것은 페이지가 말한다 → `RulesAllMet`
- `invalid` — `invalid`인 Field 안에 있거나 `aria-invalid`를 받았다. 틀의 테두리가 `color.danger.fg`가 된다 → `Invalid`
- `disabled` — `disabled`이거나 Field가 비활성이다. 틀이 `color.surface.muted`가 되고, 입력과 버튼이 모두 탭 순서에서 빠진다 → `Disabled`
- `focus-visible` — 입력에 포커스가 있는 동안 링이 틀 전체를 두른다 → `FocusVisible`
- 입력에는 hover 스타일이 없다. 버튼은 ghost Button의 hover를 따른다.

## 접근성

- 역할: 네이티브 `<input type="password">`이고, 글자를 보이는 동안은 `type="text"`가 된다. `id`, `name`, `required`, `disabled`, `aria-invalid`, `aria-describedby`는 입력으로 간다. Field 안에서는 Input과 마찬가지로 FieldLabel이 이름을 붙이고 FieldDescription과 FieldError가 묶인다.
- 보기 버튼은 토글 버튼이다. 이름은 `labels.show`("Show password")이고 바뀌지 않으며, 글자가 보이는지는 `aria-pressed`가 말한다. 이름이 "보기"와 "숨기기"로 바뀌면 상태를 두 번 말하거나 반대로 말하게 된다.
- 키보드: `Tab`은 입력에 닿고, 그다음 버튼에 닿는다. 버튼에서 `Enter`나 `Space`를 누르면 글자를 보이거나 가리고, 포커스는 버튼에 그대로 있다. 포인터로 누르면 포커스가 있던 자리에 그대로 있어서, 커서 위치 그대로 입력을 이어 갈 수 있다.
- 규칙 목록은 `aria-describedby`로 입력에 묶여, 포커스를 받을 때 필드와 함께 읽힌다. 규칙마다 지켰는지를 이름 뒤에 글(`labels.met`, `labels.unmet`)로 쓴다. 체크와 색은 같은 말을 되풀이할 뿐이고 보조 기술에는 숨긴다. 목록은 라이브 영역이 아니다. 입력을 끊지 않는다.
- Caps Lock 알림은 언제나 문서에 있는 `role="status"` 줄이라, 내용이 채워질 때 알려진다. 필드는 입력 안에서 키나 포인터를 누를 때 상태를 알게 되므로, 알림은 그 전이 아니라 첫 키를 누를 때 나타난다.
- 글자를 보이는 동안 입력은 `autocapitalize`, `autocorrect`, `spellcheck`를 끈다. 브라우저가 비밀번호를 바꾸거나 맞춤법 서비스로 보내지 않는다.
- 포커스: `:focus-within`일 때 틀에 `color.focus` 링을 두른다. 버튼에 포커스가 있으면 Button의 포커스 링도 보인다.
- 내장 문구: 영어가 기본값이다. 한국어 화면은 `labels`를 넘긴다. 예: `labels={{ show: "비밀번호 보기", capsLock: "Caps Lock이 켜져 있어요", met: "충족", unmet: "아직" }}`. 규칙의 이름은 페이지가 쓰는 글이다.

## 간격

- 틀은 글자에 맞춰 커지는 InputGroup이다. 최소 높이 `spacing.control-md`, 모서리 `radius.md`, 테두리 `color.line.strong`, 글자 앞 패딩 `spacing.sm`. 버튼은 작은 ghost Button(`spacing.control-sm`)이고 틀의 끝에서 `spacing.3xs` 떨어져 있다.
- 틀, Caps Lock 알림, 규칙 목록 사이는 `spacing.2xs`다. Field가 자기 부분들 사이에 두는 간격과 같다.
- 규칙: 규칙 사이 `spacing.3xs`, 규칙의 표시와 이름과 글 사이 `spacing.xs`. 규칙과 알림은 `text.label-sm`이다. 규칙은 `color.fg.subtle`이고, 지켰는지 말하는 글은 `font-weight.medium`이다.

```pottery-rules
{
  "PasswordField": { "gap": "spacing.2xs" }
}
```
