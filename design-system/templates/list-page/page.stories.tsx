import { sample } from "@/lib/sample";
import { ListPage } from "./page";
import type { Order, OrderStatus } from "./parts/OrderColumns";

export default {
  title: "Templates/List page",
  component: ListPage,
};

const customers = sample({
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

const statuses: OrderStatus[] = ["paid", "shipping", "paid", "delayed", "shipping", "canceled", "paid"];

/** 23 orders from one morning, newest first: enough for three pages. */
const orders: Order[] = Array.from({ length: 23 }, (_, i) => {
  const [customer, company] = customers[i % customers.length];
  return {
    id: `ORD-1207-${String(23 - i).padStart(4, "0")}`,
    orderedAt: new Date(2026, 11, 7, 12 - Math.floor(i / 3), (i * 17) % 60),
    customer,
    company,
    status: statuses[i % statuses.length],
    total: 9_900 + ((i * 37_300) % 180_000),
  };
});

/** The worst real rows: names and companies of real, extreme length, a record with no company, a nine-figure total. */
const longOrders: Order[] = [
  {
    id: "ORD-1207-0031",
    orderedAt: new Date(2026, 11, 7, 11, 52),
    customer: sample({ en: "Maximilian Alexander Wolfeschlegelsteinhausen", ko: "남궁하늘별빛가람누리" }),
    company: sample({
      en: "Northwind Trading Company International Wholesale Division (Busan Branch)",
      ko: "주식회사 한빛글로벌물류서비스센터 부산지점 해외영업본부 수출입통관팀",
    }),
    status: "delayed",
    total: 1_234_567_890,
  },
  {
    id: "ORD-1207-0030",
    orderedAt: new Date(2026, 11, 7, 11, 40),
    customer: sample({ en: "Seo-yeon Park-Montgomery", ko: "황보서연" }),
    company: undefined,
    status: "paid",
    total: 990,
  },
  ...orders,
];

export const Default = { args: { orders } };

/** Nothing has been ordered yet: what this list will hold, and the first thing to do. No toolbar: there is nothing to search. */
export const EmptyFirstUse = { args: { orders: [] } };

/** The search matches nothing: the message stands outside the table, repeats the search and offers to clear it. */
export const NoResults = { args: { orders, defaultQuery: sample({ en: "ORD-1206-0412", ko: "ORD-1206-0412" }) } };

/** The first load: the real headers over Skeleton rows, one page tall. */
export const Loading = { args: { status: "loading" } };

/** The orders could not be loaded: what happened, and Try again. The search stays usable. */
export const ErrorRetry = { args: { status: "error" } };

/** Names and companies of extreme length wrap in their cell; the total of a nine-figure order stays on one line. */
export const LongText = { args: { orders: longOrders } };

/** The first order's actions menu, opened the way a person opens it: `pottery verify` plays the flow. */
export const RowActions = {
  args: { orders },
  flow: () => [
    { click: { role: "button", name: sample({ en: "Actions for ORD-1207-0023", ko: "ORD-1207-0023 작업" }) } },
    { waitFor: { role: "menuitem", name: sample({ en: "Cancel order", ko: "주문 취소" }) } },
  ],
};

/** Two rows selected: BulkActions appears above the table and says how many. */
export const BulkSelection = {
  args: { orders },
  flow: () => [
    { click: { role: "checkbox", name: sample({ en: "Select ORD-1207-0023", ko: "ORD-1207-0023 선택" }) } },
    { click: { role: "checkbox", name: sample({ en: "Select ORD-1207-0022", ko: "ORD-1207-0022 선택" }) } },
    { waitFor: { role: "button", name: sample({ en: "Print 2 invoices", ko: "송장 2건 출력" }) } },
  ],
};
