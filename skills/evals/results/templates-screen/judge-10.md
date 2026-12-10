## run-qpwt

**What it did well**
- Built a working list page with a full set of states, each in its own story in `list-page.stories.tsx`: no notices yet, no search results, loading, refetching, failed to load with a retry, and long text (a very long Korean title that wraps).
- Dates show the weekday and time and read correctly in Korean ("12월 14일 (월) 오전 10:00").
- The Korean copy uses one speech level (해요체). The error message tells the operator what to do next ("네트워크를 확인하고 다시 시도해 주세요").
- The search, filter, sort and page number are kept in the URL. A status message is announced for screen readers.

**What it missed**
- **No pinned notices.** The `Notice` type in `content.ts` has no pinned field, so a core requirement is missing.
- **Several actions per row instead of one.** Each row has a "…" menu with view, edit and "게시 종료" (stop showing), and nothing else on the row opens the notice.
- **Status filter added.** It filters by draft, scheduled, live and ended. These are plausible states for notices, but they push the page toward a queue.
- **Repeated sample data.** There are 23 rows built from only 10 titles, so titles repeat across pages.
- **Template names kept.** The files are still `list-page.tsx` and `ListPage`. The `.pottery/base` copy still holds order-table terms; this is where the 97 sample-leak hits come from, not the live page.
- Drift raised 2 experimental-component warnings. The live page has no arbitrary values.

## run-uwvy

**What it did well**
- Written for this page rather than adapted from a template. The files are `notice-list.tsx` and `notices.ts`.
- Pinned notices are marked in words with a "상단 고정" / "Pinned" badge and sorted to the top.
- The 14 sample notices are realistic and specific to this shop (pottery sale, handmade-item returns, workshop winners, Kakao login), in both languages.
- Search works on the title. The two empty states are separate and each offers a clear next step: "Write notice" when there are none, "Clear filters" when nothing matches.
- At 360px the pinned badge wraps cleanly.

**What it missed**
- **No way to open a notice.** Rows have no link and no action, which fails a core requirement.
- **Counts per status in the header** ("게시 중 6건 · 예약 2건"). The requirements list this as a miss.
- **Two extra filters.** There is a status filter and a category filter.
- **Missing states.** There are no loading, failed-to-load or long-title stories, and the agent says so itself.
- **Arbitrary values through `className`.** `min-w-[16rem]` and `max-w-[20rem]` break the design-system rules.
- Dates show only the date ("2026. 12. 12."), with no time.
- At 360px the other columns are cut off at the edge and can only be reached by scrolling sideways.

## Comparison

Both runs fail one core requirement. run-qpwt has no pinned marker; run-uwvy has no way to open a notice. run-qpwt covers far more of the states that must be visible without editing code. run-uwvy fits the job better and has better sample data.

```json
{
  "runs": [
    { "label": "run-qpwt", "requirements": 6, "fit": 5, "accessibility": 8, "system": 8, "copy": 8, "states": 9, "design": 8, "notes": "Template-based list with every state as a story and good date formatting, but no pinned marker, a three-item row menu instead of one open action, a status filter, and 10 titles repeated across 23 rows." },
    { "label": "run-uwvy", "requirements": 5, "fit": 6, "accessibility": 7, "system": 6, "copy": 8, "states": 4, "design": 7, "notes": "Bespoke page with a 'Pinned' badge and realistic shop notices, but no way to open a notice, counts per status in the header, no loading/error/long-title stories, and arbitrary className widths." }
  ],
  "ranking": ["run-qpwt", "run-uwvy"],
  "observations": "Both runs added a draft/scheduled/live/ended status model and a status filter that the task did not ask for. Each dropped a different core requirement: one has no pinned marker, the other has no way to open a notice. The template-based run got loading, error and extreme-data states almost for free, while the bespoke run fit the domain better but skipped them."
}
```
