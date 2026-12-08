import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";

interface Order {
  id: string;
  customer: string;
  status: "paid" | "shipping" | "canceled";
  total: number;
}

const rows: Order[] = [
  { id: "ORD-0012", customer: "김하늘", status: "paid", total: 48000 },
  { id: "ORD-0013", customer: "이도윤", status: "shipping", total: 125500 },
  { id: "ORD-0014", customer: "박서연", status: "canceled", total: 9900 },
];

const columns = [
  { key: "id", header: "주문번호", cell: (o: Order) => o.id },
  { key: "customer", header: "고객", cell: (o: Order) => o.customer },
  {
    key: "status",
    header: "상태",
    cell: (o: Order) => (o.status === "canceled" ? <Badge tone="danger">취소</Badge> : o.status === "shipping" ? <Badge tone="info">배송 중</Badge> : <Badge tone="success">결제 완료</Badge>),
  },
  { key: "total", header: "결제 금액", align: "right" as const, cell: (o: Order) => `${o.total.toLocaleString("ko-KR")}원` },
];

export default {
  title: "Data Display/Data Table",
  component: DataTable,
  args: { columns, rows, getRowId: (o: Order) => o.id, "aria-label": "주문 목록" },
};

export const Default = {};
export const Selectable = { args: { selectable: true, selected: ["ORD-0013"] } };
export const Empty = { args: { rows: [], empty: "조건에 맞는 주문이 없습니다" } };
export const AllSelected = { args: { selectable: true, selected: ["ORD-0012", "ORD-0013", "ORD-0014"] } };
