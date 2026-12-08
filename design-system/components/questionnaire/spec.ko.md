# Questionnaire

에이전트가 진행 전에 사용자의 결정이 필요할 때 쓴다. 선택지는 2~4개, 답한 뒤에는 다른 선택지를 잠근다.

내장 문구는 영어가 기본이다. 다른 언어로 보이려면 바꿀 항목만 `labels`로 넘긴다. 예: `labels={{ other: "직접 답하기", send: "보내기" }}`

```pottery-rules
{
  "Questionnaire": {
    "padding": "spacing.md",
    "gap": "spacing.sm"
  }
}
```
