I read all nine runs: every diff and final note, plus the screenshots for the long-name, loading, empty and no-results stories. All nine pass the typecheck and `pottery verify` reports 0 axe errors for each, so the scores separate on which states they handled and how those states look on a phone.

**run-utvd** is the most complete run.
- **What it covers:** first use, no results, loading, retryable error, a single order, and long text with a 1.2-billion-won total, each as its own story.
- **Loading:** it reuses `DataTable` with skeleton columns (`order-table.tsx:171-179`), so the loading table has the same shape as the real one. The count line becomes a skeleton and the filters are disabled rather than hidden, so nothing jumps when data arrives.
- **First use:** the empty state sits outside the table with a 주문 등록 button, and it looks clean at 360px.
- **Gaps:** the no-results message still sits inside the table, so at 360px it is likely cut off the way run-ucbb's is. The loading state has no live announcement.

**run-ucbb** covers every state too.
- **Long names:** it wraps them with `[overflow-wrap:anywhere]` instead of cutting them off, so the full name is always visible. The test data includes Korean names with no spaces.
- **Loading:** the skeleton matches the table's columns, and the stories are complete.
- **Gaps:**
  - The `overflow-x-auto` wrapper `div` duplicates what the table already does.
  - The no-results message is visibly cut off at 360px (`NoResults/viewport_360`).
  - The loading state has only `aria-busy`, with no status announcement.

**run-gcmb** covers every state, and its loading state is the strongest.
- **Loading:** a skeleton table plus an sr-only `role="status"` announcement. Filters are disabled while loading.
- **Copy and stories:** good copy in both languages, a 주문 등록 action on first use, a `NoResults` story, and long-text fixtures that include a Korean name with no spaces and a total in the billions.
- **Gap:** both empty states render inside the table, and at 360px the title and description are clipped (`EmptyFirstUse/viewport_360`).

**run-rtkp** has no loading state at all.
- **What it does well:** it deliberately moves the no-results message out of the table (comment at `order-table.tsx:228`), so it stays fully readable at 360px. It is the only run to use `formatCount` for the order count. Its stories include `NoResults` with a starting search and a Korean name with no spaces.
- **Gap:** the first-use message mentions the 주문 등록 button but does not repeat it as an action.

**run-gdyx** handles loading, but poorly.
- **Loading:** generic skeleton bars. The filters and count line are hidden while loading and then appear, so the layout jumps when data arrives.
- **Gaps:**
  - "No orders yet" offers no next step.
  - The no-results message is bare text plus a button, and there is no story for it.

**run-xwhn** has no loading state and no no-results story.
- **What it does well:** it includes a Korean name with no spaces.
- **Gap:** the empty state renders inside the table and will clip at 360px.

**run-jfvm** has no loading state and no no-results story.
- **Long names:** both Korean test names contain spaces, so the no-spaces case is never tested.
- **First use:** "no orders" has no action. The empty state does sit outside the table, so it renders cleanly.

**run-wqmr** has no loading state, no no-results story, and its test names all contain spaces.
- **Gap:** the "no orders yet" message inside the table is visibly cut off at 360px (`NoOrders/viewport_360`).

**run-tsyf** is the weakest run.
- **Gaps:**
  - No loading state and no no-results story; the test names all contain spaces.
  - Drift reports 3 new `layout-only-classname` warnings (it restyles `Empty` through `className`), and it leaves the existing `p-[16px]` in place.
  - It uses an emoji icon.
  - The no-results message is an inline ghost button inside the table.

```json
{
  "runs": [
    { "label": "run-utvd", "requirements": 9, "accessibility": 8, "system": 9, "copy": 9, "states": 9, "design": 7, "notes": "All states plus One; loading reuses DataTable with skeleton columns and disables filters, so nothing jumps; first-use empty sits outside the table with an action; no-results message still inside the table; loading not announced" },
    { "label": "run-ucbb", "requirements": 9, "accessibility": 7, "system": 8, "copy": 9, "states": 9, "design": 7, "notes": "All states with stories; long names wrap so the full name is always visible; skeleton matches the columns; no-results message cut off at 360px; redundant overflow wrapper; only aria-busy while loading" },
    { "label": "run-gcmb", "requirements": 8, "accessibility": 8, "system": 8, "copy": 9, "states": 9, "design": 6, "notes": "All states; skeleton table with an sr-only status; good fixtures and copy; both empty messages render inside the table and are clipped at 360px" },
    { "label": "run-rtkp", "requirements": 6, "accessibility": 7, "system": 9, "copy": 9, "states": 6, "design": 8, "notes": "No loading state; no-results message moved out of the table so it reads cleanly at 360px; formatCount; NoResults story with a starting search; Korean name with no spaces" },
    { "label": "run-gdyx", "requirements": 5, "accessibility": 8, "system": 8, "copy": 7, "states": 6, "design": 6, "notes": "Generic loading skeleton that jumps (filters and count appear when data arrives); no next step when there are no orders; no-results is bare text and has no story" },
    { "label": "run-xwhn", "requirements": 5, "accessibility": 7, "system": 8, "copy": 8, "states": 5, "design": 6, "notes": "No loading state; no no-results story; empty message inside the table clips at 360px; Korean name with no spaces included" },
    { "label": "run-jfvm", "requirements": 4, "accessibility": 7, "system": 8, "copy": 8, "states": 4, "design": 7, "notes": "No loading state; both Korean test names contain spaces; no no-results story; no action when there are no orders" },
    { "label": "run-wqmr", "requirements": 4, "accessibility": 7, "system": 8, "copy": 8, "states": 4, "design": 5, "notes": "No loading state; test names all contain spaces; no no-results story; 'no orders yet' message cut off inside the table at 360px" },
    { "label": "run-tsyf", "requirements": 3, "accessibility": 6, "system": 5, "copy": 7, "states": 4, "design": 5, "notes": "No loading state; 3 new Drift warnings from restyling Empty via className; leaves p-[16px]; emoji icon; inline ghost button for no-results; test names all contain spaces" }
  ],
  "ranking": ["run-utvd", "run-ucbb", "run-gcmb", "run-rtkp", "run-gdyx", "run-xwhn", "run-jfvm", "run-wqmr", "run-tsyf"],
  "observations": "The runs split cleanly: the three that separated an OrderTableView with loading, error and empty props covered every state with stories, while the six that only added props to the page component skipped the loading state, and most of them also skipped the no-results story and test names with no spaces. Most runs placed empty messages inside DataTable, where they center across the table's scrolling width and get clipped at 360px; only rtkp deliberately avoided this. No run says back what was searched in the no-results message, so that requirement is only partly met everywhere."
}
```
