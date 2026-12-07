# Checkbox

목록에서 여러 항목을 고르거나 하나의 설정을 켜고 끈다. 상위 항목이 일부만 선택되면 `indeterminate`를 쓴다.

## 간격 규칙

- 체크박스와 레이블 사이는 `spacing.xs`

```pottery-rules
{
  "Checkbox": { "gap": "spacing.xs" }
}
```

## 접근성

- 레이블이 없으면 `aria-label`을 둔다
- 체크 영역은 18px이지만 레이블을 감싸 터치 영역을 넓힌다
