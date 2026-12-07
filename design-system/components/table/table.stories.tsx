import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const orders = [
  { id: "ORD-0012", customer: "김하늘", total: "48,000원" },
  { id: "ORD-0013", customer: "이도윤", total: "125,500원" },
  { id: "ORD-0014", customer: "박서연", total: "9,900원" },
];

export default {
  title: "Data Display/Table",
  component: Table,
};

export const Default = {
  render: () => (
    <Table>
      <TableCaption>최근 주문 3건</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>주문번호</TableHead>
          <TableHead>고객</TableHead>
          <TableHead className="text-right">결제 금액</TableHead>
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
