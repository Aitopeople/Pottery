# Input OTP

인증번호처럼 자리수가 정해진 코드를 한 칸에 한 글자씩 입력한다.

## 사용자가 정하는 내용

코드 길이, 허용 문자, 확인과 만료 처리를 정한다. 길이가 일정하지 않은 글은 Input을 쓴다.

## 사용

- 길이를 아는(4~8자) 일회용 코드와 PIN에 쓴다. 붙여넣기를 지원하므로 자리를 나눠 입력하게 강요하지 않는다.
- 첫 칸에 `autoComplete="one-time-code"`가 있어 휴대폰이 문자로 받은 코드를 제안할 수 있다. 끄지 않는다.
- 코드를 어디로 보냈는지 알려 주고, 다시 보내는 방법을 입력 옆에 둔다.
- 비밀번호나 길이를 모르는 코드는 Input을 쓴다.

## 변형

- `length` — 칸 수. 기본 6, 짧은 코드는 4 → `FourDigits`
- `mask` — `mask` prop. 칸이 비밀번호 입력이 되어 입력한 글자를 가린다 → `Masked`

## 좁은 화면

글자를 키우고 전체 자리와 활성 칸을 본다. 붙여넣기와 교체 때 앞자리 0을 보존한다.

## 상태

- `default` — `color.line.strong` 테두리의 빈 칸 → `Default`
- `filled` — 칸마다 글자 하나를 `text.body-lg` semibold로 보여 준다 → `Filled`
- `focus-visible` — 활성 칸의 테두리 위로 안쪽에 그리는 포커스 링 → `FocusVisible`
- `disabled` — `disabled` prop. 모든 칸이 배경 `color.surface.muted`, 글자 `color.fg.disabled`, 금지 커서가 되고 탭 순서에서 빠진다 → `Disabled`
- `invalid` — invalid인 Field 안에서 모든 칸의 테두리가 `color.danger.fg`가 된다(`data-invalid`) → `Invalid`
- hover 스타일은 없다.

## 접근성

- 역할: InputOTP는 칸마다 `<input>`이 하나씩 있는 `<div role="group">`이다(Base UI OTPField). 기본으로 숫자만 받는다(`inputMode="numeric"`).
- 키보드: 필드 전체가 `Tab` 정지점 하나이고, 첫 빈 칸에 포커스가 온다. 입력하면 칸을 채우고 다음 칸으로 간다. `Backspace`는 지우고 앞 칸으로 간다. `ArrowLeft`와 `ArrowRight`로 칸 사이를 옮기고, `Home`과 `End`는 첫 칸과 마지막 칸으로 간다. 붙여넣으면 포커스된 칸부터 채운다.
- 포커스: `:focus-visible`에서 `color.focus` 링, 두께 2px, 칸 테두리를 덮도록 1px 안쪽.
- 이름: InputOTP에 준 `id`(첫 칸이 이 `id`를 받는다)를 `<label htmlFor>`로 가리키거나, Field 안에서 FieldLabel을 쓴다. Base UI는 첫 칸의 `aria-label`을 무시하고, InputOTP에 준 `aria-label`은 그룹 이름만 된다. 나머지 칸은 위치로 이름이 붙는다("Digit 2", …).
- 내장 문구: 칸 이름은 영어가 기본이다(`Digit 2`, …). 다른 언어로 보이려면 바꿀 항목만 `labels`로 넘긴다. 예: `` labels={{ slot: (n) => `${n}번째 자리` }} ``

## 간격

- 칸 사이는 `spacing.xs`.
- 칸의 최대 너비와 최소 높이는 `spacing.control-lg`, 모서리는 `radius.md`다. 가용 너비를 나누어 쓰고 숫자가 들어가지 않으면 읽는 순서대로 다음 줄로 이어진다.

```pottery-rules
{
  "InputOTP": { "gap": "spacing.xs" }
}
```
