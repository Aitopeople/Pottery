import { formatDate, formatRange } from "@/lib/format";
import { sample } from "@/lib/sample";
import type { ComparisonContent, ComparisonData, ComparisonFilterValues } from "./parts/types";

/*
 * The example domain: the sales channels of a clothing and lifestyle store that sells through its own site,
 * an app and, from December 1, open marketplaces. "Today" is December 9, 2026. This is the only file that
 * knows it. To make the page yours, rewrite this file with your own comparison: what is compared (the
 * sides), over which periods, the measures, the totals and the groups. A value the brief does not give is
 * asked about or marked as an assumption, never copied from here.
 */

/** The measures each side has. */
export type MeasureKey = "revenue" | "orders";

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);

export const content: ComparisonContent<MeasureKey> = {
  title: sample({ en: "Sales by channel", ko: "채널별 매출 비교" }),
  loadError: sample({ en: "Couldn't load the figures to compare", ko: "비교할 숫자를 불러오지 못했어요" }),
  periods: [
    {
      value: "this-month",
      label: sample({ en: "This month", ko: "이번 달" }),
      description: sample({ en: `December to date, through ${formatDate(day(2026, 12, 9), "short")}`, ko: `12월 누적 (${formatDate(day(2026, 12, 9), "short")}까지)` }),
    },
    { value: "last-month", label: sample({ en: "Last month", ko: "지난달" }), description: formatRange(day(2026, 11, 1), day(2026, 11, 30)) },
    { value: "last-90-days", label: sample({ en: "Last 90 days", ko: "최근 90일" }), description: formatRange(day(2026, 9, 11), day(2026, 12, 9)) },
  ],
  sides: {
    options: [
      { value: "store", label: sample({ en: "Online store", ko: "온라인 스토어" }) },
      { value: "app", label: sample({ en: "Mobile app", ko: "모바일 앱" }) },
      { value: "marketplace", label: sample({ en: "Marketplaces", ko: "오픈마켓" }) },
    ],
    labelA: sample({ en: "First channel", ko: "첫 번째 채널" }),
    labelB: sample({ en: "Compared with", ko: "비교할 채널" }),
  },
  measures: [
    { key: "revenue", label: sample({ en: "Revenue", ko: "매출" }), title: sample({ en: "Revenue by category", ko: "카테고리별 매출" }), format: { kind: "currency" } },
    {
      key: "orders",
      label: sample({ en: "Orders", ko: "주문 수" }),
      title: sample({ en: "Orders by category", ko: "카테고리별 주문 수" }),
      format: { kind: "count", words: { en: { one: "order", other: "orders" }, ko: { noun: "주문", counter: "건" } } },
    },
  ],
  totals: [
    { label: (side) => sample({ en: `Revenue, ${side}`, ko: `${side} 매출` }), format: "currency", value: (t) => t.revenue },
    { label: (side) => sample({ en: `Orders, ${side}`, ko: `${side} 주문 수` }), format: "number", value: (t) => t.orders },
    {
      label: (side) => sample({ en: `Average order, ${side}`, ko: `${side} 평균 주문 금액` }),
      format: "currency",
      value: (t) => (t.orders ? Math.round(t.revenue / t.orders) : null),
    },
  ],
  gaps: {
    title: sample({ en: "Revenue gap by category", ko: "카테고리별 매출 차이" }),
    description: (a, b) => sample({ en: `${a} minus ${b}, widest gap first`, ko: `${a} 매출에서 ${b} 매출을 뺀 값, 차이가 큰 순서` }),
    group: sample({ en: "Category", ko: "카테고리" }),
    placeholderRows: 6,
  },
  empty: {
    when: "orders",
    title: (side) => sample({ en: `${side} had no orders in this period`, ko: `이 기간에는 ${side} 주문이 없어요` }),
    description: sample({ en: "There is nothing to compare yet. Pick another channel or a later period.", ko: "아직 비교할 숫자가 없어요. 다른 채널이나 다른 기간을 골라 보세요." }),
  },
};

// Sample figures. Each side's totals are the sum of its categories, so the totals, the chart and the
// table agree.

/** Days each side sold in each period: marketplaces only opened on December 1. */
const DAYS: Record<string, Record<string, number>> = {
  "this-month": { store: 9, app: 9, marketplace: 9 },
  "last-month": { store: 30, app: 30, marketplace: 0 },
  "last-90-days": { store: 90, app: 90, marketplace: 9 },
};

const CATEGORIES = [
  { en: "Tops", ko: "상의" },
  { en: "Outerwear", ko: "아우터" },
  { en: "Bottoms", ko: "하의" },
  { en: "Shoes", ko: "신발" },
  { en: "Kitchen, dining and everyday living accessories", ko: "주방·다이닝 소품과 생활잡화" },
  { en: "Pet supplies", ko: "반려동물 용품" },
];

/** Per side: revenue on an average day, average order, and how its revenue splits over the categories. */
const SIDES: Record<string, { daily: number; order: number; shares: number[] }> = {
  store: { daily: 3_140_000, order: 58_400, shares: [0.25, 0.29, 0.18, 0.15, 0.09, 0.04] },
  app: { daily: 2_270_000, order: 46_900, shares: [0.33, 0.17, 0.19, 0.1, 0.13, 0.08] },
  marketplace: { daily: 640_000, order: 39_200, shares: [0.21, 0.12, 0.14, 0.26, 0.2, 0.07] },
};

const round = (n: number, to: number) => Math.round(n / to) * to;

/** Splits a total by shares so the parts add up to it exactly. */
function split(total: number, shares: number[], to: number): number[] {
  const parts = shares.map((s) => round(total * s, to));
  parts[0] += total - parts.reduce((s, p) => s + p, 0);
  return parts;
}

function side(period: string, key: string, scale: number) {
  const { daily, order, shares } = SIDES[key];
  const revenue = round(daily * DAYS[period][key] * (1 + key.length / 50) * scale, 1000);
  const orders = Math.round(revenue / order);
  return { revenue, orders, byCategory: split(revenue, shares, 1000), ordersByCategory: split(orders, shares, 1) };
}

/** The sample figures for one choice of filters; `scale` makes a bigger store. */
export function sampleFigures({ period, a, b }: ComparisonFilterValues, scale = 1): ComparisonData<MeasureKey> {
  const sa = side(period, a, scale);
  const sb = side(period, b, scale);
  return {
    a: { revenue: sa.revenue, orders: sa.orders },
    b: { revenue: sb.revenue, orders: sb.orders },
    groups: CATEGORIES.map((c, i) => ({
      name: sample({ en: c.en, ko: c.ko }),
      a: { revenue: sa.byCategory[i], orders: sa.ordersByCategory[i] },
      b: { revenue: sb.byCategory[i], orders: sb.ordersByCategory[i] },
    })),
  };
}

/** For the stories: filters that show the page's edge cases, and how much bigger the big store is. */
export const samples = {
  /** One side sold nothing in the period: marketplaces in November. */
  oneSideEmpty: { period: "last-month", a: "store", b: "marketplace" },
  /** A much bigger store over 90 days: totals in the billions of won. */
  bigNumbers: { filters: { period: "last-90-days", a: "store", b: "app" }, scale: 4.4 },
} satisfies Record<string, ComparisonFilterValues | { filters: ComparisonFilterValues; scale: number }>;
