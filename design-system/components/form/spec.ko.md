# Form

제출할 때 Field를 검증하고, 서버 오류를 해당 Field에 보여 주는 `<form>`.

## 사용자가 정하는 내용

입력 항목과 검사 규칙, 제출 결과와 서버 오류의 연결을 정한다. 독립된 입력은 Field를 쓴다.

## 사용

- 함께 제출하는 Field 묶음에 쓴다: 설정, 새 주문, 초대.
- Field마다 `name`을 준다. 서버가 돌려준 오류를 `errors={{ [name]: 문구 }}`로 넘기면 그 Field의 FieldError에 나타난다.
- 제출 버튼은 마지막 필드 아래 왼쪽에 둔다. 폼이 덜 채워졌다고 비활성화하지 않는다. 제출하면 오류를 보여 준다.
- 검색 상자 하나나 입력하는 대로 적용되는 필터에는 Form이 필요 없다.

## 변형

없음. 세로 배치 하나다. 묶음은 안에 Fieldset을 둔다.

## 좁은 화면

키보드가 열린 채로 제출한다. 첫 오류로 이동해 초안이 남고 재시도에 닿는지 확인한다.

## 상태

- `default` — Field들과 제출 버튼 → `Default`
- `invalid` — Field가 검증에 실패했거나 서버 오류가 있다. 컨트롤이 `color.danger.fg`가 되고 FieldError에 문구가 보인다 → `Invalid`
- 검증은 기본적으로 제출할 때 하고, 그 뒤로는 바뀔 때마다 다시 한다(`validationMode="onSubmit"`). 더 일찍 검증하려면 `validationMode="onBlur"`나 `"onChange"`를 준다. 비어 있는 FieldError는 브라우저 자체의 검증 문구를 보여 준다.

## 접근성

- 역할: `novalidate`가 붙은 네이티브 `<form>`. Base UI가 검증을 맡고, 브라우저 말풍선 대신 FieldError에 문구를 보여 준다. 한 페이지에 폼이 여러 개일 때만 `aria-label`을 준다.
- 키보드: 여느 폼처럼 텍스트 컨트롤에서 `Enter`를 누르면 제출한다. 제출할 때 유효하지 않은 Field가 있으면 첫 번째 컨트롤로 포커스가 간다.
- 포커스: Form은 자체 포커스 표시가 없고, 컨트롤이 각자 보인다.
- 이름: 각 컨트롤의 오류는 `aria-describedby`와 `aria-invalid`로 연결돼, 포커스가 가면 문구가 함께 읽힌다.

## 간격

- Field, Fieldset, 버튼 줄 사이는 `spacing.lg`.

```pottery-rules
{
  "Form": { "gap": "spacing.lg" }
}
```
