import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { sample } from "@/lib/sample";

const orders = [
  { id: "ORD-0012", customer: sample({ en: "Olivia Park", ko: "김하늘" }), total: sample({ en: "₩48,000", ko: "48,000원" }) },
  { id: "ORD-0013", customer: sample({ en: "Noah Kim", ko: "이도윤" }), total: sample({ en: "₩125,500", ko: "125,500원" }) },
  { id: "ORD-0014", customer: sample({ en: "Emma Lee", ko: "박서연" }), total: sample({ en: "₩9,900", ko: "9,900원" }) },
];

export default {
  title: "Data Display/Table",
  component: Table,
};

export const Default = {
  render: () => (
    <Table>
      <TableCaption>{sample({ en: "3 recent orders", ko: "최근 주문 3건" })}</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>{sample({ en: "Order", ko: "주문번호" })}</TableHead>
          <TableHead>{sample({ en: "Customer", ko: "고객" })}</TableHead>
          <TableHead className="text-right">{sample({ en: "Total", ko: "결제 금액" })}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((o, i) => (
          <TableRow key={o.id} selected={i === 1}>
            <TableCell>{o.id}</TableCell>
            <TableCell>{o.customer}</TableCell>
            <TableCell className="text-right">{o.total}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};
