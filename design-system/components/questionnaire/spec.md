# Questionnaire

Use when the agent needs a decision from the user before continuing. Offer 2–4 options; once answered, lock the other options.

Built-in text is English. To show it in another language, pass `labels` with only the entries to change, for example `labels={{ other: "직접 답하기", send: "보내기" }}`.

```pottery-rules
{
  "Questionnaire": {
    "padding": "spacing.md",
    "gap": "spacing.sm"
  }
}
```
