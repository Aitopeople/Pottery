import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";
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

const columns = [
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
  { key: "total", header: sample({ en: "Total", ko: "결제 금액" }), align: "right" as const, cell: (o: Order) => won(o.total) },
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
