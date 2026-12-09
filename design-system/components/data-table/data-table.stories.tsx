import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { DataTable, type DataTableColumn, type DataTableSort } from "@/components/ui/data-table";
import { formatDateTime, formatMoney } from "@/lib/format";
import { sample } from "@/lib/sample";

interface Order {
  id: string;
  customer: string;
  status: "paid" | "shipping" | "canceled";
  total: number;
}

const rows: Order[] = [
  { id: "ORD-0012", customer: sample({ en: "Olivia Park", ko: "김하늘" }), status: "paid", total: 48000 },
  { id: "ORD-0013", customer: sample({ en: "Noah Kim", ko: "이도윤" }), status: "shipping", total: 125500 },
  { id: "ORD-0014", customer: sample({ en: "Emma Lee", ko: "박서연" }), status: "canceled", total: 9900 },
];

const won = (n: number) => sample({ en: `₩${n.toLocaleString("en-US")}`, ko: `${n.toLocaleString("ko-KR")}원` });

const columns: DataTableColumn<Order>[] = [
  { key: "id", header: sample({ en: "Order", ko: "주문번호" }), cell: (o: Order) => o.id },
  { key: "customer", header: sample({ en: "Customer", ko: "고객" }), cell: (o: Order) => o.customer },
  {
    key: "status",
    header: sample({ en: "Status", ko: "상태" }),
    cell: (o: Order) =>
      o.status === "canceled" ? (
        <Badge tone="danger">{sample({ en: "Canceled", ko: "취소" })}</Badge>
      ) : o.status === "shipping" ? (
        <Badge tone="info">{sample({ en: "Shipping", ko: "배송 중" })}</Badge>
      ) : (
        <Badge tone="success">{sample({ en: "Paid", ko: "결제 완료" })}</Badge>
      ),
  },
  { key: "total", header: sample({ en: "Total", ko: "결제 금액" }), align: "right", cell: (o: Order) => won(o.total) },
];

export default {
  title: "Data Display/Data Table",
  component: DataTable,
  args: {
    columns,
    rows,
    getRowId: (o: Order) => o.id,
    "aria-label": sample({ en: "Orders", ko: "주문 목록" }),
    labels: sample({ en: undefined, ko: { selectAll: "전체 선택", selectRow: (id: string) => `${id} 선택` } }),
  },
};

export const Default = {};
export const Selectable = { args: { selectable: true, selected: ["ORD-0013"] } };
export const Empty = { args: { rows: [], empty: sample({ en: "No orders match these filters", ko: "조건에 맞는 주문이 없습니다" }) } };
export const AllSelected = { args: { selectable: true, selected: ["ORD-0012", "ORD-0013", "ORD-0014"] } };

/* Sorting and loading. The rows below are a wider sample: the same orders with when they were placed. */

interface PlacedOrder extends Order {
  orderedAt: Date;
}

const placed: PlacedOrder[] = [
  { ...rows[0], orderedAt: new Date(2026, 11, 7, 9, 12) },
  { ...rows[1], orderedAt: new Date(2026, 11, 8, 14, 3) },
  { ...rows[2], orderedAt: new Date(2026, 11, 6, 21, 40) },
  { id: "ORD-0015", customer: sample({ en: "Liam Choi", ko: "최지우" }), status: "paid", total: 1234500, orderedAt: new Date(2026, 11, 8, 8, 55) },
];

const sortableColumns: DataTableColumn<PlacedOrder>[] = [
  { ...columns[0], sortable: true },
  { key: "orderedAt", header: sample({ en: "Ordered", ko: "주문일시" }), cell: (o) => formatDateTime(o.orderedAt), sortable: true, sortFirst: "desc" },
  { ...columns[1], sortable: true },
  columns[2],
  { key: "total", header: sample({ en: "Total", ko: "결제 금액" }), align: "right", cell: (o) => formatMoney(o.total), sortable: true, sortFirst: "desc" },
];

const sortArgs = { columns: sortableColumns, rows: placed, getRowId: (o: PlacedOrder) => o.id };
const loadingLabels = () => sample({ en: undefined, ko: { selectAll: "전체 선택", selectRow: (id: string) => `${id} 선택`, loading: "행을 불러오는 중" } });

/** Client mode: the table sorts the rows it has. Each sortable header is a button; the first press on Ordered and Total sorts newest and largest first. */
export const Sortable = { args: sortArgs };

/** Sorted by when the order was placed, newest first: the header says so with an arrow and `aria-sort`. */
export const Sorted = { args: { ...sortArgs, defaultSort: { key: "orderedAt", direction: "desc" } } };

/** Pressing Total sorts the largest order first. */
export const SortByTotal = {
  args: sortArgs,
  flow: () => [{ click: { role: "button", name: sample({ en: "Total", ko: "결제 금액" }) } }],
};

/**
 * Rows on their way: skeleton rows hold the table's size, as many as the rows shown before, so nothing
 * jumps when the next page arrives.
 */
export const Loading = { args: { ...sortArgs, selectable: true, loading: true, labels: loadingLabels() } };

/** The first load, before any rows: five skeleton rows, never the empty message. */
export const LoadingFirstPage = { args: { ...sortArgs, rows: [], loading: true, labels: loadingLabels() } };

/** A stand-in for a server: answers a sort after a moment, with the rows sorted on its side. */
function sortOnServer(sort: DataTableSort | null): Promise<PlacedOrder[]> {
  const key = sort?.key as keyof PlacedOrder | undefined;
  const sorted = !sort || !key ? placed : [...placed].sort((a, b) => (a[key]! < b[key]! ? -1 : a[key]! > b[key]! ? 1 : 0) * (sort.direction === "asc" ? 1 : -1));
  return new Promise((resolve) => setTimeout(() => resolve(sorted), 600));
}

function ServerTable() {
  const [sort, setSort] = React.useState<DataTableSort | null>({ key: "orderedAt", direction: "desc" });
  const [shown, setShown] = React.useState<PlacedOrder[]>(() => [...placed].sort((a, b) => b.orderedAt.getTime() - a.orderedAt.getTime()));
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
      aria-label={sample({ en: "Orders", ko: "주문 목록" })}
      columns={sortableColumns}
      rows={shown}
      getRowId={(o) => o.id}
      sort={sort}
      onSortChange={change}
      loading={loading}
      labels={loadingLabels()}
    />
  );
}

/** Server mode: `sort` is controlled and the rows arrive sorted. Pressing a header asks for the new order and shows skeleton rows meanwhile. */
export const Server = { render: () => <ServerTable /> };

/** Right after asking the server for another order: the header already shows the new sort, the rows are loading. */
export const ServerSortPending = {
  render: () => <ServerTable />,
  flow: () => [{ click: { role: "button", name: sample({ en: "Total", ko: "결제 금액" }) } }],
};
