import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { DataTable, type DataTableColumn, type DataTableSort } from "@/components/ui/data-table";
import { formatDateTime } from "@/lib/format";
import { sample } from "@/lib/sample";

interface Task {
  id: string;
  assignee: string;
  status: "done" | "active" | "blocked";
  total: number;
}

const rows: Task[] = [
  { id: "TASK-0012", assignee: sample({ en: "Olivia Park", ko: "김하늘" }), status: "done", total: 12 },
  { id: "TASK-0013", assignee: sample({ en: "Noah Kim", ko: "이도윤" }), status: "active", total: 25 },
  { id: "TASK-0014", assignee: sample({ en: "Emma Lee", ko: "박서연" }), status: "blocked", total: 6 },
];

const columns: DataTableColumn<Task>[] = [
  { key: "id", className: "group-data-[layout=auto]/table:whitespace-nowrap", header: sample({ en: "Task", ko: "작업 번호" }), cell: (task: Task) => task.id },
  { key: "assignee", className: "group-data-[layout=auto]/table:min-w-[8rem]", header: sample({ en: "Assignee", ko: "담당자" }), cell: (task: Task) => task.assignee },
  {
    key: "status",
    className: "group-data-[layout=auto]/table:min-w-[8.5rem]",
    header: sample({ en: "Status", ko: "상태" }),
    cell: (task: Task) =>
      task.status === "blocked" ? (
        <Badge tone="danger">{sample({ en: "Blocked", ko: "진행 불가" })}</Badge>
      ) : task.status === "active" ? (
        <Badge tone="info">{sample({ en: "In progress", ko: "진행 중" })}</Badge>
      ) : (
        <Badge tone="success">{sample({ en: "Done", ko: "완료" })}</Badge>
      ),
  },
  { key: "total", header: sample({ en: "Total hours", ko: "총 작업 시간" }), align: "right", cell: (task: Task) => task.total },
];

export default {
  title: "Data Display/Data Table",
  component: DataTable,
  argTypes: {
    surface: { options: ["plain", "quiet", "outlined", "inset"] },
    density: { options: ["compact", "regular", "spacious"] },
    overflowMode: { options: ["wrap", "truncate", "fade"] },
    layout: { options: ["auto", "fixed"] },
  },
  args: {
    surface: "plain", highlightOnHover: false, density: "regular", overflowMode: "wrap", selectable: false, loading: false,
    columns,
    rows,
    getRowId: (task: Task) => task.id,
    "aria-label": sample({ en: "Tasks", ko: "작업 목록" }),
    labels: sample({ en: undefined, ko: { selectAll: "전체 선택", selectRow: (id: string) => `${id} 선택` } }),
  },
};

export const Default = {
  tags: ["density-aware"],
  argTypes: { rowCount: { options: ["0", "1", "3"] } },
  args: { rowCount: "3", longText: false, layout: "auto" },
  render: ({ rowCount, longText, ...args }: React.ComponentProps<typeof DataTable<Task>> & {
    rowCount: string;
    longText: boolean;
  }) => (
    <DataTable {...args}
      empty={sample({ en: "No tasks", ko: "작업이 없어요" })}
      rows={args.rows.slice(0, Number(rowCount)).map((row, i) => longText && i === 0
        ? { ...row, assignee: sample({ en: "Alexandra Park and the international research group", ko: "박하늘 · 글로벌 제품 접근성 연구와 고객 경험 개선 담당" }) }
        : row)}
    />
  ),
};
export const Selectable = {
  args: { selectable: true, defaultSelected: ["TASK-0013"] },
  keyboardFlow: () => {
    const all = { role: "checkbox", name: sample({ en: "Select all rows", ko: "전체 선택" }) };
    const row = { role: "checkbox", name: sample({ en: "Select TASK-0012", ko: "TASK-0012 선택" }) };
    return [
      { press: "Tab" }, { expectFocus: { ...all, checked: "mixed" } },
      { press: "Space" }, { expectFocus: { ...all, checked: true } },
      { press: "Tab" }, { expectFocus: { ...row, checked: true } },
      { press: "Space" }, { expectFocus: { ...row, checked: false } },
      { press: "Shift+Tab" }, { expectFocus: { ...all, checked: "mixed" } },
    ];
  },
};
export const Empty = { args: { rows: [], empty: sample({ en: "No tasks match these filters", ko: "조건에 맞는 작업이 없어요" }) } };
export const AllSelected = { args: { selectable: true, defaultSelected: ["TASK-0012", "TASK-0013", "TASK-0014"] } };

/* The sortable examples include the last update time for each task. */

interface UpdatedTask extends Task {
  updatedAt: Date;
}

const updated: UpdatedTask[] = [
  { ...rows[0], updatedAt: new Date(2026, 11, 7, 9, 12) },
  { ...rows[1], updatedAt: new Date(2026, 11, 8, 14, 3) },
  { ...rows[2], updatedAt: new Date(2026, 11, 6, 21, 40) },
  { id: "TASK-0015", assignee: sample({ en: "Liam Choi", ko: "최지우" }), status: "done", total: 108, updatedAt: new Date(2026, 11, 8, 8, 55) },
];

const sortableColumns: DataTableColumn<UpdatedTask>[] = [
  { ...columns[0], sortable: true },
  { key: "updatedAt", header: sample({ en: "Updated", ko: "수정 일시" }), cell: (task) => formatDateTime(task.updatedAt), sortable: true, sortFirst: "desc" },
  { ...columns[1], sortable: true },
  columns[2],
  { ...columns[3], sortable: true, sortFirst: "desc" },
];

const sortArgs = { columns: sortableColumns, rows: updated, getRowId: (task: UpdatedTask) => task.id };
const loadingLabels = () => sample({ en: undefined, ko: { selectAll: "전체 선택", selectRow: (id: string) => `${id} 선택`, loading: "행을 불러오는 중" } });

/** Client mode: the first press on Updated or Total hours sorts newest or largest first. */
export const Sortable = { args: sortArgs };

/** Most recently updated first, indicated by the arrow and `aria-sort`. */
export const Sorted = { args: { ...sortArgs, defaultSort: { key: "updatedAt", direction: "desc" } } };

/** Pressing Total hours shows the task with the most hours first. */
export const SortByTotal = {
  args: sortArgs,
  flow: () => [{ click: { role: "button", name: sample({ en: "Total hours", ko: "총 작업 시간" }) } }],
};

/**
 * Rows on their way: skeleton rows hold the table's size, as many as the rows shown before, so nothing
 * jumps when the next page arrives.
 */
export const Loading = { args: { ...sortArgs, selectable: true, loading: true, labels: loadingLabels() } };

/** The first load, before any rows: five skeleton rows, never the empty message. */
export const LoadingFirstPage = { args: { ...sortArgs, rows: [], loading: true, labels: loadingLabels() } };

/** A stand-in for a server: answers a sort after a moment, with the rows sorted on its side. */
function sortOnServer(sort: DataTableSort | null): Promise<UpdatedTask[]> {
  const key = sort?.key as keyof UpdatedTask | undefined;
  const sorted = !sort || !key ? updated : [...updated].sort((a, b) => (a[key]! < b[key]! ? -1 : a[key]! > b[key]! ? 1 : 0) * (sort.direction === "asc" ? 1 : -1));
  return new Promise((resolve) => setTimeout(() => resolve(sorted), 600));
}

function ServerTable() {
  const [sort, setSort] = React.useState<DataTableSort | null>({ key: "updatedAt", direction: "desc" });
  const [shown, setShown] = React.useState<UpdatedTask[]>(() => [...updated].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()));
  const [loading, setLoading] = React.useState(false);
  const change = (next: DataTableSort | null) => {
    setSort(next);
    setLoading(true);
    void sortOnServer(next).then((result) => {
      setShown(result);
      setLoading(false);
    });
  };
  return (
    <DataTable
      aria-label={sample({ en: "Tasks", ko: "작업 목록" })}
      columns={sortableColumns}
      rows={shown}
      getRowId={(task) => task.id}
      sort={sort}
      onSortChange={change}
      loading={loading}
      labels={loadingLabels()}
    />
  );
}

/** Server mode: `sort` is controlled and the rows arrive sorted. Pressing a header requests the new sort and shows skeleton rows meanwhile. */
export const Server = { render: () => <ServerTable /> };

/** The header shows the new sort while the server loads the rows. */
export const ServerSortPending = {
  render: () => <ServerTable />,
  flow: () => [{ click: { role: "button", name: sample({ en: "Total hours", ko: "총 작업 시간" }) } }],
};

function AdjustableTable() {
  const [show, setShow] = React.useState(true);
  const [widths, change] = React.useState<Record<string, number>>({});
  return (
    <>
      <label>
        <input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} /> {sample({ en: "Show status", ko: "상태 열 표시" })}
      </label>
      <DataTable
        aria-label={sample({ en: "Tasks", ko: "작업 목록" })}
        layout="fixed" stickyHeader maxHeight="12rem" columnWidths={widths} onColumnWidthsChange={change}
        columns={columns.map(col => ({
          ...col, hidden: col.key === "status" && !show,
          minWidth: col.key === "assignee" ? 144 : col.key === "status" ? 196 : 132,
          sticky: col.key === "id" ? "start" : undefined, sortable: col.key === "total",
          resizable: col.key !== "status", overflowMode: col.key === "assignee" ? "fade" : "wrap",
        }))}
        rows={rows.map((row, i) => i ? row : { ...row, assignee: row.assignee + sample({ en: " · Accessibility and internationalization", ko: " · 접근성 및 다국어 지원 담당" }) })}
        getRowId={row => row.id}
        renderExpandedRow={row => <p>{row.id} · {row.assignee}</p>}
        labels={sample({ en: undefined, ko: { resize: (label: string) => label + " 너비 조절", details: (id: string) => id + " 추가 정보" } })}
      />
    </>
  );
}

export const Adjustable = { tags: ["reflow", "narrow", "short", "density-aware"], render: () => <AdjustableTable /> };
export const Fixed = { args: { layout: "fixed", overflowMode: "truncate" }, tags: ["density-aware"] };
