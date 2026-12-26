import { createFormat } from "@/lib/format";
import { contentIn, longRowsIn, noMatch } from "./content";
import { ListPage, ListView } from "./page";
import { memberExampleIn } from "./parts/MemberExample";
import { DetailExample } from "./parts/DetailExample";
import { InvoiceGroups } from "./parts/InvoiceGroups";
import { TimeSheet, type SaveTime } from "./parts/TimeSheet";
import { sampleQuery } from "../shared/parts/sampleQuery";

const f = createFormat();
const content = contentIn(f);
const longRows = longRowsIn(f);

// No `content` here: the page's own example brings the detail loader.
export default {
  title: "Templates/List page",
  component: ListPage,
  args: { responsive: "lookup" },
};

// The flows name rows, columns and actions from content, so they still work when content.ts is rewritten.
const pageSize = 8;
const exactly = (text: string) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);
const firstPage = sampleQuery(content.rows, { page: 1, pageSize, sort: content.defaultSort ?? null }).rows;
// Adaptations with fewer rows or no actions still need loading, empty and error previews.
const [first, second] = firstPage.slice(0, 2).map(row => content.rowId(row));
const lastAction = content.rowActions?.at(-1)?.label ?? "";
const select = (id: string) => f.text({ en: `Select ${id}`, ko: `${id} 선택` });
const actionsFor = (id: string) => f.text({ en: `Actions for ${id}`, ko: `${id} 작업` });
// A sortable column other than the one the list opens sorted by, and the row its first press brings to the top.
const sortField = content.fields.find((field) => field.sortable && field.key !== content.defaultSort?.key);
const sortedTop = sortField && sampleQuery(content.rows, { page: 1, pageSize, sort: { key: sortField.key, direction: sortField.sortFirst ?? "asc" } }).rows[0];

/** A first page of the records, newest first, pagination below. */
export const Default = { tags: ["reflow"] };
export const FullCards = { tags: ["reflow"], args: { responsive: true } };
export const ComparisonTable = { tags: ["reflow"], args: { responsive: false } };

export const OrderDetail = first && content.fields[0]?.kind === "id" && !content.fields[0].cell ? {
  tags: ["reflow", "density-aware"],
  flow: () => [
    { click: { role: "button", name: exactly(first) } },
    { waitFor: { role: "heading", name: exactly(first) } },
  ],
} : {};

export const ReturnToOrder = OrderDetail.flow ? {
  ...OrderDetail,
  flow: () => [
    ...OrderDetail.flow!(),
    { click: { role: "button", name: f.text({ en: "Back to list", ko: "목록으로 돌아가기" }) } },
    { waitFor: { role: "searchbox", name: f.text({ en: `Search ${content.entity.en.other}`, ko: `${content.entity.ko.noun} 검색` }) } },
  ],
} : {};

export const GroupedInvoices = { tags: ["reflow"], render: () => <InvoiceGroups /> };
/** The same lookup without prices, customers or order actions. */
export const Tasks = {
  tags: ["reflow", "density-aware"],
  render: () => <ListView responsive="lookup" content={{
    entity: { en: { one: "task", other: "tasks" }, ko: { noun: "작업", counter: "건" } },
    text: {
      title: f.text({ en: "Team tasks", ko: "팀 작업" }),
      searchPlaceholder: f.text({ en: "Task or assignee", ko: "작업명 또는 담당자" }),
      firstUse: { title: f.text({ en: "No tasks yet", ko: "아직 작업이 없어요" }),
        description: f.text({ en: "Assigned tasks will appear here.", ko: "배정된 작업이 여기에 표시돼요." }) },
    },
    rowId: row => row.id,
    fields: [
      { key: "title", kind: "text", header: f.text({ en: "Task", ko: "작업명" }), sortable: true, searchable: true },
      { key: "owner", kind: "text", header: f.text({ en: "Assignee", ko: "담당자" }), sortable: true, searchable: true },
      { key: "status", kind: "status", header: f.text({ en: "Status", ko: "상태" }) },
      { key: "id", kind: "id", header: f.text({ en: "Reference", ko: "작업 번호" }), secondaryOnCard: true },
    ],
    statuses: [
      { value: "active", label: f.text({ en: "In progress", ko: "진행 중" }), tone: "info" },
      { value: "done", label: f.text({ en: "Done", ko: "완료" }), tone: "success" },
    ],
    rows: [
      { id: "T-14", title: f.text({ en: "Caption the demo", ko: "시연 영상 자막 달기" }), owner: f.text({ en: "Jin Kim", ko: "김진" }), status: "active" },
      { id: "T-13", title: f.text({ en: "Review the agenda", ko: "회의 안건 검토" }), owner: f.text({ en: "Min Park", ko: "박민" }), status: "done" },
      { id: "T-12", title: f.text({ en: "Test the mobile layout", ko: "모바일 화면 점검" }), owner: f.text({ en: "Jin Kim", ko: "김진" }), status: "active" },
    ],
  }} />,
};
export const WorkLog = { tags: ["reflow"], render: () => <TimeSheet /> };

function firstResponse(mode: "failure" | "conflict" | "forbidden"): SaveTime {
  let first = true;
  return async row => {
    if (first) {
      first = false;
      if (mode === "failure") throw new Error();
      if (mode === "forbidden") return { status: "forbidden" };
      return { status: "conflict", row: { ...row, minutes: 40, owner: "Research", revision: row.revision + 1 } };
    }
    return { status: "saved", row: { ...row, revision: row.revision + 1 } };
  };
}

const editTime = (value = "50") => [
  { click: { role: "button", name: f.text({ en: "Edit A-01", ko: "A-01 수정" }) } },
  { fill: { label: f.text({ en: "Minutes", ko: "작업 시간(분)" }), value } },
  { click: { role: "button", name: f.text({ en: "Save", ko: "저장" }) } },
];
const retryTime = () => f.text({ en: "Retry", ko: "다시 시도" });
export const InvalidTime = { ...WorkLog, flow: () => editTime("-5") };
export const SavingTime = {
  tags: ["reflow"],
  render: () => <TimeSheet save={() => new Promise(() => {})} />,
  flow: () => editTime(),
};
export const SaveFailed = {
  tags: ["reflow"],
  render: () => <TimeSheet save={firstResponse("failure")} />,
  flow: () => [...editTime(), { waitFor: { role: "button", name: retryTime() } }],
};
export const TimeSaved = {
  ...SaveFailed,
  flow: () => [...editTime(), { click: { role: "button", name: retryTime() } }],
};
export const TimeConflict = {
  tags: ["reflow"],
  render: () => <TimeSheet save={firstResponse("conflict")} />,
  flow: () => [...editTime(), { waitFor: { role: "button", name: f.text({ en: "Keep latest", ko: "최신 값 유지" }) } }],
};
export const TimePermissionChanged = {
  tags: ["reflow", "narrow", "density-aware"],
  render: () => <TimeSheet save={firstResponse("forbidden")} />,
  flow: () => [...editTime(), { waitFor: { role: "button", name: f.text({ en: "Close", ko: "닫기" }) } }],
  keyboardFlow: () => [
    ...Array.from({ length: 5 }, () => ({ press: "Tab" })),
    { expectFocus: { role: "button", name: f.text({ en: "Edit A-01", ko: "A-01 수정" }) } },
    { press: "Enter" }, { press: "End" }, { press: "5" }, { press: "Enter" },
    { expectFocus: { role: "alert", name: "" } }, { press: "Tab" },
    { expectFocus: { role: "textbox", name: f.text({ en: "Minutes", ko: "작업 시간(분)" }), value: "305" } },
    { press: "Tab" }, { press: "Tab" },
    { expectFocus: { role: "button", name: f.text({ en: "Close", ko: "닫기" }) } },
  ],
};

/** Compare columns in the table, then open consecutive records without losing the list. */
export const InvoiceList = { tags: ["reflow", "density-aware"], render: () => <DetailExample kind="invoices" /> };
export const InvoiceDetail = {
  ...InvoiceList,
  flow: () => [
    { click: { role: "button", name: "INV-001" } },
    { waitFor: { role: "heading", name: "INV-001" } },
  ],
};
export const PurchaseHistory = {
  render: () => <DetailExample kind="customers" />,
  flow: () => [
    { click: { role: "button", name: "CUS-001" } },
    { waitFor: { role: "heading", name: "CUS-001" } },
  ],
};

/** A container narrower than 40rem shows one card per record. */
export const ResponsiveMembers = { tags: ["reflow"], render: () => <ListView {...memberExampleIn(f)} responsive /> };
export const ResponsiveLongText = { args: { responsive: true, content: { ...content, rows: [...longRows, ...content.rows] } } };
export const ResponsiveLoading = { args: { responsive: true, status: "loading" } };
export const ResponsiveSelection = first && content.bulkActions?.length ? {
  args: { responsive: true },
  flow: () => [
    { click: { role: "checkbox", name: select(first) } },
    { waitFor: { role: "button", name: content.bulkActions?.[0]?.label(1) ?? "" } },
  ],
} : { args: { responsive: true } };

/** Nothing has been made yet: what this list will hold, and the first thing to do. No toolbar: there is nothing to search. */
export const EmptyFirstUse = { args: { content: { ...content, rows: [] } } };

/** The search matches nothing: the message stands outside the table, repeats the search and offers to clear it. */
export const NoResults = { args: { defaultQuery: noMatch } };

/** The first load: the real headers over a page of skeleton rows, announced once. */
export const Loading = { args: { status: "loading" } };

/** A new page, sort or search on its way: the rows give way to skeleton rows of the same size; toolbar and headers stay. */
export const Refetching = { args: { fetching: true } };

/** The records could not be loaded: what happened, and Try again. The search stays usable. */
export const ErrorRetry = { args: { status: "error" } };

/** The worst real rows first: text of extreme length wraps in its cell; a nine-figure amount stays on one line. */
export const LongText = { args: { content: { ...content, rows: [...longRows, ...content.rows] } } };

/** A column's header pressed: the header says how the list is sorted, and the rows come back in that order. */
export const Sorted = sortField && sortedTop ? {
  args: { responsive: false },
  flow: () => [
    { click: {
      role: "button", name: exactly(sortField.header),
      reveal: { role: "button", name: f.text({ en: "Show all columns", ko: "모든 열 보기" }) },
    } },
    ...(lastAction ? [{ waitFor: { role: "button", name: actionsFor(content.rowId(sortedTop)) } }] : []),
  ],
} : {};

/** The first row's actions menu, opened the way a person opens it: `pottery verify` plays the flow. */
export const RowActions = first && lastAction ? {
  flow: () => [
    { click: { role: "button", name: actionsFor(first) } },
    { waitFor: { role: "menuitem", name: lastAction } },
  ],
} : {};

/** Two rows selected: BulkActions appears above the table and says how many. */
export const BulkSelection = first && second && content.bulkActions?.length ? {
  flow: () => [
    { click: { role: "checkbox", name: select(first) } },
    { click: { role: "checkbox", name: select(second) } },
    { waitFor: { role: "button", name: content.bulkActions?.[0]?.label(2) ?? "" } },
  ],
} : {};
