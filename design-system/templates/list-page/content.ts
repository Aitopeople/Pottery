import type { Format } from "@/lib/format";
import type { ListContent } from "./parts/types";

/*
 * The example domain: one morning's orders in an online store. This is the only file that knows it.
 * To make the page yours, rewrite this file with your own records: what one row is, its fields, its
 * statuses, what can be done to one row and to many. A value the brief does not give is asked about or
 * marked as an assumption, never copied from here.
 */

export interface Order {
  id: string;
  orderedAt: Date;
  customer: string;
  /** Missing for a person ordering for themselves. */
  company?: string;
  status: "paid" | "shipping" | "delayed" | "canceled";
  /** In won. */
  total: number;
}

/** The row the page is built for. */
export type Row = Order;

const invoices = { en: { one: "invoice", other: "invoices" }, ko: { noun: "송장", counter: "건" } };

const customersIn = (f: Format) => f.text({
  en: [
    ["Olivia Park", "Hanbit Coffee Roasters"],
    ["Noah Kim", undefined],
    ["Emma Lee", "Seoul Forest Florist"],
    ["Liam Choi", "Northwind Trading Company International"],
    ["Ava Jung", undefined],
    ["Ethan Kang", "Bluepeak Outdoor Supply"],
    ["Mia Cho", "Gangnam Pilates Studio"],
    ["Lucas Yoon", undefined],
    ["Chloe Jang", "Daily Bread Bakery"],
    ["Owen Lim", "Jeju Tangerine Farm Cooperative"],
  ],
  ko: [
    ["김하늘", "한빛커피로스터스"],
    ["이도윤", undefined],
    ["박서연", "서울숲 꽃집"],
    ["최지호", "주식회사 노스윈드 글로벌 트레이딩"],
    ["정유나", undefined],
    ["강민준", "블루피크 아웃도어"],
    ["조수아", "강남 필라테스 스튜디오"],
    ["윤지우", undefined],
    ["장하린", "데일리브레드 베이커리"],
    ["임태윤", "제주 감귤 영농조합법인"],
  ],
}) as [string, string | undefined][];

const statusCycle: Order["status"][] = ["paid", "shipping", "paid", "delayed", "shipping", "canceled", "paid"];

/** A moment on December 7 in Seoul: the same instant on the server and in every reader's browser. */
const seoul = (hour: number, minute: number) => new Date(Date.UTC(2026, 11, 7, hour - 9, minute));

/** 23 orders from one morning, newest first, 13 minutes apart: enough for three pages. */
const ordersIn = (f: Format): Order[] => {
  const customers = customersIn(f);
  return Array.from({ length: 23 }, (_, i) => ({
    id: `ORD-1207-${String(23 - i).padStart(4, "0")}`,
    orderedAt: seoul(12, 50 - i * 13),
    customer: customers[i % customers.length][0],
    company: customers[i % customers.length][1],
    status: statusCycle[i % statusCycle.length],
    total: 9_900 + ((i * 37_300) % 180_000),
  }));
};

/** The page in the reader's language. A product with one language can write plain strings. */
export const contentIn = (f: Format): ListContent<Order> => ({
  entity: { en: { one: "order", other: "orders" }, ko: { noun: "주문", counter: "건" } },
  text: {
    title: f.text({ en: "Orders", ko: "주문" }),
    create: f.text({ en: "New order", ko: "주문 등록" }),
    searchPlaceholder: f.text({ en: "Order number, customer or company", ko: "주문번호, 고객, 회사 검색" }),
    firstUse: {
      title: f.text({ en: "No orders yet", ko: "아직 들어온 주문이 없어요" }),
      description: f.text({
        en: "Orders from your store show up here as they come in. You can also enter a phone order yourself.",
        ko: "스토어에 주문이 들어오면 여기에 보여요. 전화로 받은 주문은 직접 등록할 수 있어요.",
      }),
      action: f.text({ en: "Enter a phone order", ko: "전화 주문 등록" }),
    },
  },
  fields: [
    { key: "id", header: f.text({ en: "Order", ko: "주문번호" }), kind: "id", searchable: true },
    { key: "orderedAt", header: f.text({ en: "Ordered", ko: "주문 일시" }), kind: "datetime", sortable: true, sortFirst: "desc", secondaryOnCard: true },
    { key: "customer", header: f.text({ en: "Customer", ko: "고객" }), kind: "text", searchable: true, sortable: true, secondaryOnCard: true },
    { key: "company", header: f.text({ en: "Company", ko: "회사" }), kind: "text", searchable: true, secondaryOnCard: true, flex: 2 },
    { key: "status", header: f.text({ en: "Status", ko: "상태" }), kind: "status", minWidth: 216, flex: 0 },
    { key: "total", header: f.text({ en: "Total", ko: "결제 금액" }), kind: "money", compare: true, sortable: true, sortFirst: "desc" },
  ],
  rowId: (order) => order.id,
  defaultSort: { key: "orderedAt", direction: "desc" },
  statuses: [
    { value: "paid", label: f.text({ en: "Paid", ko: "결제 완료" }), tone: "success" },
    { value: "shipping", label: f.text({ en: "Shipping", ko: "배송 중" }), tone: "info" },
    { value: "delayed", label: f.text({ en: "Delayed", ko: "배송 지연" }), tone: "warning" },
    { value: "canceled", label: f.text({ en: "Canceled", ko: "주문 취소" }), tone: "danger" },
  ],
  rowActions: [
    { id: "view", label: f.text({ en: "View order", ko: "주문 상세 보기" }) },
    { id: "print", label: f.text({ en: "Print invoice", ko: "송장 출력" }) },
    { id: "ship", label: f.text({ en: "Change shipping status", ko: "배송 상태 변경" }) },
    { id: "cancel", label: f.text({ en: "Cancel order", ko: "주문 취소" }), tone: "danger" },
  ],
  bulkActions: [
    {
      id: "print",
      label: (count) => f.text({ en: `Print ${f.count(count, invoices)}`, ko: `${f.count(count, invoices)} 출력` }),
    },
  ],
  rows: ordersIn(f),
});

/** The worst real rows, the newest two: names and companies of real, extreme length, a record with no company, a nine-figure total. */
export const longRowsIn = (f: Format): Order[] => [
  {
    id: "ORD-1207-0031",
    orderedAt: seoul(12, 58),
    customer: f.text({ en: "Maximilian Alexander Wolfeschlegelsteinhausen", ko: "남궁하늘별빛가람누리" }),
    company: f.text({
      en: "Northwind Trading Company International Wholesale Division (Busan Branch)",
      ko: "주식회사 한빛글로벌물류서비스센터 부산지점 해외영업본부 수출입통관팀",
    }),
    status: "delayed",
    total: 1_234_567_890,
  },
  {
    id: "ORD-1207-0030",
    orderedAt: seoul(12, 56),
    customer: f.text({ en: "Seo-yeon Park-Montgomery", ko: "황보서연" }),
    company: undefined,
    status: "paid",
    total: 990,
  },
];

/** A search that matches no row: an order number from another day. */
export const noMatch = "ORD-1206-0412";
