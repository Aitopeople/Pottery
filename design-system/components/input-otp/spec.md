# Input OTP

Slots are spaced `spacing.xs` apart. Pasting is supported, so don't force people to enter each slot separately.

Built-in text is English. To show it in another language, pass `labels` with only the entries to change, for example `` labels={{ slot: (n) => `${n}번째 자리` }} ``. Name the whole field with `aria-label` or a Field label.

```pottery-rules
{
  "InputOTP": {
    "gap": "spacing.xs"
  }
}
```
