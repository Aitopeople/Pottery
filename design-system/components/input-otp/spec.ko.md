# Input OTP

자리 사이는 `spacing.xs`. 붙여넣기를 지원하므로 자리를 나눠 입력하게 강요하지 않는다.

내장 문구는 영어가 기본이다. 다른 언어로 보이려면 바꿀 항목만 `labels`로 넘긴다. 예: `` labels={{ slot: (n) => `${n}번째 자리` }} `` 필드 전체 이름은 `aria-label`이나 Field 레이블로 붙인다.

```pottery-rules
{
  "InputOTP": {
    "gap": "spacing.xs"
  }
}
```
