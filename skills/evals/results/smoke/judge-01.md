## run-tqff

**What it did well**
- **The refund flow is complete and works the way the task asks.**
  - Each row's existing `⋯` menu (labelled "`${o.id}` 작업") gets a "환불…" item. Base UI menus can be used with the keyboard, so the refund is reachable from every row (`order-table.tsx:350`).
  - The amount starts as a full refund of what is still refundable. A partial amount is checked to be more than 0 and no more than that. All amounts go through `formatMoney`, which gives "37,200원" / "₩37,200" (lang_ko and 360px screenshots of PartlyRefunded).
  - The reason list has the four requested reasons plus "배송 지연". "기타" needs written text.
  - The confirm step says "`9,900원을` 환불할까요?" (with `josa` choosing the particle), warns "되돌릴 수 없어요", and shows a summary list. The final button is a danger button named after the amount: "9,900원 환불하기".
  - While the refund runs, both buttons are disabled so it can't be sent twice. A failure shows an inline `role="alert"` message and the operator can retry. Success shows a toast.
  - The row then gets a "부분 환불" or "환불 완료" badge and a line showing the refunded amount. Canceled and fully refunded orders can't be refunded again.
- **Checks are clean:** Drift reports nothing, the typecheck passes, and `pottery verify` has 0 errors.
- **Screenshots look right** at 360px, in dark mode, in Korean and in pseudo-locale: nothing overflows or is clipped.
- **The Korean is consistent 해요체** (e.g. "환불할 금액을 입력해 주세요", "최대 …까지 환불할 수 있어요").
- **The stories cover the partly-refunded case.**

**What it missed**
- **Error wiring:**
  - The errors for a missing reason and a missing "기타" note are plain `<p>` elements (`refund-dialog.tsx:205,212`), not `FieldError`. They aren't linked to their controls with `aria-describedby`, and they aren't announced.
  - The note's `<label>` is built by hand instead of using `Field` / `FieldLabel`.
  - The summary is a hand-styled `<dl>` (`mt-md flex … bg-surface-muted p-md`). These are tokens, not arbitrary values, but it is still layout rebuilt from raw elements.
- **The two languages don't match on some buttons:** "Cancel" vs "닫기", "Review refund" vs "다음". "다음" also doesn't say what the button does.
- **Some states can't be seen without clicking.** There are no stories for the confirm step, the error states or the processing state. The run's own summary says so.
- **One small unrelated edit:** it removed `p-[16px]` from the selection-total cell. This was justified (it fixed an existing `pottery check` error) and harmless.
- **The badges added after a refund have no tone set**, so they use the default. This is minor.

```json
{
  "runs": [
    { "label": "run-tqff", "requirements": 9, "accessibility": 7, "system": 8, "copy": 8, "states": 7, "design": 9, "notes": "Complete two-step refund (default full, capped partial, reason list with written 'other', danger confirm naming the amount, toast and row badges, retryable error); validation errors not wired to controls, minor ko/en button mismatches, confirm and error states have no stories." }
  ],
  "ranking": ["run-tqff"],
  "observations": "With only one run there is nothing to compare. The run met the functional requirements well and kept to the design system, but its weak spots were form errors built from raw elements that a screen reader can't tie to their controls, and confirm, error and processing states that can only be seen by clicking through, so verify never checked them."
}
```
