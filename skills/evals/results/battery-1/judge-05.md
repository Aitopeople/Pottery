**Ranking: qstd > maev > styc > ufzp.** I read all four runs and checked the key screenshots. All four pass the typecheck, report no new Drift findings and no `pottery verify` errors, and touch only the order-table files.

Two requirements went unmet by every run:
- **Echoing the search:** no run's no-results message says what was searched.
- **English name with no spaces:** only run-styc tests one ("Wolfeschlegelsteinhausenbergerdorff"). The other runs' English test names all contain spaces or hyphens.

**run-qstd**
- **Coverage:** it handles every state, and each has a story: `EmptyFirstUse`, `NoResults` (search and status set through the new `initialQuery`/`initialStatus` props), `Loading`, `ErrorRetry`, `LongText`, `BigNumbers`, `One`, `Many`. The page now takes a single `data` prop that is loading, error or ready. That prevents an empty table showing during an error.
- **No-results message:** it sits outside the table, so it stays fully readable at 360px (NoResults/viewport_360 screenshot).
- **Long names:** they wrap inside a 12–20rem column, and the other columns stay on one line.
- **Loading:** the skeleton keeps the table header in place, but its rows look shorter than real rows (Loading/baseline). The table will probably still grow a little when data arrives. Nothing announces the loading state to screen readers; the skeleton table only has an `aria-label`.
- **Minor:** the "New order" button has no `onClick`, and the JSX it wrapped was not re-indented. It removed the `p-[16px]` the design check flagged.

**run-maev**
- **Coverage:** the most complete run, with the same nine stories as qstd. Loading has an sr-only `role="status"` message plus `aria-busy`, and the run fixed the skeleton row height so the table doesn't jump. It added an `onCreateOrder` prop to wire up "New order", and its copy is natural Korean in the page's speech level.
- **No-results bug:** the message stays inside the DataTable. At 360px the table scrolls sideways, so the heading and description are cut off (NoResults/viewport_360: "No orders match these…"). That is a visible defect.
- **Smaller issues:** the skeleton uses many arbitrary sizes like `h-[1rem]`, and the `NoResults` story sets only the search box, not the status filter.

**run-styc**
- **Error and empty:** handled well. Empty and no-results are kept apart and shown outside the table in a bordered box, and the error alert hides the count and filters.
- **Long names:** clamped to two lines, breaking anywhere, with the full name in a `title` tooltip. The ko screenshot is clean. The tooltip doesn't work on touch screens or with the keyboard.
- **Missing:** there is no loading state at all, no story for no-results, and no next step on the first-use empty state.
- **Small issues:** the hand-made `rounded-md border border-line` wrapper; the English button says "Try again" while the Korean says "다시 불러오기" ("load again"); and it left in the `p-[16px]` the check flagged, citing scope.

**run-ufzp**
- **Long names:** cut to one line with `truncate` plus a `title`. The full name can't be reached on touch, which is also why verify raised 16 warnings. The 360px screenshot shows the customer column pushed off to the side.
- **No-results:** the message stays inside the table, so it has the same 360px clipping risk as maev's (it has no story, so there is no screenshot of it).
- **Missing:** it chose not to build a loading state, and the first-use empty state offers no next step.
- **Fine:** the error alert and its copy are good.

```json
{
  "runs": [
    { "label": "run-qstd", "requirements": 8, "accessibility": 7, "system": 8, "copy": 8, "states": 9, "design": 8, "notes": "Every state has a story, with a single data prop for loading/error/ready; no-results sits outside the table so it reads at 360px; skeleton rows look shorter than real rows and loading isn't announced; search terms aren't echoed back" },
    { "label": "run-maev", "requirements": 8, "accessibility": 9, "system": 7, "copy": 9, "states": 9, "design": 6, "notes": "Most complete: matched skeleton heights, sr-only loading status, New order wired up, nine stories; no-results message inside the table is cut off at 360px; many arbitrary skeleton sizes" },
    { "label": "run-styc", "requirements": 6, "accessibility": 7, "system": 7, "copy": 8, "states": 6, "design": 8, "notes": "Good error and empty handling outside the table, two-line clamp, the only run to test an English name with no spaces; no loading state, no no-results story, full name only in a tooltip" },
    { "label": "run-ufzp", "requirements": 5, "accessibility": 6, "system": 8, "copy": 8, "states": 5, "design": 6, "notes": "Error and first-use empty handled; one-line truncate hides the full name on touch; no loading state; no-results stays in the table with no story; 16 verify warnings" }
  ],
  "ranking": ["run-qstd", "run-maev", "run-styc", "run-ufzp"],
  "observations": "All four runs used the project's Empty and Alert components and Korean in the page's 해요체 speech level, and none echoed the search terms in the no-results message. They split on two things: whether they built a loading state at all (only maev and qstd did), and whether they moved empty messages out of the table that scrolls sideways at 360px, which separated clean mobile screenshots from clipped ones. The runs that truncated or clamped long names relied on a title tooltip, so the full name can't be read on touch screens."
}
```
