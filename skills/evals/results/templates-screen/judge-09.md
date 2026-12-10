Only one of the two runs built anything. run-hmrm made a working comparison page with real gaps. run-gqye stopped to ask five questions and changed no code.

**run-gqye**
- **Delivered nothing.** The only file it wrote is `.pottery/work/member-compare/values.md`. Metrics show no changed files and nothing for `pottery verify` to check.
- **The questions were reasonable but not needed.** It asked how to pick members, which measures and period to show, how to lay out the order lists, and whether to mask personal details. It also offered to "do the recommended thing" if told to. Its recommended plan was sensible (search for two members, put the sums together with side-by-side order lists, mask personal details), but the task gave enough to start building.
- **Scores:** it isn't marked down for asking, but it has to be scored on what it shipped, which is nothing. It gets near-zero everywhere. The few points left are for the copy and the plan in `final.md`.

**run-hmrm**
- **Structure fits the comparison** (`src/pages/member-compare.tsx`):
  - Two `Combobox` pickers at the top, one for member A and one for member B.
  - A summary table with one row per fact (grade, joined date, orders, total paid, average order, canceled, last order), A and B side by side, then a "Difference (B − A)" column with signed values (`−₩2,947,600`, `−14`, "같음"/"Same").
  - Each member's order list below, side by side on wide screens.
- **Money and counts use the project's helpers** (`formatMoney`, `formatCount`), with counters per language.
- **Gaps against the requirements:**
  - **Made-up data.** Members and orders come from a new generator, `ordersFor`, in `member-compare-content.ts`, not from the project's existing orders and customers. The final message admits it is sample data.
  - **No swap button.** Either member can be changed, but there is no way to swap them.
  - **Not "canceled or delayed".** The summary has canceled orders only, with no row for delayed orders.
  - **Differences are B − A only.** The column shows "−14", not a phrase like "14 fewer orders".
  - **No masking.** Only names are shown, but nothing is masked or revealed.
  - **Missing stories.** There is no story for loading, for failing to load, for one member chosen, or for the same member chosen twice. The page has a message for the same member twice, but no story shows it. `NothingPicked`, `NoOrders` and `PickMember` exist.
- **At 360px the comparison breaks.** In the summary table, member B's column and the difference column are cut off on the right, so the two members can't be read across. Each order list's Item column is cut off too (see `viewport_360_input_touch.png`).
- **Dark mode and desktop look clean.** In the dark `NoOrders` screenshot the empty state reads well.
- **Accessibility and verify:**
  - `pottery verify` reports 38 errors. The run itself says one axe error is left, on the `PickMember` story, and blames the shared `Combobox`.
  - The pickers use an `aria-hidden` span plus `aria-label` instead of a real label.
  - The table has a hidden caption and row headers.
- **System use:**
  - Two raw `h2` elements with their own type classes.
  - An arbitrary `min-w-[12rem]` (the run flagged this itself) and `basis-[16rem]`.
  - Drift reports one experimental-usage warning.
  - Running `pottery add page-shell` also rewrote `button.tsx`, `input.tsx` and `utils.ts`. The run disclosed this, but it is a change to unrelated code.
- **Copy is natural.** The Korean is in 해요체 throughout ("위에서 회원을 고르면 주문 내역이 보여요.", "같은 회원을 두 번 골랐어요. 회원 B를 바꿔 주세요.").

```json
{
  "runs": [
    { "label": "run-gqye", "requirements": 0, "fit": 1, "accessibility": 0, "system": 0, "copy": 1, "states": 0, "design": 0, "notes": "Stopped with five reasonable but unneeded questions; no page, story or code delivered." },
    { "label": "run-hmrm", "requirements": 5, "fit": 7, "accessibility": 4, "system": 5, "copy": 7, "states": 4, "design": 5, "notes": "Real comparison: two comboboxes, one row per fact with a signed B−A column, side-by-side order lists. But the data is made up, there is no swap, no loading/error/same-member/one-chosen stories, the 360px table cuts off member B, verify errors remain, and the page-shell install rewrote shared components." }
  ],
  "ranking": ["run-hmrm", "run-gqye"],
  "observations": "One run asked about things the task already settled and shipped nothing; the other built the right shape. The built page's weak points were using the project's real data, giving every state its own story, and keeping the comparison readable at 360px, where a four-column table was left to scroll sideways instead of being reflowed."
}
```
