import { createFormat } from "@/lib/format";
import { contentIn, longRowsIn, noMatch, sampleFailuresIn } from "./content";
import { QueuePage } from "./page";
import { sampleQueue } from "./parts/sampleQueue";

const f = createFormat();
const content = contentIn(f);
const longRows = longRowsIn(f);
const sampleFailures = sampleFailuresIn(f);

export default {
  title: "Templates/Queue page",
  component: QueuePage,
  args: { content },
};

// The flows name rows, stages and moves from content, so they still work when content.ts is rewritten.
const pageSize = 10;
const query = (tab: string) =>
  sampleQueue(content, content.rows, { page: 1, pageSize, sort: content.defaultSort ?? null, tab, filters: { q: "", ids: [], basis: content.dateBases[0]?.value ?? "", from: "", to: "" } }).rows.map(content.rowId);
const front = query(content.defaultStatus);
const failing = front.find((id) => id in sampleFailures) ?? front[0];
const passing = front.filter((id) => !(id in sampleFailures));
const next = content.statuses.find((s) => s.value !== content.defaultStatus) ?? content.statuses[0];
const nextFirst = query(next.value)[0] ?? "";
const forward = content.moves.find((m) => m.from.includes(content.defaultStatus) && !m.reason) ?? content.moves[0];
const withReason = content.moves.find((m) => m.from.includes(content.defaultStatus) && m.reason);

const select = (id: string) => ({ click: { role: "checkbox", name: f.text({ en: `Select ${id}`, ko: `${id} 선택` }) } });
const jump = () => ({ role: "button", name: f.text({ en: "Jump to results", ko: "목록 바로가기" }) });
const dateToggle = () => ({ role: "button", name: f.text({ en: "Date and IDs", ko: "기간·번호" }) });
const actionsFor = (id: string) => f.text({ en: `Actions for ${id}`, ko: `${id} 작업` });
const tryAgain = { waitFor: { role: "button", name: f.text({ en: "Try again", ko: "다시 시도" }) } };
// A name that must match the whole text. The text is escaped: under lang:pseudo it comes back bracketed
// ("[Šéárçh]"), which would otherwise read as a character class.
const exactly = (text: string) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);

/** The stage where work waits, oldest first: the search panel, a tab per stage with its count, one page of rows. */
export const Default = {
  tags: ["reflow", "density-aware"],
  keyboardFlow: () => {
    const first = select(front[0]).click;
    return [
      { press: "Tab" }, { expectFocus: jump() },
      { press: "Tab" }, { press: "Tab" }, { press: "Tab" }, { expectFocus: { role: "searchbox", name: content.text.keyword.label } },
      { press: "Tab" }, { expectFocus: { ...dateToggle(), expanded: false } },
      { press: "Tab" }, { expectFocus: { role: "button", name: f.text({ en: "Search", ko: "검색" }) } },
      { press: "Tab" }, { expectFocus: { role: "button", name: f.text({ en: "Reset", ko: "초기화" }) } },
      { press: "Tab" }, { press: "Tab" }, { press: "Tab" },
      { expectFocus: { role: "checkbox", name: f.text({ en: "Select all on this page", ko: "이 페이지 전체 선택" }), checked: false } },
      { press: "Tab" }, { press: "Tab" }, { expectFocus: { ...first, checked: false } },
      { press: "Space" }, { expectFocus: { ...first, checked: true } },
      { press: "Space" }, { expectFocus: { ...first, checked: false } },
    ];
  },
};

/** No requests at all yet: what will arrive here. No search or tabs: there is nothing to narrow. */
export const EmptyFirstUse = { args: { content: { ...content, rows: [] } } };

/** Nothing waits in this stage: the tab says so and that it is fine; the other tabs keep their counts. */
export const EmptyStage = { args: { content: { ...content, rows: content.rows.filter((r) => r.status !== content.defaultStatus) } } };

/** The search matches nothing: the message stands outside the table and offers to clear the conditions. */
export const NoResults = { args: { defaultFilters: { ids: [noMatch] } } };

/** The first load: the tabs without counts, the real headers over a page of skeleton rows. */
export const Loading = { args: { status: "loading" } };

/** A new tab, page or search on its way: skeleton rows of the same size; search and tabs stay. */
export const Refetching = { args: { fetching: true } };

/** The requests could not be loaded: what happened, and Try again, inside the tab. The search stays usable. */
export const ErrorRetry = { args: { status: "error" } };

/** The worst real rows at the front: names, products and reasons of extreme length wrap in their cells. */
export const LongText = { args: { content: { ...content, rows: [...longRows, ...content.rows] } } };

/** Another stage opened: its own rows, and the moves that stage allows. */
export const SwitchStage = {
  keyboardFlow: () => [
    { press: "Tab" }, { expectFocus: jump() },
    { press: "Enter" }, { expectFocus: { ...select(front[0]).click, checked: false } },
  ],
  flow: () => [
    { click: { role: "tab", name: next.label } },
    { waitFor: { role: "button", name: actionsFor(nextFirst) } },
  ],
};

/** Numbers pasted from a spreadsheet: the panel says how many it read, and Search shows only those. */
export const SearchByNumbers = {
  args: { defaultSearchExpanded: true },
  keyboardFlow: () => {
    const toggle = dateToggle();
    return [
      { press: "Tab" }, { expectFocus: jump() },
      { press: "Tab" }, { press: "Tab" }, { press: "Tab" }, { expectFocus: { role: "searchbox", name: content.text.keyword.label } },
      { press: "Tab" }, { expectFocus: { ...toggle, expanded: true } }, { press: "Enter" },
      { press: "Tab" }, { expectFocus: { role: "button", name: f.text({ en: "Search", ko: "검색" }) } },
      { press: "Shift+Tab" }, { expectFocus: { ...toggle, expanded: false } }, { press: "Enter" }, { expectFocus: { ...toggle, expanded: true } },
    ];
  },
  flow: () => [
    { fill: { label: content.text.ids.label, value: `${passing[0]}, ${passing[1]}` } },
    { click: { role: "button", name: exactly(f.text({ en: "Search", ko: "검색" })) } },
    { waitFor: { role: "button", name: actionsFor(passing[0]) } },
  ],
};

/** Two requests moved on: they leave the stage, and the page says where they went. */
export const BulkMoved = {
  flow: () => [select(passing[0]), select(passing[1]), { click: { role: "button", name: forward.label(2) } }, { waitFor: { role: "button", name: f.text({ en: "Dismiss", ko: "닫기" }) } }],
};

/** Some moved and one could not: the page names it with the server's reason and keeps it selected for Try again. */
export const BulkPartialFailure = {
  flow: () => [select(passing[0]), select(passing[1]), select(failing), { click: { role: "button", name: forward.label(3) } }, tryAgain],
};

// A partial response confirms only the first request. Retry sends just the remaining ID.
export const TwoPageRetry = front.length >= 2 && forward ? {
  tags: ["reflow", "density-aware"],
  args: {
    pageSize: 1,
    onMove: async (ids: string[]) => ({
      moved: ids.slice(0, 1),
      failed: ids.slice(1).map(id => ({ id, reason: f.text({ en: "Temporarily unavailable", ko: "일시적으로 처리할 수 없어요" }) })),
    }),
  },
  flow: () => [
    select(front[0]),
    { click: { role: "button", name: f.text({ en: undefined, ko: "다음 페이지" }) ?? "Next page" } },
    select(front[1]),
    { click: { role: "button", name: forward.label(2) } }, tryAgain,
    { click: tryAgain.waitFor },
    { waitFor: { role: "button", name: f.text({ en: "Dismiss", ko: "닫기" }) } },
  ],
} : {};

/** The move itself failed (the connection dropped): nothing changed, the rows stay selected, Try again. */
export const BulkRequestFailed = {
  args: { onMove: () => Promise.reject(new Error("Network")) },
  flow: () => [select(passing[0]), { click: { role: "button", name: forward.label(1) } }, tryAgain],
};

/** A move that needs a reason (rejecting) asks for it before it runs. */
export const MoveWithReason = {
  flow: () => [
    select(passing[0]),
    { click: { role: "button", name: withReason?.label(1) ?? "" } },
    { waitFor: { role: "dialog", name: withReason?.reason?.title(1) ?? "" } },
  ],
};

/** Export: which rows and columns. In Korean, personal data also asks why and sets a file password. */
export const ExportFile = {
  flow: () => [
    { click: { role: "button", name: f.text({ en: "Export", ko: "엑셀 다운로드" }) } },
    { waitFor: { role: "radio", name: f.text({ en: "All search results", ko: "검색 결과 전체" }) } },
  ],
};

/** An import where some rows failed: how many went in, how many did not, and the failed rows to download and fix. */
export const ImportReport = {
  args: { importFile: new File(["tracking\n"], f.text({ en: "pickup-tracking", ko: "회수송장_일괄등록" }) + ".xlsx") },
  flow: () => [
    { click: { role: "button", name: f.text({ en: "Import file", ko: "파일 가져오기" }) } },
    { waitFor: { role: "button", name: f.text({ en: "Download failed rows", ko: "실패한 행 내려받기" }) } },
  ],
};
