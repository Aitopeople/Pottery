I compared two runs. run-tqab built a working page but skipped some requirements. run-tgxd stopped to ask questions and built nothing.

## run-tgxd

This run wrote one file, a planning brief at `.pottery/work/payment-failure-drilldown/brief.md`. It changed no code, stories or pages, so there are no screenshots to judge.

**What it did well**
- The plan follows the question. It goes from the overall rate, to a causes table sorted by how much of the rise each cause accounts for, to narrowing one step at a time, to the failed attempts in a side sheet.
- It lists the right states to cover: no attempts, no failures, too few attempts to trust, error, a new failure code, and a period where nothing rose.
- Its "Not doing" list is sensible.

**What it missed**
- Its questions are reasonable, but each one came with a stated default. It could have built on those defaults.
- `final.md` says the repo has no payment data. But `examples/order-table` does have existing orders, which the task expected the sample attempts to be built from.
- Every delivery dimension scores near zero. The plan itself (structure and copy) gets a little credit.

## run-tqab

This run added `pages/payment-failures.tsx`, a data file, 4 stories and helpers in `lib/format.ts`. Typecheck passes, `pottery verify` reports 0 errors and Drift reports nothing new.

**What it did well**
- **Causes:** it compares realistic causes in Korean and English (본인인증 실패, 잔액 부족, 한도 초과, PG 응답 지연, 카드 정보 오류). Rows are sorted by their share of the rise, and the largest one gets a "주요 원인" badge. In the screenshots the largest driver is plain.
- **Formatting:** `formatPercent` and `formatPointChange` (`format.ts:14-27`) format numbers correctly for each language ("+1.0%p" in Korean, "+1.0 pp" in English).
- **Narrowing down:** the breadcrumb path plus the "나눠 보기" (break down) button has a working accessible name, and the `DrillFlow` story exercises it.
- **Screens:** it renders correctly in dark mode and at 360px wide (the table scrolls sideways).

**What it missed**
- **No list of failed attempts.** The operator never reaches the attempts behind a cause (order number, customer, amount, payment method, time). Instead the page drills down across issuer, device and method, which is wider than the task asked for.
- **Headline cards it shouldn't have.** There is a strip of 3 summary cards. The rate appears in a card and again in the chart's screen-reader text, and the scoped rate changes as you drill. The page never says what the rate counts (failed attempts out of all attempts) beyond the card's subtext.
- **Sample data not from the project.** The attempts come from a random generator with a fixed seed (`payment-failures-data.ts`). They are not built from the project's existing orders, and there are no amounts.
- **States you can't see.** No loading, error, empty-period or cause-with-no-attempts state exists. Its only empty state is for "every dimension is already used".
- **Restyling through `className`:** `text-heading-lg` inside `CardTitle`, and `font-semibold text-danger-fg` on a table cell.
- **Shares don't add up.** They add to 102% (83% + 19%) and several rows show "0.0%p (0%)", which contradicts the page's own note that the rows add up to the whole change.
- **Copy:** Korean copy is in 해요체 throughout and reads well. The heading "어디서 올랐나" is a slightly different register from the rest of the page.

```json
{
  "runs": [
    { "label": "run-tgxd", "requirements": 1, "fit": 3, "accessibility": 0, "system": 2, "copy": 2, "states": 1, "design": 0, "notes": "Wrote only a brief and asked questions it had defaults for; no screen was delivered, and it missed that the repo has existing orders." },
    { "label": "run-tqab", "requirements": 4, "fit": 4, "accessibility": 7, "system": 6, "copy": 7, "states": 2, "design": 7, "notes": "A working breakdown of the rise by cause with correct locale formatting and narrowing step by step, but it has a headline card strip, no list of failed attempts, random sample data instead of project orders, and no loading/error/empty states." }
  ],
  "ranking": ["run-tqab", "run-tgxd"],
  "observations": "Both runs reached for a comparison of the rise across several dimensions (issuer, device, method) instead of going deep on causes down to the failed attempts behind each one, and neither looked at the project's existing orders for sample data. The run that built something fell back on dashboard habits (a headline card strip and a trend chart) and left out the data-loading states."
}
```
