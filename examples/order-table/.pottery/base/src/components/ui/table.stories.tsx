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
          <TableHead align="right">{sample({ en: "Total", ko: "결제 금액" })}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((o, i) => (
          <TableRow key={o.id} selected={i === 1}>
            <TableCell>{o.id}</TableCell>
            <TableCell>{o.customer}</TableCell>
            <TableCell align="right">{o.total}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

const wideColumns = [
  sample({ en: "Order", ko: "주문번호" }),
  sample({ en: "Customer", ko: "고객" }),
  sample({ en: "Ordered", ko: "주문일시" }),
  sample({ en: "Shipping address", ko: "배송지" }),
  sample({ en: "Status", ko: "상태" }),
  sample({ en: "Total", ko: "결제 금액" }),
];

/** Wider than its container: the container scrolls sideways and takes focus, named by the caption. */
export const Scrollable = {
  render: () => (
    <div className="max-w-[20rem]">
      <Table className="min-w-[40rem]">
        <TableCaption>{sample({ en: "Orders with shipping details", ko: "배송 정보가 있는 주문" })}</TableCaption>
        <TableHeader>
          <TableRow>
            {wideColumns.map((c) => (
              <TableHead key={c}>{c}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((o) => (
            <TableRow key={o.id}>
              <TableCell>{o.id}</TableCell>
              <TableCell>{o.customer}</TableCell>
              <TableCell>{sample({ en: "Dec 7, 09:00", ko: "12월 7일 09:00" })}</TableCell>
              <TableCell>{sample({ en: "12 Teheran-ro, Gangnam-gu, Seoul", ko: "서울 강남구 테헤란로 12" })}</TableCell>
              <TableCell>{sample({ en: "Paid", ko: "결제 완료" })}</TableCell>
              <TableCell align="right">{o.total}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  ),
};
