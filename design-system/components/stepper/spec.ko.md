# Stepper

MUI·Ant Design을 참고해 추가했다. 3~5단계 작업에 쓴다. 현재 단계는 aria-current="step"으로 표시한다.

좁은 칸(컨테이너 sm 미만)에서는 단계 이름이 원 아래로 내려간다. 너비 기준은 화면이 아니라 Stepper가 놓인 칸이라 카드·사이드 패널에서도 넘치지 않는다.

```pottery-rules
{
  "Stepper": {
    "gap": "spacing.xs"
  }
}
```
