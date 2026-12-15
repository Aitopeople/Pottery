# Business number field

한국 사업자등록번호 입력. 숫자 10자리를 000-00-00000으로 보여 주고, 필드가 포커스를 잃을 때 검증번호를 확인한다. 사업자가 영업 중인지 조회하는 일은 선택 기능인 `onVerify`로 제품이 한다.

**한국 전용이다.** 형식과 검증번호는 국세청 기준이다. 다른 나라의 세금 번호나 법인 번호(VAT 번호, EIN, 법인등록번호)에는 쓰지 않고, 그 번호에 맞는 필드를 따로 만든다. 여러 나라를 받는 폼이라면 사업장이 한국일 때만 보여 준다.

## 사용자가 정하는 내용

번호의 필수 여부와 사업자 확인 방법을 정한다. 형식이 다른 식별자는 Input을 쓴다.

## 사용

- 폼에서 번호를 바꾸거나 비우면 이전 번호의 조회 결과를 지우고 늦게 도착한 응답은 무시한다.
- 하이픈을 넣은 번호와 조회 버튼을 한 줄에 표시할 공간이 부족하면 버튼을 입력란 아래에 둔다.
- 한국 사업자가 가입하거나, 판매자로 등록하거나, 세금계산서를 요청하는 곳에 쓴다.
- 값은 숫자만이다(`"1234567891"`). `onChange`도 숫자만, 최대 10자리를 받는다. 입력하거나 붙여 넣는 대로 필드가 하이픈을 넣고, 가운데를 고치면 커서를 같은 숫자 뒤에 둔다.
- 검증번호는 입력하는 동안이 아니라 포커스를 잃을 때 확인한다. 자릿수가 모자라거나 10자리가 검증을 통과하지 못하면 그때 오류를 보인다. 번호를 고치면 바로 사라진다. 폼을 제출할 때는 `isValidBusinessNumber(text)`로 같은 확인을 한다.
- 검증번호를 통과했다는 것은 번호의 형식이 맞다는 뜻일 뿐, 사업자가 있거나 영업 중이라는 뜻은 아니다. 그것을 알려면 `onVerify(digits)`를 넘긴다. 제품 서버를 거쳐 국세청 사업자등록 상태조회 API(공공데이터포털)를 부르고 `{ status: "active" | "suspended" | "closed" | "unregistered", message? }`로 끝낸다. 상태 조회 버튼이 생기고, 번호가 검증을 통과하면 누를 수 있다.
- 폐업한 사업자일 때 폼이 무엇을 할지(막기, 경고, 허용)는 제품이 정한다. 필드는 조회 결과만 말한다.
- 필수 필드를 비운 것 같은 폼 오류는 `invalid`와 `error`로 넘긴다. 필드 자체의 확인이 먼저다.

## 변형

- `with-verify` — `onVerify`를 넘겼다. 상자 옆에 상태 조회 버튼이 있고, 번호가 검증번호를 통과하면 누를 수 있다 → `WithVerify`
- `invalid` — 폼에서 온 `invalid`와 `error` → `Invalid`

## 좁은 화면

붙여넣은 뒤 앞자리 0과 구분, 오류 전체를 확인한다. 양 끝에서 커서 위치를 본다.

## 상태

- `default` — 비어 있다. 형식을 보여 주는 placeholder와 번호를 찾을 곳을 말하는 도움말 → `Default`
- `filled` — 123-45-67891로 쓴 숫자 10자리 → `Filled`
- `incomplete` — 10자리가 안 된 채 떠났다. 포커스를 잃을 때 10자리가 필요하다고 말한다 → `Incomplete`
- `checksum-error` — 10자리지만 검증번호가 맞지 않는다. 포커스를 잃을 때 사업자등록증을 확인하라고 말한다 → `ChecksumError`
- `verifying` — 조회가 아직 답하지 않았다. "Checking the business status…" → `Verifying`
- `active` — 영업 중인 사업자를 찾았다. 글과 함께 `color.success.fg` → `Active`
- `closed` — 폐업한 사업자를 찾았다. 글과 함께 `color.danger.fg`. `suspended`(휴업)는 같은 방식으로 `color.warning.fg` → `Closed`
- `verify-failed` — 조회에 실패했다. 그렇다고 말하고, 상태 조회를 누르면 다시 시도한다 → `VerifyFailed`
- `disabled` — `disabled`: 보이지만 고칠 수 없다 → `Disabled`

## 접근성

- 역할: Field다. 레이블된 텍스트 상자(`inputMode="numeric"`이라 휴대폰에서 숫자 키패드가 뜬다), 도움말과 오류가 `aria-describedby`로 묶이고, 오류가 보이는 동안 `aria-invalid`다.
- `onVerify`의 결과는 언제나 문서에 있는 `role="status"` 줄이라 알려진다. 색만이 아니라 글로 쓴다.
- 키보드: 숫자를 입력하거나 붙여 넣는다. 숫자가 아닌 것은 버린다. Tab으로 상자를 떠나면 확인한다. 이어서 Tab으로 상태 조회에 가고, Enter나 Space로 조회한다. 번호가 검증을 통과하지 못하는 동안 버튼은 `aria-disabled`지만 탭 순서에 남아 찾을 수 있다.
- 내장 문구: 영어가 기본값이다. 한국어 화면은 `labels`를 넘긴다. 예: `{ label: "사업자등록번호", hint: "사업자등록증에 적힌 숫자 10자리", incomplete: "사업자등록번호 10자리를 모두 입력해 주세요.", checksum: "올바른 사업자등록번호가 아니에요. 사업자등록증의 번호와 같은지 확인해 주세요.", verify: "상태 조회", active: "계속사업자예요.", closed: "폐업한 사업자예요." }`.

## 간격

- Field: 레이블, 상자, 도움말, 오류, 상태 사이 `spacing.2xs`. 상자와 상태 조회 버튼 사이 `spacing.xs`.
- 도움말과 상태는 `text.label-sm`. 상태는 조회 결과에 따라 `color.success.fg`, `color.warning.fg`, `color.danger.fg`, 조회하는 동안은 `color.fg.subtle`.

```pottery-rules
{
  "BusinessNumberField": { "gap": "spacing.2xs" }
}
```
